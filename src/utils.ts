/**
 * Constructs an authorization URL for an upstream OAuth service (here: WHOOP).
 */
export function getUpstreamAuthorizeUrl({
	upstream_url,
	client_id,
	scope,
	redirect_uri,
	state,
}: {
	upstream_url: string;
	client_id: string;
	scope: string;
	redirect_uri: string;
	state?: string;
}) {
	const upstream = new URL(upstream_url);
	upstream.searchParams.set("client_id", client_id);
	upstream.searchParams.set("redirect_uri", redirect_uri);
	upstream.searchParams.set("scope", scope);
	if (state) upstream.searchParams.set("state", state);
	upstream.searchParams.set("response_type", "code");
	return upstream.href;
}

// Context from the auth process, encrypted & stored in the MCP token
// and provided to MCP handlers through getMcpAuthContext().
// The WHOOP tokens themselves live in KV so they can be refreshed.
export type Props = {
	whoopUserId: string;
	name: string;
};
