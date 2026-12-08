"use client";

import { useMemo, useState } from "react";
import { dateWorking, isLeapYear, MONTHS, monthDoomsday, sayDate, WEEKDAYS, type CalendarDate } from "@/lib/great-remainder/doomsday";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter, Steps } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import { checkDraft, DateEntry, draftOf, type DraftDate } from "./DateParts";
import doom from "./doomsday.module.css";
import { DoomsdayMachine, HeldLeaf, MACHINE_AT, MAGICIAN_AT, playProof } from "./MachineRig";
import { proofAt, proofDone, proofTimes, STATELY, type MachineMoment } from "./rings";
import { workingLines } from "./words";

/*
 * Act six, the Reveal: the calendar machine taken one ring at a time. First
 * the easy dates that share a weekday every year; then the century's anchor,
 * the year's three counts, and the count from the month's easy date. The
 * player can then set any date of their own, and last come leap years and
 * the calendar itself: whose it is, and when people switched to it.
 */

const STEPS = ["doomsdays", "anchor", "year", "date", "try", "leap", "calendars"] as const;
type Step = (typeof STEPS)[number];
const FALLBACK: CalendarDate = { year: 1969, month: 7, day: 20 };

const ANCHORS = [
  { years: "1600s, 2000s", day: 2 },
  { years: "1700s, 2100s", day: 0 },
  { years: "1800s, 2200s", day: 5 },
  { years: "1900s, 2300s", day: 3 },
];

export function DoomsdayReveal({ ctx }: { ctx: ActContext }) {
  const [at, setAt] = useState(0);
  const step: Step = STEPS[at];
  const [date, setDate] = useState<CalendarDate>(ctx.shared.date ?? FALLBACK);
  const [draft, setDraft] = useState<DraftDate>(draftOf(ctx.shared.date ?? FALLBACK));
  const [note, setNote] = useState("");
  const [run, setRun] = useState(0);
  const moment = useMoment(`${step}-${run}`, ctx.running);
  const working = useMemo(() => dateWorking(date.year, date.month, date.day), [date]);
  const lines = workingLines(working);
  const last = at === STEPS.length - 1;
  const name = ctx.magician.label;

  const when = proofTimes(working, STATELY);
  /** The sounds of the one ring a middle step turns. */
  const playStep = (to: Step) => {
    if (to === "anchor") playProof(working, STATELY, 0, when.century + 0.01);
    if (to === "year") playProof(working, STATELY, when.century + 0.01, when.year + 0.01);
    if (to === "date") playProof(working, STATELY, when.year + 0.01);
  };

  const goTo = (to: number) => {
    setAt(to);
    sfx.page();
    playStep(STEPS[to]);
    if (to === STEPS.length - 1) ctx.revealSeen();
  };
  const forward = () => {
    if (last) {
      ctx.revealSeen();
      ctx.go("apprentice");
    } else goTo(at + 1);
  };
  useAdvanceKey(forward);

  const turn = () => {
    const checked = checkDraft(draft);
    if ("problem" in checked) {
      setNote(checked.problem);
      sfx.boing();
      return;
    }
    setNote("");
    setDate(checked.date);
    setRun((r) => r + 1);
    playProof(dateWorking(checked.date.year, checked.date.month, checked.date.day), STATELY);
  };

  // Each of the middle steps plays one ring's part of the proof; later steps show it finished.
  const machine: MachineMoment = (() => {
    switch (step) {
      case "doomsdays":
        return { ...proofAt(working, 0, STATELY), chase: false, litMonth: "all" };
      case "anchor":
        return proofAt(working, Math.min(moment, when.century + 0.01), STATELY);
      case "year":
        return proofAt(working, Math.min(when.century + 0.01 + moment, when.year + 0.01), STATELY);
      case "date":
        return proofAt(working, when.year + 0.01 + moment, STATELY);
      case "try":
        return run > 0 ? proofAt(working, moment, STATELY) : proofDone(working);
      default:
        return proofDone(working);
    }
  })();

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={step === "calendars" ? POSES.bow : POSES.showDate}
      at={MAGICIAN_AT}
      focus={{ x: MACHINE_AT.x + 60, y: 600 }}
      spotRadius={540}
      running={ctx.running}
      label={machineLabel(step, working.month, lines)}
      ribbon={RIBBONS[step]}
      billing="Act six · Doomsday · John Conway's calendar in your head"
      upstage={(inks, time) => <DoomsdayMachine inks={inks} leap={isLeapYear(date.year)} time={time} moment={machine} />}
      raisedLeft={(inks) => <HeldLeaf inks={inks} date={date} />}
    />
  );

  return (
    <Scene theatre={theatre} label="The Reveal">
      {ctx.header}
      <p className={styles.kicker}>Act six · The Reveal</p>
      <h2 className={styles.heading}>The calendar machine</h2>
      <Steps count={STEPS.length} at={at} label="The Reveal" />
      <Patter speaker={name}>{patter(step, date, lines)}</Patter>

      {step === "doomsdays" && (
        <ul className={doom.chips} aria-label="The easy dates">
          {MONTHS.map((month, i) => (
            <li key={month}>
              {i + 1}/{monthDoomsday(2023, i + 1)}
              <small>{month.slice(0, 3)}</small>
            </li>
          ))}
        </ul>
      )}
      {step === "anchor" && (
        <ul className={doom.chips} aria-label="The anchor days">
          {ANCHORS.map((a) => (
            <li key={a.years}>
              {WEEKDAYS[a.day]}
              <small>{a.years}</small>
            </li>
          ))}
        </ul>
      )}
      {(step === "year" || step === "date" || step === "try") && (
        <ol className={doom.working} aria-label={`The working for ${sayDate(date)}`}>
          <li>{lines.anchor}</li>
          <li>{lines.year}</li>
          {step !== "year" && <li>{lines.date}</li>}
        </ol>
      )}
      {step === "try" && <DateEntry draft={draft} onChange={setDraft} onSubmit={turn} submitLabel="Turn the rings" note={note} legend="Any date from 1600 to 2399" />}

      <div className={styles.actions}>
        {(step === "anchor" || step === "year" || step === "date") && (
          <button
            type="button"
            className={styles.button}
            onClick={() => {
              setRun((r) => r + 1);
              playStep(step);
            }}
          >
            Turn it again
          </button>
        )}
        <button type="button" className={styles.button} onClick={() => goTo(at - 1)} disabled={at === 0}>
          Back
        </button>
        <button type="button" className={styles.button} data-primary onClick={forward}>
          {last ? "Become my apprentice" : "Next"} <span className={styles.keyHint}>Space</span>
        </button>
      </div>
    </Scene>
  );
}

