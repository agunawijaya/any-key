"use client";

import { useEffect, useRef } from "react";
import { answerText, stepValueText } from "@/lib/wombats/answer";
import { prettyWork } from "@/lib/wombats/numbers";
import type { Problem } from "@/lib/wombats/types";
import styles from "./Book.module.css";

/*
 * The worked solution, written out after any answer, right or wrong: each
 * step in words and in numbers with its unit, the step being read lit in
 * the diagram opposite, and one line on the idea behind it. Clicking or
 * hovering a step lights it; the arrow keys walk through them.
 */

type Props = {
  problem: Problem;
  right: boolean;
  /** Said first when the answer was wrong and the book recognised why. */
  diagnosis?: string;
  focus: number;
  onFocus: (step: number) => void;
  currency: "dollar" | "pound";
};

export function Solution({ problem, right, diagnosis, focus, onFocus, currency }: Props) {
  const list = useRef<HTMLOListElement>(null);
  // The solution scrolls inside the page; the step being read stays in view as the arrows move through it.
  useEffect(() => {
    list.current?.children[focus]?.scrollIntoView({ block: "nearest" });
  }, [focus]);
  return (
    <section className={styles.solution} aria-label="The worked solution">
      <p className={styles.verdict} data-right={right}>
        {right ? "Right!" : "Here's how it goes."} <span>The answer is {answerText(problem.answer, currency)}.</span>
      </p>
      {diagnosis && <p className={styles.diagnosis}>{diagnosis}</p>}
      <ol ref={list} className={styles.steps}>
        {problem.steps.map((s, i) => (
          <li key={i} data-focus={i === focus}>
            <button type="button" onClick={() => onFocus(i)} onMouseEnter={() => onFocus(i)} onFocus={() => onFocus(i)}>
              <span className={styles.stepSay}>{s.say}</span>
              {s.show && <span className={styles.algebra}>{prettyWork(s.show)}</span>}
              <span className={styles.math}>
                {prettyWork(s.work)} = <strong>{stepValueText(s)}</strong>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className={styles.idea}>
        <span>The idea</span> {problem.idea}
      </p>
    </section>
  );
}
