"use client";

import { useEffect, useRef, useState } from "react";
import { boomerangEngine, type BoomerangGiven } from "@/lib/great-remainder/boomerang";
import { mod } from "@/lib/great-remainder/arithmetic";
import { GearMachine } from "../../art/GearMachine";
import { POSES } from "../../art/magician/rig";
import { Card, Dial } from "../../art/Props";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { Theatre } from "../../theatre/Theatre";
import { useCrank } from "../../theatre/useCrank";
import { NumberAnswer } from "../../ui/NumberAnswer";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import { LessonList } from "../LessonList";
import type { ActContext } from "../types";
import { useApprentice } from "../useApprentice";
import reveal from "./reveal.module.css";

/*
 * Act one, the Apprentice track. The roles swap: the audience calls out
 * remainders and the player names the number. With hints on, the curtain
 * stays open on the gear machine and the crank is the player's to turn; the
 * magician stands aside and offers a word now and then.
 */

const MACHINE = { x: 860, y: 566, scale: 0.6 };
const MAGICIAN = { x: 1330, y: 690, scale: 0.66 };
const DIAL_X = [640, 790, 940];

export function BoomerangApprentice({ ctx }: { ctx: ActContext }) {
  const track = useApprentice(boomerangEngine, ctx);
  const crank = useCrank({ keys: ctx.running && track.hintVisible });
  const [reply, setReply] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const a = track.attempt;
  const name = ctx.magician.label;

  const say = () => {
    if (!a || a.verdict || reply === "") return;
    track.submit(Number(reply));
  };
  const next = () => {
    setReply("");
    // A lesson just passed goes back to the list, where the next one is waiting.
    if (a?.milestone === "lesson") track.leave();
    else track.next();
  };
  useAdvanceKey(a?.verdict ? next : null);
  useEffect(() => {
    if (a && !a.verdict) input.current?.focus();
  }, [a]);

  const given: BoomerangGiven | undefined = a?.given;
  const verdict = a?.verdict;
  const pose = !a ? POSES.welcome : verdict ? (verdict.correct ? POSES.bow : POSES.accuse) : POSES.present;

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={MAGICIAN}
      curtain={track.hintVisible ? 1 : 0}
      focus={{ x: 820, y: 640 }}
      spotRadius={520}
      running={ctx.running}
      label={given ? `The audience calls out remainders: ${given.remainders.map((r, i) => `${r} by ${given.divisors[i]}`).join(", ")}.` : `${name} waits by the curtain.`}
      ribbon={!a ? "THE APPRENTICE" : a.stage.kind === "performance" ? "TONIGHT: THE APPRENTICE!" : "LESSON TIME"}
      billing="Act one · Boomerang · now you read their minds"
      upstage={
        track.hintVisible
          ? (inks) => (
              <g>
                <GearMachine inks={inks} {...MACHINE} turns={crank.turns} cutaway={1} />
                {crank.handle(MACHINE)}
              </g>
            )
          : undefined
      }
      props={(inks) =>
        given ? (
          <g>
            {given.divisors.map((d, i) => (
              <Dial key={d} inks={inks} x={DIAL_X[i]} y={780} divisor={d} value={given.remainders[i]} size={0.9} />
            ))}
          </g>
        ) : null
      }
      raisedLeft={
        verdict?.correct
          ? (inks) => (
              <g transform="scale(1.2)">
                <Card inks={inks} face number={String(a?.answer)} tilt={6} />
              </g>
            )
          : undefined
      }
    />
  );

  if (!a) {
    return (
      <Scene theatre={theatre} label="The Apprentice">
        {ctx.header}
        <p className={styles.kicker}>Act one · The Apprentice</p>
        <h2 className={styles.heading}>Your turn</h2>
        <Patter speaker={name}>
          <Line>Now you&rsquo;re the magician. The audience calls out the remainders; you name the number.</Line>
        </Patter>
        <LessonList
          lessons={boomerangEngine.lessons}
          progress={ctx.progress}
          mastery={boomerangEngine.masteryPerformances}
          hints={track.hints}
          onStart={(stage) => {
            setReply("");
            track.start(stage);
          }}
        />
      </Scene>
    );
  }

  const lesson = a.stage.kind === "lesson" ? boomerangEngine.lessons.find((l) => l.id === (a.stage as { lesson: string }).lesson) : undefined;
  const replyNumber = verdict ? (verdict.reply as number) : null;

  return (
    <Scene theatre={theatre} label="The Apprentice">
      {ctx.header}
      <p className={styles.kicker}>{lesson ? `Lesson · ${lesson.title}` : "Performance"}</p>
      <h2 className={styles.heading}>{lesson ? `${a.streak} of ${lesson.needed} in a row` : "Read their mind"}</h2>

      <div className={reveal.callouts} aria-label="What the audience says">
        {given!.divisors.map((d, i) => {
          const state = replyNumber === null ? undefined : mod(replyNumber, d) === given!.remainders[i] ? "good" : "bad";
          return (
            <div key={d} className={reveal.callout} data-state={state}>
              <span>by {d}</span>
              <strong>{given!.remainders[i]}</strong>
            </div>
          );
        })}
      </div>
      <p className={styles.small}>{given!.divisors.length === 2 ? `A number from 0 to ${given!.max}.` : `A number from 1 to ${given!.max}.`}</p>

      <NumberAnswer
        ref={input}
        autoFocus
        value={reply}
        onChange={setReply}
        onSubmit={verdict ? next : say}
        label="The audience's number"
        keypad={ctx.settings.entry === "keypad"}
        disabled={!!verdict}
      />

      {verdict && (
        <p className={reveal.verdict} data-good={verdict.correct ? "" : undefined} data-bad={verdict.correct ? undefined : ""} role="status">
          {verdict.correct
            ? a.milestone === "mastered"
              ? "Mastered! The crowd is on its feet."
              : a.milestone === "lesson"
                ? "Lesson passed!"
                : "Right! The crowd gasps."
            : verdict.near
              ? `Close: ${replyNumber} misses one of the remainders. It was ${a.answer}.`
              : `Not quite. It was ${a.answer}.`}
        </p>
      )}
      {track.hintVisible && !verdict && <p className={styles.small}>The gears are yours: turn the crank until the pointers match the calls. Drag the big gear, or hold the left or right arrow key.</p>}

      <div className={styles.actions}>
        {!verdict ? (
          <>
            <button type="button" className={styles.button} data-primary onClick={say} disabled={reply === ""}>
              Say it <span className={styles.keyHint}>Enter</span>
            </button>
            {track.hints === "on-request" && !a.hinted && (
              <button type="button" className={styles.button} onClick={track.hint}>
                Peek at the gears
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
