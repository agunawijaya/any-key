"use client";

import { useEffect, useRef, useState } from "react";
import { mindCardsEngine, SHOW_CARDS, type MindCardsGiven } from "@/lib/great-remainder/mind-cards";
import { POSES } from "../../art/magician/rig";
import { MindCardSpread } from "../../art/MindCards";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { NumberAnswer } from "../../ui/NumberAnswer";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import reveal from "../boomerang/reveal.module.css";
import { LessonList } from "../LessonList";
import type { ActContext } from "../types";
import { useApprentice } from "../useApprentice";
import { HeadChips } from "./CardSheet";
import { MIND_STAGE } from "./MindCardsShow";
import { revealDone, revealFrame, revealSounds } from "./timeline";

/*
 * Act two, the Apprentice track. A volunteer points at the cards their
 * number is on; the apprentice adds up the heads. With hints on, the lock
 * stands under the fan with each tumbler's value engraved beneath it; once
 * the apprentice answers, it springs open on the true number either way.
 */

const MAGICIAN = { x: 1392, y: 690, scale: 0.68 };

export function MindCardsApprentice({ ctx }: { ctx: ActContext }) {
  const track = useApprentice(mindCardsEngine, ctx);
  const [reply, setReply] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const a = track.attempt;
  const verdict = a?.verdict;
  const moment = useMoment(verdict ? "answered" : a ? "asking" : "list", ctx.running);
  const name = ctx.magician.label;

  const say = () => {
    if (!a || a.verdict || reply === "") return;
    track.submit(Number(reply));
    revealSounds(marksFor(a.given).map(Boolean));
  };
  const next = () => {
    setReply("");
    if (a?.milestone === "lesson") track.leave();
    else track.next();
  };
  useAdvanceKey(a?.verdict ? next : null);
  useEffect(() => {
    if (a && !a.verdict) input.current?.focus();
  }, [a]);

  const given: MindCardsGiven | undefined = a?.given;
  const count = given?.cards ?? SHOW_CARDS;
  const marks = given ? marksFor(given) : Array.from({ length: SHOW_CARDS }, () => null);
  const frame = verdict ? revealFrame(moment, count) : revealDone(count);
  const showLock = !!verdict || track.hintVisible;

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={!a ? POSES.welcome : verdict ? (verdict.correct ? POSES.bow : POSES.accuse) : POSES.present}
      at={MAGICIAN}
      focus={{ x: MIND_STAGE.centre.x, y: 600 }}
      spotRadius={470}
      running={ctx.running}
      label={given ? `A volunteer points at the cards headed ${given.chosen.map((p) => 2 ** p).join(", ")}.` : `${name} shuffles the Mind Cards.`}
      ribbon={!a ? "THE APPRENTICE" : a.stage.kind === "performance" ? "TONIGHT: THE APPRENTICE!" : "LESSON TIME"}
      billing="Act two · Mind Cards · now you read their minds"
      props={(inks) => (
        <MindCardSpread
          inks={inks}
          cards={count}
          marks={marks}
          flare={given ? marks.map(() => 1) : marks.map(() => 0)}
          pour={verdict ? frame.pour : marks.map(() => 0)}
          centre={MIND_STAGE.centre}
          cardScale={count > SHOW_CARDS ? 0.78 : 0.84}
          lock={given && showLock ? { ...MIND_STAGE.lock, open: verdict ? frame.open : 0, rise: verdict ? frame.rise : 0, burst: verdict ? frame.burst : 0, number: a!.answer } : undefined}
        />
      )}
    />
  );

  if (!a) {
    return (
      <Scene theatre={theatre} label="The Apprentice">
        {ctx.header}
        <p className={styles.kicker}>Act two · The Apprentice</p>
        <h2 className={styles.heading}>Your turn</h2>
        <Patter speaker={name}>
          <Line>Now you hold the cards. A volunteer points at the ones their number is on; you add the heads and name it.</Line>
        </Patter>
        <LessonList
          lessons={mindCardsEngine.lessons}
          progress={ctx.progress}
          mastery={mindCardsEngine.masteryPerformances}
          hints={track.hints}
          onStart={(stage) => {
            setReply("");
            track.start(stage);
          }}
        />
      </Scene>
    );
  }

  const lesson = a.stage.kind === "lesson" ? mindCardsEngine.lessons.find((l) => l.id === (a.stage as { lesson: string }).lesson) : undefined;

  return (
    <Scene theatre={theatre} label="The Apprentice">
      {ctx.header}
      <p className={styles.kicker}>{lesson ? `Lesson · ${lesson.title}` : "Performance"}</p>
      <h2 className={styles.heading}>{lesson ? `${a.streak} of ${lesson.needed} in a row` : "Read their mind"}</h2>
      <HeadChips chosen={given!.chosen} cards={count} label="The cards the volunteer points at" />
      <p className={styles.small}>{count > SHOW_CARDS ? "Seven cards tonight: a number from 1 to 127." : "A number from 1 to 63."}</p>

      <NumberAnswer
        ref={input}
        autoFocus
        value={reply}
        onChange={setReply}
        onSubmit={verdict ? next : say}
        label="The volunteer's number"
        keypad={ctx.settings.entry === "keypad"}
        disabled={!!verdict}
      />

      {verdict && (
        <p className={reveal.verdict} data-good={verdict.correct ? "" : undefined} data-bad={verdict.correct ? undefined : ""} role="status">
          {verdict.correct
            ? a.milestone === "mastered"
              ? "Mastered! Binary holds no secrets from you."
              : a.milestone === "lesson"
                ? "Lesson passed!"
                : "Right! The lock springs open."
            : verdict.near
              ? `So close: one card out. It was ${a.answer}.`
              : `Not quite. It was ${a.answer}.`}
        </p>
      )}
      {track.hintVisible && !verdict && <p className={styles.small}>The lock&rsquo;s tumblers are marked with each card&rsquo;s head. Add the heads of the lit cards.</p>}

      <div className={styles.actions}>
        {!verdict ? (
          <>
            <button type="button" className={styles.button} data-primary onClick={say} disabled={reply === ""}>
              Say it <span className={styles.keyHint}>Enter</span>
            </button>
            {track.hints === "on-request" && !a.hinted && (
              <button type="button" className={styles.button} onClick={track.hint}>
                Peek at the lock
              </button>
            )}
          </>
        ) : (
          <button type="button" className={styles.button} data-primary onClick={next} autoFocus>
            {a.milestone === "lesson" ? "Back to the lessons" : "Next"} <span className={styles.keyHint}>Space</span>
          </button>
        )}
        <button type="button" className={styles.link} onClick={track.leave}>
          All lessons
        </button>
      </div>
    </Scene>
  );
}

/** For each card in the fan, biggest first: is the volunteer's number on it? */
export const marksFor = (given: MindCardsGiven) => Array.from({ length: given.cards }, (_, i) => given.chosen.includes(given.cards - 1 - i));
