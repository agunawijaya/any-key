"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mark, stepValueText, toleranceNote } from "@/lib/wombats/answer";
import type { Outcome } from "@/lib/wombats/session";
import type { Problem } from "@/lib/wombats/types";
import { convert, unitInfo, type UnitId } from "@/lib/wombats/units";
import { walkStages, type Stage } from "@/lib/wombats/walk";
import { Diagram } from "./Diagram";
import { Scene } from "./Scene";
import { Solution } from "./Solution";
import { StoryText } from "./StoryText";
import { WalkStage } from "./Walk";
import { ObjectSprite } from "../art/objects";
import styles from "./Book.module.css";

/*
 * One problem across the open book: the story and its picture on the left,
 * the question on the right. The right page changes as the player works:
 * the answer line with its hint and walk buttons, then the guided walk if
 * they ask for it (or after three wrong tries, the 1981 rule), then the
 * worked solution with the diagram lit step by step.
 */

export type ProblemResult = { outcome: Outcome; wrongTries: number; hints: number; walked: boolean; slips: string[]; diagnosis?: string };

export type HelpMode = "offered" | "on-request" | "off";

/** Where a staged hero frame opens the spread. */
export type SpreadStaging = { phase: "ask" | "walk" | "solved"; walkStage?: number; focus?: number; typed?: string; feedback?: string; hints?: number; right?: boolean; diagnosis?: string };

type Props = {
  problem: Problem;
  currency: "dollar" | "pound";
  hints: HelpMode;
  walk: HelpMode;
  showTolerance: boolean;
  /** The page number in the story, for the folio. */
  page: number;
  pages: number;
  /** Practice has no last page: the running head counts pages without a total. */
  endless?: boolean;
  onDone: (result: ProblemResult) => void;
  /** Esc pressed in the answer line: the run pauses. */
  onEscape?: () => void;
  still?: boolean;
  staging?: SpreadStaging;
  active: boolean;
};

const TRIES_BEFORE_WALK = 3;

