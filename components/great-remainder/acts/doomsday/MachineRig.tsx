import { isLeapYear, type CalendarDate, type DateWorking } from "@/lib/great-remainder/doomsday";
import { CalendarLeaf, CalendarMachine } from "../../art/CalendarMachine";
import type { Inks } from "../../art/inks";
import { sfx } from "../../sound";
import { proofTimes, yearClicks, type MachineMoment, type Pace } from "./rings";

/*
 * Doomsday on stage: the calendar machine standing centre stage, and the
 * leaf the magician holds up with the date asked. The machine's sounds are
 * scheduled here from the same timetable the rings move by, so every click
 * is heard as its ring clicks.
 */

export const MACHINE_AT = { x: 872, y: 662, scale: 0.72 };
export const MAGICIAN_AT = { x: 1222, y: 700, scale: 0.74 };

/** The machine, in whatever state the screen has it. */
export function DoomsdayMachine({ inks, moment, leap, time }: { inks: Inks; moment: MachineMoment; leap: boolean; time: number }) {
  return <CalendarMachine inks={inks} {...MACHINE_AT} {...moment} leap={leap} time={time} />;
}

/** The leaf for the magician's raised hand: held near its bottom corner so the year stays in view. */
export function HeldLeaf({ inks, date }: { inks: Inks; date: Partial<CalendarDate> | null }) {
  return (
    <g transform="scale(1.1) translate(-72 84)">
      <CalendarLeaf inks={inks} year={date?.year ?? null} month={date?.month ?? null} day={date?.day ?? null} />
    </g>
  );
}

export const leapFor = (date: CalendarDate | null) => (date ? isLeapYear(date.year) : false);

/**
 * The sounds of a proof at `pace`: the spin, each ratchet click, the heavier
 * click as each ring comes home, the cymbal. Only the part of the proof
 * between `from` and `to` seconds is played, starting now, for screens that
 * play one ring at a time.
 */
export function playProof(w: DateWorking, pace: Pace, from = 0, to = Infinity) {
  const when = proofTimes(w, pace);
  const at = (t: number, play: (delay: number) => void) => {
    if (t >= from && t <= to) play(t - from);
  };
  if (from <= pace.wait) sfx.whirr(pace.spin);
  at(when.century, (d) => sfx.ratchet(d, true));
  const clicks = (start: number, end: number, count: number) => {
    for (let k = 1; k <= count; k++) at(start + ((end - start) * k) / count, (d) => sfx.ratchet(d, k === count));
  };
  clicks(when.yearStart, when.year, yearClicks(w));
  clicks(when.dateStart, when.date, Math.abs(w.offset));
  at(when.date, (d) => sfx.cymbal(d));
}
