import { createRng } from "@/lib/kit/rng";
import type { AnyCreature, Probe } from "./creature";
import { allCells, cellKey } from "./grid";
import { creatureById } from "./creatures";
import { createHunt, type Hunt, type HuntConfig, applyTool } from "./hunt";
import { allSafariCandidates, applyAction, memberOf, type Safari } from "./safari";
import { bestProbe, hidingSets } from "./solver";

/*
 * Players that never get bored, for tuning the rules and for the checks: a
 * careful one that reasons from every clue, a naive one that pokes about at
 * random without ever trying the same cell twice, and for the safaris a
 * hopeful one (the careful safari bot lives with the safari, which uses it
 * to deal only layouts that can be won).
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

/* ---------- Mixed Safari ---------- */

/**
 * A player who reads every clue but plays by hunch: each action goes to the
 * creature with the fewest squares left, on one of those squares picked at
 * random, with that creature's own tool (a lantern ring of 1 to 4). Used to
 * check that a safari's budget is fair to people, not only to the careful bot.
 */
export function hopefulSafari(start: Safari, seed: string): { won: boolean; used: number } {
  let safari = start;
  const rng = createRng(`${seed}/hopeful`);
  while (safari.status === "on") {
    const sets = allSafariCandidates(safari);
    const open = sets.map((cells, i) => ({ cells, i })).filter((m) => safari.foundBy[m.i] === null);
    const target = open.sort((a, b) => a.cells.length - b.cells.length)[0];
    const tool = memberOf(safari, target.i).tool;
    const at = rng.pick(target.cells);
    safari = applyAction(safari, { tool, probe: { at, reach: tool === "lantern" ? rng.int(1, 4) : undefined } });
  }
  return { won: safari.status === "won", used: safari.readings.length };
}
