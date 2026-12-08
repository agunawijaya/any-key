"use client";

import { useMemo, useState } from "react";
import { dateWorking, doomsdayEngine, isLeapYear, sayDate, WEEKDAYS, type CalendarDate, type DoomsdayGiven } from "@/lib/great-remainder/doomsday";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { CardIcon } from "../../icons";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import reveal from "../boomerang/reveal.module.css";
import { LessonList } from "../LessonList";
import type { ActContext } from "../types";
import { useApprentice } from "../useApprentice";
import { checkDraft, DateEntry, EMPTY_DRAFT, WeekdayAnswer, type DraftDate } from "./DateParts";
import doom from "./doomsday.module.css";
import { DoomsdayMachine, HeldLeaf, MACHINE_AT, MAGICIAN_AT, playProof } from "./MachineRig";
import { BRISK, proofAt, proofTimes, type MachineMoment } from "./rings";
import { workingLines } from "./words";

/*
 * Act six, the Apprentice track. Lessons go from a year whose doomsday is
 * given away, to finding a year's doomsday, to whole dates in two centuries
 * and then in all eight. The apprentice answers with the seven weekday
 * buttons (or keys 0 to 6, Conway's own numbering). The hint sets the
 * machine's inner rings: the anchor, and for a full date the year's
 * doomsday too.
 *
 * Off the lesson list, "A date of your own": the player types a date that
 * matters to them and works out its weekday. Getting it right earns Born on
 * a …; the date itself is never saved, shared or sent anywhere.
 */

export function DoomsdayApprentice({ ctx }: { ctx: ActContext }) {
  const track = useApprentice(doomsdayEngine, ctx);
  const [own, setOwn] = useState(false);
  const a = track.attempt;
  const verdict = a?.verdict;
  const moment = useMoment(verdict ? `answered-${a?.given.year}-${a?.given.month}-${a?.given.day}` : "asking", ctx.running);
  const given: DoomsdayGiven | undefined = a?.given;
  const working = useMemo(() => (given ? dateWorking(given.year, given.month, given.day) : null), [given]);
  const name = ctx.magician.label;

  const pick = (weekday: number) => {
    if (!a || a.verdict || !working) return;
    track.submit(weekday);
    playProof(working, BRISK);
  };
  const next = () => {
    if (a?.milestone === "lesson") track.leave();
    else track.next();
  };
  useAdvanceKey(a?.verdict ? next : null);

  if (own) return <DateOfYourOwn ctx={ctx} onLeave={() => setOwn(false)} />;

  const machine: MachineMoment = !working
    ? { shows: { century: 1.4, year: 3.6, date: 5.3 }, month: 0 }
    : verdict
      ? given!.ask === "doomsday"
        ? proofAt(working, Math.min(moment, proofTimes(working, BRISK).year + 0.01), BRISK)
        : proofAt(working, moment, BRISK)
      : hintedRings(working, given!, track.hintVisible);

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={!a ? POSES.welcome : verdict ? (verdict.correct ? POSES.bow : POSES.accuse) : POSES.showDate}
      at={MAGICIAN_AT}
      focus={{ x: MACHINE_AT.x + 60, y: 600 }}
      spotRadius={540}
      running={ctx.running}
      label={given ? `The magician holds up ${sayDate(given)}; the calendar machine waits beside.` : `${name} beside the calendar machine.`}
      ribbon={!a ? "THE APPRENTICE" : a.stage.kind === "performance" ? "TONIGHT: THE APPRENTICE!" : "LESSON TIME"}
      billing="Act six · Doomsday · now you name the day"
      upstage={(inks, time) => <DoomsdayMachine inks={inks} leap={given ? isLeapYear(given.year) : false} time={time} moment={machine} />}
      raisedLeft={given ? (inks) => <HeldLeaf inks={inks} date={given} /> : undefined}
    />
  );

  if (!a) {
    return (
      <Scene theatre={theatre} label="The Apprentice">
        {ctx.header}
        <p className={styles.kicker}>Act six · The Apprentice</p>
        <h2 className={styles.heading}>Your turn</h2>
        <Patter speaker={name}>
          <Line>Now you name the days. We&rsquo;ll start with years whose doomsday I&rsquo;ll tell you, and work up to any date in eight centuries.</Line>
          <Line aside>Answer with the day buttons, or the keys 0 to 6: Sunday is 0, Monday 1, up to Saturday 6. Conway counted the same way.</Line>
        </Patter>
        <LessonList lessons={doomsdayEngine.lessons} progress={ctx.progress} mastery={doomsdayEngine.masteryPerformances} hints={track.hints} onStart={track.start} />
        <button type="button" className={reveal.lesson} onClick={() => setOwn(true)}>
          <span className={reveal.lessonMark} aria-hidden>
            <CardIcon size={16} />
          </span>
          <span>
            <span className={reveal.lessonTitle}>A date of your own</span>
            <span className={reveal.lessonText}>A birthday, perhaps. Work out its day; nothing is saved.</span>
          </span>
          <span className={reveal.lessonMeta}>Any time</span>
        </button>
      </Scene>
    );
  }

  const lesson = a.stage.kind === "lesson" ? doomsdayEngine.lessons.find((l) => l.id === (a.stage as { lesson: string }).lesson) : undefined;
  const g = given!;
  const w = working!;
  const lines = workingLines(w);

  return (
    <Scene theatre={theatre} label="The Apprentice">
      {ctx.header}
      <p className={styles.kicker}>{lesson ? `Lesson · ${lesson.title}` : "Performance"}</p>
      <h2 className={styles.heading}>{lesson ? `${a.streak} of ${lesson.needed} in a row` : "Name the day"}</h2>

      <AskedDate given={g} />

      <WeekdayAnswer onPick={pick} disabled={!!verdict} picked={verdict ? (verdict.reply as number) : null} right={verdict && !verdict.correct ? a.answer : null} />

      {verdict && (
        <p className={reveal.verdict} data-good={verdict.correct ? "" : undefined} data-bad={verdict.correct ? undefined : ""} role="status">
          {verdict.correct
            ? a.milestone === "mastered"
              ? "Mastered! Any date, any century."
              : a.milestone === "lesson"
                ? "Lesson passed!"
                : `Right! A ${WEEKDAYS[a.answer]}.`
            : verdict.near
              ? `One day out: it's a ${WEEKDAYS[a.answer]}.`
              : `Not quite: it's a ${WEEKDAYS[a.answer]}.`}
        </p>
      )}
      {(verdict || track.hintVisible) && (
        <ol className={doom.working} aria-label="The working">
          <li>{lines.anchor}</li>
          {(verdict || g.ask === "weekday") && <li>{lines.year}</li>}
          {verdict && g.ask === "weekday" && <li>{lines.date}</li>}
        </ol>
      )}

      <div className={styles.actions}>
        {!verdict ? (
          track.hints === "on-request" &&
          !a.hinted && (
            <button type="button" className={styles.button} onClick={track.hint}>
              Set the inner rings
            </button>
          )
        ) : (
          <button type="button" className={styles.button} data-primary onClick={next} autoFocus>
            {a.milestone === "lesson" ? "Back to the lessons" : "Next"} <span className={styles.keyHint}>Space</span>
          </button>
        )}
        <button type="button" className={styles.link} onClick={track.leave}>
          All lessons
        </button>
      </div>
    </Scene>
  );
}

