/*
 * What is on screen at one moment, in world terms and nothing else: where
 * the kid and the rabbits are, how they hold themselves, what lies on the
 * pit floor, which marks and effects are showing. Play screens build a
 * SceneFrame every animation frame; a Style (styles/style.ts) turns it into
 * a picture. Rules never depend on a style, and a style never decides rules.
 */

import type { Cell } from "@/lib/ten-turns/geometry";
import type { RabbitKind } from "@/lib/ten-turns/lifeline";
import type { Temperament } from "@/lib/ten-turns/tactics";

/** A point on the pit floor; actors move smoothly between cells, so it need not be whole. */
export type Spot = { x: number; y: number };

export type Mood = "brave" | "scared" | "shock" | "joy" | "sheepish";

export type KidView = {
  at: Spot;
  /** Height above the floor, in pit units: falling at the drop, hopping between cells. */
  lift: number;
  mood: Mood;
  /**
   * stand, a step in progress, cowering, falling at the drop, sitting (on a squashed rabbit), cheering, hidden in a
   * burrow, holding the rope to be hauled out; Arena's running and dashing.
   */
  pose: "stand" | "step" | "cower" | "fall" | "sit" | "cheer" | "hidden" | "hauled" | "run" | "dash";
  facing: 1 | -1;
  hat: boolean;
  /** Where the eyes look, -1 to 1 each way. */
  look: Spot;
  /** Squash and stretch: 1 at rest, below on landing, above in the air. */
  squash: number;
};

export type RabbitView = {
  at: Spot;
  lift: number;
  temperament: Temperament;
  /** Lifeline's rabbits come in kinds that look different; Tactics rabbits leave it out. */
  kind?: RabbitKind;
  /** sitting, crouched to pounce, in mid-leap, flattened, eating a carrot, stunned after a bonk. */
  pose: "sit" | "crouch" | "leap" | "flat" | "eat" | "stunned";
  facing: 1 | -1;
  /** 0 a sweet bunny, 1 a predator. */
  menace: number;
  squash: number;
  mouth: number;
  earsBack: number;
  /** In a leap: how far through it (0 to 1), for the stretch and the pitch. */
  flight: number;
  /** How flat it is when squashed, 0 to 1. */
  flat: number;
  look: Spot;
  /** Wearing the kid's bobble hat, snatched earlier in the pit. */
  hat: boolean;
};

export type BoardView = {
  radius: number;
  rocks: Cell[];
  burrows: Cell[];
  /** Burrows that have caved in. */
  caved: Cell[];
  tunnels: [Cell, Cell][];
  /** Carrot patches with a carrot still in them. */
  patches: Cell[];
  stones: Cell[];
  carrots: Cell[];
  /**
   * "lifeline": one figure to a cell (each about a cell and a third tall), a shallower pit with its
   * cells inked as a grid, a ring under each figure, and room above the far rim for the friend.
   */
  layout?: "tactics" | "lifeline";
};

export type IntentMark = {
  from: Spot;
  to: Cell;
  /** The locked first pounce of the turn (drawn bolder) or a possible extra one. */
  first: boolean;
};

export type MarksView = {
  intents: IntentMark[];
  /** Cells you could step to, faintly ringed. */
  reachable: Cell[];
  /** The cell under the pointer or the keyboard cursor. */
  hover: Cell | null;
  /** Cells a tool can be used on, while choosing. */
  targets: Cell[];
  /** The rustling grass before the drop: the cells the rabbit may be hiding in. */
  rustle: Cell[] | null;
  /** A cell that just refused a move: it shakes, unless motion is reduced. */
  refused: { cell: Cell; age: number; shake: boolean } | null;
};

export type EffectsView = {
  dust: { at: Spot; age: number; size: number }[];
  /** A falling thing's shadow growing where it will land. */
  landing: { at: Spot; closeness: number; size: number }[];
  /** Stars round a dizzy head (a squashed or stunned rabbit). */
  stars: { at: Spot; lift: number; size: number }[];
  shout: { text: string; at: Spot; lift: number; age: number; size?: number } | null;
  /** 0 to 1: the page turning to the next one, which has a little picture of what just happened. */
  pageTurn: { amount: number; title: string; line: string; picture: "squish" } | null;
  /** 0 to 1: darkness closing in for a crunch. */
  blackout: number;
  /** A small word from the rabbit after a crunch. */
  burp: { at: Spot; age: number } | null;
  /** Things in the air: a tossed carrot, one pulled from its patch, Lifeline's hat knocked flying. */
  flying: { at: Spot; lift: number; spin: number; kind?: "carrot" | "hat" }[];
  /** Lifeline's dusk, 0 to 1: the light going and your friend heading home. */
  dusk?: number;
};

