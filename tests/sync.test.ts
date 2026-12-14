import { describe, expect, it } from "vitest";
import { sessionTypeForSport } from "../src/matching";
import { mondayOf } from "../src/dates";

describe("WHOOP sport → planned session type", () => {
	it.each([
		["running", "course"],
		["Treadmill Running", "course"],
		["Functional Fitness", "hyrox"],
		["HIIT", "hyrox"],
		["Weightlifting", "muscu"],
		["Strength Trainer", "muscu"],
		["Pilates", "pilates"],
		["Yoga", "balance"],
		["Cycling", null],
	])("%s → %s", (sport, type) => expect(sessionTypeForSport(sport)).toBe(type));
});

describe("mondayOf", () => {
	it("finds the Monday of the week", () => {
		expect(mondayOf("2026-12-14")).toBe("2026-12-14");
		expect(mondayOf("2026-12-20")).toBe("2026-12-14");
		expect(mondayOf("2027-01-01")).toBe("2026-12-28");
	});
});
