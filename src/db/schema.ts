import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Mirrors migrations/*.sql. Migrations are the source of truth for the database.

export const availability = sqliteTable(
	"availability",
	{
		weekday: integer("weekday").notNull(),
		slot: text("slot").notNull(),
		label: text("label").notNull(),
		certainty: text("certainty").notNull().default("sure"),
	},
	(t) => [primaryKey({ columns: [t.weekday, t.slot] })],
);

export const weeks = sqliteTable("weeks", {
	startDate: text("start_date").primaryKey(),
	notes: text("notes"),
	review: text("review"),
	createdAt: text("created_at").notNull(),
});

export const strengthTemplates = sqliteTable("strength_templates", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	focus: text("focus").notNull(),
});

export const templateExercises = sqliteTable("template_exercises", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	templateId: text("template_id").notNull(),
	position: integer("position").notNull(),
	name: text("name").notNull(),
	sets: integer("sets").notNull(),
	reps: integer("reps").notNull(),
	restSec: integer("rest_sec").notNull(),
});

export const plannedSessions = sqliteTable("planned_sessions", {
	id: text("id").primaryKey(),
	weekStart: text("week_start").notNull(),
	date: text("date").notNull(),
	slot: text("slot").notNull(),
	sort: integer("sort").notNull(),
	type: text("type").notNull(),
	title: text("title").notNull(),
	details: text("details"),
	templateId: text("template_id"),
	priority: text("priority").notNull(),
	locked: integer("locked", { mode: "boolean" }).notNull(),
	status: text("status").notNull(),
	doneSource: text("done_source"),
	whoopWorkoutId: text("whoop_workout_id"),
	feeling: integer("feeling"),
	note: text("note"),
	blocks: text("blocks"),
	tags: text("tags"),
	updatedAt: text("updated_at").notNull(),
});

export const setLogs = sqliteTable("set_logs", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	sessionId: text("session_id").notNull(),
	exercise: text("exercise").notNull(),
	setNo: integer("set_no").notNull(),
	reps: integer("reps").notNull(),
	weightKg: real("weight_kg"),
	rpe: real("rpe"),
	createdAt: text("created_at").notNull(),
});
