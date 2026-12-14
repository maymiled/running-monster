import type { Session, SessionType, WeekResponse } from "../../src/shared/types";

export const TYPE_LABEL: Record<SessionType, string> = {
	course: "Course",
	muscu: "Muscu",
	hyrox: "Hyrox",
	abcore: "Abcore",
	balance: "Balance",
	pilates: "Pilates",
	repos: "Repos",
};

export const typeColor = (t: SessionType) => `var(--${t})`;

const SLOT_LABEL: Record<string, string> = {
	matin: "Matin tôt",
	midi: "Midi",
	soir: "Soir",
	libre: "Quand tu veux",
};
export function slotLabel(slot: string): string {
	if (SLOT_LABEL[slot]) return SLOT_LABEL[slot];
	const m = /^(\d{2}):(\d{2})$/.exec(slot);
	if (m) return m[2] === "00" ? `${Number(m[1])}h` : `${Number(m[1])}h${m[2]}`;
	return slot;
}

/** Local calendar date as YYYY-MM-DD (never toISOString, which is UTC). */
export function localISO(d = new Date()): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${y}-${m}-${day}`;
}

export function parseISO(s: string): Date {
	const [y, m, d] = s.split("-").map(Number);
	return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
	const d = parseISO(s);
	d.setDate(d.getDate() + n);
	return localISO(d);
}

export function mondayOf(s: string): string {
	const d = parseISO(s);
	const dow = (d.getDay() + 6) % 7;
	d.setDate(d.getDate() - dow);
	return localISO(d);
}

const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
const monthFmt = new Intl.DateTimeFormat("fr-FR", { month: "short" });
const longFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

export const weekdayShort = (s: string) => dayFmt.format(parseISO(s)).replace(".", "");
export const monthShort = (s: string) => monthFmt.format(parseISO(s)).replace(".", "");
export const longDate = (s: string) => longFmt.format(parseISO(s));
export const dayNumber = (s: string) => parseISO(s).getDate();

export function weekTitle(weekStart: string): string {
	const end = addDays(weekStart, 6);
	const a = parseISO(weekStart);
	const b = parseISO(end);
	if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} ${monthShort(end)}`;
	return `${a.getDate()} ${monthShort(weekStart)} – ${b.getDate()} ${monthShort(end)}`;
}

export const isFinished = (x: Session) => x.status === "done" || x.status === "partial";

/** Recompute the summary client-side after an optimistic update. */
export function withSession(week: WeekResponse, updated: Session): WeekResponse {
	const sessions = week.sessions.map((x) => (x.id === updated.id ? updated : x));
	const summary = { planned: 0, done: 0, bonusDone: 0, byType: {} as WeekResponse["summary"]["byType"] };
	for (const x of sessions) {
		if (x.type === "repos") continue;
		if (x.priority === "bonus") {
			if (isFinished(x)) summary.bonusDone++;
			continue;
		}
		summary.planned++;
		if (isFinished(x)) summary.done++;
		const t = (summary.byType[x.type] ??= { planned: 0, done: 0 });
		t.planned++;
		if (isFinished(x)) t.done++;
	}
	return { ...week, sessions, summary };
}

/** Text colour that reads on a sport's full colour. */
export const onTypeColor = (t: SessionType) =>
	t === "course" || t === "muscu" ? "#FFF6EC" : "#1D1511";
