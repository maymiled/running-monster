import { Hono } from "hono";
import { mondayOf, todayParis } from "./dates";
import { getSetting } from "./settings";
import { syncWhoop } from "./sync";
import { vaultFor } from "./token-vault";
import type { HealthResponse } from "./shared/types";

/** Health API (mounted under /api, so already behind Cloudflare Access). */
export const health = new Hono<{ Bindings: Env }>();

const avg = (xs: (number | null | undefined)[]) => {
	const v = xs.filter((x): x is number => typeof x === "number");
	return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};

/** Least-squares slope of a daily series, scaled to bpm per 90 days. Needs 21+ points. */
function slopePer90(ys: (number | null)[]): number | null {
	const pts = ys.map((y, x) => ({ x, y })).filter((p): p is { x: number; y: number } => p.y !== null);
	if (pts.length < 21) return null;
	const n = pts.length;
	const mx = pts.reduce((a, p) => a + p.x, 0) / n;
	const my = pts.reduce((a, p) => a + p.y, 0) / n;
	const num = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0);
	const den = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
	return den ? Math.round((num / den) * 90 * 10) / 10 : null;
}

health.get("/health", async (c) => {
	const days = Math.min(Math.max(Number(c.req.query("days") ?? 90), 7), 365);
	const today = todayParis();
	const from = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
	const db = c.env.DB;

	const [rec, slp, wo, sync] = await Promise.all([
		db
			.prepare("SELECT date, recovery_pct, hrv_ms, resting_hr FROM whoop_recovery WHERE date >= ?1 ORDER BY date")
			.bind(from)
			.all<{ date: string; recovery_pct: number | null; hrv_ms: number | null; resting_hr: number | null }>(),
		db
			.prepare("SELECT date, SUM(asleep_h) AS asleep_h, AVG(performance_pct) AS perf FROM whoop_sleep WHERE date >= ?1 AND nap = 0 GROUP BY date ORDER BY date")
			.bind(from)
			.all<{ date: string; asleep_h: number | null; perf: number | null }>(),
		db
			.prepare("SELECT date, sport, duration_min, distance_km, z1_min, z2_min FROM whoop_workouts WHERE date >= ?1")
			.bind(from)
			.all<{ date: string; sport: string; duration_min: number | null; distance_km: number | null; z1_min: number | null; z2_min: number | null }>(),
		db.prepare("SELECT last_ok, last_error FROM sync_state WHERE key = 'whoop'").first<{ last_ok: string | null; last_error: string | null }>(),
	]);

	const uid = await getSetting(db, "whoop_primary_user");
	const vault = uid ? await vaultFor(c.env, uid).status() : null;

	const sleepBy = new Map(slp.results.map((s) => [s.date, s]));
	const series = rec.results.map((r) => ({
		date: r.date,
		recovery: r.recovery_pct,
		hrv: r.hrv_ms,
		rhr: r.resting_hr,
		sleepH: sleepBy.get(r.date)?.asleep_h ?? null,
	}));
	const last = (n: number) => series.slice(-n);
	const todayRow = series.find((x) => x.date === today) ?? null;

	// Easy aerobic minutes (zones 1–2) per week: the main lever on resting HR.
	const weeks = new Map<string, { weekStart: string; easyMin: number; runKm: number }>();
	for (const w of wo.results) {
		const k = mondayOf(w.date);
		const e = weeks.get(k) ?? { weekStart: k, easyMin: 0, runKm: 0 };
		e.easyMin += (w.z1_min ?? 0) + (w.z2_min ?? 0);
		if (/run|jog|treadmill|trail/i.test(w.sport)) e.runKm += w.distance_km ?? 0;
		weeks.set(k, e);
	}

	const rhr30 = avg(last(30).map((x) => x.rhr));
	const body: HealthResponse = {
		today: todayRow,
		baseline: {
			rhr7: avg(last(7).map((x) => x.rhr)),
			rhr30,
			rhrPrev30: avg(series.slice(-60, -30).map((x) => x.rhr)),
			hrv7: avg(last(7).map((x) => x.hrv)),
			hrv30: avg(last(30).map((x) => x.hrv)),
			sleep7: avg(last(7).map((x) => x.sleepH)),
		},
		series,
		weekly: [...weeks.values()]
			.sort((a, b) => a.weekStart.localeCompare(b.weekStart))
			.map((w) => ({ ...w, runKm: Math.round(w.runKm * 10) / 10 })),
		trend: { rhrPer90d: slopePer90(series.map((x) => x.rhr)), days: series.length },
		sync: {
			lastOk: sync?.last_ok ?? null,
			lastError: sync?.last_error ?? null,
			connected: vault?.connected ?? false,
			needsReconnect: vault?.needsReconnect ?? false,
		},
	};
	return c.json(body);
});

health.post("/sync", async (c) => {
	const res = await syncWhoop(c.env, 7);
	return c.json(res, res.ok ? 200 : 502);
});
