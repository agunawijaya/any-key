"use client";

import { useState } from "react";
import { createRng } from "@/lib/kit/rng";
import type { ActEngine, Stage, Verdict } from "@/lib/great-remainder/acts";
import type { HintLevel } from "@/lib/great-remainder/progress";
import { sfx } from "../sound";
import type { ActContext } from "./types";

/*
 * The Apprentice track's bookkeeping, shared by every act: the list of
 * lessons and the performance, the exercise on the table, the run of right
 * answers a lesson needs, and whether a hint was used. Each act draws its own
 * stage and answer controls around it.
 */

export type Attempt<Given, Answer> = {
  stage: Stage;
  given: Given;
  answer: Answer;
  /** Right answers in a row in this lesson. */
  streak: number;
  verdict: (Verdict & { reply: Answer }) | null;
  /** True once a hint was shown for this exercise. */
  hinted: boolean;
  /** A lesson just passed, or an act just mastered. */
  milestone: "lesson" | "mastered" | null;
};

let draws = 0;
const freshRng = () => createRng(`great-remainder/apprentice/${Date.now().toString(36)}/${(draws++).toString(36)}`);

export function useApprentice<Given, Answer>(engine: ActEngine<Given, Answer>, ctx: ActContext) {
  const [attempt, setAttempt] = useState<Attempt<Given, Answer> | null>(null);
  const hints: HintLevel = ctx.settings.hints;

  const deal = (stage: Stage, streak: number): Attempt<Given, Answer> => {
    const { given, answer } = engine.exercise(stage, freshRng());
    // With the gears always on show, every exercise counts as hinted.
    return { stage, given, answer, streak, verdict: null, hinted: hints === "gears", milestone: null };
  };

  const start = (stage: Stage) => setAttempt(deal(stage, 0));

  const submit = (reply: Answer) => {
    if (!attempt || attempt.verdict) return;
    const verdict = engine.judge(attempt.given, attempt.answer, reply);
    let streak = verdict.correct ? attempt.streak + 1 : 0;
    let milestone: Attempt<Given, Answer>["milestone"] = null;
    if (attempt.stage.kind === "lesson") {
      const lesson = engine.lessons.find((l) => l.id === (attempt.stage as { lesson: string }).lesson);
      if (lesson && streak >= lesson.needed) {
        ctx.lessonPassed(lesson.id);
        milestone = "lesson";
        streak = 0;
      }
    } else if (ctx.performed({ correct: verdict.correct, hinted: attempt.hinted })) milestone = "mastered";
    if (verdict.correct) sfx.chime();
    else sfx.gasp();
    if (milestone) sfx.applause();
    setAttempt({ ...attempt, verdict: { ...verdict, reply }, streak, milestone });
  };

  const next = () => attempt && setAttempt(deal(attempt.stage, attempt.streak));
  const hint = () => attempt && hints !== "off" && setAttempt({ ...attempt, hinted: true });
  const leave = () => setAttempt(null);

  return { attempt, start, submit, next, hint, leave, hints, hintVisible: !!attempt && attempt.hinted && hints !== "off" };
}
