"use client";

import { useState } from "react";
import { boomerangAnswer, BOOMERANG_DIVISORS, SHOW_RANGE } from "@/lib/great-remainder/boomerang";
import { POSES } from "../../art/magician/rig";
import { Card, CardFan, Dial, Flight, type Arc } from "../../art/Props";
import { NumberTitle, ShowTitle } from "../../art/Stage";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { clamp01, ease, useAfter, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter } from "../../ui/Patter";
import { RemainderEntry } from "../../ui/RemainderEntry";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";

/*
 * Act one, the Show. The player thinks of a number and sets three dials;
 * the magician concentrates (briefly, and honestly), then the number flies
 * out of the dials in a boomerang arc trailing gold dust and lands on the
 * card in the magician's raised hand, while the poster's title turns into
 * the number.
 */

type Phase = "invite" | "dials" | "think" | "fly" | "ask" | "cheer" | "recount";

const CATCH = { x: 1180, y: 700, scale: 0.78 };
const ARC: Arc = { from: { x: 800, y: 760 }, control: { x: 560, y: 120 }, to: { x: 1300, y: 400 } };
const DIAL_X = [660, 800, 940];

const RIBBONS: Record<Phase, string> = {
  invite: "THINK OF A NUMBER · ANY NUMBER",
  dials: "THREE REMAINDERS, PLEASE",
  think: "SILENCE IN THE HOUSE",
  fly: "YOUR NUMBER WAS…",
  ask: "YOUR NUMBER WAS…",
  cheer: "MIND READ!",
  recount: "COUNT AGAIN",
};

export function BoomerangShow({ ctx }: { ctx: ActContext }) {
  const [phase, setPhase] = useState<Phase>("invite");
  const [values, setValues] = useState([0, 0, 0]);
  const answer = boomerangAnswer(values);
  const brisk = ctx.settings.pacing === "brisk";
  const thinkFor = brisk ? 0.9 : 2.2;
  const flyFor = brisk ? 1.4 : 2.4;
  const moment = useMoment(phase, ctx.running);
  const name = ctx.magician.label;

  /** Moves the show on, with the sound that belongs to the moment. */
  const enter = (to: Phase) => {
    setPhase(to);
    if (to === "think") sfx.drumRoll(thinkFor);
    if (to === "fly") sfx.whoosh(flyFor * 0.9);
    if (to === "ask") {
      sfx.cymbal();
      sfx.chime();
      ctx.share({ number: answer, remainders: values });
      ctx.showSeen();
    }
    if (to === "cheer") sfx.applause();
  };

  // The flourishes run on their own clock and hand over when they finish.
  useAfter(phase === "think" || phase === "fly" ? phase : null, phase === "think" ? thinkFor : flyFor, () => enter(phase === "think" ? "fly" : "ask"));

  const next: Record<Phase, (() => void) | null> = {
    invite: () => enter("dials"),
    dials: () => enter("think"),
    think: () => enter("fly"),
    fly: () => enter("ask"),
    ask: null,
    cheer: () => ctx.go("reveal"),
    recount: () => enter("dials"),
  };
  useAdvanceKey(next[phase]);

  const landed = phase === "ask" || phase === "cheer" || phase === "recount";
  const flightT = phase === "fly" ? ease(clamp01(moment / flyFor)) : 0;
  const pose = { invite: POSES.welcome, dials: POSES.present, think: POSES.concentrate, fly: POSES.catchCard, ask: POSES.catchCard, cheer: POSES.bow, recount: POSES.welcome }[phase];
  const showDials = phase !== "invite";
  // The title gives way to the number as it lands.
  const titleSwap = landed ? 1 : phase === "fly" ? clamp01((flightT - 0.85) / 0.15) : 0;

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={CATCH}
      focus={phase === "fly" ? { x: 1000, y: 560 } : { x: CATCH.x - 60, y: CATCH.y - 80 }}
      spotRadius={phase === "fly" ? 560 : 340}
      running={ctx.running}
      label={landed ? `${name} holds up a card with ${answer} on it.` : `${name} on stage, with three brass dials for the remainders.`}
      ribbon={phase === "ask" ? `YOUR NUMBER WAS ${answer}!` : RIBBONS[phase]}
      billing="Act one · Boomerang · remainders by three, five and seven"
      title={(inks) =>
        titleSwap > 0 ? (
          <>
            <ShowTitle inks={inks} opacity={1 - titleSwap} />
            <NumberTitle inks={inks} text={String(answer)} appear={titleSwap} />
          </>
        ) : undefined
      }
      inLeft={phase === "dials" || phase === "invite" ? (inks) => <CardFan inks={inks} /> : undefined}
      raisedLeft={
        phase === "fly" || landed ? (inks) => <g transform="scale(1.35)">{landed ? <Card inks={inks} face number={String(answer)} tilt={8} /> : <Card inks={inks} face tilt={8} />}</g> : undefined
      }
      props={(inks) =>
        showDials ? (
          <g>
            {BOOMERANG_DIVISORS.map((d, i) => (
              <Dial key={d} inks={inks} x={DIAL_X[i]} y={790} divisor={d} value={values[i]} />
            ))}
          </g>
        ) : null
      }
      air={(inks) => (phase === "fly" ? <Flight inks={inks} arc={ARC} t={Math.min(0.985, flightT)} text={String(answer)} /> : null)}
    />
  );

  return (
    <Scene theatre={theatre} label="The Show">
      {ctx.header}
      <p className={styles.kicker}>Act one · The Show</p>
      <h2 className={styles.heading}>Boomerang</h2>
      <Patter speaker={name}>{patter(phase, name, answer)}</Patter>

      {phase === "dials" && <RemainderEntry divisors={[...BOOMERANG_DIVISORS]} values={values} onChange={setValues} onSubmit={() => enter("think")} entry={ctx.settings.entry} dark={ctx.dark} />}

      <div className={styles.actions}>
        {phase === "invite" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("dials")}>
            I&rsquo;ve got one <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "dials" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("think")}>
            Those are my remainders <span className={styles.keyHint}>Enter</span>
          </button>
        )}
        {(phase === "think" || phase === "fly") && (
          <button type="button" className={styles.button} onClick={() => enter(phase === "think" ? "fly" : "ask")}>
            Skip the flourish <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "ask" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => enter("cheer")} autoFocus>
              Yes, that&rsquo;s it!
            </button>
            <button type="button" className={styles.button} onClick={() => enter("recount")}>
              No&hellip;
            </button>
          </>
        )}
        {phase === "cheer" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => ctx.go("reveal")} autoFocus>
              How did you do that? <span className={styles.keyHint}>Space</span>
            </button>
            <button type="button" className={styles.button} onClick={() => enter("invite")}>
              Another number
            </button>
          </>
        )}
        {phase === "recount" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => enter("dials")} autoFocus>
              Count again <span className={styles.keyHint}>Space</span>
            </button>
            <button type="button" className={styles.button} onClick={() => ctx.go("reveal")}>
              Show me how it works
            </button>
          </>
        )}
      </div>
    </Scene>
  );
}