const RIBBONS: Record<Step, string> = {
  doomsdays: "4/4 · 6/6 · 8/8 · 10/10 · 12/12",
  anchor: "EVERY CENTURY HAS AN ANCHOR",
  year: "DOZENS · LEFTOVERS · FOURS",
  date: "COUNT FROM THE EASY DATE",
  try: "ANY DATE YOU LIKE",
  leap: "EVERY FOURTH YEAR, MOSTLY",
  calendars: "SINCE 1582, MORE OR LESS",
};

function machineLabel(step: Step, month: number, lines: ReturnType<typeof workingLines>) {
  if (step === "doomsdays") return "The calendar machine's hub: twelve months round the rim, and each month's easy date on the track inside, all lit.";
  if (step === "anchor") return `The century ring spins onto its anchor day. ${lines.anchor}`;
  if (step === "year") return `The year ring clicks on from the anchor. ${lines.year}`;
  return `The date ring clicks on from ${MONTHS[month - 1]}'s easy date. ${lines.date}`;
}

function patter(step: Step, date: CalendarDate, lines: ReturnType<typeof workingLines>) {
  switch (step) {
    case "doomsdays":
      return (
        <>
          <Line>Here&rsquo;s the secret. In any year, these dates all fall on the same day of the week: 4/4, 6/6, 8/8, 10/10 and 12/12; 5/9 and 9/5; 7/11 and 11/7; 3/14; and the last day of February.</Line>
          <Line aside>John Conway, who worked this out, called that day the year&rsquo;s doomsday. To remember the odd ones: &ldquo;I work 9 to 5 at the 7-Eleven.&rdquo; January&rsquo;s is the 3rd, or the 4th in a leap year.</Line>
        </>
      );
    case "anchor":
      return (
        <>
          <Line>Each century starts from an anchor day: Tuesday for the 1600s and 2000s, Sunday for the 1700s and 2100s, Friday for the 1800s and 2200s, Wednesday for the 1900s and 2300s.</Line>
          <Line aside>Then it all repeats, because 400 years of this calendar are exactly 146,097 days: 20,871 weeks, not a day over. {lines.anchor}</Line>
        </>
      );
    case "year":
      return (
        <>
          <Line>Now the last two digits of the year. Count the dozens in it, what&rsquo;s left over, and how many fours fit into what&rsquo;s left. Add all three to the anchor.</Line>
          <Line aside>Each year moves the doomsday on one day, and each leap year one more. The dozens trick is a shortcut: twelve years move it on exactly a week and a day.</Line>
        </>
      );
    case "date":
      return (
        <>
          <Line>Last, the date itself. Find its month&rsquo;s easy date, which falls on the doomsday, and count on (or back) to the day you want. Whole weeks don&rsquo;t matter; only what&rsquo;s left over does.</Line>
          <Line aside>{lines.date}</Line>
        </>
      );
    case "try":
      return <Line>Your turn at the handle. Set any date and watch the rings work it out, one click per day.</Line>;
    case "leap":
      return (
        <>
          <Line>Leap years: every year that divides by 4, except whole centuries, except centuries that divide by 400. So 2000 and 1600 had a 29 February, and 1700, 1800, 1900 and 2100 don&rsquo;t.</Line>
          <Line aside>That&rsquo;s why January&rsquo;s and February&rsquo;s easy dates move on a day in a leap year: the extra day comes before March.</Line>
        </>
      );
    case "calendars":
      return (
        <>
          <Line>
            My machine runs on the Gregorian calendar, which Pope Gregory XIII introduced in 1582: in Spain, Portugal, much of Italy and Poland, Thursday 4 October was followed by Friday 15 October. Other countries switched later. Britain and its colonies waited until 1752, when Wednesday 2 September was followed by Thursday 14 September; Russia switched in 1918, Greece in 1923.
          </Line>
          <Line aside>
            The days of the week ran on unbroken; only the dates jumped. So for a date written down in Britain before 1752, the weekday people knew may differ from the one my rings give. John Conway devised the method in 1973, after a perpetual calendar of Lewis Carroll&rsquo;s.
          </Line>
        </>
      );
  }
}
