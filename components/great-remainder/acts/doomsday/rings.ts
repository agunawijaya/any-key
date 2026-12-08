import type { DateWorking } from "@/lib/great-remainder/doomsday";
import type { CalendarMachineProps, RingName } from "../../art/CalendarMachine";

/*
 * How the calendar machine's rings move when it proves a date: the century
 * ring spins down onto its anchor; the year ring lines up with it and
 * ratchets forward one click per day it adds (the dozens, what's left, the
 * fours); the date ring lines up with the year's doomsday and ratchets on
 * from the month's easy date to the day asked, backwards if the day comes
 * first. The Show, the Reveal and the hero frames all play this one script
 * at their own pace.
 */

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => t * t * (3 - 2 * t);

export type RingMotion = { at: number; speed: number };

/** A ring spinning down from `from` onto `to` plus some whole turns, slowing as it comes in. */
export function spinDown(time: number, start: number, end: number, from: number, to: number, turns: number): RingMotion {
  const target = to + turns * 7;
  const t = clamp01((time - start) / (end - start));
  const eased = 1 - (1 - t) ** 3;
  return { at: from + (target - from) * eased, speed: t > 0 && t < 1 ? (3 * (1 - t) ** 2 * (target - from)) / (end - start) : 0 };
}

/** A ring ratcheting `clicks` days on from `from` (back, if negative), one click every `perClick` seconds. */
export function ratchet(time: number, start: number, from: number, clicks: number, perClick: number): RingMotion {
  const steps = Math.abs(clicks);
  const way = Math.sign(clicks);
  const done = (time - start) / perClick;
  if (done <= 0 || steps === 0) return { at: done <= 0 ? from : from + clicks, speed: 0 };
  if (done >= steps) return { at: from + clicks, speed: 0 };
  const whole = Math.floor(done);
  const part = smooth(clamp01((done - whole) / 0.45));
  return { at: from + way * (whole + part), speed: way / perClick };
}

export type Pace = {
  /** Before anything moves. */
  wait: number;
  /** The century ring's spin. */
  spin: number;
  /** A ring lining up with the one inside it. */
  align: number;
  /** One click of a ratchet, at most; long runs click faster. */
  click: number;
  /** The longest a ratchet run may take. */
  run: number;
};

/** The Show's pace: the magician has the answer at once, and the rings only confirm it. */
export const BRISK: Pace = { wait: 0.1, spin: 0.7, align: 0.2, click: 0.06, run: 0.9 };
/** The hero frames' pace, slow enough to watch every click. */
export const STATELY: Pace = { wait: 0.4, spin: 1.4, align: 0.4, click: 0.12, run: 2.4 };

const perClick = (pace: Pace, clicks: number) => Math.min(pace.click, pace.run / Math.max(1, Math.abs(clicks)));

/** The clicks each ring makes for a date: the year's three counts, then the days from the month's easy date. */
export const yearClicks = (w: DateWorking) => w.dozens + w.leftover + w.leaps;

/** When each ring clicks home, in seconds from the start of the proof. */
export function proofTimes(w: DateWorking, pace: Pace) {
  const century = pace.wait + pace.spin;
  const yearStart = century + pace.align;
  const year = yearStart + yearClicks(w) * perClick(pace, yearClicks(w));
  const dateStart = year + pace.align;
  const date = dateStart + Math.abs(w.offset) * perClick(pace, w.offset);
  return { century, yearStart, year, dateStart, date };
}

export type MachineMoment = Pick<CalendarMachineProps, "shows" | "speed" | "click" | "lit" | "month" | "litMonth" | "burst" | "answer" | "chase">;

/** Every part of the machine at `time` seconds into proving a date. */
export function proofAt(w: DateWorking, time: number, pace: Pace): MachineMoment {
  const when = proofTimes(w, pace);
  // The rings start a little apart, as a machine left alone would be.
  const idle = { century: w.anchor + 3.4, year: w.anchor + 2.6, date: w.doomsday + 4.3 };
  const century = spinDown(time, pace.wait, when.century, idle.century, w.anchor, 2);
  const year = time < when.yearStart ? spinDown(time, when.century, when.yearStart, idle.year, w.anchor, 0) : ratchet(time, when.yearStart, w.anchor, yearClicks(w), perClick(pace, yearClicks(w)));
  const date = time < when.dateStart ? spinDown(time, when.year, when.dateStart, idle.date, w.doomsday, 0) : ratchet(time, when.dateStart, w.doomsday, w.offset, perClick(pace, w.offset));
  const clicked = (at: number) => (time >= at ? clamp01((time - at) / 0.5) : 0);
  const answered = time >= when.date;
  const motion: Record<RingName, RingMotion> = { century, year, date };
  return {
    shows: { century: motion.century.at, year: motion.year.at, date: motion.date.at },
    // Ratchets jump click by click; only a free spin is fast enough to blur.
    speed: { century: century.speed, year: year.speed * 0.4, date: date.speed * 0.4 },
    click: { century: clicked(when.century), year: clicked(when.year), date: clicked(when.date) },
    lit: { century: time >= when.century, year: time >= when.year, date: answered },
    month: smooth(clamp01((time - pace.wait) / Math.max(0.3, pace.spin * 0.7))) * w.month,
    litMonth: time >= when.century ? w.month : null,
    burst: answered ? smooth(clamp01((time - when.date) / 0.7)) * (1 - smooth(clamp01((time - when.date - 3) / 1.2))) : 0,
    answer: answered ? w.weekday : null,
    chase: time > pace.wait && !answered,
  };
}

/** The machine at rest with every ring home on its day: how reduced motion and a finished proof look. */
export const proofDone = (w: DateWorking): MachineMoment => proofAt(w, 1e6, BRISK);
