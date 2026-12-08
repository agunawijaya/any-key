"use client";

import { useRef, useState } from "react";
import { isThreeDigits, trickSteps, written } from "@/lib/great-remainder/always-1089";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { useAfter, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import ui from "../../ui/ui.module.css";
import { NumberAnswer } from "../../ui/NumberAnswer";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import { ENVELOPE_AT, HangingEnvelope, MAGICIAN_AT, OPENED_AFTER, OpeningAir, openingAt, openingTitle, SumsSlate } from "./EnvelopeRig";
import always from "./always.module.css";

/*
 * Act five, the Show. The envelope has hung over the stage, sealed, since
 * the curtain rose. The player picks a three-digit number and does the four
 * sums on the slate, one at a time, typing each answer; the magician keeps
 * their eyes shut. A wrong step is sent back to be checked, and the chalk can
 * do a step for them. When the total is in, the envelope tears itself open
 * and the prediction rises out of it in gold: 1089.
 *
 * Two honest moments: a number whose first and last digits match gives a
 * difference of 0, and the magician owns up that the trick needs another
 * number; a difference of 99 is written 099, and the zero must stay.
 */

type Phase = "invite" | "choose" | "reverse" | "subtract" | "nothing" | "flip" | "add" | "open" | "cheer";

/** The sums, in order, and how many slate lines each one fills in when it is done. */
const SUMS = ["reverse", "subtract", "flip", "add"] as const;
type Sum = (typeof SUMS)[number];
const LINES_AFTER: Record<Phase, number> = { invite: 0, choose: 0, reverse: 1, subtract: 2, nothing: 3, flip: 3, add: 4, open: 5, cheer: 5 };

const RIBBONS: Record<Phase, string> = {
  invite: "SEALED BEFORE THE SHOW",
  choose: "ANY THREE-DIGIT NUMBER",
  reverse: "REVERSE IT",
  subtract: "SUBTRACT",
  nothing: "NOTHING LEFT!",
  flip: "REVERSE AGAIN",
  add: "AND ADD",
  open: "THE ENVELOPE, PLEASE",
  cheer: "SEALED BEFORE YOU CHOSE",
};

export function Always1089Show({ ctx }: { ctx: ActContext }) {
  const [phase, setPhase] = useState<Phase>("invite");
  const [start, setStart] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const moment = useMoment(phase, ctx.running);
  const steps = start === null ? null : trickSteps(start, 3);
  const name = ctx.magician.label;

  const enter = (to: Phase) => {
    setPhase(to);
    setTyped("");
    setNote("");
    if (to === "open") {
      sfx.rip();
      sfx.flutter(1.8);
      sfx.whoosh(1.6);
      sfx.cymbal(2.3);
      ctx.showSeen();
      ctx.award("sealed-envelope");
      if (steps?.difference === 99) ctx.award("the-zero-you-kept");
      if (start !== null) ctx.share({ number: start });
    }
    if (to === "cheer") {
      sfx.chime();
      sfx.applause();
    }
    if (to === "nothing") sfx.boing();
  };

  /** What each sum should come to. */
  const expected = (sum: Sum) => (steps ? { reverse: steps.mirror, subtract: steps.difference, flip: steps.differenceMirror, add: steps.total }[sum] : 0);

  const choose = () => {
    const n = Number(typed);
    if (!isThreeDigits(n) || typed.length > 3) {
      setNote("Three digits, please, and not starting with 0: anything from 100 to 999.");
      sfx.boing();
      return;
    }
    setStart(n);
    sfx.chalk();
    enter("reverse");
  };

  const answer = (sum: Sum, value: number) => {
    if (value !== expected(sum)) {
      setNote(sum === "flip" && steps?.difference === 99 ? "Check that again. Keep the zero in front: 099 backwards." : "Check that again.");
      sfx.boing();
      return;
    }
    sfx.chalk();
    if (sum === "subtract" && value === 0) enter("nothing");
    else enter({ reverse: "subtract", subtract: "flip", flip: "add", add: "open" }[sum] as Phase);
  };

  const sum = (SUMS as readonly string[]).includes(phase) ? (phase as Sum) : null;
  const submit = () => {
    if (phase === "choose") choose();
    else if (sum && typed !== "") answer(sum, Number(typed));
  };

  useAfter(phase === "open" ? phase : null, OPENED_AFTER + 0.4, () => enter("cheer"));
  useAdvanceKey(phase === "invite" ? () => enter("choose") : phase === "open" ? () => enter("cheer") : null);

  const opening = openingAt(phase === "open" ? moment : phase === "cheer" ? 1000 : null);
  const opened = phase === "open" || phase === "cheer";
  const pose = { invite: POSES.welcome, choose: POSES.concentrate, reverse: POSES.concentrate, subtract: POSES.concentrate, nothing: POSES.welcome, flip: POSES.concentrate, add: POSES.concentrate, open: POSES.conjure, cheer: POSES.bow }[phase];

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={MAGICIAN_AT}
      focus={{ x: ENVELOPE_AT.x - 60, y: 520 }}
      spotRadius={540}
      daylight="right"
      running={ctx.running}
      label={
        opened
          ? "The envelope's top edge has torn away, its wax seal still whole, and a card rises out of it with 1089 written in gold."
          : `${name} with eyes shut beside a sealed red envelope hanging on two gold cords, and a chalk slate${steps ? ` with ${steps.start} written on it` : ""}.`
      }
      ribbon={RIBBONS[phase]}
      billing="Act five · Always 1089 · reverse, subtract, reverse, add"
      title={(inks, time) => openingTitle(inks, time, opening)}
      upstage={(inks, time) => <HangingEnvelope inks={inks} time={time} opening={opening} number="1089" />}
      props={(inks) => <SumsSlate inks={inks} start={start} lines={LINES_AFTER[phase]} />}
      air={(inks, time) => <OpeningAir inks={inks} time={time} opening={opening} />}
    />
  );

  return (
    <Scene theatre={theatre} label="The Show">
      {ctx.header}
      <p className={styles.kicker}>Act five · The Show</p>
      <h2 className={styles.heading}>Always 1089</h2>
      <Patter speaker={name}>{patter(phase, steps)}</Patter>

      {(phase === "choose" || sum) && (
        <form
          className={always.entry}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <p className={always.prompt}>{fieldLabel(phase, steps)}</p>
          <NumberAnswer
            ref={input}
            autoFocus
            value={typed}
            onChange={(value) => {
              setTyped(value);
              if (note) setNote("");
            }}
            onSubmit={submit}
            label={fieldLabel(phase, steps)}
            digits={4}
            keypad={ctx.settings.entry === "keypad"}
          />
          <p className={ui.note} role="status">
            {note}
          </p>
          <div className={styles.actions}>
            <button type="submit" className={styles.button} data-primary disabled={typed === ""}>
              {phase === "choose" ? "That's my number" : "Chalk it up"} <span className={styles.keyHint}>Enter</span>
            </button>
            {sum && (
              <button
                type="button"
                className={styles.button}
                onClick={() => {
                  answer(sum, expected(sum));
                  input.current?.focus();
                }}
              >
                Let the chalk do it
              </button>
            )}
          </div>
        </form>
      )}

      <div className={styles.actions}>
        {phase === "invite" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("choose")}>
            I&rsquo;m ready <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "nothing" && (
          <button type="button" className={styles.button} data-primary autoFocus onClick={() => enter("choose")}>
            Another number
          </button>
        )}
        {phase === "open" && (
          <button type="button" className={styles.button} onClick={() => enter("cheer")}>
            Skip the flourish <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "cheer" && (
          <>
            <button type="button" className={styles.button} data-primary autoFocus onClick={() => ctx.go("reveal")}>
              How did you do that?
            </button>
            <button type="button" className={styles.button} onClick={() => enter("choose")}>
              Another number
            </button>
          </>
        )}
      </div>
    </Scene>
  );
}

