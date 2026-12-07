"use client";

import { useState } from "react";
import { mod } from "@/lib/great-remainder/arithmetic";
import { boomerangRemainders, BOOMERANG_CYCLE, BOOMERANG_WEIGHTS, formulaSteps } from "@/lib/great-remainder/boomerang";
import { GearMachine } from "../../art/GearMachine";
import { POSES } from "../../art/magician/rig";
import { CardFan } from "../../art/Props";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { clamp01, ease, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { useCrank } from "../../theatre/useCrank";
import { Line, Patter, Steps } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import reveal from "./reveal.module.css";

/*
 * Act one, the Reveal. The curtain parts on the gear machine; the player
 * turns the crank and sees that the three pointers read any number's
 * remainders, that the picture only repeats after 105 turns, and what the
 * magician's 70, 21 and 15 each do to the gears. Then the formula, with the
 * player's own remainders, and the proper names.
 */

const MACHINE = { x: 860, y: 566, scale: 0.6 };
const MAGICIAN = { x: 1400, y: 680, scale: 0.72 };
const STEPS = ["curtain", "gears", "yours", "cycle", "weights", "formula", "names"] as const;
type Step = (typeof STEPS)[number];

export function BoomerangReveal({ ctx }: { ctx: ActContext }) {
  const [at, setAt] = useState(0);
  const step: Step = STEPS[at];
  const crank = useCrank({ keys: ctx.running });
  const opening = useMoment("curtain", ctx.running);
  const number = ctx.shared.number ?? 73;
  const remainders = ctx.shared.remainders ?? boomerangRemainders(number);
  const formula = formulaSteps(remainders);
  const readings = boomerangRemainders(crank.shown);
  const name = ctx.magician.label;

  const open = ease(clamp01(opening / 2.6));
  const cutaway = ease(clamp01((opening - 1.2) / 1.6));
  const last = at === STEPS.length - 1;
  const forward = () => {
    if (last) {
      ctx.revealSeen();
      ctx.go("apprentice");
    } else {
      setAt(at + 1);
      if (at + 1 === STEPS.length - 1) ctx.revealSeen();
    }
  };
  useAdvanceKey(forward);

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={crank.moving ? POSES.present : step === "names" ? POSES.bow : POSES.present}
      at={MAGICIAN}
      curtain={open}
      focus={{ x: MACHINE.x, y: MACHINE.y + 20 }}
      spotRadius={460}
      running={ctx.running}
      label={`The gear machine, its counter at ${crank.shown}. The pointers read ${readings.join(", ")}.`}
      ribbon={step === "cycle" && crank.shown === BOOMERANG_CYCLE ? "ALL BACK TO NOUGHT" : "BEHIND THE CURTAIN"}
      billing="How the trick is done · the gear machine of three, five and seven"
      upstage={(inks) => (
        <g>
          <GearMachine inks={inks} {...MACHINE} turns={crank.turns} cutaway={cutaway} />
          {crank.handle(MACHINE)}
        </g>
      )}
      inLeft={(inks) => <CardFan inks={inks} />}
    />
  );

  return (
    <Scene theatre={theatre} label="The Reveal">
      {ctx.header}
      <p className={styles.kicker}>Act one · The Reveal</p>
      <h2 className={styles.heading}>The gear machine</h2>
      <Steps count={STEPS.length} at={at} label="The Reveal" />
      <Patter speaker={name}>{patter(step, { number, remainders, formula, shown: crank.shown, readings })}</Patter>

      {step === "formula" && (
        <table className={reveal.sum}>
          <caption className={styles.small}>Your remainders, times the magic numbers</caption>
          <tbody>
            {remainders.map((r, i) => (
              <tr key={i}>
                <th scope="row">÷ {[3, 5, 7][i]}</th>
                <td>{r}</td>
                <td>× {BOOMERANG_WEIGHTS[i]}</td>
                <td>= {formula.parts[i]}</td>
              </tr>
            ))}
            <tr className={reveal.total}>
              <th scope="row" colSpan={3}>
                Added up
              </th>
              <td>{formula.sum}</td>
            </tr>
            <tr className={reveal.total}>
              <th scope="row" colSpan={3}>
                Take away 105 × {formula.cycles}
              </th>
              <td>{formula.result}</td>
            </tr>
          </tbody>
        </table>
      )}

      <div className={styles.actions}>
        {step === "yours" && (
          <button type="button" className={styles.button} onClick={() => crank.spinTo(number)} disabled={crank.shown === number}>
            Turn it to {number} for me
          </button>
        )}
        {step === "cycle" && (
          <button type="button" className={styles.button} onClick={() => crank.spinTo(BOOMERANG_CYCLE)} disabled={crank.shown === BOOMERANG_CYCLE}>
            Spin to 105
          </button>
        )}
        {step === "weights" &&
          BOOMERANG_WEIGHTS.map((w) => (
            <button key={w} type="button" className={styles.button} onClick={() => crank.spinTo(w)} aria-pressed={crank.shown === w}>
              Turn to {w}
            </button>
          ))}
        {step === "formula" && formula.sum <= 999 && (
          <button type="button" className={styles.button} onClick={() => crank.spinTo(formula.sum)} disabled={crank.shown === formula.sum}>
            Turn to {formula.sum}
          </button>
        )}
      </div>

      <p className={styles.small}>Drag the big gear round to turn the crank, or hold the left or right arrow key.</p>

      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => setAt(at - 1)} disabled={at === 0}>
          Back
        </button>
        <button type="button" className={styles.button} data-primary onClick={forward}>
          {last ? "Become my apprentice" : "Next"} <span className={styles.keyHint}>Space</span>
        </button>
      </div>
    </Scene>
  );
}

