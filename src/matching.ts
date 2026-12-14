/** Pure matching rules (no Cloudflare imports, so they are easy to unit-test). */

/** WHOOP sport name → session type of the plan. First match wins. */
const SPORT_MAP: [RegExp, string][] = [
	[/run|jog|treadmill|trail/i, "course"],
	[/hyrox|functional|hiit|crossfit|boot ?camp|f45/i, "hyrox"],
	[/weight|strength|powerlift|lifting/i, "muscu"],
	[/pilates|reformer/i, "pilates"],
	[/yoga|barre|stretch|mobility|balance/i, "balance"],
];
export const sessionTypeForSport = (sport: string) => SPORT_MAP.find(([re]) => re.test(sport))?.[1] ?? null;
