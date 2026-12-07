"use client";

import { useState } from "react";
import { createRng } from "@/lib/kit/rng";
import { middlePlace, SHOW_DECK, type Pile } from "@/lib/great-remainder/twenty-one";
import { CURIOSITIES, DealtTable } from "../../art/Deck";
import { POSES } from "../../art/magician/rig";
import { CardFan } from "../../art/Props";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey, useKeys } from "../../hooks";
import { sfx } from "../../sound";
import { ease, useAfter, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import { ColumnLists } from "./ColumnLists";
import { useCardDeal } from "./useCardDeal";

/*
 * Act four, the Show. Twenty-one curiosities fly out of the pile into three
 * columns hanging on velvet banners. The player remembers one and says only
 * which column it is in; the magician gathers the columns and deals again,
 * three times. Then the card rises, alone, out of the middle of the pile.
 */

type Phase = "invite" | "deal" | "rise" | "ask" | "cheer" | "again";

const MAGICIAN = { x: 1330, y: 690, scale: 0.74 };
const NUMERALS = ["I", "II", "III"];
let shuffles = 0;
const shuffled = (): Pile => createRng(`great-remainder/21/${Date.now().toString(36)}/${(shuffles++).toString(36)}`).shuffle(Array.from({ length: SHOW_DECK }, (_, c) => c));

export function TwentyOneShow({ ctx }: { ctx: ActContext }) {
  const brisk = ctx.settings.pacing === "brisk";
  const [phase, setPhase] = useState<Phase>("invite");
  const [first] = useState(shuffled);
  const cards = useCardDeal({ start: first, running: ctx.running, brisk, active: phase !== "invite" });
  const moment = useMoment(phase, ctx.running);
  const finalPile = cards.piles[cards.piles.length - 1];
  const card = finalPile[middlePlace(SHOW_DECK)];
  const name = ctx.magician.label;
  const riseFor = brisk ? 1.6 : 2.6;

  const enter = (to: Phase) => {
    setPhase(to);
    if (to === "deal") sfx.riffle(1.4);
    if (to === "rise") {
      sfx.whoosh(riseFor * 0.6);
      window.setTimeout(() => sfx.flip(), riseFor * 400);
    }
    if (to === "ask") {
      sfx.cymbal();
      sfx.chime();
      ctx.share({ card, places: cards.piles.map((p) => p.indexOf(card)) });
      ctx.showSeen();
    }
    if (to === "cheer") sfx.applause();
  };

  const choose = (column: number) => {
    if (phase !== "deal" || cards.phase !== "choose") return;
    cards.choose(column);
  };

  // Once the third gather is done, the finale begins by itself.
  useAfter(phase === "deal" && cards.phase === "done" ? "done" : null, 0.3, () => enter("rise"));
  useAfter(phase === "rise" ? phase : null, riseFor + 0.3, () => enter("ask"));

  const next: Record<Phase, (() => void) | null> = {
    invite: () => enter("deal"),
    deal: null,
    rise: () => enter("ask"),
    ask: null,
    cheer: () => ctx.go("reveal"),
    again: () => {
      cards.restart(shuffled());
      enter("deal");
    },
  };
  useAdvanceKey(next[phase]);
  useKeys((event) => {
    const k = Number(event.key);
    if (k >= 1 && k <= 3) choose(k - 1);
  }, ctx.running && phase === "deal");

  const rising = phase === "rise" ? { card, amount: ease((moment - 0.2) / (riseFor * 0.7)), turn: ease((moment - riseFor * 0.45) / (riseFor * 0.35)) } : phase === "ask" || phase === "cheer" || phase === "again" ? { card, amount: 1, turn: 1 } : null;
  const pose = phase === "invite" ? POSES.welcome : phase === "deal" ? POSES.present : phase === "rise" || phase === "ask" ? POSES.conjure : phase === "cheer" ? POSES.bow : POSES.welcome;
  const choosing = phase === "deal" && cards.phase === "choose";

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={MAGICIAN}
      focus={{ x: 800, y: 560 }}
      spotRadius={470}
      running={ctx.running}
      label={
        rising
          ? `The ${CURIOSITIES[card]} rises out of the middle of the pile, turning face up.`
          : `${name} deals twenty-one picture cards into three columns on velvet banners.`
      }
      ribbon={phase === "ask" ? `THE ${CURIOSITIES[card].toUpperCase()}!` : rising ? "THE MIDDLE CARD RISES" : phase === "deal" ? (choosing ? "WHICH COLUMN?" : ["FIRST DEAL", "SECOND DEAL", "LAST DEAL"][cards.round]) : "PICK A CARD · ANY CARD"}
      billing="Act four · 21 Cards · three deals, three columns, one card"
      inLeft={phase === "invite" ? (inks) => <CardFan inks={inks} /> : undefined}
      props={(inks, time) =>
        phase === "invite" ? null : <DealtTable inks={inks} size={SHOW_DECK} pile={cards.pile} dealt={cards.dealt} gather={cards.gathered} lit={cards.lit} rising={rising} onColumn={choosing ? choose : undefined} time={time} />
      }
    />
  );

  return (
    <Scene theatre={theatre} label="The Show">
      {ctx.header}
      <p className={styles.kicker}>Act four · The Show</p>
      <h2 className={styles.heading}>21 Cards</h2>
      <Patter speaker={name}>{patter(phase, cards.round, choosing, CURIOSITIES[card])}</Patter>

      {phase === "deal" && <ColumnLists pile={cards.pile} dark={ctx.dark} chosen={cards.lit} onChoose={choosing ? choose : undefined} />}

      <div className={styles.actions}>
        {phase === "invite" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("deal")}>
            Deal them out <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "rise" && (
          <button type="button" className={styles.button} onClick={() => enter("ask")}>
            Skip the flourish <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "ask" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => enter("cheer")} autoFocus>
              Yes, that&rsquo;s my card!
            </button>
            <button type="button" className={styles.button} onClick={() => enter("again")}>
              No&hellip;
            </button>
          </>
        )}
        {phase === "cheer" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => ctx.go("reveal")} autoFocus>
              How did you do that? <span className={styles.keyHint}>Space</span>
            </button>
            <button type="button" className={styles.button} onClick={next.again!}>
              Another card
            </button>
          </>
        )}
        {phase === "again" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={next.again!} autoFocus>
              Shuffle and deal again <span className={styles.keyHint}>Space</span>
            </button>
            <button type="button" className={styles.button} onClick={() => ctx.go("reveal")}>
              Show me how it works
            </button>
          </>
        )}
      </div>
      {choosing && <p className={styles.small}>Point with the buttons, a click on its banner, or the keys 1, 2 and 3.</p>}
    </Scene>
  );
}

