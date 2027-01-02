"use client";

import { useEffect, useRef, useState } from "react";
import { Results } from "@/components/kit/Results";
import { usePlayScreen } from "@/components/kit/shell-context";
import { createRng, type Rng } from "@/lib/kit/rng";
import { ACTS, SPEED_BANDS, type ActId, type SpeedBand } from "@/lib/great-remainder/acts";
import { greatRemainderManifest } from "@/lib/great-remainder/manifest";
import { afterSpeedRound, getProgress, SPEED_DEMON_STREAK, updateProgress, useProgress } from "@/lib/great-remainder/progress";
import { ACT_ENGINES, ACT_SCREENS } from "./acts/registry";
import { POSES } from "./art/magician/rig";
import { Stopwatch, ScoreSlate } from "./art/Stopwatch";
import styles from "./GreatRemainder.module.css";
import { useDark, useEscBack, useMagician, useStageVisible } from "./hooks";
import { sfx } from "./sound";
import speed from "./speed.module.css";
import { Theatre } from "./theatre/Theatre";
import { Line, Patter } from "./ui/Patter";
import { Scene } from "./ui/Scene";

/*
 * Speed Apprentice: a round against the clock, the questions drawn from
 * every act the player has mastered, one act after another. Each act takes
 * part through its own quick question (ADR 0031): its engine sets the
 * question for the band, its screen asks it, its engine judges the reply.
 * An act added later joins in by itself once it is mastered.
 */

export const ROUND_SECONDS = 90;

const BANDS: Record<SpeedBand, { title: string; text: string }> = {
  "warm-up": { title: "Warm-up", text: "Small numbers and short chains, to get the hands moving." },
  nimble: { title: "Nimble", text: "The ranges the Show uses. A fair test." },
  lightning: { title: "Lightning", text: "Full ranges, the longest chains, and every crowd has a fibber." },
};

type Question = { act: ActId; given: unknown; answer: unknown };
type Round = { band: SpeedBand; bestBefore: number; score: number; streak: number; bestRun: number; asked: number; question: Question; feedback: { correct: boolean; answer: unknown } | null };

/** The acts that can take part: mastered, with a quick question and a speed exercise. */
export function speedActs(mastered: (id: ActId) => boolean): ActId[] {
  return ACTS.filter((a) => a.ready && mastered(a.id) && ACT_ENGINES[a.id]?.speedExercise && ACT_SCREENS[a.id]?.quick).map((a) => a.id);
}

const masteredNow = () => speedActs((id) => getProgress().acts[id].mastered);

function nextQuestion(band: SpeedBand, rng: Rng, previous?: ActId): Question {
  const acts = masteredNow();
  const choices = acts.length > 1 ? acts.filter((id) => id !== previous) : acts;
  const act = rng.pick(choices);
  const { given, answer } = ACT_ENGINES[act]!.speedExercise!(band, rng);
  return { act, given, answer };
}

let rounds = 0;

