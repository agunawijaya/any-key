"use client";

import { useCallback, useMemo, useState } from "react";
import { Results, type ResultsExtra } from "@/components/kit/Results";
import type { PauseItem } from "@/components/kit/shell-context";
import { ShareButton } from "@/components/kit/ShareButton";
import { Stars } from "@/components/kit/Stars";
import { puzzleAwards, recordAwards, withAwards } from "@/lib/pane-and-simple/awards";
import { dailyShare, dailyWindow, ordinal } from "@/lib/pane-and-simple/daily";
import { paneAndSimpleManifest } from "@/lib/pane-and-simple/manifest";
import { updateProgress, type Progress } from "@/lib/pane-and-simple/progress";
import { Puzzle, starsFor, type Kind } from "@/lib/pane-and-simple/puzzle";
import { CHAPTERS, placeOf, PUZZLES, puzzlePlan, type PuzzlePlan } from "@/lib/pane-and-simple/puzzles";
import { COLS, ROWS, type Cell } from "@/lib/pane-and-simple/table";
import type { Stage } from "../stage";
import { onButton, useKeys } from "./keys";
import { Tally } from "./LeanKeys";
import { useRound } from "./useRound";
import styles from "./Play.module.css";
import ui from "../ui.module.css";

/* A puzzle on the table: stand the glass, roll the marble, think again. */

export function PuzzleGame({ number, stage, onMenu, onMap, onNext }: { number: number; stage: Stage; onMenu: () => void; onMap: () => void; onNext: (number: number) => void }) {
  const [attempt, setAttempt] = useState(0);
  const again = useCallback(() => setAttempt((n) => n + 1), []);
  const last = number === PUZZLES;
  const chapter = CHAPTERS[placeOf(number).chapter];
  return (
    <PuzzleTable
      key={attempt}
      stage={stage}
      plan={puzzlePlan(number)}
      seed={`puzzle/${number}`}
      label={`Puzzle ${number}`}
      line={chapter.name}
      onMenu={onMenu}
      onAgain={last ? again : () => onNext(number + 1)}
      againLabel={last ? "Solve it again" : "Next puzzle"}
      extras={() => [{ label: "All puzzles", onSelect: onMap }]}
      pauseItems={[{ label: "All puzzles", onSelect: onMap, leavesRound: true }]}
      onSolved={(puzzle) =>
        updateProgress((p) => {
          const stars = starsFor(puzzle);
          const old = p.puzzles[number];
          const puzzles = { ...p.puzzles, [number]: !old || stars > old.stars ? { stars, rolls: puzzle.rolls } : old };
          return withAwards({ ...p, plays: p.plays + 1, wins: p.wins + 1, puzzles }, [...puzzleAwards(puzzle), ...recordAwards({ ...p, puzzles })]);
        })
      }
    />
  );
}

export function DailyGame({ stage, progress, onMenu }: { stage: Stage; progress: Progress; onMenu: () => void }) {
  const today = useMemo(() => dailyWindow(), []);
  // Whether this is the solve that counts is settled when the puzzle opens.
  const [first] = useState(!progress.daily[today.key]);
  const [attempt, setAttempt] = useState(0);
  return (
    <PuzzleTable
      key={attempt}
      stage={stage}
      plan={today.plan}
      seed={`daily/${today.key}`}
      label={`Daily Window #${today.number}`}
      line={first ? "The same for everyone today" : "Solved already; this one is for fun"}
      onMenu={onMenu}
      onAgain={() => setAttempt((n) => n + 1)}
      againLabel="Solve it again"
      extras={(puzzle) => (first && attempt === 0 ? [{ label: "Share", node: <ShareButton text={dailyShare(today.number, puzzle)} label="Share result" className={ui.button} /> }] : [])}
      onSolved={(puzzle) =>
        updateProgress((p) => {
          const daily = p.daily[today.key] ? p.daily : { ...p.daily, [today.key]: { rolls: puzzle.rolls, hints: puzzle.hints, share: dailyShare(today.number, puzzle) } };
          return withAwards({ ...p, plays: p.plays + 1, wins: p.wins + 1, daily }, [...puzzleAwards(puzzle), ...recordAwards({ ...p, daily })]);
        })
      }
    />
  );
}

type TableProps = {
  stage: Stage;
  plan: PuzzlePlan;
  seed: string;
  label: string;
  line: string;
  againLabel: string;
  onAgain: () => void;
  onMenu: () => void;
  onSolved: (puzzle: Puzzle) => string[];
  extras: (puzzle: Puzzle) => ResultsExtra[];
  pauseItems?: PauseItem[];
};

const KIND_NAMES: { [kind in Kind]: string } = { clear: "Panes", red: "Red", yellow: "Yellow", blue: "Blue" };
const MIXES = [
  ["red", "yellow", "orange"],
  ["yellow", "blue", "green"],
  ["blue", "red", "purple"],
] as const;