function patter(phase: Phase, round: number, choosing: boolean, card: string) {
  switch (phase) {
    case "invite":
      return (
        <>
          <Line>Twenty-one curiosities from my trunk, no two alike. I shall deal them into three columns, face up.</Line>
          <Line>Choose one with your eyes only, and never tell me which. Just point at its column when I ask.</Line>
        </>
      );
    case "deal":
      if (!choosing) return <Line>{["Watch them fly. Pick your card as they land.", "Again, in a new order. Find your card.", "One last time. Where is it now?"][round]}</Line>;
      return (
        <>
          <Line>{["Got one? Which column is it in?", "And now, which column?", "Last time: which column?"][round]}</Line>
          <Line aside>{NUMERALS.join(", ")}: the columns are listed below, every card by name.</Line>
        </>
      );
    case "rise":
      return <Line>Three deals, three answers. Nothing up my sleeve, nothing in my hands. Rise, please&hellip;</Line>;
    case "ask":
      return <Line>The {card}! Is that your card?</Line>;
    case "cheer":
      return (
        <>
          <Line>Out of the very middle of the pile. Thank you, thank you!</Line>
          <Line aside>Three deals were no accident, nor was the middle. The curtain will tell you why.</Line>
        </>
      );
    case "again":
      return <Line>Not yours? Then a column went astray somewhere, which happens when the cards fly fast. Let&rsquo;s shuffle and try once more.</Line>;
  }
}
