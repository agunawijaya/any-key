"use client";

import { useState } from "react";
import { digitsOf, endGap, isThreeDigits, trickSteps, written } from "@/lib/great-remainder/always-1089";
import { Blackboard } from "../../art/Blackboard";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { clamp01, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import ui from "../../ui/ui.module.css";
import { Line, Patter, Steps } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import always from "./always.module.css";
import { AdditionBoard, BOARD_AT, FourBoard, MatchBoard, NineBoard, SubtractionBoard, ZeroBoard } from "./boards";

/*
 * Act five, the Reveal, all in chalk. The subtraction column by column (the
 * tens cancel, so only the end digits matter, and the difference is their
 * gap times 99); the nine differences there can ever be, each with 9 in the
 * middle and outer digits adding to 9; the addition, where those facts make
 * 9, 18 and 10 in the columns whatever number you began with; then the 099
 * trap, the numbers whose ends match, and a glimpse of four digits.
 */

const STEPS = ["columns", "nine", "add", "zero", "match", "four"] as const;
type Step = (typeof STEPS)[number];
const MAGICIAN = { x: 1392, y: 690, scale: 0.7 };
const DEFAULT_START = 742;

export function Always1089Reveal({ ctx }: { ctx: ActContext }) {
  const shared = ctx.shared.number;
  const [start, setStart] = useState(shared !== undefined && isThreeDigits(shared) && endGap(shared) > 0 ? shared : DEFAULT_START);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [at, setAt] = useState(0);
  const step: Step = STEPS[at];
  const moment = useMoment(`${step}-${start}`, ctx.running);
  const last = at === STEPS.length - 1;
  const name = ctx.magician.label;

  const goTo = (to: number) => {
    setAt(to);
    sfx.chalk();
    if (to === STEPS.length - 1) ctx.revealSeen();
  };
  const forward = () => {
    if (last) {
      ctx.revealSeen();
      ctx.go("apprentice");
    } else goTo(at + 1);
  };
  useAdvanceKey(forward);

  const tryAnother = () => {
    const n = Number(typed);
    if (!isThreeDigits(n)) return setNote("Any number from 100 to 999.");
    if (endGap(n) === 0) return setNote("Its first and last digits match, so it would leave nothing. The fifth step is about those.");
    setNote("");
    setStart(n);
    sfx.chalk();
  };

  const draw = clamp01(moment / 1.2);
  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={step === "four" ? POSES.bow : POSES.present}
      at={MAGICIAN}
      focus={{ x: BOARD_AT.x, y: 560 }}
      spotRadius={560}
      daylight="shut"
      running={ctx.running}
      label={boardLabel(step, start)}
      ribbon={RIBBONS[step]}
      billing="Act five · Always 1089 · the digits, column by column"
      upstage={(inks) => (
        <Blackboard inks={inks} {...BOARD_AT}>
          {step === "columns" && <SubtractionBoard inks={inks} start={start} />}
          {step === "nine" && <NineBoard inks={inks} start={start} show={{ middle: draw, pairs: clamp01(moment / 1.2 - 0.6) }} />}
          {step === "add" && <AdditionBoard inks={inks} start={start} />}
          {step === "zero" && <ZeroBoard inks={inks} />}
          {step === "match" && <MatchBoard inks={inks} />}
          {step === "four" && <FourBoard inks={inks} />}
        </Blackboard>
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Reveal">
      {ctx.header}
      <p className={styles.kicker}>Act five · The Reveal</p>
      <h2 className={styles.heading}>Nine in the middle</h2>
      <Steps count={STEPS.length} at={at} label="The Reveal" />
      <Patter speaker={name}>{patter(step, start)}</Patter>

      {step === "columns" && (
        <form
          className={always.try}
          onSubmit={(event) => {
            event.preventDefault();
            tryAnother();
          }}
        >
          <label>
            <span>Try another number</span>
            <input className={ui.input} inputMode="numeric" autoComplete="off" value={typed} aria-invalid={note ? "true" : undefined} onChange={(event) => setTyped(event.target.value.replace(/[^0-9]/g, "").slice(0, 3))} />
          </label>
          <button type="submit" className={styles.button} disabled={typed.length !== 3}>
            Chalk it up
          </button>
          <p className={ui.note} role="status" style={{ flexBasis: "100%" }}>
            {note}
          </p>
        </form>
      )}

      <div className={styles.actions}>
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
  columns: "COLUMN BY COLUMN",
  nine: "NINE IN THE MIDDLE",
  add: "NINE · EIGHTEEN · TEN",
  zero: "KEEP THE ZERO",
  match: "WHEN THE ENDS MATCH",
  four: "AND WITH FOUR DIGITS?",
};

function boardLabel(step: Step, start: number) {
  const s = trickSteps(start, 3);
  switch (step) {
    case "columns":
      return `On the blackboard, ${written(s.larger, 3)} take away ${written(s.smaller, 3)} in columns: the tens cancel, leaving ${written(s.difference, 3)}.`;
    case "nine":
      return "On the blackboard, the nine possible differences, 099 to 891, each with 9 in the middle and outer digits adding up to 9.";
    case "add":
      return `On the blackboard, ${written(s.difference, 3)} plus ${written(s.differenceMirror, 3)} in columns, carrying ones, making 1089.`;
    case "zero":
      return "On the blackboard, 099 plus 990 makes 1089, and 99 plus 99 makes 198, crossed out.";
    case "match":
      return "On the blackboard, 353 take away 353 leaves 000.";
    case "four":
      return "On the blackboard, the five totals four digits can make: 10890, 10989, 9999, 990 and 0.";
  }
}

function patter(step: Step, start: number) {
  const s = trickSteps(start, 3);
  const [a, , c] = digitsOf(s.larger, 3);
  const [h, , o] = digitsOf(s.difference, 3);
  switch (step) {
    case "columns":
      return (
        <>
          <Line>
            Here&rsquo;s your subtraction in columns: {written(s.larger, 3)} take away {written(s.smaller, 3)}. The tens are the same in both numbers, so they cancel. Only the end digits matter, and they have simply swapped places.
          </Line>
          <Line>
            That leaves {a - c} hundreds take away {a - c} ones: {a - c} × 100 − {a - c} = {a - c} × 99 = {s.difference}. The difference is always the gap between the end digits, times 99.
          </Line>
        </>
      );
    case "nine":
      return (
        <>
          <Line>The gap can only be 1 to 9, so there are just nine differences in the whole world of three-digit numbers: 099, 198, 297, 396, 495, 594, 693, 792, 891.</Line>
          <Line>Read them down the columns. The middle digit is always 9, and the top and bottom digits always add up to 9. Yours is picked out in gold.</Line>
        </>
      );
    case "add":
      return (
        <>
          <Line>
            Now add {written(s.difference, 3)} to its reverse. In the ones, {o} + {h} makes 9, because the outer digits add to 9. In the tens, 9 + 9 makes 18: write 8, carry 1. In the hundreds, {h} + {o} + 1 makes 10.
          </Line>
          <Line>Nine, eighteen, ten: the same for every one of the nine differences. That&rsquo;s why it&rsquo;s always 1089, and why I could seal it in the envelope before you chose.</Line>
        </>
      );
    case "zero":
      return (
        <>
          <Line>One trap. When the end digits are just one apart, the difference is 99. Written with three digits that&rsquo;s 099, and backwards it&rsquo;s 990: 099 + 990 = 1089.</Line>
          <Line aside>Drop the zero and 99 backwards is still 99, and 99 + 99 = 198. That&rsquo;s why my slate keeps every zero, written faintly in front.</Line>
        </>
      );
    case "match":
      return (
        <>
          <Line>And when the first and last digits match, like 353, the number reads the same both ways. The subtraction leaves nothing at all, so there&rsquo;s nothing to reverse and nothing to add.</Line>
          <Line aside>A careful magician asks for a number whose ends differ. I&rsquo;d rather catch it honestly at the subtraction.</Line>
        </>
      );
    case "four":
      return (
        <>
          <Line>Try the same four steps with four digits and the answer is no longer fixed. It lands on one of five totals: 10890, 10989, 9999, 990 or 0.</Line>
          <Line>Which one? Compare the outer pair of digits, then the inner pair. Become my apprentice and you&rsquo;ll be predicting them for the crowd.</Line>
        </>
      );
  }
}
