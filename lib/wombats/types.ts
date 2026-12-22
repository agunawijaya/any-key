import type { Rng } from "../kit/rng";
import type { PlayerWords } from "./words";
import type { WorldId } from "./worlds";
import type { UnitId } from "./units";

/*
 * The shape of a problem, from the generator that writes it to the book that
 * shows it. A problem is plain data: the story, the question, the answer, the
 * relation that joins them, the worked steps, the wrong answers it expects,
 * and what to draw. Nothing here knows about React or the screen.
 */

export type Level = "primary" | "middle" | "high" | "university";

export const LEVELS: readonly Level[] = ["primary", "middle", "high", "university"];

/* ---------- The story as text with marks ---------- */

/**
 * One run of story text. Plain strings need no mark; a marked run tells the
 * book how to set it: a key word the guided walk points at, a number the
 * story gives (with the id of the quantity it is), a word the player chose,
 * or the thing asked for.
 */
export type Run = string | { text: string; mark: "key" | "given" | "player" | "asked"; ref?: string };

export type Paragraph = Run[];

/* ---------- Quantities and the relation ---------- */

/** A number in the story, with its unit and whether the problem needs it. */
export type Quantity = {
  id: string;
  /** How the guided walk names it: "boxes", "speed of the train". */
  label: string;
  value: number;
  unit: UnitId;
  /**
   * given: stated in the story and needed; distractor: stated but not
   * needed; between: worked out on the way in a multi-step problem; asked:
   * the answer.
   */
  role: "given" | "distractor" | "between" | "asked";
  /** May be zero or negative (a temperature, a change); everything else is above zero. */
  signed?: boolean;
};

/**
 * An equation between named quantities, written so that it is zero when the
 * equation holds: `area - length * width`. The checker solves these by
 * itself, without the generator's own arithmetic, to confirm the answer.
 */
export type Equation = {
  /** Read aloud in the walk and the solution: "area = length × width". */
  says: string;
  /** The quantity ids it joins. */
  vars: string[];
  residual: (v: Record<string, number>) => number;
};

/** A relation offered in the guided walk: the right one, or a plausible wrong one. */
export type RelationChoice = { says: string; right: boolean; why?: string };

/* ---------- The worked solution ---------- */

/**
 * One line of the worked solution. `work` is arithmetic on plain numbers as
 * the reader sees it ("12 × 4"), which the checker evaluates itself and
 * compares with `value`; `finds` names the quantity the step works out.
 */
export type Step = {
  say: string;
  work: string;
  value: number;
  unit: UnitId;
  finds: string;
};

/** A wrong answer the problem knows how to explain. */
export type Mistake = {
  value: number;
  /** Kind and short: what the number means and what to do instead. */
  why: string;
  /** Index of the step where it goes wrong. */
  step: number;
};

/* ---------- The answer ---------- */

export type Tolerance =
  | { kind: "exact" }
  /** A share of the answer, 0.01 for one percent. */
  | { kind: "relative"; share: number }
  | { kind: "absolute"; within: number };

/** How the answer is typed and shown. */
export type AnswerForm = "whole" | "decimal" | "money" | "clock" | "fraction" | "signed";

export type Answer =
  /** `places`: the decimals the question asks for ("to 1 decimal place"), used when the answer is written out. */
  | { kind: "number"; value: number; unit: UnitId; form: AnswerForm; tolerance: Tolerance; units: UnitId[]; places?: number }
  | { kind: "choice"; options: string[]; correct: number };

/* ---------- What the book draws ---------- */

/** How counted objects are arranged on the story page. */
export type Arrangement = "loose" | "row" | "boxes" | "bags" | "cans" | "holes" | "plates" | "shelves";

export type ObjectGroup = {
  /** An object id from the library, or "gift" for a word the library doesn't know. */
  object: string;
  /** The name on the tag of a gift box. */
  label?: string;
  count: number;
  /** For multiplication and division: how many containers, each holding `count`. */
  groups?: number;
  arrangement: Arrangement;
  /** Drawn faded or crossed out: the ones lost, given away, eaten. */
  gone?: boolean;
};

export type Person = { name: string; pronoun: Pronoun; look: number };

/**
 * The things a story's picture must show for the problem to make sense: the
 * ladder against its wall, the tent and its rope, the round pond, the price
 * tag. Each generator names its props; the scene draws them in the middle of
 * the picture, with any `label` hand-lettered beside them. The player's own
 * things still come in, in front, never instead.
 */
export const PROP_KINDS = [
  // Leaning, slanting and stretching: the Pythagoras family.
  "ladder-wall", "ramp", "slide", "tent-rope", "flagpole-rope", "kite-string", "zipwire", "mast-rope", "toboggan-slope",
  // Grounds and paths seen from above.
  "field-paths", "park-paths", "lake-shore", "garden-bed", "paddock-fence", "running-track", "patio",
  // Rooms and surfaces.
  "room-floor", "carpet", "tiled-floor", "wall-paint", "picture-frame", "banner", "mat",
  // Round things.
  "round-pond", "round-table", "pizza", "wheel", "roundabout", "clock-face",
  // Triangles and roofs.
  "sail", "gable-roof", "pennant",
  // Containers and volumes.
  "fish-tank", "paddling-pool", "skip", "delivery-van", "freezer", "cupboard", "shipping-crate", "water-pipe", "plate",
  // Money and shops.
  "price-tag", "sale-sign", "till", "coins", "piggy-bank", "shopping-bag", "receipt", "bank-book",
  // Travel and time.
  "map", "signpost", "bus", "train", "ferry", "bicycle", "car", "timetable", "calendar",
  // Measuring and mixing.
  "measuring-jug", "kitchen-scale", "tape-measure", "thermometer", "mixing-bowl", "juice-jug", "paint-pots", "soil-sacks", "recipe-card",
  // Counting, chance and patterns.
  "dice", "spinner", "counter-bag", "bar-chart", "scoreboard", "number-cards", "balance-scale", "stacked-cups", "staircase", "snail-wall",
] as const;

