import { daysInMonth, MONTHS, WEEKDAYS, type CalendarDate, type DateProblem, type DateWorking } from "@/lib/great-remainder/doomsday";

/* Doomsday's working, said in words, for the playbill and for screen readers. */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "+ 2", "− 3": a count of days as the rings move it. */
export const signed = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);

/** A count of days split into whole weeks, which change nothing, and what is left: 16 is "2 weeks and 2". */
export function weeksAnd(n: number) {
  const days = Math.abs(n);
  const weeks = Math.floor(days / 7);
  return weeks === 0 ? plural(days, "day") : `${plural(weeks, "week")} and ${days % 7}`;
}

const century = (year: number) => `${Math.floor(year / 100)}00s`;

/** "Wednesday + 2 is Friday", or for a whole number of weeks, "the day stays Tuesday". */
const moveOn = (from: number, by: number, to: number) => (by === 0 ? `whole weeks, so it stays ${WEEKDAYS[to]}` : `${WEEKDAYS[from]} ${signed(by)} is ${WEEKDAYS[to]}`);

/** The three steps of the method for one date, as three short lines. */
export function workingLines(w: DateWorking) {
  const lastTwo = String(w.year % 100).padStart(2, "0");
  const count = w.dozens + w.leftover + w.leaps;
  const day = w.offset === 0 ? `The ${ordinal(w.day)} is that very day: ${WEEKDAYS[w.weekday]}.` : `The ${ordinal(w.day)} is ${weeksAnd(w.offset)} ${w.offset > 0 ? "later" : "earlier"}: ${moveOn(w.doomsday, w.offset % 7, w.weekday)}.`;
  return {
    anchor: `The ${century(w.year)}: anchor ${WEEKDAYS[w.anchor]}.`,
    year: `${lastTwo}: ${plural(w.dozens, "dozen")}, ${w.leftover} left over, ${plural(w.leaps, "four")} in that. ${w.dozens} + ${w.leftover} + ${w.leaps} = ${count}${count >= 7 ? `, ${weeksAnd(count)}` : ""}: ${moveOn(w.anchor, count % 7, w.doomsday)}.`,
    date: `${MONTHS[w.month - 1]}'s doomsday is the ${ordinal(w.landmark)}. ${day}`,
  };
}

export function ordinal(n: number) {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}

/** Why a typed date was refused, in the magician's words. */
export function problemWords(problem: DateProblem, date: CalendarDate | null) {
  if (!problem || !date) return "A day, a month and a year, please.";
  switch (problem) {
    case "out-of-range":
      return "My rings only turn from 1600 to 2399. Pick a year in between.";
    case "not-a-leap-year":
      return date.year % 100 === 0
        ? `${date.year} had no 29 February: a century year is a leap year only when it divides by 400.`
        : `${date.year} isn't a leap year, so its February stops at the 28th.`;
    case "no-such-day":
      return date.month >= 1 && date.month <= 12 ? `${MONTHS[date.month - 1]} has only ${daysInMonth(date.year, date.month)} days.` : "A day, a month and a year, please.";
  }
}

/** "was", "is" or "will be", against today's date. */
export function tense(date: CalendarDate, today: CalendarDate) {
  const order = Math.sign(date.year - today.year || date.month - today.month || date.day - today.day);
  return order < 0 ? "was" : order > 0 ? "will be" : "is";
}

/** Today's date, by the player's own clock. */
export function todaysDate(): CalendarDate {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}
