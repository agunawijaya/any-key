"use client";

import { useState } from "react";
import { rebuild, remaindersOf } from "@/lib/great-remainder/arithmetic";
import { BOOMERANG_DIVISORS } from "@/lib/great-remainder/boomerang";
import { CORRECTING } from "@/lib/great-remainder/liar";
import { GearMachine } from "../../art/GearMachine";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { Theatre } from "../../theatre/Theatre";
import { useCrank } from "../../theatre/useCrank";
import { Line, Patter, Steps } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import { LIAR_MACHINE } from "./LiarShow";

/*
 * Act seven, the Reveal. One volunteer fibs about the 7-gear. With three
 * gears the machine happily finds a number that fits every answer (the wrong
 * one). A spare 11-gear makes the hunt fail: no number below 105 fits all
 * four answers, so someone lied. A second spare, 13, finds the one number
 * that four of five answers agree on, and the odd answer out glows red.
 */

const MAGICIAN = { x: 1330, y: 690, scale: 0.66 };
const STEPS = ["three", "four", "five", "why", "names"] as const;
type Step = (typeof STEPS)[number];
const LIAR_GEAR = 2;

/** How many of the claims the machine's reading at `turns` agrees with. */
const agreeing = (turns: number, claims: number[], moduli: readonly number[]) => moduli.filter((m, i) => remaindersOf(turns, [m])[0] === claims[i]).length;

export function LiarReveal({ ctx }: { ctx: ActContext }) {
  const [at, setAt] = useState(0);
  const [hunted, setHunted] = useState<Step | null>(null);
  const [hunting, setHunting] = useState<Step | null>(null);
  const step: Step = STEPS[at];
  const number = ctx.shared.number ?? 73;
  const truth = remaindersOf(number, CORRECTING);
  const claims = truth.map((r, i) => (i === LIAR_GEAR ? (r + 2) % CORRECTING[i] : r));
  const fooled = rebuild(claims.slice(0, 3), BOOMERANG_DIVISORS);
  const crank = useCrank({
    keys: ctx.running,
    onSettle: () => {
      if (!hunting) return;
      setHunted(hunting);
      setHunting(null);
    },
  });
  const name = ctx.magician.label;

  const moduli = step === "three" ? CORRECTING.slice(0, 3) : step === "four" ? CORRECTING.slice(0, 4) : CORRECTING;
  const shownClaims = Object.fromEntries(moduli.map((m, i) => [m, claims[i]]));
  const found = step === "five" && hunted === "five" && crank.shown === number;
  const last = at === STEPS.length - 1;

  const go = (to: number) => {
    setAt(to);
    setHunted(null);
    setHunting(null);
    crank.setTurns(0);
  };
  const forward = () => {
    if (last) {
      ctx.revealSeen();
      ctx.go("apprentice");
    } else {
      go(at + 1);
      if (at + 1 === STEPS.length - 1) ctx.revealSeen();
    }
  };
  useAdvanceKey(forward);

  const hunt = () => {
    setHunted(null);
    setHunting(step);
    crank.spinTo(step === "three" ? fooled : step === "four" ? 104 : number);
  };

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={found ? POSES.accuse : POSES.present}
      at={MAGICIAN}
      mirror={found}
      focus={{ x: 900, y: 560 }}
      spotRadius={620}
      running={ctx.running}
      label={`The gear machine at ${crank.shown} turns; ${agreeing(crank.shown, claims, moduli)} of ${moduli.length} answers agree.`}
      ribbon={found ? "THE 7-GEAR FIBBED!" : "HOW TO CATCH A FIB"}
      billing="Act seven · The Liar's Gear · how the spare gears work"
      upstage={(inks) => (
        <g>
          <GearMachine
            inks={inks}
            {...LIAR_MACHINE}
            turns={crank.turns}
            cutaway={1}
            spares={step === "three" ? 0 : step === "four" ? 1 : 2}
            claims={shownClaims}
            glowing={found ? CORRECTING[LIAR_GEAR] : null}
          />
          {crank.handle(LIAR_MACHINE)}
        </g>
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Reveal">
      {ctx.header}
      <p className={styles.kicker}>Act seven · The Reveal</p>
      <h2 className={styles.heading}>Spare gears</h2>
      <Steps count={STEPS.length} at={at} label="The Reveal" />
      <Patter speaker={name}>{patter(step, { number, claims, fooled, hunted: hunted === step, shown: crank.shown })}</Patter>

      {(step === "three" || step === "four" || step === "five") && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.button}
            onClick={() => {
              sfx.drumRoll(0.8);
              hunt();
            }}
            disabled={crank.moving}
          >
            Let the machine hunt
          </button>
        </div>
      )}
      <p className={styles.small}>
        Each luggage tag shows what a volunteer said; it turns green when the pointer agrees. Turn the crank yourself: drag the big gear, or hold the left or right arrow key.
      </p>

      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => go(at - 1)} disabled={at === 0}>
          Back
        </button>
        <button type="button" className={styles.button} data-primary onClick={forward}>
          {last ? "Become my apprentice" : "Next"} <span className={styles.keyHint}>Space</span>
        </button>
      </div>
    </Scene>
  );
}

type Facts = { number: number; claims: number[]; fooled: number; hunted: boolean; shown: number };

function patter(step: Step, f: Facts) {
  const said = `${f.claims[0]}, ${f.claims[1]} and ${f.claims[2]}`;
  switch (step) {
    case "three":
      return f.hunted ? (
        <>
          <Line>
            There: {f.fooled} fits all three answers, every tag green. But the number was {f.number}! The fib slipped straight through.
          </Line>
          <Line aside>Three gears can name any number below 105, so any three answers, true or not, name one of them.</Line>
        </>
      ) : (
        <>
          <Line>
            Suppose your number is {f.number}, and the volunteer with the 7-gear fibs. They say {said}.
          </Line>
          <Line>With only three gears, let the machine hunt for a number that fits.</Line>
        </>
      );
    case "four":
      return f.hunted ? (
        <>
          <Line>All the way to 104, and never four green tags at once. No number below 105 fits all four answers: somebody lied!</Line>
          <Line aside>But who? Cover any one tag and some number fits the other three. Four gears can smell a fib; they can&rsquo;t point at it.</Line>
        </>
      ) : (
        <Line>Now add a spare gear, by 11, and its volunteer&rsquo;s honest answer. Hunt again: is there a number below 105 where all four tags turn green?</Line>
      );
    case "five":
      return f.hunted && f.shown === f.number ? (
        <>
          <Line>A second spare, by 13. Now one number, and only one, gets four of the five tags green: {f.number}.</Line>
          <Line>The tag that stays pale belongs to the fibber. The 7-gear, caught red-handed!</Line>
        </>
      ) : (
        <Line>One more spare gear, by 13. This time the machine hunts for the number that the most answers agree on.</Line>
      );
    case "why":
      return (
        <>
          <Line>
            Why can&rsquo;t a fib fool five gears? Take any two different numbers below 105. Their difference is less than 105, so it can be shared out evenly by at most two of the gears: 3 × 5 × 7 is
            already 105.
          </Line>
          <Line>So two numbers always disagree on at least three gears. The true number matches four honest answers; any other number can match at most three, even counting the fib.</Line>
        </>
      );
    case "names":
      return (
        <>
          <Line>
            Mathematicians call the extra gears <em>redundancy</em>: saying a little more than you need, so that a mistake shows itself.
          </Line>
          <Line>Engineers use the same idea in error-correcting codes, which let computers notice and mend data that got scrambled on the way.</Line>
        </>
      );
  }
}
