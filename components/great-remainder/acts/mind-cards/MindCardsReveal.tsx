"use client";

import { useState } from "react";
import { addHeads, APPRENTICE_CARDS, binaryDigits, cardHead, cardsHolding, SHOW_CARDS } from "@/lib/great-remainder/mind-cards";
import { POSES } from "../../art/magician/rig";
import { MindCardSpread } from "../../art/MindCards";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey, useKeys } from "../../hooks";
import { sfx } from "../../sound";
import { useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter, Steps } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import cards from "./mind-cards.module.css";
import { MIND_STAGE } from "./MindCardsShow";
import { revealDone, revealFrame, revealSounds } from "./timeline";

/*
 * Act two, the Reveal. The first numbers on the cards double each time;
 * a number is on exactly the cards whose heads add up to it; writing 1 for
 * "on it" and 0 for "not" spells the number in binary, which is what the
 * lock's tumblers have been reading all along. The player switches cards on
 * and off to build any number, then meets the seventh card.
 */

const STEPS = ["heads", "yours", "build", "binary", "seventh", "names"] as const;
type Step = (typeof STEPS)[number];
const MAGICIAN = { x: 1392, y: 690, scale: 0.72 };

export function MindCardsReveal({ ctx }: { ctx: ActContext }) {
  const [at, setAt] = useState(0);
  const step: Step = STEPS[at];
  const yours = ctx.shared.number ?? 45;
  const [built, setBuilt] = useState<number>(yours);
  const shown = step === "build" || step === "binary" ? built : yours;
  const count = step === "seventh" ? APPRENTICE_CARDS : SHOW_CARDS;
  const lit = cardsHolding(step === "seventh" ? 100 : shown, count);
  const moment = useMoment(`${step}-${shown}`, ctx.running);
  const name = ctx.magician.label;
  const lights = step !== "heads";
  const marks = Array.from({ length: count }, (_, i) => (lights ? lit.includes(count - 1 - i) : null));
  const frame = step === "yours" ? revealFrame(moment, count) : revealDone(count);
  const last = at === STEPS.length - 1;

  const forward = () => {
    if (last) {
      ctx.revealSeen();
      ctx.go("apprentice");
      return;
    }
    const to = STEPS[at + 1];
    if (to === "yours") revealSounds(marks.map((_, i) => cardsHolding(yours).includes(SHOW_CARDS - 1 - i)));
    if (at + 1 === STEPS.length - 1) ctx.revealSeen();
    setAt(at + 1);
  };
  useAdvanceKey(forward);

  const toggle = (place: number) => {
    setBuilt((n) => n ^ cardHead(place));
    sfx.tumbler();
  };
  useKeys((event) => {
    if (step !== "build" && step !== "binary") return;
    const k = Number(event.key);
    if (k >= 1 && k <= SHOW_CARDS) toggle(SHOW_CARDS - k);
  }, ctx.running);

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={step === "names" ? POSES.bow : POSES.present}
      at={MAGICIAN}
      focus={{ x: MIND_STAGE.centre.x, y: 600 }}
      spotRadius={480}
      running={ctx.running}
      label={lights ? `The cards for ${shown} glow, and the lock shows ${binaryDigits(shown, count).join(" ")}, which is ${shown}.` : "Six cards, headed 32, 16, 8, 4, 2 and 1."}
      ribbon={step === "binary" ? binaryDigits(built).join(" ") : step === "seventh" ? "A SEVENTH CARD: 64" : "HOW THE CARDS KNOW"}
      billing="Act two · Mind Cards · six cards that count in twos"
      props={(inks) => (
        <MindCardSpread
          inks={inks}
          cards={count}
          marks={marks}
          flare={frame.flare}
          pour={frame.pour}
          centre={MIND_STAGE.centre}
          cardScale={count > SHOW_CARDS ? 0.78 : 0.84}
          lock={lights ? { ...MIND_STAGE.lock, open: frame.open, rise: frame.rise, burst: step === "yours" ? frame.burst : 0, number: step === "seventh" ? 100 : shown } : undefined}
        />
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Reveal">
      {ctx.header}
      <p className={styles.kicker}>Act two · The Reveal</p>
      <h2 className={styles.heading}>Six cards that count</h2>
      <Steps count={STEPS.length} at={at} label="The Reveal" />
      <Patter speaker={name}>{patter(step, yours, built)}</Patter>

      {(step === "build" || step === "binary") && (
        <>
          <div className={cards.switches} role="group" aria-label="Switch cards on and off">
            {Array.from({ length: SHOW_CARDS }, (_, i) => SHOW_CARDS - 1 - i).map((place, i) => (
              <button key={place} type="button" className={cards.switch} aria-pressed={cardsHolding(built).includes(place)} onClick={() => toggle(place)} aria-label={`The ${cardHead(place)} card, key ${i + 1}`}>
                {cardHead(place)}
              </button>
            ))}
          </div>
          <p className={styles.small}>Click a card&rsquo;s button, or press 1 to 6, to switch it on or off.</p>
          {step === "binary" && (
            <p className={cards.binary} aria-label={`${built} in binary`}>
              {binaryDigits(built).join("")}
            </p>
          )}
        </>
      )}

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

function patter(step: Step, yours: number, built: number) {
  const heads = (n: number) => cardsHolding(n).reverse().map(cardHead);
  switch (step) {
    case "heads":
      return (
        <>
          <Line>Look at the first number on each card: 1, 2, 4, 8, 16, 32. Each one is double the one before.</Line>
          <Line>Those first numbers are the whole secret. I call them the heads.</Line>
        </>
      );
    case "yours":
      return (
        <>
          <Line>
            Your number was {yours}. It is on the {heads(yours).join(", ")} {heads(yours).length === 1 ? "card" : "cards"}, and nowhere else.
          </Line>
          <Line>
            Add those heads: {heads(yours).join(" + ")} = {addHeads(cardsHolding(yours))}. That&rsquo;s all I did while the drums rolled.
          </Line>
        </>
      );
    case "build":
      return (
        <>
          <Line>Every number from 1 to 63 is made of these heads, each used once at most, in exactly one way. A card carries every number that needs its head.</Line>
          <Line>
            Switch cards on and off and watch the lock: {heads(built).length ? `${heads(built).join(" + ")} = ${built}` : "no cards, no number"}.
          </Line>
        </>
      );
    case "binary":
      return (
        <>
          <Line>Now write 1 for a card that is on and 0 for one that is off, the biggest card first. Those six digits are the number in binary.</Line>
          <Line>
            {built ? `${binaryDigits(built).join("")} is ${built}` : "000000 is nought"}: each place is worth double the place to its right, just as each place in an ordinary number is worth ten times.
          </Line>
        </>
      );
    case "seventh":
      return (
        <>
          <Line>Want bigger numbers? Add a seventh card headed 64, and the same six questions plus one cover everything from 1 to 127.</Line>
          <Line aside>An eighth card, 128, takes it to 255. Each new card doubles the show.</Line>
        </>
      );
    case "names":
      return (
        <>
          <Line>
            The grown-up name is <em>binary</em>, or <em>base two</em>, and the heads are the <em>powers of two</em>. Every computer you have ever used keeps its numbers this way: as a row of switches,
            each on or off.
          </Line>
          <Line aside>Gottfried Leibniz published an account of binary arithmetic in 1703, long before there was a machine to use it.</Line>
        </>
      );
  }
}