function PuzzleTable({ stage, plan, seed, label, line, againLabel, onAgain, onMenu, onSolved, extras, pauseItems }: TableProps) {
  const puzzle = useMemo(() => new Puzzle(plan, seed), [plan, seed]);
  const [, redraw] = useState(0);
  const refresh = useCallback(() => redraw((n) => n + 1), []);
  const [cursor, setCursor] = useState<Cell | null>(null);

  const { live, ending, hearAgain } = useRound({
    stage,
    round: puzzle,
    roundName: "this puzzle",
    losesProgress: puzzle.mine.length > 0,
    pauseItems,
    onMenu,
    onNews: (news) => news.what !== "step" && refresh(),
    onFrame: () => stage.setPick(puzzle.waiting ? cursor : null),
    onOver: () => ({ title: puzzle.rolls === 1 ? "On the first roll" : "All alight", tone: "win", kicker: label, unlocked: onSolved(puzzle) }),
  });

  const choose = (kind: Kind) => {
    puzzle.choose(kind);
    refresh();
  };
  const roll = () => {
    puzzle.release();
    refresh();
  };
  const move = (dc: number, dr: number) =>
    setCursor((at) => (at ? { c: Math.min(COLS - 1, Math.max(0, at.c + dc)), r: Math.min(ROWS - 1, Math.max(0, at.r + dr)) } : { c: Math.floor(COLS / 2), r: Math.floor(ROWS / 2) }));

  useKeys(
    live,
    (event) => {
      const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as { [key: string]: [number, number] })[event.key];
      const kind = puzzle.kinds[Number(event.key) - 1];
      if (step) move(...step);
      else if (kind) choose(kind);
      else if (onButton(event)) return false;
      else if (event.key === " ") {
        if (!puzzle.waiting) puzzle.setHurry(true);
        else if (cursor && !event.repeat) puzzle.press(cursor);
      } else if (event.key === "Enter") roll();
      else return false;
      return true;
    },
    (event) => {
      if (event.key === " ") puzzle.setHurry(false);
    },
  );

  const hurry = (on: boolean) => () => puzzle.setHurry(on);
  const lit = puzzle.flowers.filter((f) => f.done).length;

  return (
    <div className={styles.play}>
      <div
        className={styles.catcher}
        onPointerDown={(event) => {
          const cell = live ? stage.scene.cellAt(event.clientX, event.clientY) : null;
          if (cell) puzzle.press(cell);
        }}
        onPointerMove={(event) => event.pointerType === "mouse" && setCursor(stage.scene.cellAt(event.clientX, event.clientY))}
        onPointerLeave={() => setCursor(null)}
      />
      <div className={styles.top}>
        <Tally states={puzzle.flowers.map((_, i) => (i < lit ? "lit" : "open"))} label={`${lit} of ${puzzle.flowers.length} flowers lit`} />
        <p className={styles.score} data-small>
          {label}
          <span>{line}</span>
        </p>
        <p className={styles.rolls}>{puzzle.rolls > 0 && (puzzle.rolls === 1 ? "1 roll" : `${puzzle.rolls} rolls`)}</p>
      </div>
      {plan.coloured && !ending && (
        <ul className={styles.mixes} aria-label="How the colours mix">
          {MIXES.map(([a, b, c]) => (
            <li key={c}>
              <i data-hue={a} />+<i data-hue={b} />=<i data-hue={c} />
              <span className={styles.unseen}>
                {a} and {b} make {c}
              </span>
            </li>
          ))}
        </ul>
      )}
      {!ending && (
        <div className={styles.bench}>
          {puzzle.waiting ? (
            <>
              <div className={styles.kinds} role="group" aria-label="Glass in hand">
                {puzzle.kinds.map((kind) => (
                  <button key={kind} type="button" className={styles.kind} data-hue={kind} aria-pressed={puzzle.kind === kind} onClick={() => choose(kind)}>
                    <i data-hue={kind} />
                    {KIND_NAMES[kind]} <b>{puzzle.spare(kind)}</b>
                  </button>
                ))}
              </div>
              <button type="button" className={ui.primary} onClick={roll}>
                Roll the marble <kbd>Enter</kbd>
              </button>
              <button type="button" className={ui.button} onClick={() => puzzle.clear()} disabled={!puzzle.mine.some((p) => !p.fixed)}>
                Clear
              </button>
              <button type="button" className={ui.button} onClick={() => puzzle.hint()} disabled={puzzle.hints >= plan.answer.length} title="Stands one of the panes for you. A puzzle solved with a hint earns one star">
                Hint
              </button>
            </>
          ) : (
            <>
              <button type="button" className={ui.button} onPointerDown={hurry(true)} onPointerUp={hurry(false)} onPointerLeave={hurry(false)}>
                Hold to hurry <kbd>Space</kbd>
              </button>
              <button type="button" className={ui.button} onClick={() => puzzle.comeBack()}>
                Call it back
              </button>
            </>
          )}
        </div>
      )}
      {!ending && puzzle.waiting && !puzzle.mine.length && <p className={styles.help}>Click a cell to stand a pane, again to turn it, once more to take it away.</p>}
      <p className={styles.unseen} aria-live="polite">
        {puzzle.waiting && puzzle.rolls > 0 && !ending && "The marble came back. Some flowers stayed shut."}
        {puzzle.waiting && cursor && `Row ${cursor.r + 1}, column ${cursor.c + 1}`}
      </p>
      {ending && (
        <Results {...ending} unlocked={{ gameId: paneAndSimpleManifest.id, ids: ending.unlocked }} playAgainLabel={againLabel} onPlayAgain={onAgain} onMenu={onMenu} extras={[...extras(puzzle), { label: "Hear the table again", onSelect: hearAgain }]}>
          <p>
            <Stars value={starsFor(puzzle)} size={26} />
          </p>
          <p>
            Solved on {ordinal(puzzle.rolls)} roll{puzzle.hints > 0 && `, with ${puzzle.hints} ${puzzle.hints === 1 ? "hint" : "hints"}`}.{starsFor(puzzle) < 3 && " Three stars are for the first roll, without a hint."}
          </p>
        </Results>
      )}
    </div>
  );
}
