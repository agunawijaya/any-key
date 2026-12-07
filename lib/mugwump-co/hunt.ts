import { createRng } from "@/lib/kit/rng";
import type { AnyCreature, CreatureId, Probe, Seen } from "./creature";
import { creatureById } from "./creatures";
import { type Cell } from "./grid";
import { shyStep, shyStepsAfter } from "./shy";

/*
 * One hunt, as pure data: where the creatures hide, every use of the tool
 * and what it said. `applyTool` returns a new hunt; nothing here knows how a
 * clue is drawn or heard. Same seed, same hiding places.
 */

export type HuntConfig = {
  creature: CreatureId;
  size: number;
  /** Unfound creatures may slip one cell after every third try. Never in classic or daily hunts. */
  shy: boolean;
  seed: string;
};

export type Reading = {
  probe: Probe;
  /** What the tool said about each individual, in hiding order. */
  seen: Seen<unknown>[];
  /** Individuals this use found. */
  found: number[];
  /** True when the shy ones were given their chance to move just after this reading. */
  rustle: boolean;
};

export type HuntStatus = "on" | "won" | "lost";

export type Hunt = {
  config: HuntConfig;
  tries: number;
  /** Where each individual is now (shy ones can move). */
  hidden: Cell[];
  /** The reading that found each individual, or null. */
  foundBy: (number | null)[];
  readings: Reading[];
  status: HuntStatus;
};

/** `creature` defaults to the registry's; the checks pass the 1970s rules instead. */
export function createHunt(config: HuntConfig, creature: AnyCreature = creatureById(config.creature)): Hunt {
  const hidden = creature.hide(createRng(`${config.seed}/hide`), config.size);
  return { config, tries: creature.tries(config.size), hidden, foundBy: hidden.map(() => null), readings: [], status: "on" };
}

export const creatureOf = (hunt: Hunt): AnyCreature => creatureById(hunt.config.creature);

export const triesLeft = (hunt: Hunt) => hunt.tries - hunt.readings.length;

export const foundCount = (hunt: Hunt) => hunt.foundBy.filter((n) => n !== null).length;

/** Uses the tool once. A finished hunt is returned unchanged. */
export function applyTool(hunt: Hunt, probe: Probe, creature: AnyCreature = creatureOf(hunt)): Hunt {
  if (hunt.status !== "on") return hunt;
  const index = hunt.readings.length;
  const previous = hunt.readings[index - 1]?.probe ?? null;
  const foundBy = [...hunt.foundBy];
  const found: number[] = [];
  const seen: Seen<unknown>[] = hunt.hidden.map((cell, i) => {
    if (foundBy[i] !== null) return { kind: "gone" };
    if (creature.finds(probe, cell)) {
      foundBy[i] = index;
      found.push(i);
      return { kind: "found" };
    }
    return { kind: "clue", clue: creature.clue(probe, cell, previous) };
  });

  const allFound = foundBy.every((n) => n !== null);
  const outOfTries = index + 1 >= hunt.tries;
  const status: HuntStatus = allFound ? "won" : outOfTries ? "lost" : "on";
  const rustle = status === "on" && hunt.config.shy && shyStepsAfter(index);
  const hidden = rustle ? hunt.hidden.map((cell, i) => (foundBy[i] === null ? shyStep(cell, hunt.config, index, i) : cell)) : hunt.hidden;

  return { ...hunt, hidden, foundBy, readings: [...hunt.readings, { probe, seen, found, rustle }], status };
}

/** The hunt's place in the journal: the cell each individual was found in, in order of finding. */
export function findings(hunt: Hunt): { individual: number; at: Cell; reading: number }[] {
  return hunt.foundBy
    .map((reading, individual) => (reading === null ? null : { individual, at: hunt.readings[reading].probe.at, reading }))
    .filter((f): f is { individual: number; at: Cell; reading: number } => f !== null)
    .sort((a, b) => a.reading - b.reading || a.individual - b.individual);
}
