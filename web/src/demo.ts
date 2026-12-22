/**
 * Demo mode (build with `npm run build:demo`): no server at all.
 * A fetch shim answers /api/* from in-memory data shaped exactly like the real
 * API, so the app can be tried anywhere. Changes are kept in this browser only.
 * Never included in the normal build (loaded with a dynamic import).
 */
import type { HealthResponse, JournalEntry, Session, Template, WeekResponse } from "../../src/shared/types";
import { addDays, localISO, mondayOf, withSession } from "./lib";

const KEY = "rm-demo-sessions-v1";

const TEMPLATES: Template[] = [
	{
		id: "legs_a",
		name: "Jambes A",
		focus: "Ischios et fessiers",
		exercises: [
			["Hip thrust", 4, 10],
			["Fente bulgare", 4, 10],
			["Sumo squat", 4, 12],
			["Leg curl", 3, 15],
			["Abduction", 3, 15],
		].map(([name, sets, reps], i) => ({ position: i + 1, name: String(name), sets: Number(sets), reps: Number(reps), restSec: 90 })),
	},
	{
		id: "legs_b",
		name: "Jambes B",
		focus: "Quadriceps",
		exercises: [
			["Hack squat", 4, 10],
			["Leg press", 4, 10],
			["Goblet squat", 4, 12],
			["Leg extension", 3, 15],
			["Adduction", 3, 15],
		].map(([name, sets, reps], i) => ({ position: i + 1, name: String(name), sets: Number(sets), reps: Number(reps), restSec: 90 })),
	},
	{
		id: "upper",
		name: "Haut du corps",
		focus: "Poussée et tirage",
		exercises: [
			["Chest press", 4, 10],
			["Tirage vertical", 4, 10],
			["Shoulder press", 4, 10],
			["Tirage poulie front", 4, 10],
			["Biceps curl", 3, 10],
			["Extension triceps", 3, 10],
		].map(([name, sets, reps], i) => ({ position: i + 1, name: String(name), sets: Number(sets), reps: Number(reps), restSec: 60 })),
	},
	{
		id: "upper_pull",
		name: "Haut du corps – tirage",
		focus: "Tirage, pour le sled pull",
		exercises: [
			["Tirage horizontal", 4, 10, 90],
			["Tirage vertical", 4, 10, 90],
			["Rowing haltère (par bras)", 3, 10, 60],
			["Gainage planche (s)", 3, 45, 45],
		].map(([name, sets, reps, rest], i) => ({ position: i + 1, name: String(name), sets: Number(sets), reps: Number(reps), restSec: Number(rest) })),
	},
	{
		id: "legs_hyrox",
		name: "Hyrox sleds + wall balls",
		focus: "Sleds lourds, wall balls, enchaînements",
		exercises: [
			["Sled push lourd (12,5 m)", 5, 1, 90],
			["Sled pull lourd (12,5 m)", 5, 1, 90],
			["Goblet squat lourd", 3, 8, 90],
			["Wall balls (EMOM)", 6, 12, 0],
		].map(([name, sets, reps, rest], i) => ({ position: i + 1, name: String(name), sets: Number(sets), reps: Number(reps), restSec: Number(rest) })),
	},
];

