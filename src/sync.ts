import { formatCycle, formatRecovery, formatSleep, formatWorkout, WhoopClient } from "./whoop";

/**
 * Pull the last few days from WHOOP into D1, then tick planned sessions that a
 * WHOOP workout matches. Runs every 3 hours (Cron Trigger) and on demand.
 */

const parisDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(iso));

/** WHOOP sport name → session type of the plan. First match wins. */
const SPORT_MAP: [RegExp, string][] = [
	[/run|jog|treadmill|trail/i, "course"],
	[/hyrox|functional|hiit|crossfit|boot ?camp|f45/i, "hyrox"],
	[/weight|strength|powerlift|lifting/i, "muscu"],
	[/pilates|reformer/i, "pilates"],
	[/yoga|barre|stretch|mobility|balance/i, "balance"],
];
export const sessionTypeForSport = (sport: string) => SPORT_MAP.find(([re]) => re.test(sport))?.[1] ?? null;

export async function syncWhoop(env: Env, days = 3): Promise<{ ok: boolean; message: string; matched?: number }> {
	const uid = await env.OAUTH_KV.get("whoop_primary_user");
	if (!uid) return { ok: false, message: "WHOOP n'est pas encore connecté (connecte le connecteur dans Claude une première fois)." };

	const client = new WhoopClient(env.OAUTH_KV, uid, env.WHOOP_CLIENT_ID, env.WHOOP_CLIENT_SECRET);
	const end = new Date().toISOString();
	const start = new Date(Date.now() - days * 86_400_000).toISOString();

	try {
		const [rec, slp, wo, cyc] = await Promise.all([
			client.collection<any>("/v2/recovery", start, end),
			client.collection<any>("/v2/activity/sleep", start, end),
			client.collection<any>("/v2/activity/workout", start, end),
			client.collection<any>("/v2/cycle", start, end),
		]);

		const stmts: D1PreparedStatement[] = [];
		for (const r of rec) {
			const f = formatRecovery(r);
			if (f.score_state !== "SCORED") continue;
			stmts.push(
				env.DB.prepare(
					`INSERT INTO whoop_recovery (cycle_id, date, recovery_pct, hrv_ms, resting_hr, spo2_pct, skin_temp_c, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, datetime('now'))
           ON CONFLICT(cycle_id) DO UPDATE SET date=?2, recovery_pct=?3, hrv_ms=?4, resting_hr=?5, spo2_pct=?6, skin_temp_c=?7, updated_at=datetime('now')`,
				).bind(String(f.cycle_id), parisDate(r.created_at), f.recovery_pct, f.hrv_ms, f.resting_hr, f.spo2_pct, f.skin_temp_c),
			);
		}
		for (const s of slp) {
			const f = formatSleep(s);
			if (f.score_state !== "SCORED") continue;
			stmts.push(
				env.DB.prepare(
					`INSERT INTO whoop_sleep (id, date, nap, asleep_h, deep_min, rem_min, performance_pct, efficiency_pct, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, datetime('now'))
           ON CONFLICT(id) DO UPDATE SET date=?2, nap=?3, asleep_h=?4, deep_min=?5, rem_min=?6, performance_pct=?7, efficiency_pct=?8, updated_at=datetime('now')`,
				).bind(String(f.id), parisDate(s.end), f.nap ? 1 : 0, f.asleep_h, f.deep_min, f.rem_min, f.performance_pct, f.efficiency_pct),
			);
		}
		for (const w of wo) {
			const f = formatWorkout(w);
			if (f.score_state !== "SCORED") continue;
			const z = f.hr_zones_min;
			stmts.push(
				env.DB.prepare(
					`INSERT INTO whoop_workouts (id, date, start_local, sport, duration_min, strain, avg_hr, max_hr, distance_km, z1_min, z2_min, z3_min, z4_min, z5_min, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, datetime('now'))
           ON CONFLICT(id) DO UPDATE SET date=?2, start_local=?3, sport=?4, duration_min=?5, strain=?6, avg_hr=?7, max_hr=?8, distance_km=?9,
             z1_min=?10, z2_min=?11, z3_min=?12, z4_min=?13, z5_min=?14, updated_at=datetime('now')`,
				).bind(
					String(f.id),
					f.start_local.slice(0, 10),
					f.start_local,
					String(f.sport),
					f.duration_min,
					f.strain,
					f.avg_hr,
					f.max_hr,
					f.distance_km,
					z.z1,
					z.z2,
					z.z3,
					z.z4,
					z.z5,
				),
			);
		}
		for (const c of cyc) {
			const f = formatCycle(c);
			if (f.score_state !== "SCORED") continue;
			stmts.push(
				env.DB.prepare(
					`INSERT INTO whoop_cycles (id, date, day_strain, updated_at) VALUES (?1, ?2, ?3, datetime('now'))
           ON CONFLICT(id) DO UPDATE SET date=?2, day_strain=?3, updated_at=datetime('now')`,
				).bind(String(f.id), f.start_local.slice(0, 10), f.day_strain),
			);
		}
		if (stmts.length) await env.DB.batch(stmts);

		const matched = await matchSessions(env.DB, parisDate(start));
		await setSyncState(env.DB, true, null);
		return { ok: true, message: `${stmts.length} enregistrements synchronisés`, matched };
	} catch (e: any) {
		await setSyncState(env.DB, false, String(e?.message ?? e).slice(0, 500));
		return { ok: false, message: String(e?.message ?? e) };
	}
}

async function setSyncState(db: D1Database, ok: boolean, error: string | null) {
	await db
		.prepare(
			`INSERT INTO sync_state (key, last_ok, last_error, updated_at) VALUES ('whoop', CASE WHEN ?1 THEN datetime('now') END, ?2, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET last_ok = CASE WHEN ?1 THEN datetime('now') ELSE last_ok END, last_error = ?2, updated_at = datetime('now')`,
		)
		.bind(ok ? 1 : 0, error)
		.run();
}

/**
 * Tick planned sessions that a WHOOP workout matches (same day, same kind of sport).
 * Never touches a session whose status you set yourself, nor one already linked.
 */
export async function matchSessions(db: D1Database, fromDate: string): Promise<number> {
	const { results: workouts } = await db
		.prepare(
			`SELECT w.id, w.date, w.sport FROM whoop_workouts w
       WHERE w.date >= ?1 AND NOT EXISTS (SELECT 1 FROM planned_sessions s WHERE s.whoop_workout_id = w.id)
       ORDER BY w.start_local`,
		)
		.bind(fromDate)
		.all<{ id: string; date: string; sport: string }>();

	let matched = 0;
	for (const w of workouts) {
		const type = sessionTypeForSport(w.sport);
		if (!type) continue;
		const res = await db
			.prepare(
				`UPDATE planned_sessions SET status = 'done', done_source = 'whoop', whoop_workout_id = ?1, updated_at = datetime('now')
         WHERE id = (SELECT id FROM planned_sessions WHERE date = ?2 AND type = ?3 AND status = 'todo' AND whoop_workout_id IS NULL ORDER BY sort LIMIT 1)`,
			)
			.bind(w.id, w.date, type)
			.run();
		matched += res.meta.changes ?? 0;
	}
	return matched;
}