function patter(phase: Phase, name: string, answer: number) {
  switch (phase) {
    case "invite":
      return (
        <>
          <Line>Good evening, and welcome! I am {name}, and tonight I shall read your mind with nothing up my sleeve but arithmetic.</Line>
          <Line>
            Think of a whole number from {SHOW_RANGE.min} to {SHOW_RANGE.max}. Hold it tight, and don&rsquo;t say it out loud.
          </Line>
        </>
      );
    case "dials":
      return (
        <>
          <Line>A little homework. Divide your number by 3, by 5 and by 7, and set each dial to what&rsquo;s left over.</Line>
          <Line aside>17 divided by 5 is 3, with 2 left over. That 2 is the remainder.</Line>
        </>
      );
    case "think":
      return (
        <>
          <Line>Hush, please. I am concentrating.</Line>
          <Line aside>A flourish, and a short one. Nobody in this theatre pretends to think for longer than it takes.</Line>
        </>
      );
    case "fly":
      return <Line>Here it comes&hellip;</Line>;
    case "ask":
      return <Line>Your number was {answer}! Am I right?</Line>;
    case "cheer":
      return (
        <>
          <Line>Thank you, thank you! A mind read with three remainders and not a single crystal ball.</Line>
          <Line>Want to see how? The curtain behind me hides the machinery.</Line>
        </>
      );
    case "recount":
      return (
        <>
          <Line>Hmm! The gears never fib, but fingers sometimes slip. Would you count again?</Line>
          <Line aside>If your number was bigger than {SHOW_RANGE.max}, that one is on me: this trick can only tell 105 numbers apart, and at 105 it starts again from 0.</Line>
        </>
      );
  }
}