export function ProblemSpread({ problem, currency, hints, walk, showTolerance, page, pages, endless = false, onDone, onEscape, still = false, staging, active }: Props) {
  const stages = useMemo(() => walkStages(problem), [problem]);
  const [phase, setPhase] = useState<"ask" | "walk" | "solved">(staging?.phase ?? "ask");
  const [typed, setTyped] = useState(staging?.typed ?? "");
  const [unit, setUnit] = useState<UnitId | undefined>(problem.answer.kind === "number" ? problem.answer.unit : undefined);
  const [feedback, setFeedback] = useState<string | null>(staging?.feedback ?? null);
  const [wrongTries, setWrongTries] = useState(0);
  const [hintsShown, setHintsShown] = useState(staging?.hints ?? 0);
  const [walkIndex, setWalkIndex] = useState(staging?.walkStage ?? 0);
  const [walked, setWalked] = useState(staging?.phase === "walk");
  const [slips, setSlips] = useState<string[]>([]);
  const [right, setRight] = useState(staging?.right ?? true);
  const [diagnosis, setDiagnosis] = useState<string | undefined>(staging?.diagnosis);
  const [focus, setFocus] = useState(staging?.focus ?? 0);
  const input = useRef<HTMLInputElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  /** Options already tried and wrong, in a choice answer: greyed so the next try is a real one. */
  const [ruledOut, setRuledOut] = useState<number[]>([]);
  const nextButton = useRef<HTMLButtonElement>(null);

  const middle = problem.level !== "primary";
  const answer = problem.answer;

  const outcome = (): Outcome => (walked ? "with-walk" : wrongTries ? "after-tries" : "first-try");
  const finish = (r: ProblemResult) => onDone(r);

  /** Into the walk; `why` keeps a message on the page (the three-tries rule says why the walk began). */
  const startWalk = useCallback(
    (why: string | null = null) => {
      if (walk === "off") return;
      setPhase("walk");
      setWalked(true);
      setFeedback(why);
    },
    [walk],
  );

  const giveUp = () => {
    setRight(false);
    setPhase("solved");
  };

  /** Marks what was typed, or the option picked when the answer is a choice. */
  const check = (entry = typed) => {
    const verdict = mark(problem, entry, unit);
    if (verdict.kind === "unreadable") {
      setFeedback(verdict.reason);
      return;
    }
    if (verdict.kind === "right") {
      setRight(true);
      setPhase("solved");
      setFeedback(null);
      return;
    }
    const tries = wrongTries + 1;
    setWrongTries(tries);
    const why = verdict.unitSlip ? "That number would be right in a different unit. Check the unit." : verdict.mistake?.why;
    if (why) setDiagnosis(why);
    // The 1981 rule: three tries unaided, then help. Only when help is offered; "on request" waits to be asked.
    if (tries >= TRIES_BEFORE_WALK && walk === "offered") {
      startWalk(`${why ? `${why} ` : ""}That's three tries. Let's walk through it together.`);
      return;
    }
    // Offered hints come to the player after a first wrong try; on request they wait for H.
    if (hints === "offered" && hintsShown === 0 && problem.hints.length) setHintsShown(1);
    setFeedback(why ?? (tries === 1 ? "Not quite. Have another go." : "Still not it. A hint might help."));
    setTyped("");
    if (answer.kind === "choice") choices.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    else input.current?.focus();
    if (answer.kind === "choice") setRuledOut((out) => [...out, Number(entry)]);
  };

  const nextHint = () => {
    if (hints === "off" || hintsShown >= problem.hints.length) return;
    setHintsShown((n) => n + 1);
  };

  // Focus the answer line on a fresh page, the Next button once solved.
  useEffect(() => {
    if (!active || staging) return;
    if (phase === "ask") (input.current ?? choices.current?.querySelector("button"))?.focus({ preventScroll: true });
    if (phase === "solved") nextButton.current?.focus({ preventScroll: true });
  }, [phase, active, staging]);

  // Letter keys pick a walk choice; H asks for a hint; W starts the walk; arrows move through the solution.
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const typing = (event.target as HTMLElement)?.tagName === "INPUT";
      if (phase === "ask" && !typing && event.key.toLowerCase() === "h") nextHint();
      else if (phase === "ask" && !typing && event.key.toLowerCase() === "w") startWalk();
      else if (phase === "ask" && answer.kind === "choice" && /^[1-9]$/.test(event.key) && Number(event.key) <= answer.options.length && !ruledOut.includes(Number(event.key) - 1)) check(String(Number(event.key) - 1));
      else if (typing && event.key === "Escape") {
        // The shell leaves keys typed into the answer line alone, so Esc there pauses by hand.
        (event.target as HTMLElement).blur();
        onEscape?.();
      }
      else if (phase === "solved" && (event.key === "ArrowDown" || event.key === "ArrowRight")) setFocus((f) => Math.min(problem.steps.length - 1, f + 1));
      else if (phase === "solved" && (event.key === "ArrowUp" || event.key === "ArrowLeft")) setFocus((f) => Math.max(0, f - 1));
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const stage: Stage | undefined = phase === "walk" ? stages[walkIndex] : undefined;
  const lit = new Set<string>();
  const found: Record<string, string> = {};
  if (phase === "solved") {
    problem.steps.slice(0, focus + 1).forEach((s) => {
      const q = problem.quantities.find((x) => x.id === s.finds);
      if (q) found[q.id] = stepValueText({ ...s, value: convert(s.value, s.unit, q.unit), unit: q.unit });
    });
    const step = problem.steps[focus];
    if (step) lit.add(step.finds);
  }
  if (stage?.kind === "know") problem.quantities.filter((q) => q.role === "given").forEach((q) => lit.add(q.id));
  const keysLit = stage?.kind === "relation" || (phase === "ask" && hintsShown > 0);
  const showDiagram = !!problem.diagram && (middle || phase !== "ask");
  const note = showTolerance ? toleranceNote(answer) : null;

  return (
    <>
      <div className={styles.page} data-side="left" data-level={problem.level}>
        <div className={styles.picture}>
          <Scene scene={problem.scene} still={still} title={`The story picture: ${problem.title}`} />
        </div>
        <div className={styles.story} data-level={problem.level}>
          {problem.story.map((p, i) => (
            <StoryText key={i} paragraph={p} lit={lit} keysLit={keysLit} />
          ))}
        </div>
        <p className={styles.folio}>{page * 2 - 1}</p>
      </div>

      <div className={styles.page} data-side="right" data-phase={phase}>
        <p className={styles.runningHead}>
          {problem.title} · page {page}
          {endless ? "" : ` of ${pages}`}
        </p>
        {showDiagram && problem.diagram && <Diagram diagram={problem.diagram} lit={lit} found={found} label={`Diagram for ${problem.title}`} />}
        {!showDiagram && phase === "ask" && <Wondering thing={problem.scene.groups[0]?.object ?? problem.scene.keepsakes?.[0]} label={problem.scene.groups[0]?.label} still={still} />}
        <div className={styles.question} data-phase={phase}>
          <StoryText paragraph={problem.question} keysLit={keysLit} />
          {note && <p className={styles.tolerance}>{note}</p>}
        </div>

        {phase === "ask" && (
          <div className={styles.work}>
            {answer.kind === "choice" ? (
              <div ref={choices} className={styles.choices} role="group" aria-label="Choose an answer">
                {answer.options.map((option, i) => (
                  <button key={i} type="button" className={styles.choice} data-out={ruledOut.includes(i)} disabled={ruledOut.includes(i)} onClick={() => check(String(i))}>
                    <span className={styles.choiceKey}>{i + 1}</span> {option}
                  </button>
                ))}
              </div>
            ) : (
            <form
              className={styles.answerRow}
              onSubmit={(event) => {
                event.preventDefault();
                check();
              }}
            >
              <input
                ref={input}
                className={styles.answerInput}
                inputMode={answer.kind === "number" && (answer.form === "whole" || answer.form === "decimal") ? "decimal" : "text"}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                aria-label="Your answer"
                placeholder="?"
                autoComplete="off"
              />
              {answer.kind === "number" && answer.units.length > 1 && (
                <select className={styles.unitSelect} value={unit} onChange={(e) => setUnit(e.target.value as UnitId)} aria-label="Unit">
                  {answer.units.map((u) => (
                    <option key={u} value={u}>
                      {unitInfo(u).symbol || unitInfo(u).many}
                    </option>
                  ))}
                </select>
              )}
              {answer.kind === "number" && answer.units.length === 1 && unitInfo(answer.unit).symbol && answer.form !== "money" && <span className={styles.unitFixed}>{unitInfo(answer.unit).symbol}</span>}
              <button type="submit" className={styles.primary}>
                Check <kbd>Enter</kbd>
              </button>
            </form>
            )}
            {feedback && (
              <p className={styles.feedback} role="status">
                {feedback}
              </p>
            )}
            {hintsShown > 0 && (
              <ul className={styles.hints}>
                {problem.hints.slice(0, hintsShown).map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {phase === "ask" && (
            <div className={styles.helpRow}>
              {hints !== "off" && hintsShown < problem.hints.length && (
                <button type="button" className={styles.quiet} onClick={nextHint}>
                  {hintsShown ? "Another hint" : "A hint"} <kbd>H</kbd>
                </button>
              )}
              {walk !== "off" && (
                <button type="button" className={styles.quiet} onClick={() => startWalk()}>
                  Walk me through it <kbd>W</kbd>
                </button>
              )}
              {wrongTries > 0 && (
                <button type="button" className={styles.quiet} onClick={giveUp}>
                  Show me
                </button>
              )}
            </div>
        )}

        {phase === "walk" && stage && (
          <>
            {feedback && <p className={styles.feedback}>{feedback}</p>}
            <WalkStage
              key={walkIndex}
              problem={problem}
              stage={stage}
              index={walkIndex}
              count={stages.length}
              onSlip={(kind) => setSlips((s) => (s.includes(kind) ? s : [...s, kind]))}
              onRight={() => {
                setFeedback(null);
                if (walkIndex + 1 < stages.length) setWalkIndex(walkIndex + 1);
                else {
                  setRight(true);
                  setPhase("solved");
                }
              }}
            />
          </>
        )}

        {phase === "solved" && (
          <>
            <Solution problem={problem} right={right} diagnosis={right ? undefined : diagnosis} focus={focus} onFocus={setFocus} currency={currency} />
            <div className={styles.nextRow}>
              <button
                ref={nextButton}
                type="button"
                className={styles.primary}
                onClick={() => finish({ outcome: right ? outcome() : "shown", wrongTries, hints: hintsShown, walked, slips, diagnosis })}
              >
                {page === pages && !endless ? "Close the book" : "Turn the page"} <kbd>Enter</kbd>
              </button>
            </div>
          </>
        )}
        <p className={styles.folio}>{page * 2}</p>
      </div>
    </>
  );
}

/** The thing the question is about, drawn large on the empty page with a question mark beside it. */
function Wondering({ thing, label, still }: { thing?: string; label?: string; still: boolean }) {
  return (
    <svg viewBox="0 0 300 130" className={styles.wondering} aria-hidden>
      {thing && <ObjectSprite id={thing} label={label} x={92} y={6} size={120} still={still} />}
      <text x={214} y={62} className={styles.wonderMark}>
        ?
      </text>
    </svg>
  );
}
