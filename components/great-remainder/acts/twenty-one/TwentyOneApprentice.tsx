"use client";

import { useState } from "react";
import { columnOf, plainDigits, slotsFor, twentyOneEngine, type Slot } from "@/lib/great-remainder/twenty-one";
import { CURIOSITIES, DealtTable } from "../../art/Deck";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey, useKeys } from "../../hooks";
import { ease, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { NumberAnswer } from "../../ui/NumberAnswer";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import reveal from "../boomerang/reveal.module.css";
import { LessonList } from "../LessonList";
import type { ActContext } from "../types";
import { useApprentice, type Attempt } from "../useApprentice";
import { useCardDeal } from "./useCardDeal";

/*
 * Act four, the Apprentice track. Now the player deals. A volunteer picks a
 * card in secret and points at its column after each deal; the apprentice
 * decides where that column goes in the pile (on top, in the middle or
 * underneath), and at the end counts down to the card. First with 21 cards
 * and the middle every time, then Gergonne's way with 27 cards, sending the
 * card to whatever place the volunteer asks for.
 */

const MAGICIAN = { x: 1360, y: 690, scale: 0.7 };
const NUMERALS = ["I", "II", "III"];
const SLOT_BUTTONS: { slot: Slot; label: string; key: string }[] = [
  { slot: 0, label: "On top", key: "T" },
  { slot: 1, label: "In the middle", key: "M" },
  { slot: 2, label: "Underneath", key: "U" },
];

type Given = Parameters<typeof twentyOneEngine.judge>[0];
type Answer = Parameters<typeof twentyOneEngine.judge>[1];

export function TwentyOneApprentice({ ctx }: { ctx: ActContext }) {
  const track = useApprentice(twentyOneEngine, ctx);
  const [round, setRound] = useState(0);
  const a = track.attempt;
  const name = ctx.magician.label;

  if (!a) {
    const theatre = (
      <Theatre
        dark={ctx.dark}
        variant={ctx.magician}
        pose={POSES.welcome}
        at={MAGICIAN}
        focus={{ x: 800, y: 560 }}
        spotRadius={470}
        running={ctx.running}
        label={`${name} hands you the deck.`}
        ribbon="THE APPRENTICE"
        billing="Act four · 21 Cards · now you deal"
      />
    );
    return (
      <Scene theatre={theatre} label="The Apprentice">
        {ctx.header}
        <p className={styles.kicker}>Act four · The Apprentice</p>
        <h2 className={styles.heading}>Your deal</h2>
        <Patter speaker={name}>
          <Line>The deck is yours. A volunteer will pick a card in secret and point at its column. You decide where each column goes, and find the card at the end.</Line>
        </Patter>
        <LessonList lessons={twentyOneEngine.lessons} progress={ctx.progress} mastery={twentyOneEngine.masteryPerformances} hints={track.hints} onStart={(stage) => track.start(stage)} />
      </Scene>
    );
  }

  return (
    <Performance
      key={`${round}-${a.given.pile.join()}`}
      ctx={ctx}
      attempt={a}
      hint={track.hintVisible}
      canHint={track.hints === "on-request" && !a.hinted}
      onHint={track.hint}
      onSubmit={track.submit}
      onNext={() => {
        setRound((r) => r + 1);
        if (a.milestone === "lesson") track.leave();
        else track.next();
      }}
      onLeave={track.leave}
    />
  );
}

type PerformanceProps = {
  ctx: ActContext;
  attempt: Attempt<Given, Answer>;
  hint: boolean;
  canHint: boolean;
  onHint: () => void;
  onSubmit: (reply: Answer) => void;
  onNext: () => void;
  onLeave: () => void;
};

function Performance({ ctx, attempt: a, hint, canHint, onHint, onSubmit, onNext, onLeave }: PerformanceProps) {
  const { size, secret, target } = a.given;
  const deal = useCardDeal({ start: a.given.pile, running: ctx.running, brisk: true });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [count, setCount] = useState("");
  const verdict = a.verdict;
  const moment = useMoment(verdict ? "rise" : "deal", ctx.running);
  const lesson = a.stage.kind === "lesson" ? twentyOneEngine.lessons.find((l) => l.id === (a.stage as { lesson: string }).lesson) : undefined;
  const pointed = deal.phase === "choose" ? columnOf(deal.pile, secret) : null;
  const finalPile = deal.piles[deal.piles.length - 1];
  const named = verdict ? finalPile[(verdict.reply as Answer).place] : null;
  const wanted = target === null ? null : slotsFor(target);

  const place = (slot: Slot) => {
    if (pointed === null || deal.phase !== "choose") return;
    setSlots([...slots, slot]);
    deal.choose(pointed, slot);
  };
  const say = () => {
    const n = Number(count);
    if (deal.phase !== "done" || verdict || !Number.isInteger(n) || n < 1 || n > size) return;
    onSubmit({ slots, place: n - 1 });
  };
  useAdvanceKey(verdict ? onNext : null);
  useKeys((event) => {
    const pick = SLOT_BUTTONS.find((b) => b.key === event.key.toUpperCase());
    if (pick) place(pick.slot);
  }, ctx.running && deal.phase === "choose");

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={!verdict ? POSES.present : verdict.correct ? POSES.bow : POSES.accuse}
      at={MAGICIAN}
      focus={{ x: 800, y: 560 }}
      spotRadius={470}
      running={ctx.running}
      label={verdict && named !== null ? `The ${CURIOSITIES[named]} rises from place ${(verdict.reply as Answer).place + 1}.` : `You deal ${size} cards into three columns.`}
      ribbon={verdict ? (verdict.correct ? "THEIR CARD!" : "NOT THEIR CARD") : deal.phase === "choose" ? `COLUMN ${NUMERALS[pointed ?? 0]}, THEY SAY` : target !== null ? `PLACE ${target + 1}, PLEASE` : "YOUR DEAL"}
      billing="Act four · 21 Cards · now you deal"
      props={(inks, time) => (
        <DealtTable
          inks={inks}
          size={size}
          pile={deal.pile}
          dealt={deal.dealt}
          gather={deal.gathered}
          lit={pointed}
          rising={named !== null ? { card: named, amount: ease(moment / 1.2), turn: ease((moment - 0.5) / 0.6) } : null}
          time={time}
        />
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Apprentice">
      {ctx.header}
      <p className={styles.kicker}>{lesson ? `Lesson · ${lesson.title}` : "Performance"}</p>
      <h2 className={styles.heading}>{lesson ? `${a.streak} of ${lesson.needed} in a row` : target !== null ? `To place ${target + 1}` : "Find their card"}</h2>

      <Patter speaker="The volunteer">
        <Line>
          {target !== null ? `I've picked a card. Make it turn up at place ${target + 1} from the top, if you can.` : "I've picked a card. I'll point at its column each time."}
          {deal.phase === "choose" && ` It's in column ${NUMERALS[pointed ?? 0]}.`}
        </Line>
      </Patter>

      {deal.phase === "choose" && (
        <div className={styles.actions} role="group" aria-label={`Deal ${deal.round + 1}: where does column ${NUMERALS[pointed ?? 0]} go?`}>
          {SLOT_BUTTONS.map((b) => (
            <button key={b.slot} type="button" className={styles.button} data-primary={b.slot === 1 && target === null ? "" : undefined} onClick={() => place(b.slot)}>
              {b.label} <span className={styles.keyHint}>{b.key}</span>
            </button>
          ))}
        </div>
      )}
      {deal.phase !== "done" && deal.phase !== "choose" && <p className={styles.small}>Dealing{["", " again", " for the last time"][deal.round]}&hellip;</p>}
      {slots.length > 0 && <p className={styles.small}>So far: {slots.map((s) => ["top", "middle", "bottom"][s]).join(", ")}.</p>}

      {hint && wanted && !verdict && (
        <p className={styles.small}>
          Place {target! + 1} has {target} {target === 1 ? "card" : "cards"} above it: {plainDigits(target!).join("")} in base three. Read the digits backwards for the deals:{" "}
          {wanted.map((s) => ["top", "middle", "bottom"][s]).join(", ")}.
        </p>
      )}
      {hint && !wanted && !verdict && <p className={styles.small}>Put their column in the middle every time; at the end, the card is the 11th.</p>}

      {deal.phase === "done" && (
        <>
          <p className={styles.small}>Deal down to which card? Count from the top, 1 to {size}.</p>
          <NumberAnswer autoFocus value={count} onChange={setCount} onSubmit={verdict ? onNext : say} label="Count down to card number" digits={2} keypad={ctx.settings.entry === "keypad"} disabled={!!verdict} />
        </>
      )}

      {verdict && (
        <p className={reveal.verdict} data-good={verdict.correct ? "" : undefined} data-bad={verdict.correct ? undefined : ""} role="status">
          {verdict.correct
            ? a.milestone === "mastered"
              ? "Mastered! The deck does what you tell it."
              : a.milestone === "lesson"
                ? "Lesson passed!"
                : `The ${CURIOSITIES[secret]}: their card!`
            : `Their card was the ${CURIOSITIES[secret]}, at place ${finalPile.indexOf(secret) + 1}.${target !== null && finalPile.indexOf(secret) !== target ? ` They wanted it at ${target + 1}.` : ""}`}
        </p>
      )}

      <div className={styles.actions}>
        {deal.phase === "done" && !verdict && (
          <button type="button" className={styles.button} data-primary onClick={say} disabled={count === ""}>
            Count down <span className={styles.keyHint}>Enter</span>
          </button>
        )}
        {canHint && !verdict && (
          <button type="button" className={styles.button} onClick={onHint}>
            A word in your ear
          </button>
        )}
        {verdict && (
          <button type="button" className={styles.button} data-primary onClick={onNext} autoFocus>
            {a.milestone === "lesson" ? "Back to the lessons" : "Next"} <span className={styles.keyHint}>Space</span>
          </button>
        )}
        <button type="button" className={styles.link} onClick={onLeave}>
          All lessons
        </button>
      </div>
    </Scene>
  );
}
