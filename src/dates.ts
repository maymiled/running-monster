/** Monday of the week containing `date` (YYYY-MM-DD), computed on the calendar date. */
export function mondayOf(date: string): string {
	const d = new Date(`${date}T00:00:00Z`);
	const dow = (d.getUTCDay() + 6) % 7; // 0 = lundi
	d.setUTCDate(d.getUTCDate() - dow);
	return d.toISOString().slice(0, 10);
}

/** Today's date in Europe/Paris. */
export function todayParis(now = new Date()): string {
	return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now);
}
