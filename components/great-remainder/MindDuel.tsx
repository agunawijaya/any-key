"use client";

import { useRef, useState } from "react";
import { Results } from "@/components/kit/Results";
import { usePlayScreen } from "@/components/kit/shell-context";
import { asked, ask, bestQuestion, candidates, cardsLeft, DUEL_LEVELS, DUEL_RULES, duelOver, duelWon, name as nameIt, startDuel, type Duel, type DuelLevel } from "@/lib/great-remainder/duel";
import { createRng } from "@/lib/kit/rng";
import { afterDuel, updateProgress, useProgress } from "@/lib/great-remainder/progress";
import { greatRemainderManifest } from "@/lib/great-remainder/manifest";
import type { Inks } from "./art/inks";
import { POSES } from "./art/magician/rig";
import { Card } from "./art/Props";
import { FONT_STACKS } from "./fonts";
import styles from "./GreatRemainder.module.css";
import { useDark, useEscBack, useKeys, useMagician, useStageVisible } from "./hooks";
import { CardIcon } from "./icons";
import duelStyles from "./duel.module.css";
import { sfx } from "./sound";
import { Theatre } from "./theatre/Theatre";
import { NumberAnswer } from "./ui/NumberAnswer";
import { Line, Patter } from "./ui/Patter";
import { Scene } from "./ui/Scene";

/*
 * Mind Duel: the magician hides a number and the player asks for remainders.
 * Every question and every name costs a card from a small hand. On the
 * table, each answer is laid out as a card; the duel is endless, one hidden
 * number after another, and a winning streak is kept.
 */

let duels = 0;
const freshDuel = (level: DuelLevel) => startDuel(DUEL_RULES[level], createRng(`great-remainder/duel/${Date.now().toString(36)}/${duels++}`));

const LEVEL_NOTES: Record<DuelLevel, string> = {
  apprentice: "A number up to 100. Ask by 2 to 9. Six cards.",
  journeyman: "A number up to 500. Ask by 2 to 12. Five cards.",
  grand: "A number up to 1,000. Ask by 2 to 9. Five cards, and not one to spare.",
};

