"use client";

import { useEffect, useRef, useState } from "react";
import { always1089Engine, written, type Always1089Given } from "@/lib/great-remainder/always-1089";
import { Blackboard } from "../../art/Blackboard";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { Theatre } from "../../theatre/Theatre";
import { NumberAnswer } from "../../ui/NumberAnswer";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import reveal from "../boomerang/reveal.module.css";
import { LessonList } from "../LessonList";
import type { ActContext } from "../types";
import { useApprentice } from "../useApprentice";
import always from "./always.module.css";
import { BOARD_AT, ruleLines, WorkingBoard } from "./boards";

/*
 * Act five, the Apprentice track. Someone in the audience calls out a
 * number; the apprentice says where the four sums will end, before anyone
 * does them: 1089 or 0 for three digits, the difference alone, 99 for two,
 * and for four digits one of five totals by the outer-and-inner-pair rule.
 * The hint writes the rule on the board.
 */

const MAGICIAN = { x: 1392, y: 690, scale: 0.7 };

export function Always1089Apprentice({ ctx }: { ctx: ActContext }) {
  const track = useApprentice(always1089Engine, ctx);
  const [reply, setReply] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const a = track.attempt;
  const verdict = a?.verdict;
  const name = ctx.magician.label;

  const say = () => {
    if (!a || a.verdict || reply === "") return;
    track.submit(Number(reply));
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

  const given: Always1089Given | undefined = a?.given;

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={!a ? POSES.welcome : verdict ? (verdict.correct ? POSES.bow : POSES.accuse) : POSES.concentrate}
      at={MAGICIAN}
      focus={{ x: BOARD_AT.x, y: 560 }}
      spotRadius={560}
      daylight="shut"
      running={ctx.running}
      label={given ? `The audience's number, ${written(given.start, given.width)}, chalked on the blackboard${verdict ? ` with the sums worked out beneath it, ending at ${a!.answer}` : ""}.` : `${name} beside a clean blackboard.`}
      ribbon={!a ? "THE APPRENTICE" : a.stage.kind === "performance" ? "TONIGHT: THE APPRENTICE!" : "LESSON TIME"}
      billing="Act five · Always 1089 · now you predict it"
      upstage={(inks) => (
        <Blackboard inks={inks} {...BOARD_AT}>
          {given && <WorkingBoard inks={inks} given={given} solved={!!verdict} hint={track.hintVisible} />}
        </Blackboard>
      )}
    />
  );

  if (!a) {
    return (
      <Scene theatre={theatre} label="The Apprentice">
        {ctx.header}
        <p className={styles.kicker}>Act five · The Apprentice</p>
        <h2 className={styles.heading}>Your turn</h2>
        <Patter speaker={name}>
          <Line>Now you&rsquo;re the one with the envelope. The audience calls out a number; you say where the sums will end before anyone has done them.</Line>
        </Patter>
        <LessonList
          lessons={always1089Engine.lessons}
          progress={ctx.progress}
          mastery={always1089Engine.masteryPerformances}
          hints={track.hints}
          onStart={(stage) => {
            setReply("");
            track.start(stage);
          }}
        />
      </Scene>
    );
  }

  const lesson = a.stage.kind === "lesson" ? always1089Engine.lessons.find((l) => l.id === (a.stage as { lesson: string }).lesson) : undefined;
  const g = given!;

  return (
    <Scene theatre={theatre} label="The Apprentice">
      {ctx.header}
      <p className={styles.kicker}>{lesson ? `Lesson · ${lesson.title}` : "Performance"}</p>
      <h2 className={styles.heading}>{lesson ? `${a.streak} of ${lesson.needed} in a row` : "Where will it end?"}</h2>

      <CalledNumber given={g} />

      <NumberAnswer
        ref={input}
        autoFocus
        value={reply}
        onChange={setReply}
        onSubmit={verdict ? next : say}
        label={g.ask === "difference" ? "The difference" : "Where the sums end"}
        digits={5}
        keypad={ctx.settings.entry === "keypad"}
        disabled={!!verdict}
      />

      {verdict && (
        <p className={reveal.verdict} data-good={verdict.correct ? "" : undefined} data-bad={verdict.correct ? undefined : ""} role="status">
          {verdict.correct
            ? a.milestone === "mastered"
              ? "Mastered! Nine in the middle, every time."
              : a.milestone === "lesson"
                ? "Lesson passed!"
                : "Right! The board agrees."
            : verdict.near
              ? `Close: it's ${a.answer}. Check the board for where it went.`
              : `Not quite: it ends at ${a.answer}.`}
        </p>
      )}
      {track.hintVisible && !verdict && (
        <ul className={always.rules} aria-label="The rule">
          {ruleLines(g).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      <div className={styles.actions}>
        {!verdict ? (
          <>
            <button type="button" className={styles.button} data-primary onClick={say} disabled={reply === ""}>
              Say it <span className={styles.keyHint}>Enter</span>
            </button>
            {track.hints === "on-request" && !a.hinted && (
              <button type="button" className={styles.button} onClick={track.hint}>
                Write the rule up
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

/** The audience's number as it is called out, and what the apprentice must say about it. */
export function CalledNumber({ given }: { given: Always1089Given }) {
  const digits = given.width === 2 ? "two" : given.width === 3 ? "three" : "four";
  return (
    <p className={always.called} aria-label={`The audience calls out ${written(given.start, given.width)}`}>
      <span>The audience calls out</span>
      <strong>{written(given.start, given.width)}</strong>
      <span>{given.ask === "difference" ? "What will the subtraction leave?" : `Reverse, subtract, reverse, add, with ${digits} digits: where does it end?`}</span>
    </p>
  );
}
