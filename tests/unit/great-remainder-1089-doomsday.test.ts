import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/kit/rng";
import { always1089Engine, fourDigitKind, kindOfStart, predictedTotal, totalWithoutLeadingZero, trickSteps, written } from "@/lib/great-remainder/always-1089";
import { centuryAnchor, dateProblem, dateWorking, doomsdayEngine, isLeapYear, monthDoomsday, weekdayOf, yearWorking } from "@/lib/great-remainder/doomsday";

/*
 * Acts five and six (prompt 05c): Always 1089's proof for every start the
 * act uses, and Doomsday against a plain count of days for every date in its
 * range. `check:great-remainder` runs the same claims with tallies.
 */

describe("Always 1089", () => {
  it("742 goes 247, 495, 594, 1089", () => {
    expect(trickSteps(742)).toMatchObject({ mirror: 247, larger: 742, smaller: 247, difference: 495, differenceMirror: 594, total: 1089 });
  });

  it("every three-digit start ends at 1089, or at 0 when its first and last digits match", () => {
    for (let start = 100; start <= 999; start++) {
      const { total } = trickSteps(start);
      expect(total).toBe(kindOfStart(start) === "equal-ends" ? 0 : 1089);
    }
  });

  it("keeps the zero of 099: 120 gives 021, 099 and 990, and dropping the zero would give 198", () => {
    const steps = trickSteps(120);
    expect([written(steps.smaller, 3), written(steps.difference, 3), written(steps.differenceMirror, 3), steps.total]).toEqual(["021", "099", "990", 1089]);
    expect(totalWithoutLeadingZero(99)).toBe(198);
  });

  it("every four-digit start ends where the outer-and-inner-pair rule says", () => {
    for (let start = 1000; start <= 9999; start++) expect(trickSteps(start, 4).total).toBe(predictedTotal(start, 4));
    expect([1012, 1020, 1000, 1011, 1221].map(fourDigitKind)).toEqual(["same-way", "other-way", "inner-equal", "outer-equal", "mirror"]);
  });

  it("two digits always give 99, or 0 for 11, 22 … 99", () => {
    for (let start = 10; start <= 99; start++) expect(trickSteps(start, 2).total).toBe(start % 11 === 0 ? 0 : 99);
  });

  it("calls 198 for 1089 close, and judges every exercise's own answer right", () => {
    expect(always1089Engine.judge({ start: 120, width: 3, ask: "total" }, 1089, 198).near).toBe(true);
    const rng = createRng("unit/always-1089");
    for (let i = 0; i < 50; i++) {
      const { given, answer } = always1089Engine.exercise({ kind: "performance" }, rng);
      expect(always1089Engine.judge(given, answer, answer).correct).toBe(true);
    }
  });
});

describe("Doomsday", () => {
  const daysFromEpoch = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day) / 86_400_000;

  it("names the weekday of every date from 1600 to 2399, as a count of days from a known Sunday does", () => {
    const sunday = daysFromEpoch(2000, 1, 2);
    for (let year = 1600; year <= 2399; year++) {
      for (let month = 1; month <= 12; month++) {
        const days = new Date(Date.UTC(2001, month, 0)).getUTCDate() + (month === 2 && isLeapYear(year) ? 1 : 0);
        for (let day = 1; day <= days; day++) {
          const counted = (((daysFromEpoch(year, month, day) - sunday) % 7) + 7) % 7;
          if (weekdayOf(year, month, day) !== counted) expect(`${day}/${month}/${year}`).toBe(`weekday ${counted}`);
        }
      }
    }
  });

  it("works 20 July 1969 the way the Reveal does: Wednesday, then Friday, then Sunday", () => {
    expect(dateWorking(1969, 7, 20)).toMatchObject({ anchor: 3, dozens: 5, leftover: 9, leaps: 2, doomsday: 5, landmark: 11, offset: 9, weekday: 0 });
  });

  it("has the four anchors, the Gregorian leap years and the easy dates", () => {
    expect([1600, 1700, 1800, 1900].map(centuryAnchor)).toEqual([2, 0, 5, 3]);
    expect([1600, 2000].every(isLeapYear) && ![1700, 1800, 1900, 2100].some(isLeapYear)).toBe(true);
    for (const year of [1752, 1969, 2024, 2026]) for (let month = 1; month <= 12; month++) expect(weekdayOf(year, month, monthDoomsday(year, month))).toBe(yearWorking(year).doomsday);
  });

  it("refuses dates it cannot work, with the reason", () => {
    expect(dateProblem({ year: 1900, month: 2, day: 29 })).toBe("not-a-leap-year");
    expect(dateProblem({ year: 2400, month: 1, day: 1 })).toBe("out-of-range");
    expect(dateProblem({ year: 2023, month: 6, day: 31 })).toBe("no-such-day");
    expect(dateProblem({ year: 2000, month: 2, day: 29 })).toBeNull();
  });

  it("calls a day out close and judges every exercise's own answer right", () => {
    const given = { year: 1969, month: 7, day: 20, ask: "weekday" as const, told: false };
    expect(doomsdayEngine.judge(given, 0, 6).near).toBe(true);
    expect(doomsdayEngine.judge(given, 0, 3).near).toBe(false);
    const rng = createRng("unit/doomsday");
    for (let i = 0; i < 50; i++) {
      const { given: g, answer } = doomsdayEngine.exercise({ kind: "performance" }, rng);
      expect(doomsdayEngine.judge(g, answer, answer).correct).toBe(true);
    }
  });
});