export function SpeedApprentice({ onMenu, onBook }: { onMenu: () => void; onBook: () => void }) {
  const progress = useProgress();
  const dark = useDark();
  const magician = useMagician();
  const visible = useStageVisible();
  const [band, setBand] = useState<SpeedBand>("warm-up");
  const [round, setRound] = useState<Round | null>(null);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const rng = useRef<Rng>(createRng("speed"));
  const acts = speedActs((id) => progress.acts[id].mastered);
  const running = !!round && !over && !paused && visible;

  const begin = (b: SpeedBand) => {
    rng.current = createRng(`great-remainder/speed/${Date.now().toString(36)}/${(rounds++).toString(36)}`);
    setBand(b);
    clock.current = ROUND_SECONDS;
    setLeft(ROUND_SECONDS);
    setOver(false);
    setPaused(false);
    setUnlocked([]);
    setRound({ band: b, bestBefore: progress.speed.bests[b], score: 0, streak: 0, bestRun: 0, asked: 1, question: nextQuestion(b, rng.current), feedback: null });
    sfx.cymbal();
  };

  // The clock: counts down only while the round is on screen and not paused.
  const clock = useRef(ROUND_SECONDS);
  const finish = useRef(() => {});
  useEffect(() => {
    finish.current = () => {
      if (!round) return;
      setOver(true);
      sfx.cymbal();
      sfx.applause(1.6);
      setUnlocked(updateProgress((p) => afterSpeedRound(p, round.band, round.score, round.bestRun)));
    };
  });
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - (now - last) / 1000);
      last = now;
      setLeft(clock.current);
      if (Math.ceil(clock.current) !== before && clock.current <= 10 && clock.current > 0) sfx.clock();
      if (clock.current <= 0) {
        finish.current();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  // The answer box always has the focus, and the shell leaves keys typed into boxes alone, so Esc is caught here.
  useEffect(() => {
    if (!round || over || paused) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setPaused(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, over, paused]);

  // A short pause on the verdict, then the next question.
  useEffect(() => {
    if (!round?.feedback || over) return;
    const timer = window.setTimeout(
      () => setRound((r) => (r ? { ...r, asked: r.asked + 1, question: nextQuestion(r.band, rng.current, r.question.act), feedback: null } : r)),
      round.feedback.correct ? 650 : 1700,
    );
    return () => window.clearTimeout(timer);
  }, [round?.feedback, over]);

  const reply = (value: unknown) => {
    if (!round || round.feedback || over || paused) return;
    const { act, given, answer } = round.question;
    const verdict = ACT_ENGINES[act]!.judge(given, answer, value);
    const streak = verdict.correct ? round.streak + 1 : 0;
    if (verdict.correct) sfx.chime();
    else sfx.boing();
    setRound({ ...round, score: round.score + (verdict.correct ? 1 : 0), streak, bestRun: Math.max(round.bestRun, streak), feedback: { correct: verdict.correct, answer } });
  };

  usePlayScreen(
    round
      ? {
          screen: over ? "results" : "play",
          paused,
          onPause: () => setPaused(true),
          onResume: () => setPaused(false),
          items: [{ label: "Start this round again", onSelect: () => begin(band), startsOver: true }],
          // Until the first answer there is only a few seconds of clock to lose.
          losesProgress: !over && (round.asked > 1 || !!round.feedback),
          roundName: "this round",
          onMenu: () => setRound(null),
        }
      : null,
  );
  useEscBack(round ? null : onMenu);

  const question = round?.question;
  const quick = question ? ACT_SCREENS[question.act]?.quick : undefined;
  const actTitle = question ? ACTS.find((a) => a.id === question.act)!.title : "";

  const theatre = (
    <Theatre
      dark={dark}
      variant={magician}
      pose={POSES.welcome}
      magician={false}
      focus={{ x: 960, y: 560 }}
      spotRadius={620}
      running={visible && !paused}
      label={round ? `A brass stopwatch with ${Math.ceil(left)} seconds left; ${round.score} right so far.` : "A brass stopwatch and a chalk slate on the stage."}
      ribbon={round ? (over ? "TIME!" : actTitle.toUpperCase()) : "AGAINST THE CLOCK"}
      billing="Speed Apprentice · every trick you've mastered, as fast as you can"
      props={(inks) => (
        <g>
          {question && quick?.stage?.(inks, question.given)}
          <Stopwatch inks={inks} x={1370} y={430} scale={0.6} left={left} total={ROUND_SECONDS} flash={round?.feedback ? (round.feedback.correct ? "good" : "bad") : null} />
          <ScoreSlate inks={inks} x={1370} y={700} score={round?.score ?? progress.speed.bests[band]} streak={round?.streak ?? 0} />
        </g>
      )}
    />
  );

  if (!round) {
    return (
      <Scene theatre={theatre} label="Speed Apprentice">
        <p className={styles.kicker}>Speed Apprentice</p>
        <h2 className={styles.heading}>Against the clock</h2>
        <Patter speaker={magician.label}>
          {acts.length ? (
            <Line>
              {ROUND_SECONDS} seconds, as many right answers as you can, from every trick you&rsquo;ve mastered: {acts.map((id) => ACTS.find((a) => a.id === id)!.title).join(", ")}.
            </Line>
          ) : (
            <Line>This is for apprentices who have mastered a trick. Master one in the book (three clean performances in its Apprentice track) and the clock is yours.</Line>
          )}
        </Patter>
        {acts.length > 0 && (
          <div className={speed.bands} role="radiogroup" aria-label="How fast">
            {SPEED_BANDS.map((b) => (
              <button key={b} type="button" role="radio" aria-checked={band === b} className={speed.band} onClick={() => setBand(b)}>
                <strong>{BANDS[b].title}</strong>
                <span>{BANDS[b].text}</span>
                <small>Best: {progress.speed.bests[b]}</small>
              </button>
            ))}
          </div>
        )}
        <div className={styles.actions}>
          {acts.length > 0 ? (
            <button type="button" className={styles.button} data-primary onClick={() => begin(band)}>
              Start the clock
            </button>
          ) : (
            <button type="button" className={styles.button} data-primary onClick={onBook}>
              To the book of tricks
            </button>
          )}
          <button type="button" className={styles.button} onClick={onMenu}>
            ← Game menu <span className={styles.keyHint}>Esc</span>
          </button>
        </div>
        {progress.speed.rounds > 0 && (
          <p className={styles.small}>
            {progress.speed.rounds} {progress.speed.rounds === 1 ? "round" : "rounds"} played · longest run {progress.speed.bestStreak}
          </p>
        )}
      </Scene>
    );
  }

  const best = round.bestBefore;
  return (
    <>
      <Scene theatre={theatre} label="Speed Apprentice">
        <p className={styles.kicker}>
          Speed Apprentice · {BANDS[round.band].title} · question {round.asked}
        </p>
        <h2 className={styles.heading}>{actTitle}</h2>
        <p className={speed.score} aria-live="polite">
          <span>
            {round.score} right · {round.streak > 1 ? `${round.streak} in a row` : "no run yet"}
          </span>
          <span>{Math.ceil(left)} s</span>
        </p>
        {quick && !over && quick.ask({ given: question!.given, settings: progress.settings, dark, answered: !!round.feedback, onReply: reply })}
        {round.feedback && (
          <p className={speed.verdict} data-good={round.feedback.correct ? "" : undefined} role="status">
            {round.feedback.correct ? "Right!" : `No: ${quick?.tell ? quick.tell(round.feedback.answer) : String(round.feedback.answer)}.`}
          </p>
        )}
      </Scene>
      {over && (
        <Results
          title={round.score ? `${round.score} right` : "Time!"}
          tone={round.score > best ? "win" : "neutral"}
          kicker={`Speed Apprentice · ${BANDS[round.band].title}`}
          playAgainLabel="Another round"
          onPlayAgain={() => begin(round.band)}
          onMenu={() => setRound(null)}
          unlocked={{ gameId: greatRemainderManifest.id, ids: unlocked }}
        >
          <p className={styles.prose}>
            {round.score} right in {ROUND_SECONDS} seconds, out of {round.asked - (round.feedback ? 0 : 1)} answered. Longest run: {round.bestRun}.
          </p>
          <p className={styles.small}>
            {round.score > best ? "A new best" : `Best at ${BANDS[round.band].title}: ${best}`}
            {round.band !== "warm-up" && round.bestRun < SPEED_DEMON_STREAK ? ` · ${SPEED_DEMON_STREAK} in a row here earns a keycap` : ""}
          </p>
        </Results>
      )}
    </>
  );
}
