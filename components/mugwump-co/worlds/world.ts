import type { CreatureId, ToolId } from "@/lib/mugwump-co/creature";
import type { Cell } from "@/lib/mugwump-co/grid";
import type { WorldChoice } from "@/lib/mugwump-co/progress";

/*
 * The world layer. A world is the look and sound of the hunting ground: the
 * map surface and its props, the light, the ambience, and how each tool's
 * effect is drawn. The hunt hands it a `Scene` every frame, made only of
 * what the player may see (clues already given, candidate cells, finds), so
 * no world can change what a clue says or leak where a creature hides.
 * Worlds are a setting, not an unlock.
 */

export type WorldId = WorldChoice;

/** What one use of a tool said about one individual: a clue, a find, nothing (found before), or, in a safari, silence from another creature's tool. */
export type ClueMark = { individual: number; kind: "clue" | "found" | "gone" | "silent"; value: unknown; text: string };

/** One use of the tool, as the world draws it. */
export type ProbeMark = {
  tool: ToolId;
  at: Cell;
  reach?: number;
  /** When it was used, on the scene's clock (seconds). */
  time: number;
  /** 1 for the first use. */
  number: number;
  marks: ClueMark[];
  /** The shy ones had their chance to move straight after this one. */
  rustle: boolean;
};

export type FindMark = { individual: number; at: Cell; time: number };

/** The margin's words; the world decides how to set them. */
export type Margin = {
  /** The running head: "The Mugwump Hunt". */
  head: string;
  title: string;
  lede: string;
  /** Tries used and allowed, and the word for one ("pebble", "try"). */
  used: number;
  tries: number;
  triesWord: [string, string];
  /** A short boxed aside: a tip, or the news after a rustle or a find. */
  aside: { title: string; text: string } | null;
  /** The key line at the foot of the margin. */
  hints: string;
  /** The square being typed by keyboard, as far as it goes ("3, _"), or "" when nothing is typed. */
  typed: string;
  /** For a hunt measured against a par (the snark): the par. */
  par?: number;
  /** In a safari: the knapsack, the creatures and the actions so far. */
  safari?: SafariMargin;
};

/** One row of the safari's notes: a tool, the creature it speaks for, and what it has said. */
export type SafariRow = {
  tool: ToolId;
  creature: CreatureId;
  individual: number;
  selected: boolean;
  /** Its latest clue in words, "found at (3, 4)", or "" before it has said anything. */
  clue: string;
  /** Squares it could still be in, or null when found. */
  left: number | null;
};

export type SafariMargin = { rows: SafariRow[]; used: number; budget: number; par: number; log: ToolId[] };

export type Scene = {
  creature: CreatureId;
  tool: ToolId;
  size: number;
  /** The scene's clock, seconds; it runs at the player's animation speed. */
  now: number;
  reduced: boolean;
  coordinates: boolean;
  /** How many hide. */
  individuals: number;
  /** In a safari, each individual's kind; absent in a hunt, where every one is `creature`. */
  members?: CreatureId[];
  /** A lantern being set down but not yet lit: where, and how far its ring reaches. */
  plan?: { at: Cell; reach: number } | null;
  probes: ProbeMark[];
  /** Where each individual could still be, from the clues alone (a found one: where it was found). */
  candidates: Cell[][];
  /** The same before the latest probe, for effects that show what it ruled out. */
  candidatesBefore: Cell[][];
  /** Whether the assist may point at candidate cells right now (the fireflies). */
  assist: boolean;
  finds: FindMark[];
  /** After a lost hunt, where the unfound ones were. */
  reveal: Cell[];
  cursor: Cell | null;
  hover: Cell | null;
  /** The field notes beside the map; null leaves the margin bare (the menus cover it). */
  margin: Margin | null;
  /** A find being drawn into the journal, over the map. */
  sketch: { individual: number; creature: CreatureId; at: Cell; time: number; caption: string; note: string } | null;
  /** Calm the map down: the results card or a sheet is on top. */
  dimmed: boolean;
  /** "map" draws the hunting ground alone, filling the canvas (the Hall's card); "page" leaves room for the margin. */
  framing?: "page" | "map";
};

export type WorldView = {
  resize(width: number, height: number, dpr: number, size: number, coordinates: boolean, framing: "page" | "map"): void;
  setNight(night: boolean): void;
  /** The cell under a point in CSS pixels, or null off the map. */
  cellAt(x: number, y: number): Cell | null;
  /** A square's centre and side in CSS pixels, for dragging a lantern's ring out from it. */
  centreOf(cell: Cell): { x: number; y: number; side: number };
  /** How many squares from a square's centre a point lies, measured on the ground; worlds seen at a slant need it, flat ones can leave it out. */
  reachFrom?(cell: Cell, x: number, y: number): number;
  paint(scene: Scene): void;
  /** Seconds after a probe until its effect has settled; a second press skips to here. */
  settleTime(tool: ToolId): number;
  /** Seconds a find takes to be drawn into the journal. */
  sketchTime: number;
};

export type World = {
  id: WorldId;
  name: string;
  blurb: string;
  /** The world's word for where a hunt happens, in titles: "Four in the pond". */
  place: string;
  /** The ambience the sound module plays for this world: a name it knows. */
  ambience: string;
  /** Null for a world that is still to come. */
  create: ((ctx: CanvasRenderingContext2D) => WorldView) | null;
};
