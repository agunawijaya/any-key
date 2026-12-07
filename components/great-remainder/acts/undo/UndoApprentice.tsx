"use client";

import { useEffect, useRef, useState } from "react";
import { label, show, undoEngine, type UndoGiven } from "@/lib/great-remainder/undo";
import { POSES } from "../../art/magician/rig";
import { ValveRow } from "../../art/UndoMachine";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { clamp01, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { NumberAnswer } from "../../ui/NumberAnswer";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import reveal from "../boomerang/reveal.module.css";
import { LessonList } from "../LessonList";
import type { ActContext } from "../types";
import { useApprentice } from "../useApprentice";
import undoStyles from "./undo.module.css";

/*
 * Act three, the Apprentice track. The audience calls out its chain of sums
 * and where it ended; the apprentice runs it backwards in their head and
 * names the start. Chains grow from one sum to the full 1978 six. With hints
 * on, the valve plates are already turned over to their opposites.
 */

const MAGICIAN = { x: 1400, y: 690, scale: 0.66 };

export function UndoApprentice({ ctx }: { ctx: ActContext }) {
  const track = useApprentice(undoEngine, ctx);
  const [reply, setReply] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const a = track.attempt;
  const verdict = a?.verdict;
  const moment = useMoment(verdict ? "answered" : "asking", ctx.running);
  const name = ctx.magician.label;

  const say = () => {
    if (!a || a.verdict || reply === "") return;
    track.submit(Number(reply));
    sfx.gurgle(1.2);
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

  const given: UndoGiven | undefined = a?.given;
  const turned = verdict ? 1 : track.hintVisible ? 1 : 0;
  const scale = given ? Math.min(0.9, 680 / ((given.chain.length + 1) * 150 + 140)) : 0.8;

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={!a ? POSES.welcome : verdict ? (verdict.correct ? POSES.bow : POSES.accuse) : POSES.concentrate}
      at={MAGICIAN}
      focus={{ x: 860, y: 600 }}
      spotRadius={520}
      running={ctx.running}
      label={given ? `The audience's chain: ${given.chain.map(label).join(", ")}, ending at ${show(given.result)}.` : `${name} oils the valves.`}
      ribbon={!a ? "THE APPRENTICE" : a.stage.kind === "performance" ? "TONIGHT: THE APPRENTICE!" : "LESSON TIME"}
      billing="Act three · The Undo Machine · now you run it backwards"
      upstage={(inks, time) =>
        given ? (
          <ValveRow
            inks={inks}
            x={900}
            y={600}
            scale={scale}
            chain={given.chain}
            start={verdict ? String(a!.answer) : "?"}
            end={show(given.result)}
            turned={turned}
            home={verdict ? clamp01(moment / 1.2) : 0}
            time={time}
          />
        ) : null
      }
    />
  );

  if (!a) {
    return (
      <Scene theatre={theatre} label="The Apprentice">
        {ctx.header}
        <p className={styles.kicker}>Act three · The Apprentice</p>
        <h2 className={styles.heading}>Your turn</h2>
        <Patter speaker={name}>
          <Line>Now you&rsquo;re the machine. The audience tells you its sums and where it ended up; you work back to where it started.</Line>
        </Patter>
        <LessonList
          lessons={undoEngine.lessons}
          progress={ctx.progress}
          mastery={undoEngine.masteryPerformances}
          hints={track.hints}
          onStart={(stage) => {
            setReply("");
            track.start(stage);
          }}
        />
      </Scene>
    );
  }

  const lesson = a.stage.kind === "lesson" ? undoEngine.lessons.find((l) => l.id === (a.stage as { lesson: string }).lesson) : undefined;

  return (
    <Scene theatre={theatre} label="The Apprentice">
      {ctx.header}
      <p className={styles.kicker}>{lesson ? `Lesson · ${lesson.title}` : "Performance"}</p>
      <h2 className={styles.heading}>{lesson ? `${a.streak} of ${lesson.needed} in a row` : "Where did they start?"}</h2>

      <ChainCall given={given!} />

      <NumberAnswer
        ref={input}
        autoFocus
        value={reply}
        onChange={setReply}
        onSubmit={verdict ? next : say}
        label="The number they started with"
        keypad={ctx.settings.entry === "keypad"}
        disabled={!!verdict}
      />

      {verdict && (
        <p className={reveal.verdict} data-good={verdict.correct ? "" : undefined} data-bad={verdict.correct ? undefined : ""} role="status">
          {verdict.correct
            ? a.milestone === "mastered"
              ? "Mastered! You can run anything backwards."
              : a.milestone === "lesson"
                ? "Lesson passed!"
                : "Right! Home in one."
            : verdict.near
              ? `Close: ${a.answer}. Undo the last sum first.`
              : `Not quite. It started at ${a.answer}.`}
        </p>
      )}
      {track.hintVisible && !verdict && <p className={styles.small}>The valve plates on stage are turned over: read them from the end, right to left.</p>}

      <div className={styles.actions}>
        {!verdict ? (
          <>
            <button type="button" className={styles.button} data-primary onClick={say} disabled={reply === ""}>
              Say it <span className={styles.keyHint}>Enter</span>
            </button>
            {track.hints === "on-request" && !a.hinted && (
              <button type="button" className={styles.button} onClick={track.hint}>
                Turn the plates over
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

/** The audience's chain, as it calls it out: start, each sum, the end. */
export function ChainCall({ given }: { given: UndoGiven }) {
  return (
    <ol className={undoStyles.steps} aria-label={`They started somewhere, then ${given.chain.map(label).join(", ")}, and ended at ${show(given.result)}`}>
      <li data-start="">?</li>
      {given.chain.map((step, i) => (
        <li key={i}>{label(step)}</li>
      ))}
      <li data-end="">{show(given.result)}</li>
    </ol>
  );
}