function fieldLabel(phase: Phase, steps: ReturnType<typeof trickSteps> | null) {
  if (phase === "choose" || !steps) return "Your three-digit number";
  switch (phase) {
    case "reverse":
      return `${steps.start} written backwards`;
    case "subtract":
      return `${written(steps.larger, 3)} take away ${written(steps.smaller, 3)}`;
    case "flip":
      return `${written(steps.difference, 3)} written backwards`;
    default:
      return `${written(steps.difference, 3)} add ${written(steps.differenceMirror, 3)}`;
  }
}

function patter(phase: Phase, steps: ReturnType<typeof trickSteps> | null) {
  switch (phase) {
    case "invite":
      return (
        <>
          <Line>Before you chose anything, before you even sat down, I wrote a number on a card, sealed it in this envelope and hung it up there, out of everyone&rsquo;s reach.</Line>
          <Line aside>It hasn&rsquo;t moved since. Keep an eye on it.</Line>
        </>
      );
    case "choose":
      return (
        <>
          <Line>Think of any three-digit number and write it on the slate. I&rsquo;ll keep my eyes shut the whole time.</Line>
          <Line aside>Any one at all: 100 to 999.</Line>
        </>
      );
    case "reverse":
      return <Line>Now write it backwards, last digit first.</Line>;
    case "subtract":
      return <Line>Take the smaller of those two numbers from the larger. I&rsquo;ve put the larger on top for you.</Line>;
    case "nothing":
      return (
        <>
          <Line>Zero! Your number begins and ends with the same digit, so backwards it&rsquo;s the very same number, and taking one from the other leaves nothing at all.</Line>
          <Line>That&rsquo;s my fault for not saying. The trick needs a number whose first and last digits differ. Would you choose another?</Line>
        </>
      );
    case "flip":
      return steps?.difference === 99 ? (
        <>
          <Line>Ninety-nine. On my slate every number keeps three digits, so it&rsquo;s written 099, with a zero in front. Keep that zero.</Line>
          <Line>Now write it backwards, zero and all.</Line>
        </>
      ) : (
        <Line>Now write that answer backwards too. Every number on my slate keeps three digits.</Line>
      );
    case "add":
      return <Line>Last one: add those two numbers together.</Line>;
    case "open":
      return <Line>{steps ? `${steps.total}. ` : ""}Now, the envelope&hellip;</Line>;
    case "cheer":
      return (
        <>
          <Line>One thousand and eighty-nine: written before you chose, sealed, and hanging up there all along.</Line>
          <Line aside>The seal is still whole. It tore along the top all by itself.</Line>
        </>
      );
  }
}
