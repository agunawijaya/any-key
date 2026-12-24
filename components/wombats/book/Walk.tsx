"use client";

import { useEffect, useRef, useState } from "react";
import { prettyWork, readAnswer } from "@/lib/wombats/numbers";
import { forReader } from "@/lib/wombats/tidy";
import type { Problem } from "@/lib/wombats/types";
import type { Stage } from "@/lib/wombats/walk";
import styles from "./Book.module.css";

/*
 * One stage of the guided walk on the right-hand page. Choices are buttons
 * (several may be picked in "What do you know?"); the last stage of each step
 * asks for the number itself. A wrong choice gets its reason and stays
 * on screen, struck through, so the player sees what was ruled out.
 */

type Props = {
  problem: Problem;
  stage: Stage;
  index: number;
  count: number;
  onRight: () => void;
  onSlip: (stage: Stage["kind"]) => void;
};

/**
 * A worked-out step is right when it is the step's value to a part in a
 * thousand, or the same number the book prints (two decimals, three
 * significant figures below one): 22.586 and 22.59 both do for 22.5858.
 */
function workedOut(typed: number, value: number): boolean {
  return Math.abs(typed - value) <= 1e-3 * Math.max(1e-9, Math.abs(value)) || forReader(typed) === forReader(value) || Math.abs(typed - Number(value.toFixed(2))) < 1e-9;
}

export function WalkStage({ stage, index, count, onRight, onSlip }: Props) {
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [ruledOut, setRuledOut] = useState<Set<number>>(new Set());
  const [note, setNote] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    (stage.kind === "work" ? input.current : firstOption.current)?.focus({ preventScroll: true });
  }, [stage]);

  const choose = (i: number) => {
    if (stage.kind === "work") return;
    const option = stage.options[i];
    if (stage.kind === "know") {
      if (!option.right) {
        setRuledOut((s) => new Set(s).add(i));
        setNote(option.why ?? "Not that one.");
        onSlip(stage.kind);
        return;
      }
      const next = new Set(picked).add(i);
      setPicked(next);
      setNote(null);
      if (stage.options.every((o, j) => !o.right || next.has(j))) onRight();
      return;
    }
    if (option.right) {
      setNote(null);
      onRight();
    } else {
      setRuledOut((s) => new Set(s).add(i));
      setNote(option.why ?? "Not that one.");
      onSlip(stage.kind);
    }
  };

  // Letter keys pick a choice, A for the first: the badge on each button says which.
  useEffect(() => {
    if (stage.kind === "work") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if ((event.target as HTMLElement)?.tagName === "INPUT") return;
      const index = event.key.toLowerCase().charCodeAt(0) - 97;
      if (event.key.length !== 1 || index < 0 || index >= stage.options.length) return;
      if (picked.has(index) || ruledOut.has(index)) return;
      event.preventDefault();
      choose(index);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const submitNumber = () => {
    if (stage.kind !== "work") return;
    const value = readAnswer(typed, "decimal");
    if (value === null) {
      setNote("Type the number you get.");
      return;
    }
    if (workedOut(value, stage.value)) {
      setNote(null);
      onRight();
    } else {
      setNote(`Not quite. Try ${prettyWork(stage.work)} again, slowly.`);
      onSlip(stage.kind);
    }
  };

  return (
    <section className={styles.walk} aria-live="polite">
      <p className={styles.walkProgress}>
        Step {index + 1} of {count}
      </p>
      <h3 className={styles.walkPrompt}>{stage.kind === "work" ? `Work it out: ${prettyWork(stage.work)}` : stage.prompt}</h3>
      {stage.kind === "relation" && stage.keyWords.length > 0 && <p className={styles.walkClue}>The clue words are lit up in the story.</p>}
      {stage.kind === "work" ? (
        <form
          className={styles.answerRow}
          onSubmit={(event) => {
            event.preventDefault();
            submitNumber();
          }}
        >
          <input ref={input} className={styles.answerInput} inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={`The value of ${stage.work}`} autoComplete="off" />
          <button type="submit" className={styles.primary}>
            Check <kbd>Enter</kbd>
          </button>
        </form>
      ) : (
        <div className={styles.choices} role="group" aria-label={stage.prompt}>
          {stage.options.map((o, i) => (
            <button
              key={i}
              ref={i === 0 ? firstOption : undefined}
              type="button"
              className={styles.choice}
              data-picked={picked.has(i)}
              data-out={ruledOut.has(i)}
              disabled={picked.has(i) || ruledOut.has(i)}
              onClick={() => choose(i)}
            >
              <span className={styles.choiceKey}>{String.fromCharCode(65 + i)}</span>
              <span className={stage.kind === "fill" ? styles.math : undefined}>{stage.kind === "fill" ? prettyWork(o.label) : o.label}</span>
            </button>
          ))}
        </div>
      )}
      {note && <p className={styles.walkNote}>{note}</p>}
    </section>
  );
}
