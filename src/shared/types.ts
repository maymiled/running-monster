// Types shared by the Worker API and the web app.

export const SESSION_TYPES = ["course", "muscu", "hyrox", "abcore", "balance", "pilates", "repos"] as const;
export type SessionType = (typeof SESSION_TYPES)[number];

export const SESSION_STATUSES = ["todo", "done", "partial", "skipped"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export type Session = {
	id: string;
	weekStart: string;
	date: string;
	slot: string;
	sort: number;
	type: SessionType;
	title: string;
	details: string | null;
	templateId: string | null;
	priority: "core" | "bonus";
	locked: boolean;
	status: SessionStatus;
	doneSource: "manual" | "whoop" | null;
	whoopWorkoutId: string | null;
	feeling: number | null;
	note: string | null;
	/** Structured content for runs and solo Hyrox: warm-up, main set, cool-down… */
	blocks: { label: string; detail: string }[] | null;
	/** How it felt, as quick tags (see FEELING_TAGS). */
	tags: string[];
};

export const FEELING_TAGS = [
	{ id: "en_forme", label: "En forme" },
	{ id: "fatiguee", label: "Fatiguée" },
	{ id: "courbatures", label: "Courbatures" },
	{ id: "douleur", label: "Douleur" },
	{ id: "stress", label: "Stressée" },
	{ id: "fiere", label: "Fière" },
] as const;

export type WeekSummary = {
	planned: number; // hors repos et bonus
	done: number; // séances core faites (done ou partial)
	bonusDone: number;
	byType: Record<string, { planned: number; done: number }>;
};

export type WeekResponse = {
	weekStart: string;
	notes: string | null;
	review: string | null;
	sessions: Session[];
	summary: WeekSummary;
};

export type Template = {
	id: string;
	name: string;
	focus: string;
	exercises: { position: number; name: string; sets: number; reps: number; restSec: number }[];
};

export type HealthDay = {
	date: string;
	recovery: number | null;
	hrv: number | null;
	rhr: number | null;
	sleepH: number | null;
};

export type HealthResponse = {
	today: HealthDay | null;
	baseline: {
		rhr7: number | null;
		rhr30: number | null;
		rhrPrev30: number | null;
		hrv7: number | null;
		hrv30: number | null;
		sleep7: number | null;
	};
	series: HealthDay[];
	/** Easy aerobic minutes (HR zones 1–2) and running km per week. */
	weekly: { weekStart: string; easyMin: number; runKm: number }[];
	/** Long-term resting HR trend: linear fit over the period, in bpm per 90 days. */
	trend: { rhrPer90d: number | null; days: number };
	sync: { lastOk: string | null; lastError: string | null; connected: boolean; needsReconnect: boolean };
};

export type JournalEntry = {
	id: string;
	date: string;
	type: SessionType;
	title: string;
	status: SessionStatus;
	feeling: number | null;
	note: string | null;
	tags: string[];
};