/** A typical week, re-dated to whatever week is being viewed. */
function weekPlan(weekStart: string): Session[] {
	const real = REAL_WEEKS[weekStart];
	if (real) return real(weekStart);
	const d = (i: number) => addDays(weekStart, i);
	const base = (id: string, i: number, slot: string, sort: number, type: Session["type"], title: string, extra: Partial<Session> = {}): Session => ({
		id: `${weekStart}-${id}`,
		weekStart,
		date: d(i),
		slot,
		sort,
		type,
		title,
		details: null,
		templateId: null,
		priority: "core",
		locked: false,
		status: "todo",
		doneSource: null,
		whoopWorkoutId: null,
		feeling: null,
		note: null,
		blocks: null,
		tags: [],
		...extra,
	});
	return [
		base("1", 0, "soir", 1, "muscu", "Haut du corps", { templateId: "upper", details: "Les jambes se reposent." }),
		base("2", 1, "midi", 1, "course", "Footing Z2 35–40'", {
			blocks: [{ label: "Footing", detail: "35–40 min en zone 2, ~7'/km, FC 149–160. Tu dois pouvoir parler." }],
		}),
		base("3", 2, "matin", 1, "course", "Fractionné", {
			blocks: [
				{ label: "Échauffement", detail: "12 min très facile, puis 3 accélérations de 15 s" },
				{ label: "Corps de séance", detail: "6 × 2'30 à allure 10 km (5'15–5'20/km), récup 1'30 en trottinant" },
				{ label: "Retour au calme", detail: "8 min très facile" },
				{ label: "Sur tapis", detail: "11,3–11,5 km/h, pente 1 %" },
			],
		}),
		base("4", 3, "soir", 1, "muscu", "Jambes A", { templateId: "legs_a", details: "Charge modérée : Hyrox samedi." }),
		base("5", 4, "midi", 1, "course", "Footing très cool 30'", {
			priority: "bonus",
			blocks: [{ label: "Footing", detail: "30 min très facile. À sauter sans culpabiliser." }],
		}),
		base("6", 5, "16:00", 1, "hyrox", "Hyrox", { locked: true, details: "Cours avec coach." }),
		base("7", 5, "17:00", 2, "balance", "Balance", { locked: true, details: "Cours, juste après l'Hyrox." }),
		base("8", 6, "matin", 1, "course", "Sortie longue Z2", {
			blocks: [
				{ label: "Sortie longue", detail: "55–60 min en zone 2, ~8 km. Vraiment lent : c'est le but." },
				{ label: "Fin", detail: "5 min de marche et étirements légers" },
			],
		}),
		base("9", 6, "libre", 2, "pilates", "Pilates reformer"),
	];
}

