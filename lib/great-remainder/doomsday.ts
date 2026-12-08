import type { Rng } from "@/lib/kit/rng";
import type { ActEngine } from "./acts";

/*
 * Act 6, Doomsday: John Conway's way of naming the weekday of any date in
 * your head.
 *
 * In every year a set of easy dates fall on the same weekday, the year's
 * doomsday: 4/4, 6/6, 8/8, 10/10, 12/12, 5/9 and 9/5, 7/11 and 11/7, 3/14
 * (Pi day), the last day of February, and 3 January (4 January in a leap
 * year). Find the year's doomsday, then count from the nearest of those
 * dates.
 *
 * The year's doomsday is the century's anchor day plus three counts on the
 * year's last two digits: how many dozens, what is left over, and how many
 * fours fit in what is left over. Everything is taken modulo 7.
 *
 * Gregorian calendar only, 1600 to 2399 (see NOTES.md for the switch from
 * the Julian calendar, which different countries made in different years).
 */

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

export const YEAR_RANGE = { from: 1600, to: 2399 } as const;

const mod7 = (n: number) => ((n % 7) + 7) % 7;

/** Gregorian leap years: every fourth year, except centuries, except every fourth century. */
export const isLeapYear = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

export const daysInMonth = (year: number, month: number) => [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];

/**
 * The century's anchor day: Tuesday for the 1600s and 2000s, Sunday for the
 * 1700s and 2100s, Friday for the 1800s and 2200s, Wednesday for the 1900s
 * and 2300s. The pattern repeats every 400 years because 400 Gregorian years
 * are exactly 20,871 weeks.
 */
export const centuryAnchor = (year: number) => mod7(2 + 5 * (Math.floor(year / 100) % 4));

export type YearWorking = {
  year: number;
  anchor: number;
  /** The last two digits' dozens, what is left over, and the fours in the leftover. */
  dozens: number;
  leftover: number;
  leaps: number;
  /** The year's doomsday, 0 Sunday to 6 Saturday. */
  doomsday: number;
};

export function yearWorking(year: number): YearWorking {
  const lastTwo = year % 100;
  const dozens = Math.floor(lastTwo / 12);
  const leftover = lastTwo % 12;
  const leaps = Math.floor(leftover / 4);
  const anchor = centuryAnchor(year);
  return { year, anchor, dozens, leftover, leaps, doomsday: mod7(anchor + dozens + leftover + leaps) };
}

/** The day of `month` that falls on the year's doomsday. */
export function monthDoomsday(year: number, month: number) {
  const leap = isLeapYear(year);
  return [leap ? 4 : 3, leap ? 29 : 28, 14, 4, 9, 6, 11, 8, 5, 10, 7, 12][month - 1];
}

export type DateWorking = YearWorking & {
  month: number;
  day: number;
  /** The month's doomsday date, and how far the asked day is from it. */
  landmark: number;
  offset: number;
  weekday: number;
};

/** The weekday of a date, with every step of the working kept for the Reveal. */
export function dateWorking(year: number, month: number, day: number): DateWorking {
  const working = yearWorking(year);
  const landmark = monthDoomsday(year, month);
  const offset = day - landmark;
  return { ...working, month, day, landmark, offset, weekday: mod7(working.doomsday + offset) };
}

export const weekdayOf = (year: number, month: number, day: number) => dateWorking(year, month, day).weekday;

/** A short weekday name for small print: "Sun", "Mon", … */
export const shortWeekday = (weekday: number) => WEEKDAYS[weekday].slice(0, 3);

/* ---------- Dates the player types ---------- */

export type CalendarDate = { year: number; month: number; day: number };

/** Why a typed date can't be worked out, or null when it can. */
export type DateProblem = "out-of-range" | "no-such-day" | "not-a-leap-year" | null;

