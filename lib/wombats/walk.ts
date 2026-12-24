import { createRng } from "../kit/rng";
import { quantityText } from "./author";
import { evaluate } from "./numbers";
import type { Problem, Quantity, Step } from "./types";

/*
 * The guided walk: the 1981 help, grown up. The program asked "what number
 * do you start with?", then "the second number?", then "add, subtract,
 * multiply or divide?", pointing at the story's key words when the player
 * slipped, and only then posed the bare sum. Here the same questions are
 * asked of any problem:
 *
 *   What do you know?  →  What are you asked?  →  Which relation?  →
 *   Put the numbers in (each step)  →  Work it out (each step)
 *
 * Each stage is data the book can show and check. A wrong pick gets a short
 * reason and another go; nothing moves on until the stage is right.
 */

export type Option = { label: string; right: boolean; why?: string };

export type Stage =
  | { kind: "know"; prompt: string; options: (Option & { id: string })[] }
  | { kind: "asked"; prompt: string; options: Option[] }
  | { kind: "relation"; prompt: string; options: Option[]; keyWords: string[] }
  | { kind: "fill"; prompt: string; step: number; options: Option[] }
  | { kind: "work"; prompt: string; step: number; work: string; value: number };

/** Every stage of the walk for a problem, options shuffled with the problem's own seed. */
export function walkStages(problem: Problem): Stage[] {
  const rng = createRng(`${problem.seed}/walk`);
  const stated = problem.quantities.filter((q) => q.role === "given" || q.role === "distractor");
  const stages: Stage[] = [
    {
      kind: "know",
      prompt: "What does the story tell you? Pick the facts you need.",
      options: stated.map((q) => ({
        id: q.id,
        label: `${capitalFirst(q.label)}: ${quantityText(q)}`,
        right: q.role === "given",
        why: q.role === "distractor" ? "True, but the question doesn't need it. Real problems hide a fact or two you can leave out." : undefined,
      })),
    },
    {
      kind: "asked",
      prompt: "What is the question asking for?",
      options: rng.shuffle([
        { label: capitalFirst(problem.asked.label), right: true },
        ...problem.quantities
          .filter((q) => q.id !== problem.asked.id && q.role !== "between")
          .slice(0, 2)
          .map((q) => ({ label: capitalFirst(q.label), right: false, why: "The story already tells you that one. Read the question again: what is it after?" })),
      ]),
    },
    {
      kind: "relation",
      prompt: "Which of these joins what you know to what you want?",
      options: rng.shuffle(problem.relations.map((r) => ({ label: r.says, right: r.right, why: r.why ?? "Not quite. Look at the highlighted words in the story." }))),
      keyWords: problem.keyWords,
    },
  ];
  problem.steps.forEach((step, i) => {
    const lead = step.show ? ` ${step.show}.` : "";
    stages.push({ kind: "fill", prompt: problem.steps.length > 1 ? `Step ${i + 1}:${lead} Put the numbers in.` : `${lead.trim()} Put the numbers in.`.trim(), step: i, options: rng.shuffle(fillOptions(step)) });
    stages.push({ kind: "work", prompt: `Work it out: ${step.work}`, step: i, work: step.work, value: step.value });
  });
  return stages;
}

/**
 * The step's own arithmetic and two near misses: the generator's own wrong
 * lines when it wrote some, else the operation swapped or the numbers the
 * other way round.
 */
function fillOptions(step: Step): Option[] {
  const right = { label: step.work, right: true };
  const written = (step.wrong ?? []).filter(([work]) => work !== step.work && differs(work, step.value)).map(([label, why]) => ({ label, right: false, why }));
  if (written.length) return [right, ...written.slice(0, 3)];
  const swaps: [RegExp, string, string][] = [
    [/ \+ /, " − ", "That takes away. Does the story make it grow?"],
    [/ − /, " + ", "That adds. Does the story make it shrink?"],
    [/ × /, " + ", "Adding counts each group once. There are equal groups: multiply."],
    [/ ÷ /, " × ", "Multiplying makes it bigger. Here it's shared out."],
  ];
  const wrong: Option[] = [];
  for (const [pattern, swap, why] of swaps) {
    if (!pattern.test(step.work)) continue;
    const label = step.work.replace(pattern, swap);
    if (label !== step.work && differs(label, step.value)) wrong.push({ label, right: false, why });
    break;
  }
  const parts = step.work.split(/ ([−÷]) /);
  if (parts.length === 3) {
    const flipped = `${parts[2]} ${parts[1]} ${parts[0]}`;
    if (differs(flipped, step.value)) wrong.push({ label: flipped, right: false, why: "The numbers are the right ones, but the order matters here." });
  }
  return [right, ...wrong.slice(0, 2)];
}

function differs(work: string, value: number): boolean {
  try {
    return Math.abs(evaluate(work) - value) > 1e-9;
  } catch {
    return false;
  }
}

const capitalFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The givens the walk's first stage wants picked. */
export const neededFacts = (problem: Problem): Quantity[] => problem.quantities.filter((q) => q.role === "given");