type Facts = { number: number; remainders: number[]; formula: ReturnType<typeof formulaSteps>; shown: number; readings: number[] };

function patter(step: Step, f: Facts) {
  switch (step) {
    case "curtain":
      return (
        <>
          <Line>Every good trick has a good machine behind it. Maestro, the curtain!</Line>
          <Line aside>The front of the cabinet lifts away, so you can see every tooth.</Line>
        </>
      );
    case "gears":
      return (
        <>
          <Line>Three brass gears. The small one carries the numerals 0 to 2, the middle one 0 to 4, the big one 0 to 6.</Line>
          <Line>Every turn of the crank moves each gear on by one numeral. Give it a turn or two and watch the pointers.</Line>
        </>
      );
    case "yours":
      return f.shown === f.number ? (
        <>
          <Line>
            {f.number} turns. Now read the pointers: {f.readings.join(", ")}.
          </Line>
          <Line>Your remainders! Each gear has quietly divided the turns by its own size and kept what was left.</Line>
        </>
      ) : (
        <Line>
          Your number was {f.number}. Turn the crank {f.number} times; the counter on the front keeps count.
        </Line>
      );
    case "cycle":
      return f.shown === BOOMERANG_CYCLE ? (
        <>
          <Line>105 turns, and all three pointers say 0, just as if we had never started.</Line>
          <Line>Before that, from 0 to 104, every number gives the pointers a different picture. That is why the trick can name any one of them, and why it stops at 104.</Line>
        </>
      ) : (
        <Line>How many different pictures can three pointers make? Spin the machine to 105 and watch them all come home together.</Line>
      );
    case "weights":
      return f.shown === 70 || f.shown === 21 || f.shown === 15 ? (
        <Line>
          {f.shown} turns: the pointers read {f.readings.join(", ")}.{" "}
          {f.shown === 70 ? "The 3-gear says 1 and the others say nothing at all." : f.shown === 21 ? "Only the 5-gear moves off 0." : "Only the 7-gear moves off 0."}
        </Line>
      ) : (
        <>
          <Line>But how did I know without cranking? I keep three numbers up my sleeve: 70, 21 and 15. Turn to each one and see what it does.</Line>
        </>
      );
    case "formula":
      return (
        <>
          <Line>
            70 nudges only the 3-gear, 21 only the 5-gear, 15 only the 7-gear. So to build your picture I take {f.remainders[0]} lots of 70, {f.remainders[1]} of 21 and {f.remainders[2]} of 15.
          </Line>
          <Line>
            That makes {f.formula.sum}, which has exactly your remainders. Taking away 105s never changes them, so I take away as many as fit, and there is your {f.formula.result}.
          </Line>
          {f.shown === f.formula.sum && f.formula.sum !== f.formula.result && (
            <Line aside>
              See? At {f.formula.sum} the pointers read {f.readings.join(", ")}, the same as at {mod(f.formula.sum, BOOMERANG_CYCLE)}.
            </Line>
          )}
        </>
      );
    case "names":
      return (
        <>
          <Line>
            Now the grown-up names. &ldquo;The remainder of 73 divided by 3&rdquo; is written <em>73 mod 3 = 1</em> and said &ldquo;seventy-three modulo three&rdquo;. And this trick is the{" "}
            <em>Chinese remainder theorem</em>.
          </Line>
          <Line>
            The oldest version we know is in the <em>Sunzi Suanjing</em>, a Chinese arithmetic book from about the 3rd to 5th century: things counted by threes leave 2, by fives 3, by sevens 2. It
            uses the same 70, 21 and 15, and the answer is 23.
          </Line>
          <Line aside>
            The 1978 program I learned this from credited Nicomachus. We looked, and could not find it in his book. That program also claimed to be thinking, then counted to 1,500 doing nothing at
            all.
          </Line>
        </>
      );
  }
}