/** The machine before the answer: idle, or with the inner rings set for a hint or a doomsday given away. */
function hintedRings(w: ReturnType<typeof dateWorking>, given: DoomsdayGiven, hint: boolean): MachineMoment {
  const when = proofTimes(w, BRISK);
  if (given.told || (hint && given.ask === "weekday")) return { ...proofAt(w, when.year + 0.01, BRISK), chase: false };
  if (hint) return { ...proofAt(w, when.century + 0.01, BRISK), chase: false };
  return { ...proofAt(w, 0, BRISK), chase: false };
}

/** The date asked, and what the apprentice must say about it. */
export function AskedDate({ given }: { given: DoomsdayGiven }) {
  const w = dateWorking(given.year, given.month, given.day);
  return (
    <p className={doom.asked} aria-label={given.ask === "doomsday" ? `The year asked: ${given.year}` : `The date asked: ${sayDate(given)}`}>
      {given.ask === "doomsday" ? `What is the doomsday of` : "What day of the week is"}
      <strong>{given.ask === "doomsday" ? given.year : sayDate(given)}</strong>
      {given.told ? `${given.year}'s doomsday is a ${WEEKDAYS[w.doomsday]}.` : given.ask === "doomsday" ? "The day all the easy dates share that year." : null}
    </p>
  );
}

/* ---------- A date of your own ---------- */

