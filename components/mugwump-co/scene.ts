import type { AnyCreature } from "@/lib/mugwump-co/creature";
import type { Cell } from "@/lib/mugwump-co/grid";
import { creatureOf, type Hunt } from "@/lib/mugwump-co/hunt";
import { candidatesFor } from "@/lib/mugwump-co/solver";
import type { FindMark, Margin, ProbeMark, Scene } from "./worlds/world";

/*
 * From a hunt to what a world draws: every reading becomes a probe mark with
 * the time it happened, the solver's candidate cells come along for the
 * assist and the vane's fading ground, and the margin gets its words. The
 * hidden cells themselves only reach the scene as finds, or as the reveal
 * after a lost hunt.
 */

export type HuntCopy = { head: string; title: string; lede: string; triesWord: [string, string]; tip: { title: string; text: string }; hints: string };

const COPY: Record<string, HuntCopy> = {
  mugwump: {
    head: "The Mugwump Hunt",
    title: "Four in the marsh",
    lede: "Toss a pebble, then read the ripples.",
    triesWord: ["pebble", "pebbles"],
    tip: { title: "Field tip", text: "Each colour is one mugwump. Two rings of one colour cross in at most two places, and the mugwump is in one of them." },
    hints: "Click a square to toss  ·  arrows, Enter  ·  J journal",
  },
  hurkle: {
    head: "The Hurkle Hunt",
    title: "One quick hurkle",
    lede: "Plant the vane. It points the way.",
    triesWord: ["try", "tries"],
    tip: { title: "Field tip", text: "Plant it in the middle of the ground that's left: every reading then halves it, both ways at once." },
    hints: "Click a square to plant  ·  arrows, Enter  ·  J journal",
  },
};

export const copyFor = (creature: string): HuntCopy => COPY[creature] ?? COPY.mugwump;

/** Candidate cells for every individual, after the first `readings` readings. */
export function candidatesAfter(hunt: Hunt, creature: AnyCreature, readings: number): Cell[][] {
  const seen = hunt.readings.slice(0, readings);
  return hunt.hidden.map((_, i) => candidatesFor(creature, hunt.config.size, seen, i));
}

export function probeMarks(hunt: Hunt, creature: AnyCreature, times: number[]): ProbeMark[] {
  return hunt.readings.map((reading, n) => ({
    tool: creature.tool,
    at: reading.probe.at,
    reach: reading.probe.reach,
    time: times[n] ?? 0,
    number: n + 1,
    rustle: reading.rustle,
    marks: reading.seen.map((seen, individual) =>
      seen.kind === "clue" ? { individual, kind: "clue", value: seen.clue, text: creature.describe(seen.clue) } : { individual, kind: seen.kind, value: null, text: seen.kind === "found" ? "found" : "" },
    ),
  }));
}

export function findMarks(hunt: Hunt, times: number[]): FindMark[] {
  return hunt.foundBy.flatMap((reading, individual) => (reading === null ? [] : [{ individual, at: hunt.readings[reading].probe.at, time: times[reading] ?? 0 }]));
}

/** The aside in the margin: the tip at first, then the latest news. */
export function asideFor(hunt: Hunt, creature: AnyCreature): Margin["aside"] {
  const copy = copyFor(creature.id);
  const last = hunt.readings[hunt.readings.length - 1];
  if (!last) return copy.tip;
  const hiding = hunt.foundBy.filter((n) => n === null).length;
  const { name } = creature;
  if (last.found.length >= 2) return { title: "Two in one hole!", text: `Two ${creature.plural} were sharing square (${last.probe.at.x}, ${last.probe.at.y}). ${stillHiding(hiding)}` };
  if (last.found.length === 1) {
    if (creature.count(hunt.config.size) === 1) return { title: "Found!", text: `The ${name.toLowerCase()} was at square (${last.probe.at.x}, ${last.probe.at.y}).` };
    return { title: "Found!", text: `${name} no. ${last.found[0] + 1} was at (${last.probe.at.x}, ${last.probe.at.y}). ${stillHiding(hiding)}` };
  }
  if (last.rustle) return { title: "Something rustled", text: `Shy ones may have slipped a square. Everywhere they could be grows by a square all round.` };
  return copy.tip;
}

function stillHiding(n: number) {
  if (n === 0) return "That's all of them!";
  return `${n === 1 ? "One" : n === 2 ? "Two" : n === 3 ? "Three" : n} still hiding.`;
}

export type SceneState = {
  now: number;
  reduced: boolean;
  coordinates: boolean;
  assist: boolean;
  cursor: Cell | null;
  hover: Cell | null;
  typed: string;
  sketch: Scene["sketch"];
  dimmed: boolean;
  reveal: boolean;
  /** Leave the margin bare: the menus sit there. */
  bare?: boolean;
};

/** What a hunt has shown so far: worked out once per reading, not once per frame. */
export type HuntFacts = Pick<Scene, "creature" | "tool" | "size" | "individuals" | "probes" | "candidates" | "candidatesBefore" | "finds"> & {
  hidden: Cell[];
  foundBy: (number | null)[];
  margin: Omit<Margin, "typed">;
};

export function huntFacts(hunt: Hunt, times: number[]): HuntFacts {
  const creature = creatureOf(hunt);
  const copy = copyFor(creature.id);
  const n = hunt.readings.length;
  return {
    creature: creature.id,
    tool: creature.tool,
    size: hunt.config.size,
    individuals: hunt.hidden.length,
    probes: probeMarks(hunt, creature, times),
    candidates: candidatesAfter(hunt, creature, n),
    candidatesBefore: candidatesAfter(hunt, creature, Math.max(0, n - 1)),
    finds: findMarks(hunt, times),
    hidden: hunt.hidden,
    foundBy: hunt.foundBy,
    margin: {
      head: copy.head,
      title: copy.title,
      lede: hunt.config.shy ? `${copy.lede} Shy: they may slip a square every third try.` : copy.lede,
      used: n,
      tries: hunt.tries,
      triesWord: copy.triesWord,
      aside: asideFor(hunt, creature),
      hints: copy.hints,
    },
  };
}

export function sceneOf(facts: HuntFacts, state: SceneState): Scene {
  return {
    creature: facts.creature,
    tool: facts.tool,
    size: facts.size,
    now: state.now,
    reduced: state.reduced,
    coordinates: state.coordinates,
    individuals: facts.individuals,
    probes: facts.probes,
    candidates: facts.candidates,
    candidatesBefore: facts.candidatesBefore,
    assist: state.assist,
    finds: facts.finds,
    reveal: state.reveal ? facts.hidden.filter((_, i) => facts.foundBy[i] === null) : [],
    cursor: state.cursor,
    hover: state.hover,
    margin: state.bare ? null : { ...facts.margin, typed: state.typed },
    sketch: state.sketch,
    dimmed: state.dimmed,
  };
}
