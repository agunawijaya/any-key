import type { AnyCreature, Probe } from "./creature";
import { allCells, widen, type Cell } from "./grid";
import { creatureOf, type Hunt, type Reading } from "./hunt";

/*
 * The candidate-set solver: for each individual, the cells it could still be
 * in given only what the player has been told. It drives the fireflies (the
 * assist), the hurkle's fading ground, and the bots that tune the rules.
 */

/** Where one individual could be. A found one is where it was found. */
export function candidatesFor(creature: AnyCreature, size: number, readings: Reading[], individual: number): Cell[] {
  let cells = allCells(size);
  for (let n = 0; n < readings.length; n++) {
    const reading = readings[n];
    const seen = reading.seen[individual];
    if (seen.kind === "found") return [reading.probe.at];
    if (seen.kind === "gone") continue;
    const previous = readings[n - 1]?.probe ?? null;
    cells = cells.filter((cell) => !creature.finds(reading.probe, cell) && creature.sameClue(creature.clue(reading.probe, cell, previous), seen.clue));
    if (reading.rustle) cells = widen(size, cells);
  }
  return cells;
}

/** Candidate cells for every individual of a hunt. */
export function candidates(hunt: Hunt, creature: AnyCreature = creatureOf(hunt)): Cell[][] {
  return hunt.hidden.map((_, i) => candidatesFor(creature, hunt.config.size, hunt.readings, i));
}

/**
 * The probe a careful hunter would make next: the one that leaves the fewest
 * cells to search, on average, over every individual still hiding. A probe on
 * a candidate cell counts the chance of finding it there. Ties go to the
 * first probe in grid order, so the bot is deterministic.
 */
export function bestProbe(creature: AnyCreature, size: number, readings: Reading[], hiding: Cell[][]): Probe {
  const previous = readings[readings.length - 1]?.probe ?? null;
  // A creature pinned to one cell: go and get it.
  const certain = hiding.find((cells) => cells.length === 1);
  let best: Probe | null = null;
  let bestScore = Infinity;
  for (const probe of creature.probes(size)) {
    let score = 0;
    for (const cells of hiding) {
      if (cells.length <= 1) {
        score += cells.length === 1 && !creature.finds(probe, cells[0]) ? 1 : 0;
        continue;
      }
      score += expectedLeft(creature, probe, previous, cells);
    }
    if (certain && creature.finds(probe, certain[0])) score -= 0.5;
    if (score < bestScore - 1e-9) {
      bestScore = score;
      best = probe;
    }
  }
  return best ?? { at: hiding.flat()[0] ?? { x: 0, y: 0 } };
}

/** On average, how many of `cells` are still possible after `probe`, if the individual is equally likely to be in any of them. */
function expectedLeft(creature: AnyCreature, probe: Probe, previous: Probe | null, cells: Cell[]): number {
  const groups = new Map<string, number>();
  for (const cell of cells) {
    const key = creature.finds(probe, cell) ? "found" : clueKey(creature.clue(probe, cell, previous));
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  let total = 0;
  for (const [key, n] of groups) if (key !== "found") total += n * n;
  return total / cells.length;
}

/** A clue as a map key; most clues are a number or a word, so this rarely needs JSON. */
const clueKey = (clue: unknown) => (typeof clue === "object" && clue !== null ? JSON.stringify(clue) : String(clue));

/** The individuals still hiding, as candidate sets, in a form the bots and the assist share. */
export function hidingSets(hunt: Hunt, creature: AnyCreature = creatureOf(hunt)): Cell[][] {
  const all = candidates(hunt, creature);
  return all.filter((_, i) => hunt.foundBy[i] === null);
}
