"use client";

import { useMemo } from "react";
import type { DocTab } from "@/components/kit/Story";
import { DEFAULT_PREFERENCES } from "@/lib/wombats/generate";
import { currentProblem, finishProblem, startStoryTime, type Outcome, type StoryTime } from "@/lib/wombats/session";
import type { Level } from "@/lib/wombats/types";
import type { PlayerWords } from "@/lib/wombats/words";
import type { WorldId } from "@/lib/wombats/worlds";
import type { SpreadStaging } from "../book/ProblemSpread";
import { Wombats, type Screen } from "../Wombats";

/*
 * Hero frames, staged in the real game screen: a chosen problem on a chosen
 * page, opened at a chosen moment (asking, mid-walk, the worked solution),
 * or a finished story's inventory. `?shot=` picks the frame; `?seed=` varies
 * the numbers.
 */

const WORDS: PlayerWords = { player: "Ari", friend: { name: "Sienna", pronoun: "she" }, things: ["wombat", "door knob", "tractor"] };

type Plan = { level: Level; generator: string; frame: string; world: WorldId; spread?: SpreadStaging; page?: number; small?: boolean };

const SHOTS: Record<string, Plan> = {
  "primary-story": { level: "primary", generator: "primary.multiply.groups", frame: "parcel", world: "farm", page: 3 },
  "primary-add": { level: "primary", generator: "primary.add.more", frame: "machine", world: "bakery", page: 1, small: true },
  "primary-left": { level: "primary", generator: "primary.subtract.left", frame: "eaten", world: "kitchen", page: 2, small: true },
  "middle-diagram": { level: "middle", generator: "middle.pyth.hypotenuse", frame: "ladder", world: "construction", page: 4 },
  walk: { level: "primary", generator: "primary.divide.share", frame: "bag", world: "market", page: 6, spread: { phase: "walk", walkStage: 2, hints: 1 } },
  "welded-plate": { level: "university", generator: "university.heat.welded-fin", frame: "sculpture", world: "circus", page: 2 },
  "welded-plate-solution": { level: "university", generator: "university.heat.welded-fin", frame: "railing", world: "harbour", page: 5, spread: { phase: "solved", focus: 2, right: true } },
  pipe: { level: "university", generator: "university.fluids.pipe-profile", frame: "drip-line", world: "rainforest", page: 3 },
  "calculus-graph": { level: "university", generator: "university.integration.area-under", frame: "roof", world: "space-station", page: 4, spread: { phase: "solved", focus: 1, right: true } },
  "university-walk": { level: "university", generator: "university.fluids.pipe-profile", frame: "glass-tube", world: "laboratory", page: 6, spread: { phase: "walk", walkStage: 4 } },
  "high-bar": { level: "high", generator: "high.heat.welded-bar", frame: "forge", world: "farm", page: 2 },
  solution: { level: "middle", generator: "middle.pyth.hypotenuse", frame: "ladder", world: "construction", page: 4, spread: { phase: "solved", focus: 1, right: false, diagnosis: "Close: that adds the two sides. Pythagoras adds their squares, then takes the square root." } },
};

export function HeroStage({ docs, shot, seed }: { docs: DocTab[]; shot: string; seed: string }) {
  const staged = useMemo(() => stage(shot, seed), [shot, seed]);
  return <Wombats docs={docs} staged={staged} />;
}

function stage(shot: string, seed: string): { screen: Screen; spread?: SpreadStaging; still: boolean } {
  if (shot === "menu") return { screen: { kind: "menu" }, still: true };
  if (shot === "words") return { screen: { kind: "words" }, still: true };
  if (shot === "inventory") return { screen: { kind: "story", story: finishedStory(seed), key: 1 }, still: true };
  const plan = SHOTS[shot] ?? SHOTS["primary-story"];
  const page = plan.page ?? 1;
  // Earlier pages are planned too, so the story stands on the right page number.
  const pages = Array.from({ length: page }, (_, i) => (i === page - 1 ? { generator: plan.generator, frame: plan.frame, world: plan.world } : { generator: "primary.add.more", frame: "machine", world: plan.world }));
  let story = startStoryTime(plan.level, seed, WORDS, { ...DEFAULT_PREFERENCES, numberSize: plan.small ? 9 : 99 }, [], pages);
  for (let i = 0; i < page - 1; i++) story = finishProblem(story, currentProblem(story), { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] });
  return { screen: { kind: "story", story, key: 1 }, spread: plan.spread, still: true };
}

/** Ten pages played with a believable mix of first tries, slips and one walk. */
function finishedStory(seed: string): StoryTime {
  const outcomes: { outcome: Outcome; wrongTries: number; hints: number; walked: boolean; slips: string[] }[] = [
    { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] },
    { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] },
    { outcome: "after-tries", wrongTries: 1, hints: 1, walked: false, slips: [] },
    { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] },
    { outcome: "with-walk", wrongTries: 3, hints: 0, walked: true, slips: ["relation"] },
    { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] },
    { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] },
    { outcome: "first-try", wrongTries: 0, hints: 1, walked: false, slips: [] },
    { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] },
    { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] },
  ];
  let story = startStoryTime("primary", seed, WORDS, DEFAULT_PREFERENCES);
  for (const o of outcomes) story = finishProblem(story, currentProblem(story), o);
  return story;
}
