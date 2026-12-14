import { createRemoteJWKSet, jwtVerify } from "jose";
import type { MiddlewareHandler } from "hono";

/**
 * Cloudflare Access guard for the app UI's API.
 *
 * Access already blocks anyone who isn't on the policy at the edge. We still
 * verify the signed JWT Access adds (`Cf-Access-Jwt-Assertion`) so a request
 * that somehow reaches the Worker without going through Access is refused.
 *
 * Fails closed: if ACCESS_TEAM_DOMAIN / ACCESS_AUD are not configured, every
 * request is refused, unless DEV_BYPASS_ACCESS="true" (local dev only).
 */

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

type AccessEnv = {
	ACCESS_TEAM_DOMAIN?: string; // e.g. "may.cloudflareaccess.com"
	ACCESS_AUD?: string; // Application Audience (AUD) tag
	ACCESS_ALLOWED_EMAIL?: string; // optional extra check
	DEV_BYPASS_ACCESS?: string;
};

export function requireAccess(): MiddlewareHandler<{ Bindings: AccessEnv }> {
	return async (c, next) => {
		const env = c.env;
		if (env.DEV_BYPASS_ACCESS === "true") {
			const host = new URL(c.req.url).hostname;
			if (host === "localhost" || host === "127.0.0.1") return next();
			return c.json({ error: "DEV_BYPASS_ACCESS is only allowed on localhost" }, 500);
		}
		if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) {
			return c.json({ error: "Access is not configured on this server" }, 500);
		}

		const token = c.req.header("Cf-Access-Jwt-Assertion");
		if (!token) return c.json({ error: "Unauthorized" }, 401);

		const issuer = `https://${env.ACCESS_TEAM_DOMAIN}`;
		let jwks = jwksCache.get(issuer);
		if (!jwks) {
			jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
			jwksCache.set(issuer, jwks);
		}

		try {
			const { payload } = await jwtVerify(token, jwks, { issuer, audience: env.ACCESS_AUD });
			const email = typeof payload.email === "string" ? payload.email.toLowerCase() : undefined;
			if (env.ACCESS_ALLOWED_EMAIL && email !== env.ACCESS_ALLOWED_EMAIL.toLowerCase()) {
				return c.json({ error: "Forbidden" }, 403);
			}
		} catch {
			return c.json({ error: "Unauthorized" }, 401);
		}
		return next();
	};
}

/**
 * CSRF guard for writes: a PATCH/POST/PUT/DELETE must come from this very site.
 * Browsers always send Origin on these requests; another site cannot forge it.
 */
export function requireSameOrigin(): MiddlewareHandler {
	return async (c, next) => {
		if (["GET", "HEAD", "OPTIONS"].includes(c.req.method)) return next();
		const origin = c.req.header("Origin");
		if (!origin || origin !== new URL(c.req.url).origin) return c.json({ error: "Origine refusée" }, 403);
		return next();
	};
}