export function dateProblem({ year, month, day }: CalendarDate): DateProblem {
  if (!Number.isInteger(year) || year < YEAR_RANGE.from || year > YEAR_RANGE.to) return "out-of-range";
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1) return "no-such-day";
  if (month === 2 && day === 29 && !isLeapYear(year)) return "not-a-leap-year";
  return day > daysInMonth(year, month) ? "no-such-day" : null;
}

/** Earlier than, the same as or later than another date, for saying "was", "is" or "will be". */
export function compareDates(a: CalendarDate, b: CalendarDate) {
  return Math.sign(a.year - b.year || a.month - b.month || a.day - b.day);
}

export const sayDate = ({ year, month, day }: CalendarDate) => `${day} ${MONTHS[month - 1]} ${year}`;

/* ---------- The Apprentice track ---------- */

/**
 * What the audience asks: a date, and whether the apprentice must name its
 * weekday or only the year's doomsday. `told` is a lesson's helping hand:
 * the year's doomsday, given away.
 */
export type DoomsdayGiven = CalendarDate & { ask: "weekday" | "doomsday"; told: boolean };

function randomDate(rng: Rng, from: number, to: number): CalendarDate {
  const year = rng.int(from, to);
  const month = rng.int(1, 12);
  return { year, month, day: rng.int(1, daysInMonth(year, month)) };
}

/** Half the performances come from the last and this century, where most birthdays are; half from anywhere in range. */
const performanceDate = (rng: Rng) => (rng.float() < 0.5 ? randomDate(rng, 1900, 2099) : randomDate(rng, YEAR_RANGE.from, YEAR_RANGE.to));

const weekdayOfDate = (date: CalendarDate, told = false) => ({ given: { ...date, ask: "weekday" as const, told }, answer: weekdayOf(date.year, date.month, date.day) });

const LESSONS = [
  { id: "a-known-year", title: "Doomsdays in a known year", teaches: "Told the year's doomsday, count on from the nearest easy date", needed: 4, make: (rng: Rng) => weekdayOfDate(randomDate(rng, 1990, 2040), true) },
  {
    id: "the-years-doomsday",
    title: "A year's doomsday",
    teaches: "The century's anchor, plus dozens, what's left, and fours in what's left",
    needed: 3,
    make: (rng: Rng) => {
      const date = randomDate(rng, 1900, 2099);
      return { given: { ...date, ask: "doomsday" as const, told: false }, answer: yearWorking(date.year).doomsday };
    },
  },
  { id: "two-centuries", title: "Any date, 1900 to 2099", teaches: "The whole method: anchor, year, then the date", needed: 3, make: (rng: Rng) => weekdayOfDate(randomDate(rng, 1900, 2099)) },
  { id: "four-centuries", title: "Any date, 1600 to 2399", teaches: "All four anchors: Tuesday, Sunday, Friday, Wednesday", needed: 3, make: (rng: Rng) => weekdayOfDate(randomDate(rng, YEAR_RANGE.from, YEAR_RANGE.to)) },
] as const;

export const doomsdayEngine: ActEngine<DoomsdayGiven, number> = {
  id: "doomsday",
  lessons: LESSONS.map(({ id, title, teaches, needed }) => ({ id, title, teaches, needed })),
  masteryPerformances: 3,
  exercise(stage, rng) {
    const lesson = stage.kind === "lesson" ? LESSONS.find((l) => l.id === stage.lesson) : undefined;
    return lesson ? lesson.make(rng) : weekdayOfDate(performanceDate(rng));
  },
  judge(_given, answer, reply) {
    if (reply === answer) return { correct: true };
    return { correct: false, near: mod7(reply - answer) === 1 || mod7(answer - reply) === 1 };
  },
  speedExercise(band, rng) {
    if (band === "warm-up") return weekdayOfDate(randomDate(rng, 1990, 2040), true);
    return weekdayOfDate(band === "nimble" ? randomDate(rng, 1900, 2099) : randomDate(rng, YEAR_RANGE.from, YEAR_RANGE.to));
  },
};