/** Real planned weeks (same content as the D1 migrations), shown instead of the typical week. */
const REAL_NOTES: Record<string, string> = {
	"2026-12-21": "Semaine 0 de la prépa Grand Palais. Reprise après le 1er Hyrox (18 déc, 1h53). Istanbul ven–dim : course seulement.",
};
const REAL_WEEKS: Record<string, (weekStart: string) => Session[]> = {
	"2026-12-21": (weekStart) => {
		const s = (id: string, i: number, slot: string, type: Session["type"], title: string, extra: Partial<Session> = {}): Session => ({
			id: `${weekStart}-${id}`,
			weekStart,
			date: addDays(weekStart, i),
			slot,
			sort: 1,
			type,
			title,
			details: null,
			templateId: null,
			priority: "core",
			locked: false,
			status: "todo",
			doneSource: null,
			whoopWorkoutId: null,
			feeling: null,
			note: null,
			blocks: null,
			tags: [],
			...extra,
		});
		return [
			s("8", 1, "midi", "muscu", "Haut du corps", {
				templateId: "upper",
				details: "La séance du coach. Commence par les deux tirages (sled pull) : tirage vertical et tirage poulie front. Bonus : 3×10 rowing haltère.",
			}),
			s("9", 1, "midi", "course", "Footing cool 15–20'", {
				sort: 2,
				priority: "bonus",
				details: "Seulement si t'as le temps après la salle.",
				blocks: [{ label: "Footing", detail: "15–20 min très facile" }],
			}),
			s("3", 3, "matin", "course", "Fractionné 3 × 2 km", {
				details: "3 × 2 km à 5'15–5'18, récup 2'30 trottinée. Jambes lourdes après les sleds d'hier : passe à 4 × 1 km à la même allure.",
				blocks: [
					{ label: "Échauffement", detail: "10 min très facile" },
					{ label: "Corps de séance", detail: "3 × 2 km à 5'15–5'18/km, récup 2'30 en trottinant" },
					{ label: "Retour au calme", detail: "10 min très facile" },
				],
			}),
			s("4", 2, "midi", "muscu", "Hyrox spé : sleds + wall balls", {
				templateId: "legs_hyrox",
				details: "~65 min. Sleds femme Open en course : push 102 kg, pull 78 kg (sled compris). Ce jour : 70–80 % au début, monte si la technique tient.",
				blocks: [
					{ label: "Échauffement (10')", detail: "5' rameur ou ski facile, mobilité hanches/chevilles, 10 air squats + 10 wall balls légères, 2 longueurs de sled push et pull à vide" },
					{ label: "Sled push lourd", detail: "5 × 12,5 m, 90'' de repos. Bras tendus, corps penché à 45°, petits pas rapides sur l'avant du pied, ne t'arrête jamais" },
					{ label: "Sled pull lourd", detail: "5 × 12,5 m, 90'' de repos. Recule en marchant pendant que tu tires : poussée des hanches vers l'arrière, la corde passe main sur main près du corps. Laisse la corde au sol derrière toi" },
					{ label: "Force", detail: "Goblet squat lourd 3 × 8, 90'' de repos : squat complet, remontée explosive" },
					{ label: "Wall balls EMOM 6'", detail: "12 wall balls (balle 4 kg) au début de chaque minute, repos le reste. Inspire en descendant, souffle en lançant, rattrape la balle dans l'élan du squat suivant" },
					{ label: "Enchaînement x3", detail: "500 m à allure course Hyrox (~5'30/km) + 12,5 m sled push + 12,5 m sled pull + 15 wall balls, 2' de repos entre les tours. Transitions rapides : c'est ta Roxzone" },
					{ label: "Retour au calme (5')", detail: "Marche ou vélo très facile, étirements hanches et quadris" },
				],
			}),
			s("5", 4, "libre", "repos", "Voyage Istanbul", { details: "Repos." }),
			s("6", 5, "matin", "course", "Sortie longue Z2 10–12 km", {
				details: "Istanbul : vraiment en zone 2.",
				blocks: [
					{ label: "Sortie longue", detail: "10–12 km en zone 2" },
					{ label: "Fin", detail: "5 min de marche et étirements légers" },
				],
			}),
			s("7", 6, "matin", "course", "Footing + circuit poids du corps", {
				details: "5 km facile, puis circuit sans matériel.",
				blocks: [
					{ label: "Footing", detail: "5 km facile" },
					{ label: "Circuit", detail: "3 tours : 20 fentes marchées, 15 squats, 10 burpees broad jumps" },
				],
			}),
		];
	},
};

/** Last week starts half done, with a couple of journal entries, so screens aren't empty. */
function seedPast(weekStart: string, sessions: Session[]): Session[] {
	return sessions.map((x, i) => {
		if (i === 1) return { ...x, status: "done", doneSource: "whoop", feeling: 4, tags: ["en_forme", "fiere"], note: "Couru avec les collègues, allure tranquille. Super sensations à la fin." };
		if (i === 0) return { ...x, status: "done", doneSource: "manual", feeling: 3, tags: ["courbatures"], note: "Tirage vertical monté à 35 kg. Épaules un peu raides." };
		if (i === 5) return { ...x, status: "done", doneSource: "whoop" };
		if (i === 2) return { ...x, status: "skipped" };
		return x;
	});
}

function load(): Record<string, Session> {
	try {
		const raw = localStorage.getItem(KEY);
		if (raw) return JSON.parse(raw) as Record<string, Session>;
	} catch {
		/* storage unavailable: start fresh */
	}
	return {};
}
const overrides = load();
const persist = () => {
	try {
		localStorage.setItem(KEY, JSON.stringify(overrides));
	} catch {
		/* ignore */
	}
};

function week(start: string): WeekResponse {
	const current = mondayOf(localISO());
	let sessions = weekPlan(start);
	if (start < current && !REAL_WEEKS[start]) sessions = seedPast(start, sessions);
	sessions = sessions.map((x) => overrides[x.id] ?? x);
	const empty: WeekResponse = { weekStart: start, notes: REAL_NOTES[start] ?? null, review: null, sessions: [], summary: { planned: 0, done: 0, bonusDone: 0, byType: {} } };
	return sessions.reduce((w, x) => withSession({ ...w, sessions: [...w.sessions, x] }, x), empty);
}

