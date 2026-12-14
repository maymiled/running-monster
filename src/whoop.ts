/**
 * WHOOP API v2 client: token storage/refresh + compact data helpers.
 *
 * WHOOP access tokens live ~1 hour and refresh tokens are single-use. Token
 * storage and refresh serialisation live in the TokenVault Durable Object
 * (src/token-vault.ts); this file only knows how to talk to WHOOP.
 */

export const WHOOP_AUTHORIZE_URL = "https://api.prod.whoop.com/oauth/oauth2/auth";
export const WHOOP_TOKEN_URL = "https://api.prod.whoop.com/oauth/oauth2/token";
export const WHOOP_API = "https://api.prod.whoop.com/developer";

export const WHOOP_SCOPES = [
	"offline", // needed to get a refresh token
	"read:profile",
	"read:body_measurement",
	"read:cycles",
	"read:recovery",
	"read:sleep",
	"read:workout",
].join(" ");

export type WhoopTokens = {
	access_token: string;
	refresh_token?: string;
	/** epoch ms */
	expires_at: number;
};

type TokenResponse = {
	access_token: string;
	refresh_token?: string;
	expires_in: number;
	scope?: string;
	token_type?: string;
};

/** The refresh token is dead (invalid_grant): only a new login can fix it. */
export class WhoopAuthError extends Error {}

function toStored(t: TokenResponse, previousRefresh?: string): WhoopTokens {
	return {
		access_token: t.access_token,
		refresh_token: t.refresh_token ?? previousRefresh,
		// refresh 2 minutes early
		expires_at: Date.now() + (t.expires_in - 120) * 1000,
	};
}

/** Exchange the authorization code from /callback for WHOOP tokens. */
export async function exchangeCode(opts: {
	code: string;
	redirectUri: string;
	clientId: string;
	clientSecret: string;
}): Promise<WhoopTokens> {
	const resp = await fetch(WHOOP_TOKEN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			grant_type: "authorization_code",
			code: opts.code,
			redirect_uri: opts.redirectUri,
			client_id: opts.clientId,
			client_secret: opts.clientSecret,
		}).toString(),
	});
	if (!resp.ok) throw new Error(`WHOOP token exchange failed (${resp.status})`);
	return toStored((await resp.json()) as TokenResponse);
}

/** Use the (single-use) refresh token. 400/401 = dead token; anything else = retry later. */
export async function refreshTokens(tokens: WhoopTokens, clientId: string, clientSecret: string): Promise<WhoopTokens> {
	if (!tokens.refresh_token) throw new WhoopAuthError("Pas de jeton de rafraîchissement : reconnecte WHOOP.");
	const resp = await fetch(WHOOP_TOKEN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			grant_type: "refresh_token",
			refresh_token: tokens.refresh_token,
			client_id: clientId,
			client_secret: clientSecret,
			scope: "offline",
		}).toString(),
	});
	if (resp.status === 400 || resp.status === 401) throw new WhoopAuthError("La connexion WHOOP a expiré : reconnecte le connecteur dans Claude.");
	if (!resp.ok) throw new Error(`WHOOP indisponible pendant le rafraîchissement (${resp.status}), nouvel essai plus tard.`);
	return toStored((await resp.json()) as TokenResponse, tokens.refresh_token);
}

/** Thin API client. `token(force)` returns a valid access token (see TokenVault). */
export class WhoopClient {
	constructor(private token: (forceRefresh?: boolean) => Promise<string>) {}

	async get<T>(path: string, params: Record<string, string | undefined> = {}): Promise<T> {
		const url = new URL(WHOOP_API + path);
		for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, v);

		let resp = await fetch(url, { headers: { Authorization: `Bearer ${await this.token()}` } });
		if (resp.status === 401) resp = await fetch(url, { headers: { Authorization: `Bearer ${await this.token(true)}` } });
		if (resp.status === 429) throw new Error("WHOOP limite les requêtes pour l'instant, réessaie dans une minute.");
		if (!resp.ok) throw new Error(`WHOOP API ${path} failed (${resp.status})`);
		return (await resp.json()) as T;
	}

	/** Follows next_token pagination (25 records/page) up to maxPages. */
	async collection<T>(path: string, start?: string, end?: string, maxPages = 8): Promise<T[]> {
		const out: T[] = [];
		let nextToken: string | undefined;
		for (let i = 0; i < maxPages; i++) {
			const page = await this.get<{ records: T[]; next_token?: string | null }>(path, { start, end, limit: "25", nextToken });
			out.push(...page.records);
			if (!page.next_token) break;
			nextToken = page.next_token;
		}
		return out;
	}
}

