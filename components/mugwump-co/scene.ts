import type { AnyCreature, CreatureId, ToolId } from "@/lib/mugwump-co/creature";
import { creatureById } from "@/lib/mugwump-co/creatures";
import type { Cell } from "@/lib/mugwump-co/grid";
import { creatureOf, type Hunt } from "@/lib/mugwump-co/hunt";
import { memberOf, safariCandidates, safariLevel, SAFARI_SIZE, type Safari } from "@/lib/mugwump-co/safari";
import { candidatesFor } from "@/lib/mugwump-co/solver";
import type { ClueMark, FindMark, Margin, ProbeMark, SafariRow, Scene } from "./worlds/world";

/*
 * From a hunt to what a world draws: every reading becomes a probe mark with
 * the time it happened, the solver's candidate cells come along for the
 * assist and the vane's fading ground, and the margin gets its words. The
 * hidden cells themselves only reach the scene as finds, or as the reveal
 * after a lost hunt.
 */

/** A hunt's words. `{place}` in a title becomes the world's own word for where the hunt is: marsh, pond, forest. */
export type HuntCopy = { head: string; title: string; lede: string; triesWord: [string, string]; tip: { title: string; text: string }; hints: string };

const COPY: Record<string, HuntCopy> = {
  mugwump: {
    head: "The Mugwump Hunt",
    title: "Four in the {place}",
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
  snark: {
    head: "The Snark Hunt",
    title: "One shy snark",
    lede: "Set the lantern down, then draw out its ring.",
    triesWord: ["try", "tries"],
    tip: { title: "Field tip", text: "A ring that cuts what's left in two tells you most. A ring of 0 looks right under the lantern." },
    hints: "Click a square, drag the ring  ·  [ ] sizes it  ·  Enter lights it",
  },
  muffle: {
    head: "The Muffle Hunt",
    title: "One muffle, fast asleep",
    lede: "Carry the thermometer. Warmer means nearer.",
    triesWord: ["try", "tries"],
    tip: { title: "Field tip", text: "The dashed line runs halfway between your last two stops. Pick stops that cut what's left in two." },
    hints: "Click a square to read it  ·  arrows, Enter  ·  J journal",
  },
  rootle: {
    head: "The Rootle Hunt",
    title: "One rootle, deep down",
    lede: "Stamp on a square and count the thumps.",
    triesWord: ["try", "tries"],
    tip: { title: "Field tip", text: "Every square that many steps away makes a diamond. Stamp in a corner and the diamond is a straight line." },
    hints: "Click a square to stamp  ·  arrows, Enter  ·  J journal",
  },
};

export const copyFor = (creature: string): HuntCopy => COPY[creature] ?? COPY.mugwump;

/** Puts the world's place into a title. */
export const placed = (text: string, place: string) => text.replace("{place}", place);

/** Candidate cells for every individual, after the first `readings` readings. */
export function candidatesAfter(hunt: Hunt, creature: AnyCreature, readings: number): Cell[][] {
  const seen = hunt.readings.slice(0, readings);
  return hunt.hidden.map((_, i) => candidatesFor(creature, hunt.config.size, seen, i));
}

/** What one reading said about one individual, as the world writes it. */
function markOf(seen: { kind: string; clue?: unknown }, individual: number, creature: AnyCreature): ClueMark {
  if (seen.kind === "clue") return { individual, kind: "clue", value: seen.clue, text: creature.describe(seen.clue) };
  return { individual, kind: seen.kind as ClueMark["kind"], value: null, text: seen.kind === "found" ? "found" : "" };
}

export function probeMarks(hunt: Hunt, creature: AnyCreature, times: number[]): ProbeMark[] {
  return hunt.readings.map((reading, n) => ({
    tool: creature.tool,
    at: reading.probe.at,
    reach: reading.probe.reach,
    time: times[n] ?? 0,
    number: n + 1,
    rustle: reading.rustle,
    marks: reading.seen.map((seen, individual) => markOf(seen, individual, creature)),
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
  if (creature.id === "snark" && last.seen[0]?.kind === "clue" && last.seen[0].clue === "on") return { title: "On the ring!", text: "The snark is right on that ring's edge: only the squares it passes through are left." };
  if (creature.id === "muffle" && last.seen[0]?.kind === "clue" && last.seen[0].clue === "same") return { title: "Just as warm", text: "The muffle is on the dashed line itself: only the squares it passes through are left." };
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
  plan?: Scene["plan"];
};

/** What a hunt has shown so far: worked out once per reading, not once per frame. */
export type HuntFacts = Pick<Scene, "creature" | "tool" | "size" | "individuals" | "probes" | "candidates" | "candidatesBefore" | "finds" | "members"> & {
  hidden: Cell[];
  foundBy: (number | null)[];
  margin: Omit<Margin, "typed">;
};

export function huntFacts(hunt: Hunt, times: number[], place = "marsh"): HuntFacts {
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
      title: placed(copy.title, place),
      lede: hunt.config.shy ? `${copy.lede} Shy: they may slip a square every third try.` : copy.lede,
      used: n,
      tries: hunt.tries,
      triesWord: copy.triesWord,
      aside: asideFor(hunt, creature),
      hints: copy.hints,
      par: creature.par?.(hunt.config.size),
    },
  };
}

/* ---------- Mixed Safari ---------- */

const SAFARI_TITLES = ["", "One in the {place}", "Two in the {place}", "Three in the {place}", "Four in the {place}", "All five in the {place}"];

/** What a safari has shown so far, as a world draws it: every action with its tool, each creature's ground, the knapsack's rows. */
export function safariFacts(safari: Safari, times: number[], selected: ToolId, head: string, place = "marsh"): HuntFacts {
  const { members } = safari.config;
  const n = safari.readings.length;
  const before = n ? safari.readings.slice(0, n - 1) : [];
  const probes: ProbeMark[] = safari.readings.map((reading, k) => ({
    tool: reading.action.tool,
    at: reading.action.probe.at,
    reach: reading.action.probe.reach,
    time: times[k] ?? 0,
    number: k + 1,
    rustle: false,
    marks: reading.seen.map((seen, individual) => markOf(seen, individual, memberOf(safari, individual))),
  }));
  const candidates = members.map((_, i) => safariCandidates(safari, safari.readings, i));
  const rows: SafariRow[] = members.map((kind, i) => {
    const creature = memberOf(safari, i);
    const foundAt = safari.foundBy[i];
    const heard = [...safari.readings].reverse().find((r) => r.seen[i].kind === "clue");
    const clue = foundAt !== null ? `found at (${safari.readings[foundAt].action.probe.at.x}, ${safari.readings[foundAt].action.probe.at.y})` : heard ? cluePhrase(kind, creature.describe((heard.seen[i] as { clue: unknown }).clue), heard.action.probe) : "";
    return { tool: creature.tool, creature: kind, individual: i, selected: creature.tool === selected, clue, left: foundAt !== null ? null : candidates[i].length };
  });
  const level = safariLevel(safari.config.level);
  return {
    creature: members[0],
    tool: selected,
    size: SAFARI_SIZE,
    individuals: members.length,
    members,
    probes,
    candidates,
    candidatesBefore: members.map((_, i) => safariCandidates(safari, before, i)),
    finds: safari.foundBy.flatMap((reading, individual) => (reading === null ? [] : [{ individual, at: safari.readings[reading].action.probe.at, time: times[reading] ?? 0 }])),
    hidden: safari.hidden,
    foundBy: safari.foundBy,
    margin: {
      head,
      title: placed(SAFARI_TITLES[members.length] ?? level.name, place),
      lede: "Each try, choose a tool. Each tool hears only its own creature.",
      used: n,
      tries: safari.config.budget,
      triesWord: ["action", "actions"],
      aside: null,
      hints: "Tab picks a tool  ·  click a square  ·  Esc pauses",
      safari: { rows, used: n, budget: safari.config.budget, par: safari.config.par, log: safari.readings.map((r) => r.action.tool) },
    },
  };
}

/** A clue with where it was heard: "4.5 from (2, 3)", "inside ring 3 at (8, 8)", "warmer at (5, 8)". */
function cluePhrase(kind: CreatureId, said: string, probe: { at: Cell; reach?: number }): string {
  const where = `(${probe.at.x}, ${probe.at.y})`;
  if (kind === "mugwump") return `${said} from ${where}`;
  if (kind === "snark") return `${said.replace(" the ring", "")} ring ${probe.reach ?? 0} at ${where}`;
  if (kind === "rootle") return `${said} from ${where}`;
  return `${said} at ${where}`;
}

export const toolCreature = (tool: ToolId, members: CreatureId[]): CreatureId | undefined => members.find((kind) => creatureById(kind).tool === tool);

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
    members: facts.members,
    plan: state.plan ?? null,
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
