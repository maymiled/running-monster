import { asc, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { z } from "zod";
import { requireAccess, requireSameOrigin } from "./access";
import { mondayOf, todayParis } from "./dates";
import { health } from "./health";
export { mondayOf, todayParis };
import * as s from "./db/schema";
import {
	FEELING_TAGS,
	type JournalEntry,
	SESSION_STATUSES,
	type Session,
	type SessionType,
	type Template,
	type WeekResponse,
	type WeekSummary,
} from "./shared/types";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

function parseJson<T>(v: string | null, fallback: T): T {
	if (!v) return fallback;
	try {
		return JSON.parse(v) as T;
	} catch {
		return fallback;
	}
}

function toSession(r: typeof s.plannedSessions.$inferSelect): Session {
	return {
		id: r.id,
		weekStart: r.weekStart,
		date: r.date,
		slot: r.slot,
		sort: r.sort,
		type: r.type as SessionType,
		title: r.title,
		details: r.details,
		templateId: r.templateId,
		priority: r.priority as Session["priority"],
		locked: r.locked,
		status: r.status as Session["status"],
		doneSource: r.doneSource as Session["doneSource"],
		whoopWorkoutId: r.whoopWorkoutId,
		feeling: r.feeling,
		note: r.note,
		blocks: parseJson(r.blocks, null),
		tags: parseJson(r.tags, []),
	};
}

export function summarize(sessions: Session[]): WeekSummary {
	const summary: WeekSummary = { planned: 0, done: 0, bonusDone: 0, byType: {} };
	for (const x of sessions) {
		if (x.type === "repos") continue;
		const finished = x.status === "done" || x.status === "partial";
		if (x.priority === "bonus") {
			if (finished) summary.bonusDone++;
			continue;
		}
		summary.planned++;
		if (finished) summary.done++;
		const t = (summary.byType[x.type] ??= { planned: 0, done: 0 });
		t.planned++;
		if (finished) t.done++;
	}
	return summary;
}

const patchSession = z
	.object({
		status: z.enum(SESSION_STATUSES).optional(),
		feeling: z.number().int().min(1).max(5).nullable().optional(),
		note: z.string().max(4000).nullable().optional(),
		tags: z
			.array(z.enum(FEELING_TAGS.map((t) => t.id) as [string, ...string[]]))
			.max(FEELING_TAGS.length)
			.optional(),
		date: isoDate.optional(),
		slot: z.string().min(1).max(20).optional(),
	})
	.strict();

type ApiEnv = { Bindings: Env };

export const api = new Hono<ApiEnv>();

api.use("*", requireAccess() as any);
api.use("*", requireSameOrigin());

// Security headers on every API response.
api.use("*", async (c, next) => {
	await next();
	c.header("Cache-Control", "no-store");
	c.header("X-Content-Type-Options", "nosniff");
});

api.get("/weeks/:start", async (c) => {
	const parsed = isoDate.safeParse(c.req.param("start"));
	if (!parsed.success) return c.json({ error: "Date invalide" }, 400);
	const weekStart = mondayOf(parsed.data);
	const db = drizzle(c.env.DB);

	const [week] = await db.select().from(s.weeks).where(eq(s.weeks.startDate, weekStart));
	const rows = await db
		.select()
		.from(s.plannedSessions)
		.where(eq(s.plannedSessions.weekStart, weekStart))
		.orderBy(asc(s.plannedSessions.date), asc(s.plannedSessions.sort));
	const sessions = rows.map(toSession);

	const body: WeekResponse = {
		weekStart,
		notes: week?.notes ?? null,
		review: week?.review ?? null,
		sessions,
		summary: summarize(sessions),
	};
	return c.json(body);
});

api.get("/today", async (c) => {
	const today = todayParis();
	const weekStart = mondayOf(today);
	const db = drizzle(c.env.DB);
	const rows = await db
		.select()
		.from(s.plannedSessions)
		.where(eq(s.plannedSessions.weekStart, weekStart))
		.orderBy(asc(s.plannedSessions.date), asc(s.plannedSessions.sort));
	const sessions = rows.map(toSession);
	return c.json({
		today,
		weekStart,
		sessions: sessions.filter((x) => x.date === today),
		next: sessions.find((x) => x.date > today && x.type !== "repos") ?? null,
		summary: summarize(sessions),
	});
});

api.patch("/sessions/:id", async (c) => {
	const parsed = patchSession.safeParse(await c.req.json().catch(() => null));
	if (!parsed.success) return c.json({ error: "Requête invalide", issues: parsed.error.issues }, 400);
	const db = drizzle(c.env.DB);
	const id = c.req.param("id");

	const [current] = await db.select().from(s.plannedSessions).where(eq(s.plannedSessions.id, id));
	if (!current) return c.json({ error: "Séance introuvable" }, 404);

	const p = parsed.data;
	if (current.locked && (p.date !== undefined || p.slot !== undefined)) {
		return c.json({ error: "Ce créneau est fixe : il ne peut pas être déplacé" }, 409);
	}
	if (p.date !== undefined && mondayOf(p.date) !== current.weekStart) {
		return c.json({ error: "Une séance ne peut être déplacée que dans sa semaine" }, 400);
	}

	const update: Partial<typeof s.plannedSessions.$inferInsert> = { updatedAt: new Date().toISOString() };
	if (p.status !== undefined) {
		update.status = p.status;
		update.doneSource = p.status === "todo" ? null : "manual";
	}
	if (p.feeling !== undefined) update.feeling = p.feeling;
	if (p.note !== undefined) update.note = p.note;
	if (p.tags !== undefined) update.tags = JSON.stringify([...new Set(p.tags)]);
	if (p.date !== undefined) update.date = p.date;
	if (p.slot !== undefined) update.slot = p.slot;

	await db.update(s.plannedSessions).set(update).where(eq(s.plannedSessions.id, id));
	const [row] = await db.select().from(s.plannedSessions).where(eq(s.plannedSessions.id, id));
	return c.json(toSession(row));
});

api.get("/templates", async (c) => {
	const db = drizzle(c.env.DB);
	const templates = await db.select().from(s.strengthTemplates);
	const exercises = templates.length
		? await db
				.select()
				.from(s.templateExercises)
				.where(
					inArray(
						s.templateExercises.templateId,
						templates.map((t) => t.id),
					),
				)
				.orderBy(asc(s.templateExercises.position))
		: [];
	const body: Template[] = templates.map((t) => ({
		id: t.id,
		name: t.name,
		focus: t.focus,
		exercises: exercises
			.filter((e) => e.templateId === t.id)
			.map((e) => ({ position: e.position, name: e.name, sets: e.sets, reps: e.reps, restSec: e.restSec })),
	}));
	return c.json(body);
});

// Journal: every session with a feeling, a note or tags, most recent first.
api.get("/journal", async (c) => {
	const limit = Math.min(Math.max(Number(c.req.query("limit") ?? 30), 1), 200);
	const { results } = await c.env.DB.prepare(
		`SELECT id, date, type, title, status, feeling, note, tags FROM planned_sessions
     WHERE feeling IS NOT NULL OR (note IS NOT NULL AND note != '') OR (tags IS NOT NULL AND tags != '[]')
     ORDER BY date DESC, sort DESC LIMIT ?1`,
	)
		.bind(limit)
		.all<{ id: string; date: string; type: string; title: string; status: string; feeling: number | null; note: string | null; tags: string | null }>();
	const body: JournalEntry[] = results.map((r) => ({
		id: r.id,
		date: r.date,
		type: r.type as JournalEntry["type"],
		title: r.title,
		status: r.status as JournalEntry["status"],
		feeling: r.feeling,
		note: r.note,
		tags: parseJson(r.tags, []),
	}));
	return c.json(body);
});

api.route("/", health);

api.notFound((c) => c.json({ error: "Not found" }, 404));

