"use client";

import { useState } from "react";
import { balancedDigits, fromMiddle, GERGONNE_DECK, nextPlace, plainDigits, SHOW_DECK, slotsFor, MIDDLE_SLOT, type Trit } from "@/lib/great-remainder/twenty-one";
import { CURIOSITIES, PlaceLadder, TritRegister } from "../../art/Deck";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { Theatre } from "../../theatre/Theatre";
import ui from "../../ui/ui.module.css";
import { Line, Patter, Steps } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import cards from "./twenty-one.module.css";

/*
 * Act four, the Reveal. The pile drawn as a ladder of places with the middle
 * in gold, and the card's distance from the middle on three brass windows in
 * balanced base three: above, level or below, worth nine, three and one. Each
 * deal slides the digits along and drops a "level" in at the front, so three
 * deals level all three. Then Gergonne's 27 cards, in plain base three, where
 * the player sends a card to any place they like.
 */

const STEPS = ["middle", "digits", "deals", "why", "gergonne", "names"] as const;
type Step = (typeof STEPS)[number];
const MAGICIAN = { x: 1400, y: 690, scale: 0.7 };
const LADDER = { x: 600, top: 330 };
const REGISTER = { x: 1000, y: 470 };
const SLOT_NAMES = ["on top", "in the middle", "underneath"];
const DEFAULT_PLACES = [3, 8, 9, 10];

/** The places a card could still be in after `deals` deals with its column in the middle. */
function bandAfter(deals: number): [number, number] {
  let lo = 0;
  let hi = SHOW_DECK - 1;
  for (let k = 0; k < deals; k++) {
    lo = nextPlace(lo, MIDDLE_SLOT, SHOW_DECK);
    hi = nextPlace(hi, MIDDLE_SLOT, SHOW_DECK);
  }
  return [lo, hi];
}

const say = (t: Trit) => (t < 0 ? "above" : t > 0 ? "below" : "level");

/** The windows' worth written out as a sum: −9 + 3 + 0. */
const sumOf = (digits: Trit[]) =>
  digits
    .map((t, i) => t * [9, 3, 1][i])
    .map((v, i) => (i === 0 ? (v < 0 ? `−${-v}` : String(v)) : v < 0 ? `− ${-v}` : `+ ${v}`))
    .join(" ");

