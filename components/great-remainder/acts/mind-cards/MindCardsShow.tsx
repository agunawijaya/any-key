"use client";

import { useState } from "react";
import { addHeads, cardHead, SHOW_CARDS, topNumber } from "@/lib/great-remainder/mind-cards";
import { POSES } from "../../art/magician/rig";
import { MindCardSpread } from "../../art/MindCards";
import { CardFan } from "../../art/Props";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey, useKeys } from "../../hooks";
import { sfx } from "../../sound";
import { useAfter, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import { CardSheet } from "./CardSheet";
import { REVEAL_LENGTH, revealDone, revealFrame, revealSounds } from "./timeline";

/*
 * Act two, the Show. The magician holds up six cards one at a time and the
 * player says only whether their number is on each. Then the cards fan out,
 * the ones that hold the number flare gold, the gold pours into a brass
 * lock, and the lock springs open on the number.
 */

type Phase = "invite" | "cards" | "think" | "reveal" | "ask" | "cheer" | "recount" | "nothing";

export const MIND_STAGE = { centre: { x: 858, y: 444 }, lock: { x: 858, y: 806, scale: 0.68 } };
const MAGICIAN = { x: 1392, y: 690, scale: 0.72 };

const RIBBONS: Record<Phase, string> = {
  invite: "THINK OF A NUMBER · ONE TO SIXTY-THREE",
  cards: "IS IT ON THIS CARD?",
  think: "SILENCE IN THE HOUSE",
  reveal: "THE CARDS SPEAK",
  ask: "THE CARDS SPEAK",
  cheer: "MIND READ!",
  recount: "ONCE MORE, SLOWLY",
  nothing: "ON NO CARD AT ALL?",
};

/** Cards in the order the magician shows them: the biggest first, as they lie in the fan. */
const placeOf = (index: number) => SHOW_CARDS - 1 - index;

export function MindCardsShow({ ctx }: { ctx: ActContext }) {
  const [phase, setPhase] = useState<Phase>("invite");
  const [answers, setAnswers] = useState<boolean[]>([]);
  const brisk = ctx.settings.pacing === "brisk";
  const thinkFor = brisk ? 0.7 : 1.6;
  const moment = useMoment(phase, ctx.running);
  const asking = answers.length;
  const chosen = answers.flatMap((on, i) => (on ? [placeOf(i)] : []));
  const number = addHeads(chosen);
  const name = ctx.magician.label;

  const enter = (to: Phase) => {
    setPhase(to);
    if (to === "cards") sfx.riffle(0.5);
    if (to === "think") sfx.drumRoll(thinkFor);
    if (to === "reveal") revealSounds(answers);
    if (to === "ask") {
      sfx.cymbal();
      ctx.share({ number });
      ctx.showSeen();
    }
    if (to === "cheer") sfx.applause();
  };

  const answer = (on: boolean) => {
    if (phase !== "cards") return;
    const next = [...answers, on];
    setAnswers(next);
    sfx.flip();
    if (next.length < SHOW_CARDS) return;
    if (next.some(Boolean)) enter("think");
    else enter("nothing");
  };

  const restart = () => {
    setAnswers([]);
    enter("cards");
  };

  useAfter(phase === "think" ? phase : null, thinkFor, () => enter("reveal"));
  useAfter(phase === "reveal" ? phase : null, brisk ? REVEAL_LENGTH * 0.75 : REVEAL_LENGTH + 0.4, () => enter("ask"));

  const next: Record<Phase, (() => void) | null> = {
    invite: () => enter("cards"),
    cards: null,
    think: () => enter("reveal"),
    reveal: () => enter("ask"),
    ask: null,
    cheer: () => ctx.go("reveal"),
    recount: restart,
    nothing: restart,
  };
  useAdvanceKey(next[phase]);
  useKeys((event) => {
    if (phase !== "cards" || event.repeat) return;
    if (event.key === "y" || event.key === "Y") answer(true);
    else if (event.key === "n" || event.key === "N") answer(false);
  }, ctx.running);

  const revealed = phase === "reveal" || phase === "ask" || phase === "cheer" || phase === "recount";
  const frame = phase === "reveal" ? revealFrame(moment, SHOW_CARDS) : revealed ? revealDone(SHOW_CARDS) : null;
  const marks = Array.from({ length: SHOW_CARDS }, (_, i) => (revealed ? (answers[i] ?? false) : null));
  const pose = { invite: POSES.welcome, cards: POSES.present, think: POSES.concentrate, reveal: POSES.present, ask: POSES.catchCard, cheer: POSES.bow, recount: POSES.welcome, nothing: POSES.accuse }[phase];

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={MAGICIAN}
      focus={{ x: MIND_STAGE.centre.x, y: 600 }}
      spotRadius={470}
      running={ctx.running}
      label={
        revealed
          ? `The cards with the number on them glow gold, and the brass lock has sprung open on ${number}.`
          : phase === "cards"
            ? `${name} holds up the ${cardHead(placeOf(asking))} card.`
            : `${name} beside a fan of six numbered cards.`
      }
      ribbon={phase === "ask" ? `YOUR NUMBER WAS ${number}!` : RIBBONS[phase]}
      billing="Act two · Mind Cards · six cards that count in twos"
      inLeft={phase === "invite" ? (inks) => <CardFan inks={inks} /> : undefined}
      props={(inks) => (
        <MindCardSpread
          inks={inks}
          marks={marks}
          flare={frame?.flare ?? marks.map(() => 0)}
          pour={frame?.pour ?? marks.map(() => 0)}
          showing={phase === "cards" ? asking : null}
          centre={MIND_STAGE.centre}
          lock={frame ? { ...MIND_STAGE.lock, open: frame.open, rise: frame.rise, burst: frame.burst, number } : undefined}
        />
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Show">
      {ctx.header}
      <p className={styles.kicker}>Act two · The Show</p>
      <h2 className={styles.heading}>Mind Cards</h2>
      <Patter speaker={name}>{patter(phase, number, asking)}</Patter>

      {phase === "cards" && <CardSheet place={placeOf(asking)} dark={ctx.dark} label={`Card ${asking + 1} of ${SHOW_CARDS}`} />}

      <div className={styles.actions}>
        {phase === "invite" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("cards")}>
            I&rsquo;ve got one <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "cards" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => answer(true)}>
              Yes, it&rsquo;s there <span className={styles.keyHint}>Y</span>
            </button>
            <button type="button" className={styles.button} onClick={() => answer(false)}>
              Not on this one <span className={styles.keyHint}>N</span>
            </button>
            {asking > 0 && (
              <button type="button" className={styles.link} onClick={() => setAnswers(answers.slice(0, -1))}>
                Back a card
              </button>
            )}
          </>
        )}
        {(phase === "think" || phase === "reveal") && (
          <button type="button" className={styles.button} onClick={() => enter(phase === "think" ? "reveal" : "ask")}>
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
        {(phase === "recount" || phase === "nothing") && (
          <>
            <button type="button" className={styles.button} data-primary onClick={restart} autoFocus>
              Show me the cards again <span className={styles.keyHint}>Space</span>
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

function patter(phase: Phase, number: number, asking: number) {
  switch (phase) {
    case "invite":
      return (
        <>
          <Line>Six cards, and not one of them marked. Think of a whole number from 1 to {topNumber(SHOW_CARDS)}, and keep it to yourself.</Line>
          <Line>I&rsquo;ll hold the cards up one by one. All you tell me is whether your number is on each.</Line>
        </>
      );
    case "cards":
      return asking === 0 ? (
        <>
          <Line>The first card. Look it over: is your number on it?</Line>
          <Line aside>Take your time. The numbers are printed here too, bigger.</Line>
        </>
      ) : (
        <Line>{["The second card.", "The third.", "The fourth card.", "The fifth.", "And the last card."][asking - 1]} Is it there?</Line>
      );
    case "think":
      return <Line>Six answers, yes and no. That&rsquo;s all I need&hellip;</Line>;
    case "reveal":
      return <Line>The cards that know your number are lighting up&hellip;</Line>;
    case "ask":
      return <Line>Your number was {number}! Am I right?</Line>;
    case "cheer":
      return (
        <>
          <Line>Thank you, thank you! And I never saw a single number of yours.</Line>
          <Line aside>Want to know how six yeses and noes can name any number up to 63? The curtain is ready.</Line>
        </>
      );
    case "recount":
      return <Line>Then one card slipped past us. It happens to the best mind readers. Let&rsquo;s go through them again, slowly.</Line>;
    case "nothing":
      return <Line>On none of them? Then your number is either nought or bigger than {topNumber(SHOW_CARDS)}, and my cards are too modest for it. Pick one from 1 to {topNumber(SHOW_CARDS)}, and we&rsquo;ll go again.</Line>;
  }
}
