"use client";

import { useMemo, useState } from "react";
import { dateWorking, sayDate, WEEKDAYS, type CalendarDate } from "@/lib/great-remainder/doomsday";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { useAfter, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import { checkDraft, dateOf, DateEntry, EMPTY_DRAFT, type DraftDate } from "./DateParts";
import { DoomsdayMachine, HeldLeaf, leapFor, MACHINE_AT, MAGICIAN_AT, playProof } from "./MachineRig";
import { BRISK, proofAt, proofDone, proofTimes } from "./rings";
import { tense, todaysDate } from "./words";

/*
 * Act six, the Show. The player names any date from 1600 to 2399; the
 * magician names its weekday at once, and the marquee lights with it. Then,
 * for anyone who doubts it, the calendar machine proves it: the century ring
 * spins onto its anchor, the year ring ratchets on, the date ring clicks
 * into the answer.
 */

type Phase = "invite" | "date" | "answer" | "ask" | "cheer" | "check";

export function DoomsdayShow({ ctx }: { ctx: ActContext }) {
  const [phase, setPhase] = useState<Phase>("invite");
  const [draft, setDraft] = useState<DraftDate>(EMPTY_DRAFT);
  const [note, setNote] = useState("");
  const [date, setDate] = useState<CalendarDate | null>(null);
  const moment = useMoment(phase, ctx.running);
  const working = useMemo(() => (date ? dateWorking(date.year, date.month, date.day) : null), [date]);
  const name = ctx.magician.label;

  const enter = (to: Phase) => {
    setPhase(to);
    if (to === "cheer") sfx.applause();
    if (to === "date") setNote("");
  };

  const answerAtOnce = () => {
    const checked = checkDraft(draft);
    if ("problem" in checked) {
      setNote(checked.problem);
      sfx.boing();
      return;
    }
    const w = dateWorking(checked.date.year, checked.date.month, checked.date.day);
    setDate(checked.date);
    setNote("");
    setPhase("answer");
    sfx.chime();
    playProof(w, BRISK);
    ctx.showSeen();
    ctx.share({ date: checked.date });
  };

  const proofLength = working ? proofTimes(working, BRISK).date : 0;
  useAfter(phase === "answer" ? phase : null, proofLength + 0.8, () => enter("ask"));
  useAdvanceKey(phase === "invite" ? () => enter("date") : phase === "answer" ? () => enter("ask") : null);

  const shownDate = date ?? dateOf(draft);
  const machine = !working || phase === "date" || phase === "invite" ? null : phase === "answer" ? proofAt(working, moment, BRISK) : proofDone(working);
  // The magician has the answer at once: the marquee lights before the rings have proved it.
  const marquee = working && machine ? { ...machine, answer: working.weekday } : null;
  const said = date && working ? `${sayDate(date)} ${tense(date, todaysDate())} a ${WEEKDAYS[working.weekday]}` : "";
  const pose = { invite: POSES.welcome, date: POSES.showDate, answer: POSES.showDate, ask: POSES.showDate, cheer: POSES.bow, check: POSES.welcome }[phase];

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={MAGICIAN_AT}
      focus={{ x: MACHINE_AT.x + 60, y: 600 }}
      spotRadius={540}
      running={ctx.running}
      label={working ? `The calendar machine's rings read ${WEEKDAYS[working.anchor]}, ${WEEKDAYS[working.doomsday]} and ${WEEKDAYS[working.weekday]}, and its marquee says ${WEEKDAYS[working.weekday]}.` : `${name} beside a brass calendar machine with three rings of weekdays.`}
      ribbon={said && phase !== "check" ? said.toUpperCase() : phase === "check" ? "CHECK A CALENDAR" : "NAME A DATE · ANY DATE"}
      billing="Act six · Doomsday · any date, its weekday, at once"
      upstage={(inks, time) => (
        <DoomsdayMachine inks={inks} leap={leapFor(date)} time={time} moment={marquee ?? { shows: { century: 1.4, year: 3.6, date: 5.3 }, month: 0, chase: phase === "date" }} />
      )}
      raisedLeft={phase === "invite" ? undefined : (inks) => <HeldLeaf inks={inks} date={shownDate} />}
    />
  );

  return (
    <Scene theatre={theatre} label="The Show">
      {ctx.header}
      <p className={styles.kicker}>Act six · The Show</p>
      <h2 className={styles.heading}>Doomsday</h2>
      <Patter speaker={name}>{patter(phase, said, working?.weekday ?? null)}</Patter>

      {phase === "date" && (
        <DateEntry
          draft={draft}
          onChange={(d) => {
            setDraft(d);
            if (note) setNote("");
          }}
          onSubmit={answerAtOnce}
          submitLabel="Which day was it?"
          note={note}
        />
      )}

      <div className={styles.actions}>
        {phase === "invite" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("date")}>
            I&rsquo;ve got a date <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "answer" && (
          <button type="button" className={styles.button} onClick={() => enter("ask")}>
            Skip the proof <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "ask" && (
          <>
            <button type="button" className={styles.button} data-primary autoFocus onClick={() => enter("cheer")}>
              Yes, that&rsquo;s right!
            </button>
            <button type="button" className={styles.button} onClick={() => enter("check")}>
              I&rsquo;ll check a calendar
            </button>
          </>
        )}
        {phase === "check" && (
          <button type="button" className={styles.button} data-primary autoFocus onClick={() => enter("cheer")}>
            You were right
          </button>
        )}
        {(phase === "cheer" || phase === "check") && (
          <>
            {phase === "cheer" && (
              <button type="button" className={styles.button} data-primary autoFocus onClick={() => ctx.go("reveal")}>
                How do you do it?
              </button>
            )}
            <button
              type="button"
              className={styles.button}
              onClick={() => {
                setDraft(EMPTY_DRAFT);
                setDate(null);
                enter("date");
              }}
            >
              Another date
            </button>
          </>
        )}
      </div>
    </Scene>
  );
}

function patter(phase: Phase, said: string, weekday: number | null) {
  switch (phase) {
    case "invite":
      return (
        <>
          <Line>Name any date at all, from 1600 to 2399: a birthday, a famous day, a day that hasn&rsquo;t happened yet. I&rsquo;ll tell you its day of the week before you can blink.</Line>
          <Line aside>No calendar up my sleeve. Just this machine, and a little arithmetic.</Line>
        </>
      );
    case "date":
      return <Line>Your date, please. Day, month, year.</Line>;
    case "answer":
      return (
        <>
          <Line>{weekday !== null ? `A ${WEEKDAYS[weekday]}!` : ""}</Line>
          <Line aside>Don&rsquo;t take my word for it. Watch the rings.</Line>
        </>
      );
    case "ask":
      return <Line>{said}. Am I right?</Line>;
    case "cheer":
      return (
        <>
          <Line>Any date, any century, in the time it takes to say it. Thank you!</Line>
          <Line aside>Want to know how? It&rsquo;s a mathematician&rsquo;s trick, and you can learn it.</Line>
        </>
      );
    case "check":
      return (
        <>
          <Line>Please do. I&rsquo;ll wait. My rings have never slipped yet.</Line>
          <Line aside>Any calendar will do, or the one on your phone. It counts days the way my machine does.</Line>
        </>
      );
  }
}