export function TwentyOneReveal({ ctx }: { ctx: ActContext }) {
  const [at, setAt] = useState(0);
  const step: Step = STEPS[at];
  const card = ctx.shared.card ?? 8;
  const places = ctx.shared.places?.length === 4 ? ctx.shared.places : DEFAULT_PLACES;
  const [deals, setDeals] = useState(0);
  const [target, setTarget] = useState(20);
  const [typed, setTyped] = useState("20");
  const name = ctx.magician.label;
  const last = at === STEPS.length - 1;

  const shownDeals = step === "middle" || step === "why" ? 3 : step === "digits" ? 0 : deals;
  const place = places[shownDeals];
  const digits = balancedDigits(fromMiddle(place, SHOW_DECK));
  const gergonne = step === "gergonne";

  const goTo = (to: number) => {
    setAt(to);
    setDeals(0);
    sfx.page();
    if (to === STEPS.length - 1) ctx.revealSeen();
  };
  const forward = () => {
    if (step === "deals" && deals < 3) {
      setDeals(deals + 1);
      sfx.riffle(0.5);
      return;
    }
    if (last) {
      ctx.revealSeen();
      ctx.go("apprentice");
    } else goTo(at + 1);
  };
  useAdvanceKey(forward);

  const send = () => {
    const n = Number(typed);
    if (Number.isInteger(n) && n >= 1 && n <= GERGONNE_DECK) {
      setTarget(n);
      sfx.chime();
    }
  };

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={step === "names" ? POSES.bow : POSES.present}
      at={MAGICIAN}
      focus={{ x: 820, y: 580 }}
      spotRadius={520}
      running={ctx.running}
      label={
        gergonne
          ? `Twenty-seven places; the ${target}th is ${plainDigits(target - 1).join(" ")} in base three.`
          : `The ${CURIOSITIES[card]} at place ${place + 1} of 21; its distance from the middle reads ${digits.map(say).join(", ")}.`
      }
      ribbon={gergonne ? `PLACE ${target} · ${plainDigits(target - 1).join(" ")} IN BASE THREE` : shownDeals === 3 ? "ALL LEVEL: THE MIDDLE CARD" : "ABOVE · LEVEL · BELOW"}
      billing="Act four · 21 Cards · counting in threes"
      props={(inks) => (
        <g>
          {gergonne ? (
            <>
              <PlaceLadder inks={inks} x={LADDER.x} top={LADDER.top} size={GERGONNE_DECK} place={target - 1} card={card} band={[target - 1, target - 1]} />
              <TritRegister inks={inks} x={REGISTER.x} y={REGISTER.y} digits={plainDigits(target - 1)} balanced={false} labels={["nines", "threes", "ones"]} />
            </>
          ) : (
            <>
              <PlaceLadder inks={inks} x={LADDER.x} top={LADDER.top} size={SHOW_DECK} place={place} card={card} band={bandAfter(shownDeals)} />
              <TritRegister inks={inks} x={REGISTER.x} y={REGISTER.y} digits={digits} balanced labels={["nines", "threes", "ones"]} fresh={step === "deals" && deals > 0 ? 0 : null} />
            </>
          )}
        </g>
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Reveal">
      {ctx.header}
      <p className={styles.kicker}>Act four · The Reveal</p>
      <h2 className={styles.heading}>Counting in threes</h2>
      <Steps count={STEPS.length} at={at} label="The Reveal" />
      <Patter speaker={name}>{patter(step, CURIOSITIES[card], places, deals, target)}</Patter>

      {step === "deals" && (
        <p className={cards.digits} aria-label={`Place ${place + 1}: ${digits.map(say).join(", ")}`}>
          place {place + 1} · {digits.map(say).join(" · ")}
        </p>
      )}

      {gergonne && (
        <form
          className={cards.slots}
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <label className={styles.small}>
            Send the card to place{" "}
            <input className={`${ui.input}`} inputMode="numeric" value={typed} onChange={(event) => setTyped(event.target.value.replace(/[^0-9]/g, "").slice(0, 2))} aria-label="A place from 1 to 27" />
          </label>
          <button type="submit" className={styles.button}>
            Work it out
          </button>
          <p className={styles.small} style={{ flexBasis: "100%" }}>
            {slotsFor(target - 1)
              .map((slot, k) => `Deal ${k + 1}: their column ${SLOT_NAMES[slot]}`)
              .join(" · ")}
          </p>
        </form>
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => goTo(at - 1)} disabled={at === 0}>
          Back
        </button>
        <button type="button" className={styles.button} data-primary onClick={forward}>
          {step === "deals" && deals < 3 ? `Deal ${["one", "two", "three"][deals]}` : last ? "Become my apprentice" : "Next"} <span className={styles.keyHint}>Space</span>
        </button>
      </div>
    </Scene>
  );
}

function patter(step: Step, card: string, places: number[], deals: number, target: number) {
  const start = places[0];
  const d = fromMiddle(start, SHOW_DECK);
  const startDigits = balancedDigits(d);
  switch (step) {
    case "middle":
      return (
        <>
          <Line>Twenty-one cards make a pile with twenty-one places. The middle one, the 11th, has ten cards above it and ten below. That&rsquo;s where your {card} ended up.</Line>
          <Line>The question is how three little answers pushed it there from wherever it began.</Line>
        </>
      );
    case "digits":
      return (
        <>
          <Line>
            Your {card} started at place {start + 1}: {d === 0 ? "already in the middle" : `${Math.abs(d)} ${d < 0 ? "above" : "below"} the middle`}.
          </Line>
          <Line>
            I write that distance with three windows worth nine, three and one, each saying above, level or below: {startDigits.map(say).join(", ")}. Check it: {sumOf(startDigits)} = {d}.
          </Line>
        </>
      );
    case "deals":
      return deals === 0 ? (
        <Line>Now deal. When you put the chosen column in the middle of the pile, every window slides one place to the right, the last one falls off, and a &ldquo;level&rdquo; slides in at the front.</Line>
      ) : deals < 3 ? (
        <Line>
          After deal {deals}, the card is at place {places[deals] + 1}, and it can only be in the lit band: {deals === 1 ? "7 places" : "3 places"} out of 21.
        </Line>
      ) : (
        <Line>After the third deal, all three windows say level: no distance at all. The card is the middle one, every time.</Line>
      );
    case "why":
      return (
        <>
          <Line>So the deals aren&rsquo;t luck: 21 places, then 7, then 3, then 1. Each deal divides the uncertainty by three.</Line>
          <Line aside>Three windows can count up to 13 either way, and twenty-one places only need 10. That&rsquo;s why three deals are always enough.</Line>
        </>
      );
    case "gergonne":
      return (
        <>
          <Line>With 27 cards there&rsquo;s a grander version. Count places from 0 and write the one you want in ordinary base three. Its digits are your instructions, read backwards.</Line>
          <Line>
            For place {target}, that&rsquo;s {target - 1} = {plainDigits(target - 1).join("")} in base three. A digit 0 means the column goes on top, 1 in the middle, 2 underneath; the last digit is for the first deal.
          </Line>
        </>
      );
    case "names":
      return (
        <>
          <Line>
            Counting with above, level and below is called <em>balanced ternary</em>; ordinary counting in threes is <em>base three</em>. The old 21-card trick is base three in disguise.
          </Line>
          <Line aside>The French mathematician Joseph Gergonne worked out the general rule, for any number of piles and deals, in his own journal in 1813 and 1814.</Line>
        </>
      );
  }
}
