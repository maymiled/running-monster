import { env } from "cloudflare:workers";
import type { AuthRequest, OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { Hono } from "hono";
import { api } from "./api";
import { getUpstreamAuthorizeUrl, type Props } from "./utils";
import { verifyWhoopSignature } from "./crypto";
import { allowedWhoopUsers, setSetting } from "./settings";
import { syncWhoop } from "./sync";
import { vaultFor } from "./token-vault";
import { exchangeCode, WHOOP_API, WHOOP_AUTHORIZE_URL, WHOOP_SCOPES } from "./whoop";
import {
	addApprovedClient,
	bindStateToSession,
	createOAuthState,
	generateCSRFProtection,
	isClientApproved,
	OAuthError,
	renderApprovalDialog,
	validateCSRFToken,
	validateOAuthState,
} from "./workers-oauth-utils";

const app = new Hono<{ Bindings: Env & { OAUTH_PROVIDER: OAuthHelpers } }>();

// App API (protected by Cloudflare Access). Static UI is served by Workers Static Assets.
app.route("/api", api);

app.get("/authorize", async (c) => {
	const oauthReqInfo = await c.env.OAUTH_PROVIDER.parseAuthRequest(c.req.raw);
	const { clientId } = oauthReqInfo;
	if (!clientId) {
		return c.text("Invalid request", 400);
	}

	if (await isClientApproved(c.req.raw, clientId, env.COOKIE_ENCRYPTION_KEY)) {
		const { stateToken } = await createOAuthState(oauthReqInfo, c.env.OAUTH_KV);
		const { setCookie: sessionBindingCookie } = await bindStateToSession(stateToken);
		return redirectToWhoop(c.req.raw, stateToken, { "Set-Cookie": sessionBindingCookie });
	}

	const { token: csrfToken, setCookie } = generateCSRFProtection();

	return renderApprovalDialog(c.req.raw, {
		client: await c.env.OAUTH_PROVIDER.lookupClient(clientId),
		csrfToken,
		server: {
			description:
				"Read-only access to your WHOOP recovery, sleep, strain and workouts. You will sign in with WHOOP next.",
			name: "WHOOP MCP",
		},
		setCookie,
		state: { oauthReqInfo },
	});
});

app.post("/authorize", async (c) => {
	try {
		const formData = await c.req.raw.formData();
		validateCSRFToken(formData, c.req.raw);

		const encodedState = formData.get("state");
		if (!encodedState || typeof encodedState !== "string") {
			return c.text("Missing state in form data", 400);
		}

		let state: { oauthReqInfo?: AuthRequest };
		try {
			state = JSON.parse(atob(encodedState));
		} catch (_e) {
			return c.text("Invalid state data", 400);
		}
		if (!state.oauthReqInfo || !state.oauthReqInfo.clientId) {
			return c.text("Invalid request", 400);
		}

		const approvedClientCookie = await addApprovedClient(
			c.req.raw,
			state.oauthReqInfo.clientId,
			c.env.COOKIE_ENCRYPTION_KEY,
		);
		const { stateToken } = await createOAuthState(state.oauthReqInfo, c.env.OAUTH_KV);
		const { setCookie: sessionBindingCookie } = await bindStateToSession(stateToken);

		const headers = new Headers();
		headers.append("Set-Cookie", approvedClientCookie);
		headers.append("Set-Cookie", sessionBindingCookie);

		return redirectToWhoop(c.req.raw, stateToken, Object.fromEntries(headers));
	} catch (error: any) {
		console.error("POST /authorize error:", error);
		if (error instanceof OAuthError) return error.toResponse();
		return c.text(`Internal server error: ${error.message}`, 500);
	}
});

async function redirectToWhoop(
	request: Request,
	stateToken: string,
	headers: Record<string, string> = {},
) {
	return new Response(null, {
		headers: {
			...headers,
			location: getUpstreamAuthorizeUrl({
				client_id: env.WHOOP_CLIENT_ID,
				redirect_uri: new URL("/callback", request.url).href,
				scope: WHOOP_SCOPES,
				state: stateToken, // WHOOP requires a state of at least 8 characters
				upstream_url: WHOOP_AUTHORIZE_URL,
			}),
		},
		status: 302,
	});
}

/**
 * WHOOP redirects here after the member authorizes the app.
 * We exchange the code, check the member is allowed, store the WHOOP tokens
 * in KV and hand the MCP client its own token.
 */
app.get("/callback", async (c) => {
	let oauthReqInfo: AuthRequest;
	let clearSessionCookie: string;
	try {
		const result = await validateOAuthState(c.req.raw, c.env.OAUTH_KV);
		oauthReqInfo = result.oauthReqInfo;
		clearSessionCookie = result.clearCookie;
	} catch (error: any) {
		if (error instanceof OAuthError) return error.toResponse();
		return c.text("Internal server error", 500);
	}
	if (!oauthReqInfo.clientId) {
		return c.text("Invalid OAuth request data", 400);
	}

	const code = c.req.query("code");
	if (!code) {
		return c.text(`WHOOP did not return a code: ${c.req.query("error") ?? "unknown error"}`, 400);
	}

	let tokens;
	try {
		tokens = await exchangeCode({
			code,
			redirectUri: new URL("/callback", c.req.url).href,
			clientId: c.env.WHOOP_CLIENT_ID,
			clientSecret: c.env.WHOOP_CLIENT_SECRET,
		});
	} catch (e: any) {
		console.error(e);
		return c.text("Failed to get a WHOOP access token", 500);
	}

	const profileResp = await fetch(`${WHOOP_API}/v2/user/profile/basic`, {
		headers: { Authorization: `Bearer ${tokens.access_token}` },
	});
	if (!profileResp.ok) {
		return c.text(`Failed to read WHOOP profile (${profileResp.status})`, 500);
	}
	const profile = (await profileResp.json()) as {
		user_id: number;
		email: string;
		first_name: string;
		last_name: string;
	};
	const whoopUserId = String(profile.user_id);

	// Only the WHOOP accounts listed in ALLOWED_WHOOP_USER_IDS may use this server.
	// Empty list = nobody (fail closed): the page tells you your id so you can add it.
	if (!allowedWhoopUsers(c.env).includes(whoopUserId)) {
		console.warn("Refused WHOOP user (not in ALLOWED_WHOOP_USER_IDS)");
		return c.text(
			`Ce serveur est privé. Si c'est ton propre serveur, ajoute ${whoopUserId} à ALLOWED_WHOOP_USER_IDS dans wrangler.jsonc, redéploie, puis reconnecte-toi.`,
			403,
		);
	}

	await vaultFor(c.env, whoopUserId).save(tokens);
	// The app syncs this account's data in the background (single-user server for now).
	await setSetting(c.env.DB, "whoop_primary_user", whoopUserId);

	const name = `${profile.first_name} ${profile.last_name}`.trim();
	const { redirectTo } = await c.env.OAUTH_PROVIDER.completeAuthorization({
		metadata: { label: name },
		props: { whoopUserId, name } as Props,
		request: oauthReqInfo,
		scope: oauthReqInfo.scope,
		userId: whoopUserId,
	});

	const headers = new Headers({ Location: redirectTo });
	if (clearSessionCookie) headers.set("Set-Cookie", clearSessionCookie);
	return new Response(null, { status: 302, headers });
});

/**
 * WHOOP webhooks: near real-time updates (the 3-hourly cron stays as the safety net).
 * Signature = base64(HMAC-SHA256(timestamp + raw body, client secret)).
 * Reply 2xx fast, work in the background, de-duplicate on trace_id.
 */
const MAX_SKEW_MS = 10 * 60 * 1000;
app.post("/webhooks/whoop", async (c) => {
	const raw = await c.req.text();
	const ts = c.req.header("X-WHOOP-Signature-Timestamp") ?? "";
	const sig = c.req.header("X-WHOOP-Signature") ?? "";
	if (!ts || !sig || Math.abs(Date.now() - Number(ts)) > MAX_SKEW_MS) return c.body(null, 401);
	if (!(await verifyWhoopSignature(c.env.WHOOP_CLIENT_SECRET, ts, raw, sig))) return c.body(null, 401);

	let event: { user_id?: number; type?: string; trace_id?: string };
	try {
		event = JSON.parse(raw);
	} catch {
		return c.body(null, 400);
	}
	if (!event.trace_id || !event.type) return c.body(null, 400);
	if (!allowedWhoopUsers(c.env).includes(String(event.user_id))) return c.body(null, 204); // not ours: ignore quietly

	const res = await c.env.DB.prepare("INSERT OR IGNORE INTO webhook_events (trace_id, type) VALUES (?1, ?2)")
		.bind(event.trace_id, event.type)
		.run();
	if ((res.meta.changes ?? 0) > 0) c.executionCtx.waitUntil(syncWhoop(c.env, 2).then((r) => console.log("webhook sync", r.ok)));
	return c.body(null, 204);
});

export { app as WhoopHandler };
