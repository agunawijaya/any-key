import { createRng } from "@/lib/kit/rng";
import type { AnyCreature, Probe } from "./creature";
import { allCells, cellKey } from "./grid";
import { creatureById } from "./creatures";
import { createHunt, type Hunt, type HuntConfig, applyTool } from "./hunt";
import { bestProbe, hidingSets } from "./solver";

/*
 * Players that never get bored, for tuning the rules and for the checks: a
 * careful one that reasons from every clue, and a naive one that pokes
 * about at random without ever trying the same cell twice.
 */

export type Policy = (hunt: Hunt, creature: AnyCreature) => Probe;

export const carefulPolicy: Policy = (hunt, creature) => bestProbe(creature, hunt.config.size, hunt.readings, hidingSets(hunt, creature));

export function naivePolicy(seed: string): Policy {
  return (hunt) => {
    const tried = new Set(hunt.readings.map((r) => cellKey(r.probe.at)));
    const rng = createRng(`${seed}/naive/${hunt.readings.length}`);
    return { at: rng.pick(allCells(hunt.config.size).filter((c) => !tried.has(cellKey(c)))) };
  };
}

export type Outcome = { won: boolean; used: number; found: number };

/** Plays one hunt to the end. A creature with no limit on tries stops at `cap`. */
export function playOut(config: HuntConfig, policy: Policy, creature: AnyCreature = creatureById(config.creature), cap = 400): Outcome {
  let hunt = createHunt(config, creature);
  if (!Number.isFinite(hunt.tries)) hunt = { ...hunt, tries: cap };
  while (hunt.status === "on") hunt = applyTool(hunt, policy(hunt, creature), creature);
  return { won: hunt.status === "won", used: hunt.readings.length, found: hunt.foundBy.filter((n) => n !== null).length };
}
