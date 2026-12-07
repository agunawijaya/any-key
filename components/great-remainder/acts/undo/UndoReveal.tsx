"use client";

import { useState } from "react";
import { CHAIN_1978, fraction, label, readFraction, runChain, show, undoChain } from "@/lib/great-remainder/undo";
import { POSES } from "../../art/magician/rig";
import { UndoMachine } from "../../art/UndoMachine";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { clamp01, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import ui from "../../ui/ui.module.css";
import { Line, Patter, Steps } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import undoStyles from "./undo.module.css";
import { UNDO_STAGE } from "./UndoShow";

/*
 * Act three, the Reveal. The machine runs the player's number forward, then
 * backward with every valve turned over; then the player feeds it numbers of
 * their own. Last of all the 1978 program's one-line way back, why most
 * numbers wander through decimals, and the proper name for undoing.
 */

const STEPS = ["forward", "backward", "try", "formula", "fractions", "names"] as const;
type Step = (typeof STEPS)[number];
const MAGICIAN = { x: 1386, y: 690, scale: 0.72 };
const RUN_SECONDS = 3.2;

export function UndoReveal({ ctx }: { ctx: ActContext }) {
  const [at, setAt] = useState(0);
  const step: Step = STEPS[at];
  const [start, setStart] = useState(ctx.shared.number ?? 22);
  const [typed, setTyped] = useState(String(ctx.shared.number ?? 22));
  const [run, setRun] = useState<{ direction: "forward" | "backward"; key: number }>({ direction: "forward", key: 0 });
  const moment = useMoment(run.key, ctx.running);
  const values = runChain(fraction(start), CHAIN_1978);
  const result = values.at(-1)!;
  const name = ctx.magician.label;
  const last = at === STEPS.length - 1;

  const play = (direction: "forward" | "backward") => {
    setRun((r) => ({ direction, key: r.key + 1 }));
    sfx.gurgle(RUN_SECONDS);
    if (direction === "backward") {
      sfx.clunk();
      CHAIN_1978.forEach((_, k) => sfx.clunk(((k + 0.15) / CHAIN_1978.length) * RUN_SECONDS));
    }
  };

  const goTo = (to: number) => {
    setAt(to);
    if (STEPS[to] === "forward") play("forward");
    if (STEPS[to] === "backward") play("backward");
    if (to === STEPS.length - 1) ctx.revealSeen();
  };
  const forward = () => {
    if (last) {
      ctx.revealSeen();
      ctx.go("apprentice");
    } else goTo(at + 1);
  };
  useAdvanceKey(forward);

  const feed = () => {
    const value = readFraction(typed);
    if (!value || value.d !== 1 || Math.abs(value.n) > 9999) return;
    setStart(value.n);
    play("forward");
  };

  const progress = run.key === 0 ? 1 : clamp01(moment / RUN_SECONDS);
  const shownRun = { direction: run.direction, at: progress * 6 };

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={step === "names" ? POSES.bow : POSES.present}
      at={MAGICIAN}
      focus={{ x: UNDO_STAGE.x + 40, y: 600 }}
      spotRadius={500}
      running={ctx.running}
      label={`The Undo Machine runs ${start} ${run.direction === "forward" ? "forward through the six sums" : "backward, each valve turned to its opposite"}: ${values.map(show).join(", ")}.`}
      ribbon={run.direction === "backward" ? "LAST DONE, FIRST UNDONE" : "BEHIND THE CURTAIN"}
      billing="Act three · The Undo Machine · every sum has an opposite"
      upstage={(inks, time) => (
        <UndoMachine
          inks={inks}
          {...UNDO_STAGE}
          chain={CHAIN_1978}
          values={values.map(show)}
          run={shownRun}
          lever={run.direction === "backward" ? 1 : 0}
          time={time}
          popped={run.direction === "backward" && progress >= 1 ? { text: show(values[0]), amount: 1 } : undefined}
        />
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Reveal">
      {ctx.header}
      <p className={styles.kicker}>Act three · The Reveal</p>
      <h2 className={styles.heading}>Running it backwards</h2>
      <Steps count={STEPS.length} at={at} label="The Reveal" />
      <Patter speaker={name}>{patter(step, start, values.map(show), show(result))}</Patter>

      {step === "try" && (
        <form
          className={undoStyles.entry}
          onSubmit={(event) => {
            event.preventDefault();
            feed();
          }}
        >
          <label className={undoStyles.field}>
            <span>A whole number to start with</span>
            <input className={`${ui.input} ${undoStyles.wideInput}`} inputMode="numeric" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value.replace(/[^0-9-]/g, "").slice(0, 5))} />
          </label>
          <button type="submit" className={styles.button}>
            Pour it in
          </button>
          <button type="button" className={styles.button} onClick={() => play("backward")}>
            Throw the lever
          </button>
        </form>
      )}

      {(step === "backward" || step === "formula") && (
        <ol className={undoStyles.steps} aria-label="The sums undone, last first">
          <li data-end="">{show(result)}</li>
          {undoChain(CHAIN_1978).map((s, i) => (
            <li key={i}>{label(s)}</li>
          ))}
          <li data-start="">{start}</li>
        </ol>
      )}

      <div className={styles.actions}>
        {(step === "forward" || step === "backward") && (
          <button type="button" className={styles.button} onClick={() => play(step === "forward" ? "forward" : "backward")}>
            Run it again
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

function patter(step: Step, start: number, values: string[], result: string) {
  switch (step) {
    case "forward":
      return (
        <>
          <Line>Your number was {start}. Here it goes, downhill through the six sums: {values.join(" → ")}.</Line>
          <Line>You told me only the last of those: {result}.</Line>
        </>
      );
    case "backward":
      return (
        <>
          <Line>Now the lever. Every sum has an opposite that cancels it: add and take away, multiply and divide. Each valve turns over to its opposite.</Line>
          <Line>And the order turns round too: the last sum done is the first undone, the way you take off your shoes before your socks.</Line>
        </>
      );
    case "try":
      return (
        <>
          <Line>Your turn at the controls. Pour in any whole number, watch where it ends, then throw the lever and watch it come home.</Line>
          <Line aside>It never misses, whatever you pour in: each opposite exactly cancels its sum.</Line>
        </>
      );
    case "formula":
      return (
        <>
          <Line>The 1978 program didn&rsquo;t bother with pipes. It wrote the six opposites on one line: take the result, add 1, take away 5, times 5, divided by 8, times 5, take away 3.</Line>
          <Line aside>
            Tidied up, that&rsquo;s (result − 4) × 25 ÷ 8 − 3. With {result}: ({result} − 4) × 25 ÷ 8 − 3 = {start}.
          </Line>
        </>
      );
    case "fractions":
      return (
        <>
          <Line>Why do most numbers wander through decimals? There are two divisions by 5, and only a start that makes them come out even stays whole: the start plus 3 must be a multiple of 25.</Line>
          <Line>That&rsquo;s 22, 47, 72, 97, and every 25th number after. The machine doesn&rsquo;t mind fractions in the least; people do.</Line>
        </>
      );
    case "names":
      return (
        <>
          <Line>
            Mathematicians call the opposites <em>inverse operations</em>, and a whole chain run backwards an <em>inverse function</em>. &ldquo;Working backwards&rdquo; is one of the oldest ways of solving a puzzle.
          </Line>
          <Line aside>The 1978 program did this exact trick, with these six sums. It is in the book with its own surprises: try &ldquo;Run the 1978 version&rdquo; from the Show.</Line>
        </>
      );
  }
}
