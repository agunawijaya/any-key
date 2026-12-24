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
  /** Shown as a fraction rather than a decimal wherever the book prints it: "3/4", or as a mixed number "1 5/12". */
  fraction?: "improper" | "mixed";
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
  /**
   * A line of algebra shown before the arithmetic, from High School up: the
   * derivative, the rearranged formula, the substitution ("dA/dx = 120 − 4x").
   * It is read, not evaluated; the arithmetic that follows is checked.
   */
  show?: string;
  work: string;
  value: number;
  unit: UnitId;
  finds: string;
  /** The step's result shown as a fraction ("17/12") or a mixed number ("1 5/12") instead of a decimal. */
  fraction?: "improper" | "mixed";
  /**
   * Plausible wrong ways to put the numbers in, for the walk's "put the
   * numbers in" stage: the arithmetic a player might really write, and why
   * it's wrong ("used the diameter as the radius"). Without them the walk
   * makes its own by swapping an operation.
   */
  wrong?: [work: string, why: string][];
};

/** A wrong answer the problem knows how to explain. */
export type Mistake = {
  value: number;
  /** Kind and short: what the number means and what to do instead. */
  why: string;
  /** Index of the step where it goes wrong. */
  step: number;
  /** For a choice answer: the wrong option this slip leads to, so picking it is diagnosed. */
  option?: number;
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
  | { kind: "number"; value: number; unit: UnitId; form: AnswerForm; tolerance: Tolerance; units: UnitId[]; places?: number; /** A fraction answer shown as a mixed number. */ mixed?: boolean }
  /**
   * An expression or a statement to pick, from High School up ("Which is the
   * rate of change?"). `value` is the asked quantity's number, so the solver
   * and the oracle still check it; `options` are what the player reads.
   */
  | { kind: "choice"; options: string[]; correct: number; value?: number };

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
  // Harbours and water's edge (the quay is not a lake shore).
  "quay-wall",
  // Heat: the welded plate, a bar between hot and cold, fins, cooling drinks, radiators.
  "welded-plate", "metal-bar", "heat-sink", "teacup", "radiator", "kettle",
  // Flow: a pipe cut open to show the water, a hose, a tank draining, a cone filling.
  "pipe-section", "garden-hose", "draining-tank", "cone-tank",
  // Electricity and waves.
  "battery-circuit", "guitar-string", "loudspeaker",
  // Motion and forces.
  "spring-mass", "pendulum", "rocket", "launched-ball", "crane-load", "sled-slope", "speed-camera",
  // Growth, chance and the calculus board.
  "petri-dish", "chalkboard-graph", "fence-plot", "population-sign",
  // High School's later topics: waves, energy, circles, sequences, chance; University's systems.
  "radio-mast", "wave-buoy", "tuning-fork", "roller-coaster", "wind-turbine", "solar-panel", "lift-car", "ferris-wheel",
  "arched-window", "seating-rows", "bouncing-ball", "conveyor-belt", "traffic-junction", "flasks", "floodlight", "fire-hose",
  // Solids: a tin, a silo, a globe.
  "tin-can", "silo", "globe",
  // A skier on a slope, a cello, a cake.
  "skier-slope", "cello", "cake",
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
/** A label in a diagram, and the quantity it shows so the worked solution can light it. */
export type Mark = { label: string; ref?: string };

export type Diagram =
  | { kind: "bar"; parts: { value: number; label: string; ref?: string }[]; whole?: { value: number; label: string; ref?: string }; unknown?: "whole" | number }
  | { kind: "number-line"; from: number; to: number; marks: { at: number; label: string; ref?: string }[]; jumps: { from: number; to: number; label: string }[] }
  | { kind: "clock"; start: number; end?: number; elapsed?: string }
  | { kind: "coins"; paid: number; cost: number; currency: "dollar" | "pound" }
  /**
   * A fraction bar, or with `bars` several stacked to compare, add or convert (3/4 over 6/8, a half and a third
   * redrawn in sixths); `total` labels the result. Each bar may name itself and carry a ref.
   */
  | {
      kind: "fraction";
      parts: number;
      shaded: number;
      of?: number;
      /**
       * `of` (an index of an earlier bar) draws this bar only as wide as that bar's shaded part, split into its own
       * pieces: "1/2 of 3/4". `taken` crosses out that many of this bar's shaded pieces: an amount used or poured off.
       */
      bars?: { parts: number; shaded: number; label?: string; ref?: string; of?: number; taken?: number }[];
      total?: Mark;
    }
  /**
   * Two similar shapes side by side, the small and the large, with matching sides labelled and the scale factor
   * between them: two triangles, a pole and its shadow beside a tree and its shadow, a photo and its enlargement,
   * a map and the ground.
   */
  | {
      kind: "similar";
      /**
       * Besides the first four: `ramp`, one right triangle with a vertical strut inside it (the small triangle is the
       * part up to the strut: `small.base` foot to strut, `small.height` the strut; `large` the whole ramp);
       * `plan`, a drawing on squared paper beside the real thing (`objects.large`: a room, a wall or a sofa);
       * `model`, a model beside the real one on rails (`objects.large`: a carriage or a locomotive); `sign`, a plain
       * board and its enlargement (no picture on it); `tins`, a small tin and a large one (`height`, `base` as the
       * width across).
       */
      scene: "triangles" | "shadows" | "photo" | "map" | "ramp" | "plan" | "model" | "sign" | "tins";
      small: { base?: Mark; height?: Mark; slant?: Mark };
      large: { base?: Mark; height?: Mark; slant?: Mark };
      factor?: Mark;
      /** What casts each shadow (`shadows`), or what the plan or model shows (`plan`, `model`: `large` only). */
      objects?: {
        small?: "pole" | "person" | "signpost" | "clown";
        large?: "tree" | "tower" | "giraffe" | "mast" | "flagpole" | "room" | "wall" | "sofa" | "carriage" | "locomotive";
      };
      /** Width over height for `photo` and `sign` (2/3 for a 10 × 15 portrait photo, 1 for a square sign); landscape 3/2 when absent. */
      aspect?: number;
    }
  /** A solid drawn in perspective with its measurements: a cylinder, cone, sphere or hemisphere, or a cone or hemisphere on a cylinder. `asked` names what the question wants ("V = ?"). */
  | {
      kind: "solid";
      /** `hemisphere` stands on its flat face (a dome); `bowl` is a hemisphere open at the top; `capsule` a cylinder with a half-sphere at each end. */
      shape: "cylinder" | "cone" | "sphere" | "hemisphere" | "bowl" | "capsule" | "cone-on-cylinder" | "hemisphere-on-cylinder";
      radius?: Mark;
      diameter?: Mark;
      height?: Mark;
      slant?: Mark;
      /** The cone's height in a composite, when `height` measures the cylinder. */
      topHeight?: Mark;
      /** A cone standing on its point, open circle on top (a paper cup, a funnel). */
      inverted?: boolean;
      /** Liquid inside up to a share of the height, with its label (the depth: "depth = ?"). */
      level?: { share: number; label: string; ref?: string };
      /** A line of text under the solid for a given the drawing can't show ("65 litres", "127 balls, r = 5.5 cm"). */
      note?: Mark;
      asked?: Mark;
    }
  | { kind: "measure"; tool: "ruler" | "jug" | "scale"; value: number; unit: UnitId; max: number }
  | { kind: "pattern"; terms: (number | null)[]; rule?: string }
  | { kind: "rectangle"; width: number; height: number; unit: UnitId; labels: { width?: string; height?: string; inside?: string }; refs?: { width?: string; height?: string; inside?: string } }
  /** `angles` names the angles opposite sides a, b and c, for trigonometry: "θ", "35°". */
  /**
   * Also for trigonometry: `base` picks the side drawn along the bottom (the longest by default); `flip` turns the
   * drawing upside down (a cone standing point down) and `level` draws a liquid line across at a share of the
   * height; `stand` raises the triangle on a post, tower or person of that height above a ground line, with `total`
   * measuring the whole height; `depression` marks an angle at corner B down from a dashed horizontal.
   */
  | {
      kind: "triangle";
      a: number;
      b: number;
      c: number;
      unit: UnitId;
      labels: { a?: string; b?: string; c?: string };
      refs?: { a?: string; b?: string; c?: string };
      right: boolean;
      angles?: { A?: string; B?: string; C?: string };
      angleRefs?: { A?: string; B?: string; C?: string };
      base?: "a" | "b" | "c";
      flip?: boolean;
      level?: { at: number; label: string; ref?: string };
      stand?: { height: number; label: string; ref?: string; what: "tower" | "post" | "person" | "hand" };
      total?: Mark;
      depression?: Mark;
    }
  | { kind: "box"; length: number; width: number; height: number; unit: UnitId; labels: { length?: string; width?: string; height?: string } }
  | { kind: "angle"; parts: { degrees: number; label: string; ref?: string }[]; around: 90 | 180 | 360 }
  | { kind: "ratio"; sides: { label: string; parts: number; value?: string }[] }
  /** `part` names the share ("faulty"), written beside it with the percent; `label` names the whole ("packs"). */
  | { kind: "percent"; whole: number; percent: number; label: string; result?: string; part?: string }
  /** `toLabel` replaces the end reading's label ("?" when the end temperature is asked). */
  | { kind: "thermometer"; from: number; to: number; unit: UnitId; toLabel?: string }
  | { kind: "map"; distance: number; scale: number; unit: UnitId }
  /**
   * A circle with its radius or diameter. `sector` shades a slice of `degrees`
   * at the centre, with the arc's length and the straight chord across its
   * ends labelled if given: arcs, sectors and chords at High School.
   */
  | {
      kind: "circle";
      radius: number;
      unit: UnitId;
      show: "radius" | "diameter";
      labels: { measure?: string; inside?: string; around?: string };
      refs?: { measure?: string; inside?: string; around?: string };
      /**
       * `segment` shades the part cut off by the chord instead of the slice; `rise` measures from the chord's middle
       * up to the arc (an arch's height), `distance` from the centre to the chord's middle.
       */
      /** `start`: where the slice begins, in degrees anticlockwise from the right (270 is the bottom); it sweeps anticlockwise from there. */
      sector?: { degrees: number; angle?: Mark; arc?: Mark; chord?: Mark; area?: Mark; segment?: boolean; rise?: Mark; distance?: Mark; start?: number };
    }
  /**
   * A wave drawn along a string, a rope, water or (as compressions) sound, `cycles` wavelengths long, with the
   * wavelength and amplitude measured on it and the speed and frequency as labels.
   */
  | {
      kind: "wave";
      medium: "string" | "rope" | "water" | "sound" | "radio";
      cycles: number;
      wavelength?: Mark;
      amplitude?: Mark;
      speed?: Mark;
      frequency?: Mark;
      /** A string held at both ends: a standing wave of `cycles` × 2 loops (0.5 is the fundamental), nodes at the ends. */
      standing?: boolean;
      /** A pulse out to a surface and its echo back: the distance across and the time for the round trip. */
      echo?: { surface: "cliff" | "wall" | "seabed" | "storm"; distance?: Mark; time?: Mark; speed?: Mark };
      /** What makes a sound wave: a loudspeaker (the default) or a tuning fork. */
      source?: "speaker" | "fork";
    }
  /** A probability tree: up to three first branches, each with up to three second branches and the outcome at its end. */
  | { kind: "tree"; branches: { label: string; p: string; ref?: string; then?: { label: string; p: string; ref?: string; outcome?: Mark }[] }[] }
  /** A bar chart of counts or frequencies, with an optional line across it (the mean, a target). */
  /**
   * `missing` bars are drawn at a neutral height with a broken top, not their true value. `marker` is a vertical line
   * at a value along the x axis (a mean of counts): `at` in the units of the bar labels when they are numbers, else a
   * bar position (0 the first bar's middle, 1 the next).
   */
  | { kind: "chart"; x: string; y: string; bars: { label: string; value: number; shown?: string; ref?: string; missing?: boolean }[]; line?: { at: number; label: string; ref?: string }; marker?: { at: number; label: string; ref?: string } }
  /** A system of linear equations or a matrix, set out as a grid, with the unknowns over the columns and the right-hand sides after a bar. */
  | { kind: "matrix"; rows: string[][]; unknowns?: string[]; rhs?: string[]; asked?: Mark }
  /**
   * The side view of a track, a slope or a drop for energy problems: heights
   * at points along it (x and height in metres), a body at one point, and the
   * place the question asks about marked.
   */
  | { kind: "track"; points: { x: number; height: number; label?: string; ref?: string }[]; body: "cart" | "skier" | "ball" | "box"; at: number; asked?: { at: number; label: string; ref?: string } }
  /**
   * A graph of one or more curves, written as expressions in `x` in the
   * steps' own notation ("3x^2 − 2x"), so the drawing plots what the problem
   * says. `shade` fills under a curve (or between two) from one x to another;
   * `revolve` draws the solid the shaded area makes turning about the x axis;
   * `tangent` draws the tangent at a point.
   */
  | {
      kind: "graph";
      x: { from: number; to: number; label: string };
      y: { from: number; to: number; label: string };
      curves: { expr: string; label?: string; ref?: string; dashed?: boolean }[];
      shade?: { from: number; to: number; curve: number; down?: number; label?: string; ref?: string };
      revolve?: boolean;
      tangent?: { curve: number; at: number; label?: string; ref?: string };
      points?: { x: number; y: number; label: string; ref?: string }[];
      /** Straight pieces between two points (a path, a ramp, a zip wire), with a label along the middle. */
      segments?: { from: [number, number]; to: [number, number]; label?: string; ref?: string; dashed?: boolean }[];
    }
  /** Arrows on a grid, nose to tail or from one point: displacements, velocities, forces as vectors. Coordinates in the drawing's own units. */
  | { kind: "vectors"; arrows: { from: [number, number]; to: [number, number]; label: string; ref?: string; dashed?: boolean; resultant?: boolean }[]; angle?: { at: [number, number]; from: number; to: number; label: string; ref?: string } }
  /** A battery and its parts in series or in parallel, with a meter if the question reads one. */
  | { kind: "circuit"; layout: "series" | "parallel"; battery: { label: string; ref?: string }; parts: { kind: "resistor" | "lamp" | "heater"; label: string; ref?: string }[]; meter?: { kind: "ammeter" | "voltmeter"; label: string; ref?: string; across?: number } }
  /** A body with the forces on it as arrows (direction in degrees, 0 to the right, 90 straight up), on the flat or on a slope. */
  /** `rider`: a person standing on a scale on a lift's floor. `angle` marks force number `force`'s angle above the ground (or slope). */
  | { kind: "forces"; body: "block" | "crate" | "sled" | "car" | "ball" | "load" | "rider"; slope?: number; slopeLabel?: string; forces: { direction: number; size: number; label: string; ref?: string }[]; motion?: { direction: number; label: string; ref?: string }; angle?: { force: number; label: string; ref?: string } }
  /**
   * Heat through a solid. `plate`: a flat strip welded across one end to a
   * post, reaching out to a free tip; `bar`: a bar hot at one end and cold at
   * the other (`coldEnd: "air"` leaves the far end in the air instead of a
   * cold block); `fin`: a rod from a hot wall losing heat to the air; `wall`:
   * a slab between two temperatures. `point` marks a place along the way, at
   * a share of the length (0 to 1), with `along` the distance to it; `flow`
   * is the heat flowing in from the hot end; `section` the strip's size.
   */
  | {
      kind: "heat";
      shape: "plate" | "bar" | "fin" | "wall";
      hot: Mark;
      cold?: Mark;
      length?: Mark;
      point?: { at: number; label: string; ref?: string; along?: Mark };
      air?: Mark;
      flow?: Mark;
      section?: Mark;
      coldEnd?: "block" | "air";
      /** A `wall` of several layers, inside to outside, each named with its thickness; `point` then marks a joint. */
      layers?: { label: string; thickness?: Mark; texture?: "masonry" | "insulation" | "board" | "metal" }[];
      /** Wrapped in lagging, so no heat leaves the sides: no heat-loss wisps over a plate or fin. */
      lagged?: boolean;
    }
  /**
   * A tank in section with a hole low in its side: the water's depth over the hole, the hole's height above the
   * ground, the jet arcing out to where it lands, and a lower level the surface falls to.
   */
  | {
      kind: "tank";
      shape: "round" | "square";
      depth?: Mark;
      /** The water surface's height above the ground, measured from the ground (as a story gives it); the head is left to the working. */
      surface?: Mark;
      holeHeight?: Mark;
      hole?: Mark;
      jet?: { speed?: Mark; range?: Mark };
      level?: Mark;
      flow?: Mark;
      asked?: Mark;
    }
  /**
   * A pipe. `profile`: the cross-section and the speed across it, parabolic
   * for laminar flow, with the centre, the wall and one radius marked.
   * `narrowing`: a pipe that steps from one width to another (continuity,
   * Bernoulli).
   */
  | {
      kind: "pipe";
      view: "profile" | "narrowing";
      diameter?: { label: string; ref?: string };
      mean?: { label: string; ref?: string };
      centre?: { label: string; ref?: string };
      point?: { at: number; label: string; ref?: string };
      sections?: [{ label: string; speed?: string; ref?: string }, { label: string; speed?: string; ref?: string }];
      /** The flow rate out of the pipe's end, "Q = ?" when asked. */
      flow?: Mark;
      /** A narrowing standing on end: a funnel or tank whose open surface falls into a narrow stem below. */
      upright?: boolean;
    }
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