function health(days: number): HealthResponse {
	const today = localISO();
	let seed = 7;
	const rnd = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 1.4;
	const series = Array.from({ length: 90 }, (_, i) => {
		const t = i / 89;
		const date = addDays(today, i - 89);
		const sleepH = Math.round(Math.min(8.6, Math.max(5.4, 7 + gauss() * 0.5)) * 100) / 100;
		const hrv = Math.round((46 + 9 * t + gauss() * 4) * 10) / 10;
		return {
			date,
			rhr: Math.round((58.5 - 3.2 * t + gauss()) * 10) / 10,
			hrv,
			sleepH,
			recovery: Math.round(Math.min(96, Math.max(12, (hrv - 40) * 2.2 + (sleepH - 6) * 12 + gauss() * 6))),
		};
	}).slice(-days);
	const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
	const weekly = Array.from({ length: 8 }, (_, i) => ({
		weekStart: addDays(mondayOf(today), (i - 7) * 7),
		easyMin: Math.round(85 + i * 9 + rnd() * 25),
		runKm: Math.round((14 + i + rnd() * 5) * 10) / 10,
	}));
	return {
		today: series.at(-1) ?? null,
		baseline: {
			rhr7: avg(series.slice(-7).map((x) => x.rhr)),
			rhr30: avg(series.slice(-30).map((x) => x.rhr)),
			rhrPrev30: avg(series.slice(-60, -30).map((x) => x.rhr)),
			hrv7: avg(series.slice(-7).map((x) => x.hrv)),
			hrv30: avg(series.slice(-30).map((x) => x.hrv)),
			sleep7: avg(series.slice(-7).map((x) => x.sleepH)),
		},
		series,
		weekly,
		trend: { rhrPer90d: -2.9, days: series.length },
		sync: { lastOk: null, lastError: null, connected: true, needsReconnect: false },
	};
}

function journal(): JournalEntry[] {
	const current = mondayOf(localISO());
	const all = [...week(addDays(current, -7)).sessions, ...week(current).sessions];
	return all
		.filter((x) => x.feeling !== null || x.note || x.tags.length)
		.sort((a, b) => b.date.localeCompare(a.date) || b.sort - a.sort)
		.map(({ id, date, type, title, status, feeling, note, tags }) => ({ id, date, type, title, status, feeling, note, tags }));
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
	const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, location.href);
	if (!url.pathname.startsWith("/api/")) return realFetch(input, init);
	const method = (init?.method ?? "GET").toUpperCase();
	const path = url.pathname.slice(4);
	await new Promise((r) => setTimeout(r, 120)); // feel like a network

	let m: RegExpMatchArray | null;
	if (method === "GET" && (m = path.match(/^\/weeks\/(\d{4}-\d{2}-\d{2})$/))) return json(week(mondayOf(m[1])));
	if (method === "GET" && path === "/templates") return json(TEMPLATES);
	if (method === "GET" && path === "/health") return json(health(Number(url.searchParams.get("days") ?? 90)));
	if (method === "GET" && path === "/journal") return json(journal());
	if (method === "POST" && path === "/sync") return json({ ok: true, message: "Mode démo : rien à synchroniser." });
	if (method === "PATCH" && (m = path.match(/^\/sessions\/(.+)$/))) {
		const id = decodeURIComponent(m[1]);
		const weekStart = id.slice(0, 10);
		const current = week(weekStart).sessions.find((x) => x.id === id);
		if (!current) return json({ error: "Séance introuvable" }, 404);
		const patch = JSON.parse(String(init?.body ?? "{}")) as Partial<Session>;
		const next: Session = {
			...current,
			...patch,
			doneSource: patch.status === undefined ? current.doneSource : patch.status === "todo" ? null : "manual",
		};
		overrides[id] = next;
		persist();
		return json(next);
	}
	return json({ error: "Not found" }, 404);
};