/** Lifeline's friend on the rim. */
export type RescuerView = {
  /** Where they stand round the rim, in radians from the east, anticlockwise. */
  angle: number;
  /** Which way round the rim they walk: 1 anticlockwise. */
  heading: 1 | -1;
  /** idle peeks over the edge; walk shuffles along it; whoa is the stumble; yank, haul and relief tell the end of a pit. */
  pose: "idle" | "walk" | "whoa" | "yank" | "haul" | "relief";
  /** Seconds since the pose began, for its own timing. */
  age: number;
  /** Walking: how far through the step, 0 to 1. */
  stride: number;
  /** Reduced motion: no sway, wobble or windmilling; every pose holds still. */
  still?: boolean;
};

export type RopeView = {
  /** Where the knotted end lies: the rope cell, or the kid's hands as they are hauled up. */
  end: Spot;
  /** The end's height above the floor. */
  lift: number;
  /** 0 hanging into the cell, 1 yanked up out of the pit. */
  raised: number;
  /** 0 hanging loose, 1 pulled tight. */
  taut: number;
  /** The kid is holding on: the end goes to their mittens, wherever the kid is drawn, instead of `end` and `lift`. */
  held?: boolean;
};

/** One of the friend's next spots on the rim, faint as it is far off, and the cell the rope will hang into from there. */
export type FootprintView = { angle: number; cell: Cell; heading: 1 | -1; strength: number; wobble: number };

/** The cells one rabbit could land on next; `nip` is the crouch's extra ring. */
export type DangerView = { kind: RabbitKind; cells: Cell[]; nip: Cell[] };

export type LifelineView = { rescuer: RescuerView; rope: RopeView; footprints: FootprintView[]; danger: DangerView[] };

/** Arena's marks: where the rabbit will land, the kid's dash, the fur of a near miss. */
export type ArenaView = {
  /**
   * The shadow target: `bloom` runs 0 to 1 while the rabbit crouches, `fall` 0 to 1 through its leap; `radius` is
   * the circle drawn, in pit units.
   */
  target: { at: Spot; from: Spot; bloom: number; fall: number; radius: number } | null;
  /** A dash: from where it started to where the kid is, fading as `strength` goes to 0. */
  dash: { from: Spot; to: Spot; strength: number } | null;
  /** A near miss: fur flying at `at`, blown along `away`; `age` runs 0 to 1. */
  whoosh: { at: Spot; away: Spot; age: number } | null;
  /** 0 to 1: the held breath of a slow-motion moment. */
  slow: number;
  /** Reduced motion: the marks hold still instead of turning and pulsing. */
  still: boolean;
};

export type SceneFrame = {
  time: number;
  board: BoardView;
  kid: KidView | null;
  rabbits: RabbitView[];
  marks: MarksView;
  effects: EffectsView;
  /** Pushes the camera in on a spot for a big moment: 1 shows the whole pit. */
  zoom: { factor: number; focus: Spot };
  /** Lifeline only: the friend, the rope and what the rabbits threaten. */
  lifeline?: LifelineView;
  /** Arena only: the shadow target, the dash and the near miss. */
  arena?: ArenaView;
};

export const noMarks = (): MarksView => ({ intents: [], reachable: [], hover: null, targets: [], rustle: null, refused: null });

export const noEffects = (): EffectsView => ({ dust: [], landing: [], stars: [], shout: null, pageTurn: null, blackout: 0, burp: null, flying: [] });

export const restingRabbit = (at: Spot, temperament: Temperament): RabbitView => ({
  at,
  lift: 0,
  temperament,
  pose: "sit",
  facing: 1,
  menace: 0,
  squash: 1,
  mouth: 0,
  earsBack: 0,
  flight: 0,
  flat: 0,
  look: { x: 0.2, y: 0 },
  hat: false,
});

export const standingKid = (at: Spot): KidView => ({ at, lift: 0, mood: "brave", pose: "stand", facing: 1, hat: true, look: { x: 0, y: 0 }, squash: 1 });
