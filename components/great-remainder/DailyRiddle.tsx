"use client";

import { useMemo, useRef, useState } from "react";
import { Results } from "@/components/kit/Results";
import { ShareButton } from "@/components/kit/ShareButton";
import { usePlayScreen } from "@/components/kit/shell-context";
import { greatRemainderManifest } from "@/lib/great-remainder/manifest";
import { afterRiddle, getProgress, updateProgress, useProgress } from "@/lib/great-remainder/progress";
import { conditionsMet, dailyRiddle, RIDDLE_TRIES, riddleShare } from "@/lib/great-remainder/riddle";
import { POSES } from "./art/magician/rig";
import { Dial } from "./art/Props";
import styles from "./GreatRemainder.module.css";
import { useDark, useMagician, useStageVisible } from "./hooks";
import { CheckIcon } from "./icons";
import riddleStyles from "./riddle.module.css";
import { sfx } from "./sound";
import { Theatre } from "./theatre/Theatre";
import { NumberAnswer } from "./ui/NumberAnswer";
import { Line, Patter } from "./ui/Patter";
import { Scene } from "./ui/Scene";

/*
 * The Daily Riddle: one remainder riddle a day, the same for everyone. The
 * three counts hang over the stage on dials; the player has six tries, and
 * each wrong one says which of the counts it already gets right.
 */

