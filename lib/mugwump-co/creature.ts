import type { Rng } from "@/lib/kit/rng";
import type { Cell } from "./grid";

/*
 * The creature layer. Each creature is one module behind this interface: how
 * many hide and how, which tool hunts it, what that tool says, and when a
 * use of the tool finds it. The hunt, the solver and the checks only ever
 * talk to this interface, so a new creature (the snark's lantern, the
 * muffle's thermometer, the rootle's footsteps) plugs in without touching
 * them.
 *
 * Drawing a creature belongs to the worlds, and its journal entry to
 * `journal.ts`; neither changes what a clue says.
 */

export type CreatureId = string;

/** The tool's name: worlds draw each one their own way. */
export type ToolId = string;

/** One use of a tool: the cell it was used on, and for tools that need one, a reach (the lantern's radius). */
export type Probe = { at: Cell; reach?: number };

export type Creature<Clue = unknown> = {
  id: CreatureId;
  /** "Mugwump", and "mugwumps" for more than one. */
  name: string;
  plural: string;
  tool: ToolId;
  /** How many hide on a grid of this size. */
  count(size: number): number;
  /** How many uses of the tool a hunt on this grid allows: Infinity for a creature hunted against a par instead. */
  tries(size: number): number;
  /** For a creature with no limit on tries: the par a hunt is measured against, for its medals. */
  par?(size: number): number;
  /** Where they hide. Several may share a cell if the creature allows it. */
  hide(rng: Rng, size: number): Cell[];
  /** What the tool says about one hidden individual. `previous` is the probe before this one, for clues that compare. */
  clue(probe: Probe, hidden: Cell, previous: Probe | null): Clue;
  /** Whether this use of the tool finds an individual hidden at `hidden`. */
  finds(probe: Probe, hidden: Cell): boolean;
  /** The clue in words, for the margin and for screen readers: "4.5", "south-east". */
  describe(clue: Clue): string;
  /** Whether two clues read the same, for the solver. */
  sameClue(a: Clue, b: Clue): boolean;
  /** The probes worth considering on this grid, for the solver; usually one per cell. */
  probes(size: number): Probe[];
};

/** What one use of the tool told the player about one individual. */
export type Seen<Clue> = { kind: "clue"; clue: Clue } | { kind: "found" } | { kind: "gone" };

/** A creature whose clue type no longer matters to the caller: the hunt and the solver handle them all alike. */
export type AnyCreature = Creature<unknown>;