// ---------------------------------------------------------------------------
// Compact formatting helpers (keep tool output small and readable for an LLM)
// ---------------------------------------------------------------------------

const round = (n: number | null | undefined, d = 1) =>
	n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d;

const minutes = (ms: number | null | undefined) =>
	ms === null || ms === undefined ? null : Math.round(ms / 60000);

/** Local date/time string using the record's own timezone_offset ("+01:00"). */
export function localTime(iso: string, offset?: string): string {
	const d = new Date(iso);
	const m = /^([+-])(\d{2}):?(\d{2})$/.exec(offset ?? "");
	const shiftMin = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
	return new Date(d.getTime() + shiftMin * 60000).toISOString().slice(0, 16).replace("T", " ");
}

function paceMinPerKm(distanceM: number | null | undefined, durationMs: number): string | null {
	if (!distanceM || distanceM < 200) return null;
	const secPerKm = durationMs / 1000 / (distanceM / 1000);
	const mm = Math.floor(secPerKm / 60);
	const ss = Math.round(secPerKm % 60);
	return `${mm}'${String(ss).padStart(2, "0")}"/km`;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function formatWorkout(w: any) {
	const s = w.score ?? {};
	const durationMs = new Date(w.end).getTime() - new Date(w.start).getTime();
	const z = s.zone_durations ?? {};
	return {
		id: w.id,
		start_local: localTime(w.start, w.timezone_offset),
		sport: w.sport_name ?? `sport_id ${w.sport_id}`,
		duration_min: minutes(durationMs),
		score_state: w.score_state,
		strain: round(s.strain),
		avg_hr: s.average_heart_rate ?? null,
		max_hr: s.max_heart_rate ?? null,
		distance_km: s.distance_meter ? round(s.distance_meter / 1000, 2) : null,
		pace: paceMinPerKm(s.distance_meter, durationMs),
		elevation_gain_m: round(s.altitude_gain_meter, 0),
		kcal: s.kilojoule ? Math.round(s.kilojoule / 4.184) : null,
		hr_zones_min: {
			z0: minutes(z.zone_zero_milli),
			z1: minutes(z.zone_one_milli),
			z2: minutes(z.zone_two_milli),
			z3: minutes(z.zone_three_milli),
			z4: minutes(z.zone_four_milli),
			z5: minutes(z.zone_five_milli),
		},
	};
}

export function formatRecovery(r: any) {
	const s = r.score ?? {};
	return {
		cycle_id: r.cycle_id,
		date: (r.created_at ?? "").slice(0, 10),
		score_state: r.score_state,
		recovery_pct: s.recovery_score ?? null,
		hrv_ms: round(s.hrv_rmssd_milli),
		resting_hr: s.resting_heart_rate ?? null,
		spo2_pct: round(s.spo2_percentage),
		skin_temp_c: round(s.skin_temp_celsius),
	};
}

export function formatSleep(sl: any) {
	const s = sl.score ?? {};
	const st = s.stage_summary ?? {};
	const asleepMs =
		(st.total_light_sleep_time_milli ?? 0) +
		(st.total_slow_wave_sleep_time_milli ?? 0) +
		(st.total_rem_sleep_time_milli ?? 0);
	return {
		id: sl.id,
		start_local: localTime(sl.start, sl.timezone_offset),
		end_local: localTime(sl.end, sl.timezone_offset),
		nap: sl.nap,
		score_state: sl.score_state,
		asleep_h: round(asleepMs / 3_600_000, 2),
		deep_min: minutes(st.total_slow_wave_sleep_time_milli),
		rem_min: minutes(st.total_rem_sleep_time_milli),
		awake_min: minutes(st.total_awake_time_milli),
		performance_pct: s.sleep_performance_percentage ?? null,
		efficiency_pct: round(s.sleep_efficiency_percentage),
		consistency_pct: s.sleep_consistency_percentage ?? null,
		respiratory_rate: round(s.respiratory_rate),
	};
}

export function formatCycle(c: any) {
	const s = c.score ?? {};
	return {
		id: c.id,
		start_local: localTime(c.start, c.timezone_offset),
		end_local: c.end ? localTime(c.end, c.timezone_offset) : null,
		score_state: c.score_state,
		day_strain: round(s.strain),
		avg_hr: s.average_heart_rate ?? null,
		max_hr: s.max_heart_rate ?? null,
		kcal: s.kilojoule ? Math.round(s.kilojoule / 4.184) : null,
	};
}