export function DailyRiddle({ onMenu }: { onMenu: () => void }) {
  const progress = useProgress();
  const dark = useDark();
  const magician = useMagician();
  const running = useStageVisible();
  const riddle = useMemo(() => dailyRiddle(), []);
  const [practice] = useState(() => !!getProgress().daily[riddle.key]);
  const [guesses, setGuesses] = useState<number[]>([]);
  const [guess, setGuess] = useState("");
  const [paused, setPaused] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [closed, setClosed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hints = progress.settings.hints;

  const solved = guesses.includes(riddle.answer);
  const over = solved || guesses.length >= RIDDLE_TRIES;
  const share = riddleShare(riddle, { solved, tries: guesses.length });
  const scene = riddle.scene;

  const restart = () => {
    setGuesses([]);
    setGuess("");
    setClosed(false);
    setUnlocked([]);
  };

  usePlayScreen({
    screen: over && !closed ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [],
    losesProgress: !over && guesses.length > 0 && !practice,
    roundName: "today's riddle",
    onMenu,
  });

  const submit = () => {
    if (over || guess === "") return;
    const value = Number(guess);
    const next = [...guesses, value];
    setGuesses(next);
    setGuess("");
    const done = value === riddle.answer || next.length >= RIDDLE_TRIES;
    if (value === riddle.answer) {
      sfx.cymbal();
      sfx.applause();
    } else sfx.boing();
    if (done && !practice) {
      const won = value === riddle.answer;
      setUnlocked(updateProgress((p) => afterRiddle(p, riddle.key, { solved: won, tries: next.length, share: riddleShare(riddle, { solved: won, tries: next.length }) })));
    }
    input.current?.focus();
  };

  const last = guesses.at(-1);
  const met = last !== undefined && !solved ? conditionsMet(riddle, last) : null;

  const theatre = (
    <Theatre
      dark={dark}
      variant={magician}
      pose={solved ? POSES.bow : over ? POSES.welcome : guesses.length ? POSES.concentrate : POSES.present}
      at={{ x: 1300, y: 690, scale: 0.72 }}
      focus={{ x: 880, y: 560 }}
      spotRadius={560}
      running={running && !paused}
      label={`Three dials over the stage: ${riddle.divisors.map((d, i) => `${riddle.remainders[i]} left over in ${scene.rows} of ${d}`).join(", ")}.`}
      ribbon={solved ? `${riddle.answer} ${scene.things.toUpperCase()}!` : `DAILY RIDDLE #${riddle.number}`}
      billing={`The riddle of the ${scene.things} · one a day, the same for everyone`}
      props={(inks) => (
        <g>
          {riddle.divisors.map((d, i) => (
            <Dial key={d} inks={inks} x={640 + i * 170} y={560} divisor={d} value={riddle.remainders[i]} size={1.1} />
          ))}
        </g>
      )}
    />
  );

  return (
    <>
      <Scene theatre={theatre} label="Daily Riddle">
        <p className={styles.kicker}>
          Daily Riddle #{riddle.number}
          {practice ? " · practice" : ""}
        </p>
        <h2 className={styles.heading}>The riddle of the {scene.things}</h2>
        <Patter speaker={magician.label}>
          <Line>{scene.line}.</Line>
          <Line>{riddle.divisors.map((d, i) => `${i === 0 ? "In" : "in"} ${scene.rows} of ${d}, ${riddle.remainders[i]} ${riddle.remainders[i] === 1 ? "is" : "are"} left over`).join("; ")}.</Line>
          <Line>
            There are between {riddle.min} and {riddle.max}. How many {scene.things} are there?
          </Line>
        </Patter>

        <ol className={riddleStyles.tries} aria-label={`${RIDDLE_TRIES - guesses.length} tries left`}>
          {Array.from({ length: RIDDLE_TRIES }, (_, i) => {
            const g = guesses[i];
            const marks = g !== undefined ? conditionsMet(riddle, g) : null;
            return (
              <li key={i} className={riddleStyles.try} data-state={g === undefined ? undefined : g === riddle.answer ? "right" : "wrong"}>
                <span className={riddleStyles.tryNumber}>{g ?? ""}</span>
                {marks && g !== riddle.answer && hints !== "off" && (
                  <span className={riddleStyles.marks}>
                    {marks.map((ok, j) => (
                      <span key={j} className={riddleStyles.mark} data-ok={ok ? "" : undefined} title={`${scene.rows} of ${riddle.divisors[j]}`}>
                        {ok ? <CheckIcon size={10} /> : null}÷{riddle.divisors[j]}
                      </span>
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        {met && hints !== "off" && (
          <p className={styles.small} role="status">
            {last}{" "}
            {met.every((ok) => !ok)
              ? "misses every count."
              : `fits ${met.filter(Boolean).length === 1 ? "the count" : "the counts"} in ${scene.rows} of ${riddle.divisors.filter((_, i) => met[i]).join(" and ")}, but not the rest.`}
            {(last ?? 0) < riddle.min || (last ?? 0) > riddle.max ? ` And it's outside ${riddle.min} to ${riddle.max}.` : ""}
          </p>
        )}

        {!over && (
          <div className={styles.actions}>
            <NumberAnswer ref={input} autoFocus value={guess} onChange={setGuess} onSubmit={submit} label={`How many ${scene.things}?`} keypad={progress.settings.entry === "keypad"} />
            <button type="button" className={styles.button} data-primary onClick={submit} disabled={guess === ""}>
              Say it <span className={styles.keyHint}>Enter</span>
            </button>
          </div>
        )}
        {over && closed && (
          <div className={styles.actions}>
            <ShareButton text={share} label="Share" className={styles.button} />
            <button type="button" className={styles.button} onClick={onMenu}>
              Game menu
            </button>
          </div>
        )}
      </Scene>
      {over && !closed && (
        <Results
          title={solved ? "Riddle solved!" : "The hat stays shut"}
          tone={solved ? "win" : "loss"}
          kicker={`Daily Riddle #${riddle.number}${practice ? " · practice" : ""}`}
          playAgainLabel={practice ? "Try it again" : "Practise it again"}
          onPlayAgain={restart}
          onMenu={onMenu}
          unlocked={{ gameId: greatRemainderManifest.id, ids: unlocked }}
          extras={[
            { label: "Share", node: <ShareButton text={share} label="Share" className={styles.button} /> },
            { label: "See the riddle", onSelect: () => setClosed(true) },
          ]}
        >
          <p className={styles.prose}>
            {solved ? `${riddle.answer} ${scene.things}, in ${guesses.length} ${guesses.length === 1 ? "try" : "tries"}.` : `There were ${riddle.answer} ${scene.things}.`} A new riddle comes at
            midnight.
          </p>
        </Results>
      )}
    </>
  );
}