export type PropKind = (typeof PROP_KINDS)[number];

export type Prop = { kind: PropKind; label?: string };

export type Scene = {
  world: WorldId;
  people: Person[];
  /** Absent when the numbers are too big to count out; the scene then shows a few and a label. */
  groups: ObjectGroup[];
  /** A short caption under the picture: "37 wombats, give or take a tail". */
  caption?: string;
  /** Things the story mentions but doesn't count, drawn on the floor when nothing is counted. */
  keepsakes?: string[];
  /** Set by the engine: whether the caption stands in for things too many to draw. */
  countable?: boolean;
  /** The story's own props, drawn in the middle of the picture. */
  props?: Prop[];
};

/**
 * A diagram on the facing page, drawn in the book's ink. Each kind is a
 * small set of numbers and labels; `labels` maps a slot in the drawing to the
 * quantity id it shows, so the worked solution can light it step by step.
 */
export type Diagram =
  | { kind: "bar"; parts: { value: number; label: string; ref?: string }[]; whole?: { value: number; label: string; ref?: string }; unknown?: "whole" | number }
  | { kind: "number-line"; from: number; to: number; marks: { at: number; label: string; ref?: string }[]; jumps: { from: number; to: number; label: string }[] }
  | { kind: "clock"; start: number; end?: number; elapsed?: string }
  | { kind: "coins"; paid: number; cost: number; currency: "dollar" | "pound" }
  | { kind: "fraction"; parts: number; shaded: number; of?: number }
  | { kind: "measure"; tool: "ruler" | "jug" | "scale"; value: number; unit: UnitId; max: number }
  | { kind: "pattern"; terms: (number | null)[]; rule?: string }
  | { kind: "rectangle"; width: number; height: number; unit: UnitId; labels: { width?: string; height?: string; inside?: string }; refs?: { width?: string; height?: string; inside?: string } }
  | { kind: "triangle"; a: number; b: number; c: number; unit: UnitId; labels: { a?: string; b?: string; c?: string }; refs?: { a?: string; b?: string; c?: string }; right: boolean }
  | { kind: "box"; length: number; width: number; height: number; unit: UnitId; labels: { length?: string; width?: string; height?: string } }
  | { kind: "angle"; parts: { degrees: number; label: string; ref?: string }[]; around: 90 | 180 | 360 }
  | { kind: "ratio"; sides: { label: string; parts: number; value?: string }[] }
  | { kind: "percent"; whole: number; percent: number; label: string; result?: string }
  | { kind: "thermometer"; from: number; to: number; unit: UnitId }
  | { kind: "map"; distance: number; scale: number; unit: UnitId }
  | { kind: "circle"; radius: number; unit: UnitId; show: "radius" | "diameter"; labels: { measure?: string; inside?: string; around?: string }; refs?: { measure?: string; inside?: string; around?: string } }
  | { kind: "l-shape"; width: number; height: number; cutWidth: number; cutHeight: number; unit: UnitId; labels: { width?: string; height?: string; cutWidth?: string; cutHeight?: string; inside?: string }; refs?: { width?: string; height?: string; inside?: string } };

/* ---------- The problem ---------- */

export type Problem = {
  /** Enough to make the same problem again: generator id, frame and seed. */
  id: string;
  seed: string;
  generator: string;
  frame: string;
  level: Level;
  topic: string;
  world: WorldId;
  title: string;
  story: Paragraph[];
  question: Paragraph;
  quantities: Quantity[];
  /** The quantity asked for. Its value is the answer. */
  asked: Quantity;
  equations: Equation[];
  relations: RelationChoice[];
  steps: Step[];
  /** One line on the idea behind it. */
  idea: string;
  hints: string[];
  mistakes: Mistake[];
  keyWords: string[];
  answer: Answer;
  scene: Scene;
  diagram?: Diagram;
  /** Ids of the asides (distractor facts) the story used, for the variety memory. */
  asides: string[];
};

/* ---------- Generators ---------- */

export type Pronoun = "he" | "she" | "they";

export type NumberSize = 9 | 99 | 443;

export type MakeContext = {
  rng: Rng;
  words: PlayerWords;
  world: WorldId;
  /** Primary's largest number, as the original let you choose. */
  numberSize: NumberSize;
  currency: "dollar" | "pound";
  units: "metric" | "imperial";
  /** Asides met recently, which `pickAside` passes over. */
  recentAsides?: string[];
};

/** What a generator hands back before the engine stamps ids and the scene's defaults. */
export type Draft = Omit<Problem, "id" | "seed" | "generator" | "frame" | "level" | "topic" | "world" | "title" | "scene" | "asides"> & {
  scene: Omit<Scene, "world" | "people"> & Partial<Pick<Scene, "people">>;
};

export type Generator = {
  id: string;
  level: Level;
  topic: string;
  title: string;
  /** Frame ids, so the variety memory can spread them. */
  frames: string[];
  /** The worlds the generator's frames suit; absent means every world. */
  worlds?: WorldId[];
  /** Frames that name a particular place ("the quay", "the barn") and so only fit some worlds. */
  frameWorlds?: Record<string, WorldId[]>;
  make: (ctx: MakeContext, frame: string) => Draft;
};

export type Topic = { id: string; level: Level; title: string; blurb: string };