function DateOfYourOwn({ ctx, onLeave }: { ctx: ActContext; onLeave: () => void }) {
  const [draft, setDraft] = useState<DraftDate>(EMPTY_DRAFT);
  const [note, setNote] = useState("");
  const [date, setDate] = useState<CalendarDate | null>(null);
  const [reply, setReply] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const moment = useMoment(reply === null ? "asking" : `answered-${reply}`, ctx.running);
  const working = useMemo(() => (date ? dateWorking(date.year, date.month, date.day) : null), [date]);
  const right = working !== null && reply === working.weekday;
  const name = ctx.magician.label;

  const choose = () => {
    const checked = checkDraft(draft);
    if ("problem" in checked) {
      setNote(checked.problem);
      sfx.boing();
      return;
    }
    setNote("");
    setDate(checked.date);
    setReply(null);
    setHint(false);
  };

  const pick = (weekday: number) => {
    if (!working || reply !== null) return;
    setReply(weekday);
    playProof(working, BRISK);
    if (weekday === working.weekday) {
      sfx.chime();
      sfx.applause();
      ctx.award("born-on-a");
    } else sfx.gasp();
  };

  const machine: MachineMoment = !working
    ? { shows: { century: 1.4, year: 3.6, date: 5.3 }, month: 0 }
    : reply !== null
      ? proofAt(working, moment, BRISK)
      : hint
        ? { ...proofAt(working, proofTimes(working, BRISK).year + 0.01, BRISK), chase: false }
        : { ...proofAt(working, 0, BRISK), chase: false };

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={reply === null ? POSES.showDate : right ? POSES.bow : POSES.welcome}
      at={MAGICIAN_AT}
      focus={{ x: MACHINE_AT.x + 60, y: 600 }}
      spotRadius={540}
      running={ctx.running}
      label={date ? `The magician holds up ${sayDate(date)} beside the calendar machine.` : `${name} beside the calendar machine, with a blank leaf.`}
      ribbon={right && working ? `BORN ON A ${WEEKDAYS[working.weekday].toUpperCase()}` : "A DATE OF YOUR OWN"}
      billing="Act six · Doomsday · a date that matters to you"
      upstage={(inks, time) => <DoomsdayMachine inks={inks} leap={date ? isLeapYear(date.year) : false} time={time} moment={machine} />}
      raisedLeft={(inks) => <HeldLeaf inks={inks} date={date} />}
    />
  );

  return (
    <Scene theatre={theatre} label="A date of your own">
      {ctx.header}
      <p className={styles.kicker}>Act six · The Apprentice</p>
      <h2 className={styles.heading}>A date of your own</h2>
      <Patter speaker={name}>
        {!date ? (
          <>
            <Line>A birthday, an anniversary, the day something wonderful happened: any date from 1600 to 2399. Work out its day yourself, and I&rsquo;ll only check.</Line>
            <Line aside>This one stays between us. The date isn&rsquo;t saved, shared or sent anywhere; it&rsquo;s gone when you leave this page.</Line>
          </>
        ) : reply === null ? (
          <Line>{sayDate(date)}. Anchor, year, then the date. Which day of the week?</Line>
        ) : right ? (
          <Line>A {WEEKDAYS[working!.weekday]}, and you worked it out yourself. That&rsquo;s a date you&rsquo;ll never have to look up again.</Line>
        ) : (
          <Line>Not quite: it was a {WEEKDAYS[working!.weekday]}. Here&rsquo;s the working; try another date, or this one again.</Line>
        )}
      </Patter>

      {!date && <DateEntry draft={draft} onChange={setDraft} onSubmit={choose} submitLabel="That's my date" note={note} today={false} />}

      {date && working && (
        <>
          <WeekdayAnswer onPick={pick} disabled={reply !== null} picked={reply} right={reply !== null && !right ? working.weekday : null} />
          {(hint || reply !== null) && (
            <ol className={doom.working} aria-label="The working">
              <li>{workingLines(working).anchor}</li>
              <li>{workingLines(working).year}</li>
              {reply !== null && <li>{workingLines(working).date}</li>}
            </ol>
          )}
        </>
      )}

      <div className={styles.actions}>
        {date && reply === null && !hint && ctx.settings.hints !== "off" && (
          <button type="button" className={styles.button} onClick={() => setHint(true)}>
            Set the inner rings
          </button>
        )}
        {date && reply !== null && !right && (
          <button type="button" className={styles.button} data-primary autoFocus onClick={() => setReply(null)}>
            Try it again
          </button>
        )}
        {date && (
          <button
            type="button"
            className={styles.button}
            data-primary={right ? "" : undefined}
            autoFocus={right}
            onClick={() => {
              setDate(null);
              setDraft(EMPTY_DRAFT);
              setReply(null);
            }}
          >
            Another date
          </button>
        )}
        <button type="button" className={styles.link} onClick={onLeave}>
          All lessons
        </button>
      </div>
    </Scene>
  );
}
