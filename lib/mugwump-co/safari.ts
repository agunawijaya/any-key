import { createRng } from "@/lib/kit/rng";
import type { AnyCreature, CreatureId, Probe, Seen, ToolId } from "./creature";
import { creatureById } from "./creatures";
import { allCells, cellKey, sameCell, type Cell } from "./grid";

/*
 * Mixed Safari: several creatures of different kinds on one map, and one
 * knapsack of tools. Each action uses one tool on one square. A tool speaks
 * only for its own creature; the others stay silent, though any tool set
 * down right on top of a creature finds it, whatever its kind. A shared
 * budget of actions makes every choice count.
 *
 * The thermometer compares the square it is read on with the last place the
 * naturalist stood, whichever tool was used there (camp, at first).
 *
 * Every layout is dealt only if the careful bot below finds every creature
 * with actions to spare, so every safari can be won by careful play.
 */

export type SafariLevelId = "stroll" | "marsh" | "wetlands" | "full";

export type SafariLevel = {
  id: SafariLevelId;
  name: string;
  blurb: string;
  /** How many creatures, each of a different kind. */
  creatures: number;
  /** Actions allowed. */
  budget: number;
  /** Gold at or under par, silver within three more, bronze for finding them all. */
  par: number;
};

/**
 * Budgets and pars come from simulation (NOTES.md, "Mixed Safari"): the par
 * is the careful bot's average, and the budget lets a player who simply
 * tries likely squares win most safaris.
 */
export const SAFARI_LEVELS: SafariLevel[] = [
  { id: "stroll", name: "Stroll", blurb: "Two creatures", creatures: 2, budget: 12, par: 7 },
  { id: "marsh", name: "Marsh walk", blurb: "Three creatures", creatures: 3, budget: 16, par: 9 },
  { id: "wetlands", name: "Wetlands", blurb: "Four creatures", creatures: 4, budget: 20, par: 11 },
  { id: "full", name: "The whole guide", blurb: "All five", creatures: 5, budget: 24, par: 13 },
];

export const safariLevel = (id: string): SafariLevel => SAFARI_LEVELS.find((l) => l.id === id) ?? SAFARI_LEVELS[2];

/** Every Safari is on the classic grid. */
export const SAFARI_SIZE = 10;

/** The kinds a safari can draw from, in field-guide order. */
export const SAFARI_KINDS: CreatureId[] = ["mugwump", "hurkle", "snark", "muffle", "rootle"];

export type SafariConfig = {
  seed: string;
  level: SafariLevelId;
  /** The kind of each creature, one entry per creature. */
  members: CreatureId[];
  budget: number;
  par: number;
};

export type Action = { tool: ToolId; probe: Probe };

/** What an action told the player about one creature: its own tool's clue, silence from another tool, a find, or nothing (found before). */
export type SafariSeen = Seen<unknown> | { kind: "silent" };

export type SafariReading = { action: Action; seen: SafariSeen[]; found: number[] };

export type SafariStatus = "on" | "won" | "lost";

export type Safari = {
  config: SafariConfig;
  hidden: Cell[];
  foundBy: (number | null)[];
  readings: SafariReading[];
  status: SafariStatus;
};

export type Medal = "gold" | "silver" | "bronze" | null;

/** The medal a finished safari earns. */
export function medalFor(won: boolean, used: number, par: number): Medal {
  if (!won) return null;
  return used <= par ? "gold" : used <= par + 3 ? "silver" : "bronze";
}

/** The kinds for a level, picked by the seed. */
function kindsFor(level: SafariLevel, seed: string): CreatureId[] {
  const picked = createRng(`${seed}/kinds`).shuffle(SAFARI_KINDS.slice()).slice(0, level.creatures);
  return SAFARI_KINDS.filter((k) => picked.includes(k));
}

/** A safari as dealt from a seed, before checking that it can be won. */
function deal(level: SafariLevel, seed: string): Safari {
  const members = kindsFor(level, seed);
  const hidden = members.map((kind, i) => creatureById(kind).hide(createRng(`${seed}/hide/${i}`), SAFARI_SIZE)[0]);
  return { config: { seed, level: level.id, members, budget: level.budget, par: level.par }, hidden, foundBy: members.map(() => null), readings: [], status: "on" };
}

/** Spare actions the careful bot must have left before a layout is dealt. */
export const SAFARI_SPARE = 2;

/**
 * A safari for a seed that the careful bot wins with at least two actions to
 * spare. A layout that fails is set aside and the next seed in line is tried,
 * so the same seed always deals the same safari.
 */
export function createSafari(levelId: SafariLevelId, seed: string): Safari {
  const level = safariLevel(levelId);
  for (let attempt = 0; ; attempt++) {
    const candidate = deal(level, attempt ? `${seed}/${attempt}` : seed);
    const run = playSafari(candidate);
    if (run.won && run.used <= level.budget - SAFARI_SPARE) return candidate;
  }
}

export const memberOf = (safari: Safari, individual: number): AnyCreature => creatureById(safari.config.members[individual]);

/** The tools in the knapsack: one per kind on the map, in field-guide order. */
export const toolsOf = (safari: Safari): { tool: ToolId; individual: number }[] => safari.config.members.map((kind, individual) => ({ tool: creatureById(kind).tool, individual }));

export const actionsLeft = (safari: Safari) => safari.config.budget - safari.readings.length;

export const foundInSafari = (safari: Safari) => safari.foundBy.filter((n) => n !== null).length;

