"use client";

import { useState } from "react";
import { CORRECTING, liarEngine, type LiarAnswer } from "@/lib/great-remainder/liar";
import { GearMachine } from "../../art/GearMachine";
import { POSES } from "../../art/magician/rig";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { Theatre } from "../../theatre/Theatre";
import { useCrank } from "../../theatre/useCrank";
import { NumberAnswer } from "../../ui/NumberAnswer";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import reveal from "../boomerang/reveal.module.css";
import { LessonList } from "../LessonList";
import type { ActContext } from "../types";
import { useApprentice } from "../useApprentice";
import { LIAR_MACHINE } from "./LiarShow";
import liar from "./liar.module.css";

/*
 * Act seven, the Apprentice track. Four volunteers: is anyone lying? Five
 * volunteers: who, and what was the number? With hints on, the machine and
 * its spare gears stand open, the volunteers' answers hang on its tags, and
 * the crank is the player's.
 */

const MAGICIAN = { x: 1330, y: 690, scale: 0.66 };
/** "Someone lied" in the four-gear lesson, where nobody can say who. */
const SOMEONE = -1;

export function LiarApprentice({ ctx }: { ctx: ActContext }) {
  const track = useApprentice(liarEngine, ctx);
  const crank = useCrank({ keys: ctx.running && track.hintVisible });
  const [liarPick, setLiarPick] = useState<number | null | undefined>(undefined);
  const [reply, setReply] = useState("");
  const a = track.attempt;
  const name = ctx.magician.label;
  const detectOnly = !!a && a.given.moduli.length < CORRECTING.length;

  const clear = () => {
    setLiarPick(undefined);
    setReply("");
  };
  const answer = (pick: number | null, number: number | null) => {
    if (!a || a.verdict) return;
    track.submit({ liar: pick, number });
    if (a.answer.liar !== null && ((detectOnly && pick !== null) || (pick === a.answer.liar && number === a.answer.number))) ctx.award("caught-you");
  };
  const next = () => {
    clear();
    if (a?.milestone === "lesson") track.leave();
    else track.next();
  };
  useAdvanceKey(a?.verdict ? next : null);

  const verdict = a?.verdict;
  const claims = a ? Object.fromEntries(a.given.moduli.map((m, i) => [m, a.given.remainders[i]])) : undefined;
  const caughtOut = verdict && a.answer.liar !== null && a.answer.liar >= 0 && !detectOnly ? CORRECTING[a.answer.liar] : null;

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={!a ? POSES.welcome : verdict ? (verdict.correct ? POSES.bow : POSES.accuse) : POSES.concentrate}
      at={MAGICIAN}
      curtain={track.hintVisible || verdict ? 1 : 0}
      focus={{ x: 900, y: 560 }}
      spotRadius={620}
      running={ctx.running}
      label={a ? `The volunteers' answers: ${a.given.remainders.map((r, i) => `${r} by ${a.given.moduli[i]}`).join(", ")}.` : `${name} waits for the apprentice.`}
      ribbon={!a ? "THE APPRENTICE" : verdict ? (a.answer.liar === null ? "AN HONEST HOUSE" : "CAUGHT!") : "WHO FIBBED?"}
      billing="Act seven · The Liar's Gear · now you catch them"
      upstage={
        a && (track.hintVisible || verdict)
          ? (inks) => (
              <g>
                <GearMachine
                  inks={inks}
                  {...LIAR_MACHINE}
                  turns={verdict ? (a.answer.number ?? crank.turns) : crank.turns}
                  cutaway={1}
                  spares={detectOnly ? 1 : 2}
                  claims={claims}
                  glowing={caughtOut}
                />
                {!verdict && crank.handle(LIAR_MACHINE)}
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
        <p className={styles.kicker}>Act seven · The Apprentice</p>
        <h2 className={styles.heading}>Catch the fibber</h2>
        <Patter speaker={name}>
          <Line>Your turn to stand at the machine. The volunteers call out their answers; one of them might be telling fibs.</Line>
        </Patter>
        <LessonList
          lessons={liarEngine.lessons}
          progress={ctx.progress}
          mastery={liarEngine.masteryPerformances}
          hints={track.hints}
          onStart={(stage) => {
            clear();
            track.start(stage);
          }}
        />
      </Scene>
    );
  }

  const lesson = a.stage.kind === "lesson" ? liarEngine.lessons.find((l) => l.id === (a.stage as { lesson: string }).lesson) : undefined;
  const right = a.answer as LiarAnswer;

  return (
    <Scene theatre={theatre} label="The Apprentice">
      {ctx.header}
      <p className={styles.kicker}>{lesson ? `Lesson · ${lesson.title}` : "Performance"}</p>
      <h2 className={styles.heading}>{lesson ? `${a.streak} of ${lesson.needed} in a row` : "Who fibbed?"}</h2>

      <div className={reveal.callouts} aria-label="What the volunteers say">
        {a.given.moduli.map((m, i) => (
          <div key={m} className={reveal.callout} data-state={verdict && right.liar === i ? "bad" : undefined}>
            <span>by {m}</span>
            <strong>{a.given.remainders[i]}</strong>
          </div>
        ))}
      </div>

      {detectOnly ? (
        <div className={styles.actions}>
          <button type="button" className={styles.button} data-primary={liarPick === null ? "" : undefined} disabled={!!verdict} onClick={() => answer(null, null)}>
            Everyone is honest
          </button>
          <button type="button" className={styles.button} disabled={!!verdict} onClick={() => answer(SOMEONE, null)}>
            Somebody fibbed!
          </button>
        </div>
      ) : (
        <>
          <fieldset className={liar.pick} disabled={!!verdict}>
            <legend className={styles.small}>Who fibbed?</legend>
            <label className={liar.option}>
              <input type="radio" name="liar" checked={liarPick === null} onChange={() => setLiarPick(null)} />
              <span>Nobody</span>
            </label>
            {a.given.moduli.map((m, i) => (
              <label key={m} className={liar.option}>
                <input type="radio" name="liar" checked={liarPick === i} onChange={() => setLiarPick(i)} />
                <span>by {m}</span>
              </label>
            ))}
          </fieldset>
          <NumberAnswer
            autoFocus
            value={reply}
            onChange={setReply}
            onSubmit={() => liarPick !== undefined && reply !== "" && answer(liarPick, Number(reply))}
            label="The true number"
            keypad={ctx.settings.entry === "keypad"}
            disabled={!!verdict}
          />
        </>
      )}

      {verdict && (
        <p className={reveal.verdict} data-good={verdict.correct ? "" : undefined} data-bad={verdict.correct ? undefined : ""} role="status">
          {verdict.correct
            ? a.milestone === "mastered"
              ? "Mastered! No fib will ever get past you."
              : a.milestone === "lesson"
                ? "Lesson passed!"
                : right.liar === null
                  ? "Right: an honest crowd."
                  : "Caught them!"
            : right.liar === null
              ? `Nobody fibbed. The number was ${right.number ?? "fine"}.`
              : detectOnly
                ? "Somebody fibbed: no number below 105 fits all four."
                : `The ${CORRECTING[right.liar]}-gear fibbed, and the number was ${right.number}.`}
        </p>
      )}

      <div className={styles.actions}>
        {!verdict ? (
          <>
            {!detectOnly && (
              <button type="button" className={styles.button} data-primary disabled={liarPick === undefined || reply === ""} onClick={() => answer(liarPick ?? null, Number(reply))}>
                Accuse <span className={styles.keyHint}>Enter</span>
              </button>
            )}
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