export function MindDuel({ onMenu }: { onMenu: () => void }) {
  const progress = useProgress();
  const dark = useDark();
  const magician = useMagician();
  const running = useStageVisible();
  const [level, setLevel] = useState<DuelLevel>(progress.duel.level);
  const [duel, setDuel] = useState<Duel | null>(null);
  const [guess, setGuess] = useState("");
  const [typedDivisor, setTypedDivisor] = useState("");
  const [paused, setPaused] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [hintShown, setHintShown] = useState(false);
  const guessRef = useRef<HTMLInputElement>(null);
  const hints = progress.settings.hints;

  const over = !!duel && duelOver(duel);
  const won = !!duel && duelWon(duel);

  const begin = (l: DuelLevel) => {
    setLevel(l);
    setDuel(freshDuel(l));
    setGuess("");
    setHintShown(false);
    setUnlocked([]);
  };
  const finish = (d: Duel) => {
    if (!duelOver(d)) return;
    const win = duelWon(d);
    if (win) {
      sfx.cymbal();
      sfx.applause();
    } else sfx.gasp();
    setUnlocked(updateProgress((p) => afterDuel(p, d.rules.level, win)));
  };
  const askBy = (divisor: number) => {
    if (!duel || over || !duel.rules.divisors.includes(divisor) || asked(duel).some((m) => m.divisor === divisor)) return;
    const next = ask(duel, divisor);
    sfx.tick(divisor);
    setDuel(next);
    setHintShown(false);
    finish(next);
  };
  const name = () => {
    if (!duel || over || guess === "") return;
    const next = nameIt(duel, Number(guess));
    setGuess("");
    setDuel(next);
    if (!duelWon(next)) sfx.boing();
    finish(next);
  };

  usePlayScreen(
    duel
      ? {
          screen: over ? "results" : "play",
          paused,
          onPause: () => setPaused(true),
          onResume: () => setPaused(false),
          items: [
            {
              label: "New hidden number",
              onSelect: () => {
                setPaused(false);
                begin(level);
              },
              startsOver: true,
            },
          ],
          losesProgress: !over && duel.moves.length > 0,
          roundName: "this duel",
          onMenu: () => setDuel(null),
        }
      : null,
  );
  useEscBack(duel ? null : onMenu);

  useKeys((event) => {
    if (!duel || over || paused) return;
    if (/^[2-9]$/.test(event.key)) {
      event.preventDefault();
      askBy(Number(event.key));
    } else if (event.key === "n" || event.key === "N") {
      event.preventDefault();
      guessRef.current?.focus();
    }
  }, !!duel && running);

  const pool = duel ? candidates(duel.rules, duel.moves) : [];
  const suggestion = duel && !over ? bestQuestion(duel.rules, duel.moves) : null;
  const questions = duel ? asked(duel) : [];
  const wrongNames = duel ? duel.moves.filter((m) => m.kind === "name" && !m.right) : [];

  const theatre = (
    <Theatre
      dark={dark}
      variant={magician}
      pose={!duel ? POSES.welcome : over ? (won ? POSES.bow : POSES.accuse) : questions.length ? POSES.concentrate : POSES.present}
      at={{ x: 960, y: 610, scale: 0.7 }}
      focus={{ x: 960, y: 640 }}
      spotRadius={480}
      running={running && !paused}
      label={duel ? `A card table. ${questions.map((q) => `By ${q.divisor}, remainder ${q.remainder}`).join(". ")}` : `${magician.label} behind a card table.`}
      ribbon={!duel ? "MIND DUEL" : over ? (won ? "THE APPRENTICE WINS!" : `IT WAS ${duel.secret}`) : `${cardsLeft(duel)} CARDS LEFT`}
      billing="The roles reversed · you ask, the magician answers"
      props={(inks) => <Table inks={inks} questions={questions.map((q) => ({ divisor: q.divisor, remainder: q.remainder }))} secret={over ? duel!.secret : null} />}
    />
  );

  if (!duel) {
    return (
      <Scene theatre={theatre} label="Mind Duel">
        <p className={styles.kicker}>Mind Duel</p>
        <h2 className={styles.heading}>Read the magician&rsquo;s mind</h2>
        <Patter speaker={magician.label}>
          <Line>I&rsquo;m thinking of a number. You may ask what is left over when I divide it by something; I&rsquo;ll answer truthfully.</Line>
          <Line>Every question costs a card, and so does every guess. Name my number before your hand is empty.</Line>
        </Patter>
        <div className={duelStyles.levels} role="group" aria-label="Difficulty">
          {DUEL_LEVELS.map((l) => (
            <button key={l} type="button" className={duelStyles.level} aria-pressed={l === level} onClick={() => setLevel(l)}>
              <strong>{DUEL_RULES[l].title}</strong>
              <span>{LEVEL_NOTES[l]}</span>
            </button>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.button} data-primary onClick={() => begin(level)}>
            Deal me in
          </button>
          <button type="button" className={styles.button} onClick={onMenu}>
            ← Game menu <span className={styles.keyHint}>Esc</span>
          </button>
        </div>
        {progress.duel.played > 0 && (
          <p className={styles.small}>
            {progress.duel.won} of {progress.duel.played} duels won · best streak {progress.duel.bestStreak}
            {progress.duel.grandWins ? ` · ${progress.duel.grandWins} at Grand Master` : ""}
          </p>
        )}
      </Scene>
    );
  }

  if (over) {
    return (
      <>
        <Scene theatre={theatre} label="Mind Duel">
          <p className={styles.kicker}>Mind Duel · {duel.rules.title}</p>
          <h2 className={styles.heading}>{won ? "Mind read!" : `It was ${duel.secret}`}</h2>
        </Scene>
        <Results
          title={won ? "Mind read!" : "The secret stays secret"}
          tone={won ? "win" : "loss"}
          kicker={`Mind Duel · ${duel.rules.title}`}
          playAgainLabel="Next hidden number"
          onPlayAgain={() => begin(level)}
          onMenu={() => setDuel(null)}
          unlocked={{ gameId: greatRemainderManifest.id, ids: unlocked }}
        >
          <p className={styles.prose}>
            {won
              ? `You named ${duel.secret} with ${cardsLeft(duel)} ${cardsLeft(duel) === 1 ? "card" : "cards"} to spare.`
              : `It was ${duel.secret}. ${pool.length > 1 ? `${pool.length} numbers still fitted your answers.` : "You had it pinned, but the cards ran out."}`}
          </p>
          <p className={styles.small}>
            Winning streak: {progress.duel.streak} · best {progress.duel.bestStreak}
          </p>
        </Results>
      </>
    );
  }

  const divisorsLeft = duel.rules.divisors.filter((d) => !questions.some((q) => q.divisor === d));

  return (
    <Scene theatre={theatre} label="Mind Duel">
      <p className={styles.kicker}>Mind Duel · {duel.rules.title}</p>
      <h2 className={styles.heading}>A number from 1 to {duel.rules.max.toLocaleString("en")}</h2>
      <div className={duelStyles.hand} aria-label={`${cardsLeft(duel)} cards left`}>
        {Array.from({ length: duel.rules.cards }, (_, i) => (
          <span key={i} className={duelStyles.handCard} data-spent={i >= cardsLeft(duel) ? "" : undefined}>
            <CardIcon size={20} />
          </span>
        ))}
      </div>

      <Patter speaker={magician.label}>
        {questions.length === 0 && wrongNames.length === 0 ? (
          <Line>Ask away. What shall I divide it by?</Line>
        ) : (
          <>
            {questions.slice(-1).map((q) => (
              <Line key={q.divisor}>
                Divided by {q.divisor}, my number leaves {q.remainder}.
              </Line>
            ))}
            {wrongNames.length > 0 && duel.moves.at(-1)?.kind === "name" && <Line>{`Not ${(duel.moves.at(-1) as { guess: number }).guess}! Try again.`}</Line>}
          </>
        )}
      </Patter>

      <div>
        <p className={styles.small} id="duel-ask">
          Ask: what&rsquo;s left when you divide by&hellip; <span className={styles.keyHint}>2</span>–<span className={styles.keyHint}>9</span>
        </p>
        <div className={duelStyles.tokens} role="group" aria-labelledby="duel-ask">
          {duel.rules.divisors.map((d) => {
            const done = questions.find((q) => q.divisor === d);
            return (
              <button
                key={d}
                type="button"
                className={duelStyles.token}
                disabled={!!done}
                data-suggested={hintShown && suggestion === d ? "" : undefined}
                onClick={() => askBy(d)}
                aria-label={done ? `By ${d}: remainder ${done.remainder}` : `Ask by ${d}`}
              >
                <span className={duelStyles.tokenDivisor}>÷{d}</span>
                {done && <span className={duelStyles.tokenAnswer}>{done.remainder}</span>}
              </button>
            );
          })}
        </div>
        {duel.rules.divisors.some((d) => d > 9) && (
          <form
            className={duelStyles.typed}
            onSubmit={(event) => {
              event.preventDefault();
              askBy(Number(typedDivisor));
              setTypedDivisor("");
            }}
          >
            <label className={styles.small}>
              Or type a divisor{" "}
              <input
                className={duelStyles.smallInput}
                inputMode="numeric"
                value={typedDivisor}
                onChange={(e) => setTypedDivisor(e.target.value.replace(/[^0-9]/g, "").slice(0, 2))}
                aria-label="Divisor to ask by"
              />
            </label>
          </form>
        )}
      </div>

      <div>
        <p className={styles.small}>
          Name it <span className={styles.keyHint}>N</span>
        </p>
        <div className={styles.actions}>
          <NumberAnswer ref={guessRef} value={guess} onChange={setGuess} onSubmit={name} label="Your guess" digits={4} keypad={progress.settings.entry === "keypad"} />
          <button type="button" className={styles.button} data-primary onClick={name} disabled={guess === ""}>
            That&rsquo;s your number
          </button>
        </div>
      </div>

      {hints !== "off" && (
        <div className={duelStyles.hint}>
          {hints === "gears" || hintShown ? (
            <p className={styles.small}>
              {pool.length === 1 ? "Only one number fits now." : `${pool.length.toLocaleString("en")} numbers still fit.`}{" "}
              {suggestion ? `The magician's own next question would be by ${suggestion}.` : ""}
            </p>
          ) : (
            <button type="button" className={styles.link} onClick={() => setHintShown(true)} disabled={!divisorsLeft.length}>
              Whisper a hint
            </button>
          )}
        </div>
      )}
    </Scene>
  );
}

/** The card table, with every answer so far laid out as a card. */
function Table({ inks, questions, secret }: { inks: Inks; questions: { divisor: number; remainder: number }[]; secret: number | null }) {
  const width = 760;
  const top = 770;
  return (
    <g>
      <path d={`M${960 - width / 2} ${top}h${width}l40 60h${-width - 80}Z`} fill={inks.red} stroke={inks.ink} strokeWidth={5} />
      <path d={`M${960 - width / 2 - 40} ${top + 60}h${width + 80}v70h${-width - 80}Z`} fill={inks.redShade} stroke={inks.ink} strokeWidth={5} />
      <path d={`M${960 - width / 2 - 30} ${top + 70}h${width + 60}`} stroke={inks.gold} strokeWidth={4} strokeDasharray="14 10" />
      {questions.map((q, i) => {
        const x = 960 - ((questions.length - 1) * 104) / 2 + i * 104;
        return (
          <g key={q.divisor} transform={`translate(${x} ${top + 52}) rotate(${(i - (questions.length - 1) / 2) * 3})`}>
            <Card inks={inks} face number={String(q.remainder)} />
            <text y={-128} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={24} fill={inks.goldLight} stroke={inks.ink} strokeWidth={5} paintOrder="stroke">
              ÷{q.divisor}
            </text>
          </g>
        );
      })}
      {secret !== null && (
        <text x={960} y={top - 190} textAnchor="middle" fontFamily={FONT_STACKS.headline} fontSize={110} fill={inks.goldLight} stroke={inks.ink} strokeWidth={8} paintOrder="stroke">
          {secret}
        </text>
      )}
    </g>
  );
}