/** The last place the naturalist stood: the square of the latest action, or null before the first. */
export const lastStop = (readings: SafariReading[]): Probe | null => readings[readings.length - 1]?.action.probe ?? null;

/** Takes one action. A finished safari is returned unchanged. */
export function applyAction(safari: Safari, action: Action): Safari {
  if (safari.status !== "on") return safari;
  const index = safari.readings.length;
  const previous = lastStop(safari.readings);
  const foundBy = [...safari.foundBy];
  const found: number[] = [];
  const seen: SafariSeen[] = safari.hidden.map((cell, i) => {
    if (foundBy[i] !== null) return { kind: "gone" };
    if (sameCell(action.probe.at, cell)) {
      foundBy[i] = index;
      found.push(i);
      return { kind: "found" };
    }
    const creature = memberOf(safari, i);
    if (creature.tool !== action.tool) return { kind: "silent" };
    return { kind: "clue", clue: creature.clue(action.probe, cell, previous) };
  });
  const allFound = foundBy.every((n) => n !== null);
  const status: SafariStatus = allFound ? "won" : index + 1 >= safari.config.budget ? "lost" : "on";
  return { ...safari, foundBy, readings: [...safari.readings, { action, seen, found }], status };
}

/* ---------- What the player can know ---------- */

/** Where one creature could still be, from what every action has said (or not said) about it. */
export function safariCandidates(safari: Pick<Safari, "config">, readings: SafariReading[], individual: number): Cell[] {
  const creature = creatureById(safari.config.members[individual]);
  let cells = allCells(SAFARI_SIZE);
  for (let n = 0; n < readings.length; n++) {
    const { action, seen } = readings[n];
    const said = seen[individual];
    if (said.kind === "found") return [action.probe.at];
    if (said.kind === "gone") continue;
    cells = cells.filter((cell) => !sameCell(cell, action.probe.at));
    if (said.kind === "clue") {
      const previous = lastStop(readings.slice(0, n));
      cells = cells.filter((cell) => creature.sameClue(creature.clue(action.probe, cell, previous), said.clue));
    }
  }
  return cells;
}

export const allSafariCandidates = (safari: Safari): Cell[][] => safari.hidden.map((_, i) => safariCandidates(safari, safari.readings, i));

/* ---------- The careful bot ---------- */

/**
 * Roughly how many tries one more creature of a kind costs with `n` squares
 * left: one to find it once pinned down, plus the halvings it takes to pin
 * it, at the number of halvings a single try of its tool is worth. Measured
 * by simulation (NOTES.md); only the bot uses it.
 */
const HALVINGS_PER_TRY: Record<CreatureId, number> = { mugwump: 3.2, hurkle: 2, snark: 1.15, muffle: 1.05, rootle: 3.2 };

const costOf = (kind: CreatureId, n: number) => (n === 0 ? 0 : 1 + Math.log2(n) / (HALVINGS_PER_TRY[kind] ?? 1));

/** The actions worth weighing: every square for each tool still needed, and for the lantern every ring that can say something. */
function actionsWorthWeighing(safari: Safari): Action[] {
  const tools = new Set<ToolId>();
  const out: Action[] = [];
  safari.config.members.forEach((kind, i) => {
    const creature = creatureById(kind);
    if (safari.foundBy[i] !== null || tools.has(creature.tool)) return;
    tools.add(creature.tool);
    for (const probe of creature.probes(SAFARI_SIZE)) if (creature.tool !== "lantern" || (probe.reach ?? 0) > 0) out.push({ tool: creature.tool, probe });
  });
  return out;
}

/**
 * The action a careful naturalist takes next: the one that leaves the least
 * work, on average, over every creature still hiding, if each is equally
 * likely to be in any of its squares. It never looks at the hiding places.
 */
export function bestAction(safari: Safari, hiding: Cell[][] = allSafariCandidates(safari)): Action {
  const previous = lastStop(safari.readings);
  const open = hiding.map((cells, i) => ({ i, cells, kind: safari.config.members[i], keys: new Set(cells.map(cellKey)) })).filter((m) => safari.foundBy[m.i] === null);
  let best: Action | null = null;
  let bestScore = Infinity;
  for (const action of actionsWorthWeighing(safari)) {
    const at = cellKey(action.probe.at);
    let score = 0;
    for (const m of open) {
      const creature = creatureById(m.kind);
      const n = m.cells.length;
      if (creature.tool !== action.tool) {
        score += m.keys.has(at) ? ((n - 1) / n) * costOf(m.kind, n - 1) : costOf(m.kind, n);
        continue;
      }
      const groups = new Map<string, number>();
      for (const cell of m.cells) {
        if (sameCell(cell, action.probe.at)) continue;
        const key = String(creature.clue(action.probe, cell, previous));
        groups.set(key, (groups.get(key) ?? 0) + 1);
      }
      for (const size of groups.values()) score += (size / n) * costOf(m.kind, size);
      if (score >= bestScore) break;
    }
    if (score < bestScore - 1e-9) {
      bestScore = score;
      best = action;
    }
  }
  return best ?? { tool: toolsOf(safari)[0].tool, probe: { at: hiding.flat()[0] ?? { x: 0, y: 0 } } };
}

/** Plays a safari to the end with the careful bot; the budget is ignored so a hard layout shows how hard it is. */
export function playSafari(start: Safari, cap = 60): { won: boolean; used: number; safari: Safari } {
  let safari: Safari = { ...start, config: { ...start.config, budget: cap } };
  while (safari.status === "on") safari = applyAction(safari, bestAction(safari));
  return { won: safari.status === "won", used: safari.readings.length, safari };
}
