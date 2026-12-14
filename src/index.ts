import { env } from "cloudflare:workers";
import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler, getMcpAuthContext } from "agents/mcp/server";
import { z } from "zod";
import type { Props } from "./utils";
import {
	formatCycle,
	formatRecovery,
	formatSleep,
	formatWorkout,
	WhoopClient,
} from "./whoop";
import { syncWhoop } from "./sync";
import { vaultFor } from "./token-vault";
export { TokenVault } from "./token-vault";
import { WhoopHandler } from "./whoop-handler";

const DAY_MS = 86_400_000;
const isoDate = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
	.describe("Date as YYYY-MM-DD");

/** Turn optional YYYY-MM-DD bounds into the ISO range WHOOP expects (default: last 7 days). */
function range(start?: string, end?: string) {
	const endIso = end ? `${end}T23:59:59.999Z` : new Date().toISOString();
	const startIso = start
		? `${start}T00:00:00.000Z`
		: new Date(new Date(endIso).getTime() - 7 * DAY_MS).toISOString();
	return { startIso, endIso };
}

const json = (data: unknown) => ({
	content: [{ type: "text" as const, text: JSON.stringify(data, null, 1) }],
});

const rangeInput = z.object({
	start: isoDate.optional().describe("First day, YYYY-MM-DD (default: 7 days ago)"),
	end: isoDate.optional().describe("Last day, YYYY-MM-DD (default: now)"),
});

function createServer() {
	const server = new McpServer({ name: "WHOOP MCP", version: "1.0.0" });
	const props = getMcpAuthContext()?.props as Props | undefined;
	if (!props) return server;

	const vault = vaultFor(env, props.whoopUserId);
	const whoop = new WhoopClient((force) => vault.accessToken(force));

	server.registerTool(
		"get_profile",
		{
			description: "WHOOP member profile and body measurements (height, weight, max heart rate).",
		},
		async () => {
			const [profile, body] = await Promise.all([
				whoop.get("/v2/user/profile/basic"),
				whoop.get("/v2/user/measurement/body"),
			]);
			return json({ profile, body });
		},
	);

	server.registerTool(
		"get_workouts",
		{
			description:
				"Workouts (runs, Hyrox, strength...) between two dates: sport, duration, strain, avg/max HR, distance, pace and minutes in each HR zone. Times are local.",
			inputSchema: rangeInput,
		},
		async ({ start, end }) => {
			const { startIso, endIso } = range(start, end);
			const records = await whoop.collection<any>("/v2/activity/workout", startIso, endIso);
			return json(records.map(formatWorkout));
		},
	);

	server.registerTool(
		"get_recovery",
		{
			description:
				"Daily recovery between two dates: recovery %, HRV (ms), resting heart rate, SpO2, skin temperature.",
			inputSchema: rangeInput,
		},
		async ({ start, end }) => {
			const { startIso, endIso } = range(start, end);
			const records = await whoop.collection<any>("/v2/recovery", startIso, endIso);
			return json(records.map(formatRecovery));
		},
	);

	server.registerTool(
		"get_sleep",
		{
			description:
				"Sleeps and naps between two dates: hours asleep, deep/REM/awake minutes, performance, efficiency, consistency.",
			inputSchema: rangeInput,
		},
		async ({ start, end }) => {
			const { startIso, endIso } = range(start, end);
			const records = await whoop.collection<any>("/v2/activity/sleep", startIso, endIso);
			return json(records.map(formatSleep));
		},
	);

	server.registerTool(
		"get_cycles",
		{
			description: "Daily physiological cycles between two dates: day strain, average/max HR, calories.",
			inputSchema: rangeInput,
		},
		async ({ start, end }) => {
			const { startIso, endIso } = range(start, end);
			const records = await whoop.collection<any>("/v2/cycle", startIso, endIso);
			return json(records.map(formatCycle));
		},
	);

	server.registerTool(
		"weekly_summary",
		{
			description:
				"One-call weekly review: every workout of the 7 days starting week_start, plus daily recovery, sleep and strain, and totals (running km, sessions per sport, average recovery/HRV/sleep). Use this for the end-of-week training check.",
			inputSchema: z.object({
				week_start: isoDate.describe("First day of the week (usually a Monday), YYYY-MM-DD"),
			}),
		},
		async ({ week_start }) => {
			const startIso = `${week_start}T00:00:00.000Z`;
			const endIso = new Date(new Date(startIso).getTime() + 7 * DAY_MS - 1).toISOString();
			const [w, r, s, c] = await Promise.all([
				whoop.collection<any>("/v2/activity/workout", startIso, endIso),
				whoop.collection<any>("/v2/recovery", startIso, endIso),
				whoop.collection<any>("/v2/activity/sleep", startIso, endIso),
				whoop.collection<any>("/v2/cycle", startIso, endIso),
			]);
			const workouts = w.map(formatWorkout).sort((a, b) => a.start_local.localeCompare(b.start_local));
			const recovery = r.map(formatRecovery);
			const sleep = s.map(formatSleep).filter((x) => !x.nap);
			const cycles = c.map(formatCycle);

			const avg = (xs: (number | null)[]) => {
				const v = xs.filter((x): x is number => typeof x === "number");
				return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
			};
			const perSport: Record<string, number> = {};
			for (const x of workouts) perSport[x.sport] = (perSport[x.sport] ?? 0) + 1;
			const runKm = workouts
				.filter((x) => /run/i.test(x.sport))
				.reduce((a, x) => a + (x.distance_km ?? 0), 0);

			return json({
				week_start,
				totals: {
					sessions: workouts.length,
					sessions_per_sport: perSport,
					running_km: Math.round(runKm * 10) / 10,
					training_minutes: workouts.reduce((a, x) => a + (x.duration_min ?? 0), 0),
					avg_recovery_pct: avg(recovery.map((x) => x.recovery_pct)),
					avg_hrv_ms: avg(recovery.map((x) => x.hrv_ms)),
					avg_resting_hr: avg(recovery.map((x) => x.resting_hr)),
					avg_sleep_h: avg(sleep.map((x) => x.asleep_h)),
					avg_day_strain: avg(cycles.map((x) => x.day_strain)),
				},
				workouts,
				recovery,
				sleep,
				day_strain: cycles,
			});
		},
	);

	return server;
}

const mcpHandler = createMcpHandler(createServer);
const apiHandler = {
	fetch(request: Request, bindings: Env, ctx: ExecutionContext) {
		return mcpHandler(request, bindings, ctx);
	},
} satisfies ExportedHandler<Env>;

const provider = new OAuthProvider<Env>({
	apiHandler,
	apiRoute: "/mcp",
	authorizeEndpoint: "/authorize",
	clientRegistrationEndpoint: "/register",
	defaultHandler: WhoopHandler as any,
	tokenEndpoint: "/token",
	// The URL MCP clients connect to. Every token is bound to it.
	resourceMetadata: { resource: env.MCP_RESOURCE },
});

export default {
	fetch: (request: Request, env: Env, ctx: ExecutionContext) => provider.fetch(request, env, ctx),
	// Cron Trigger (wrangler.jsonc "triggers"): pull WHOOP data and tick matching sessions.
	scheduled: async (_event: ScheduledController, env: Env, ctx: ExecutionContext) => {
		ctx.waitUntil(syncWhoop(env, 3).then((r) => console.log("whoop sync", r)));
	},
} satisfies ExportedHandler<Env>;
