import { DurableObject } from "cloudflare:workers";
import { decryptJson, encryptJson } from "./crypto";
import { refreshTokens, WhoopAuthError, type WhoopTokens } from "./whoop";

/**
 * TokenVault: one Durable Object per WHOOP account, pinned to the EU.
 *
 * Why not KV? WHOOP refresh tokens are single-use (each refresh returns a new
 * one and retires the old). KV is eventually consistent and has no locking,
 * so two refreshes in parallel (the 3-hourly sync + a Claude request) could
 * both use the same refresh token: one wins, the other gets invalid_grant and
 * the account is disconnected. A Durable Object is a single, strongly
 * consistent instance, and `inflight` makes concurrent callers share one
 * refresh. New tokens are persisted *before* being used.
 *
 * Tokens are also encrypted with AES-GCM (TOKEN_ENCRYPTION_KEY secret) on top
 * of Cloudflare's own encryption at rest.
 */

export type VaultStatus = { connected: boolean; needsReconnect: boolean; updatedAt: string | null };

export class TokenVault extends DurableObject<Env> {
	private inflight: Promise<string> | null = null;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.blockConcurrencyWhile(async () => {
			ctx.storage.sql.exec(
				`CREATE TABLE IF NOT EXISTS tokens (
           id INTEGER PRIMARY KEY CHECK (id = 1),
           iv TEXT NOT NULL, data TEXT NOT NULL,
           needs_reconnect INTEGER NOT NULL DEFAULT 0,
           updated_at TEXT NOT NULL)`,
			);
		});
	}

	private read(): { box: { iv: string; data: string }; needsReconnect: boolean; updatedAt: string } | null {
		const row = this.ctx.storage.sql.exec("SELECT iv, data, needs_reconnect, updated_at FROM tokens WHERE id = 1").toArray()[0];
		if (!row) return null;
		return { box: { iv: String(row.iv), data: String(row.data) }, needsReconnect: row.needs_reconnect === 1, updatedAt: String(row.updated_at) };
	}

	async save(tokens: WhoopTokens): Promise<void> {
		const box = await encryptJson(this.env.TOKEN_ENCRYPTION_KEY, tokens);
		this.ctx.storage.sql.exec(
			`INSERT INTO tokens (id, iv, data, needs_reconnect, updated_at) VALUES (1, ?, ?, 0, ?)
       ON CONFLICT(id) DO UPDATE SET iv = excluded.iv, data = excluded.data, needs_reconnect = 0, updated_at = excluded.updated_at`,
			box.iv,
			box.data,
			new Date().toISOString(),
		);
	}

	async status(): Promise<VaultStatus> {
		const r = this.read();
		return { connected: !!r && !r.needsReconnect, needsReconnect: !!r?.needsReconnect, updatedAt: r?.updatedAt ?? null };
	}

	async forget(): Promise<void> {
		this.ctx.storage.sql.exec("DELETE FROM tokens");
	}

	/** A valid access token, refreshing at most once at a time. */
	async accessToken(forceRefresh = false): Promise<string> {
		const r = this.read();
		if (!r) throw new WhoopAuthError("WHOOP n'est pas connecté : connecte le connecteur dans Claude.");
		if (r.needsReconnect) throw new WhoopAuthError("La connexion WHOOP a expiré : reconnecte le connecteur dans Claude.");
		const tokens = await decryptJson<WhoopTokens>(this.env.TOKEN_ENCRYPTION_KEY, r.box);
		if (!forceRefresh && Date.now() < tokens.expires_at) return tokens.access_token;

		this.inflight ??= (async () => {
			try {
				const next = await refreshTokens(tokens, this.env.WHOOP_CLIENT_ID, this.env.WHOOP_CLIENT_SECRET);
				await this.save(next); // persist first, then use
				return next.access_token;
			} catch (e) {
				// invalid_grant: the refresh token is dead, only a new login fixes it.
				// Network / 5xx errors leave the stored tokens untouched so a later try can succeed.
				if (e instanceof WhoopAuthError) this.ctx.storage.sql.exec("UPDATE tokens SET needs_reconnect = 1 WHERE id = 1");
				throw e;
			} finally {
				this.inflight = null;
			}
		})();
		return this.inflight;
	}
}

/** The vault stub for a WHOOP user, always in the EU jurisdiction. */
export function vaultFor(env: Env, whoopUserId: string) {
	let ns: DurableObjectNamespace<TokenVault>;
	try {
		ns = env.TOKEN_VAULT.jurisdiction("eu");
	} catch (e) {
		// The local simulator (workerd) has no jurisdictions. Only tolerated in local dev.
		if ((env as { DEV_BYPASS_ACCESS?: string }).DEV_BYPASS_ACCESS !== "true") throw e;
		ns = env.TOKEN_VAULT;
	}
	return ns.get(ns.idFromName(whoopUserId));
}
