import type { Pt } from "./paint";

/*
 * What the Live view's checker sees while a frame draws. Figures report
 * each piece of the body as they paint it, players report what they are
 * holding and where each hand should be, and a recorder installed by the
 * checker collects it. In the game no recorder is installed and every call
 * here returns at once.
 *
 * Everything is in the figure's own model space, the space its pose is
 * written in, so a contact can be compared with the hand that should make it.
 */

export type Side = "left" | "right";

/**
 * A piece of a performer, in the order it is painted. `lap.*` is a seated
 * thigh, which comes towards the audience and so is painted over the
 * torso; `fingers.*` are fingertips that come round the front of a neck the
 * palm holds from behind. Anything an instrument paints is `instrument`, or
 * a named prop held in a hand (`bow`, `sticks`, `mallets`, `mic`).
 */
export type Layer =
  | "leg.left"
  | "leg.right"
  | "lap.left"
  | "lap.right"
  | "torso"
  | "head"
  | "arm.left"
  | "arm.right"
  | "hand.left"
  | "hand.right"
  | "fingers.left"
  | "fingers.right"
  | "instrument"
  | "bow"
  | "sticks"
  | "mallets"
  | "mic";

/** A layer as a rule names it: `near` and `far` mean the limb nearer or further from the audience this frame. */
export type RuleLayer = Layer | "arm.near" | "arm.far" | "hand.near" | "hand.far" | "leg.near" | "leg.far";

/** How an instrument is held: which pieces must be painted behind which. */
export type Hold = {
  /** The instrument, as the report names it. */
  name: string;
  /** Each pair: the first is painted before (behind) the second. */
  behind: [RuleLayer, RuleLayer][];
};

/** Something the checker can identify a body by, and read its joints from. */
export type Inspected = { readonly sk: unknown; readonly pose: unknown };

export interface Recorder {
  /** A player starts drawing; `floor` is where its floor is in its model space. */
  enter(player: object, floor: number): void;
  leave(): void;
  drew(body: Inspected, layer: Layer): void;
  held(body: Inspected, hold: Hold): void;
  touched(body: Inspected, contact: Contact): void;
}

/** Where a hand (or a mouth) must be this frame. */
export type Contact = {
  /** The hand, or the lips for a mouthpiece or a microphone. */
  by: Side | "mouth";
  /** What it touches, for the report: "fret", "key", "bow", "head". */
  what: string;
  /** Where it should be. */
  at: Pt;
  /** Where it is. */
  actual: Pt;
  /** How far apart they may be, in model units. */
  tolerance: number;
};

let recorder: Recorder | undefined;

/** Installs (or with no argument removes) the recorder. Only the checker calls this. */
export function record(next?: Recorder) {
  recorder = next;
}

export const recording = () => recorder !== undefined;

export function drew(body: Inspected, layer: Layer) {
  recorder?.drew(body, layer);
}

export function held(body: Inspected, hold: Hold) {
  recorder?.held(body, hold);
}

export function touched(body: Inspected, contact: Contact) {
  recorder?.touched(body, contact);
}

export function enter(player: object, floor: number) {
  recorder?.enter(player, floor);
}

export function leave() {
  recorder?.leave();
}

/** A hand's tolerance on the thing it plays: a few pixels at any stage size. */
export const TOUCH = 3;

const fretted = (name: string): Hold => ({
  name,
  behind: [
    ["torso", "instrument"],
    ["arm.left", "instrument"],
    ["hand.left", "instrument"],
    ["instrument", "fingers.left"],
    ["instrument", "arm.right"],
    ["instrument", "hand.right"],
  ],
});

const blown = (name: string): Hold => ({
  name,
  behind: [
    ["torso", "instrument"],
    ["head", "instrument"],
    ["hand.left", "instrument"],
    ["hand.right", "instrument"],
    ["instrument", "fingers.left"],
    ["instrument", "fingers.right"],
  ],
});

const struck = (name: string, prop: "sticks" | "mallets" | "instrument"): Hold => ({
  name,
  behind: [
    ["torso", "instrument"],
    ["instrument", "hand.left"],
    ["instrument", "hand.right"],
    ...(prop === "instrument" ? [] : ([["instrument", prop]] as [RuleLayer, RuleLayer][])),
  ],
});

const keyed = (name: string): Hold => ({
  name,
  behind: [
    ["instrument", "hand.left"],
    ["instrument", "hand.right"],
  ],
});

/**
 * Every instrument's hold. The rules a viewer would notice first: a bass or
 * guitar in front of the body; the fretting palm behind the neck with the
 * fingertips over it; the bowing or plucking hand in front of the strings;
 * a violin under the chin with the bow arm in front; a pianist's hands on
 * the keys; a horn at the lips with the fingers on its keys; a seated
 * player's thighs under what sits on the lap.
 */
export const HOLDS = {
  violin: { name: "violin", behind: [["torso", "instrument"], ["arm.left", "instrument"], ["hand.left", "instrument"], ["instrument", "head"], ["instrument", "fingers.left"], ["instrument", "arm.right"], ["instrument", "bow"], ["bow", "hand.right"]] },
  cello: { name: "cello", behind: [["torso", "instrument"], ["lap.left", "instrument"], ["lap.right", "instrument"], ["hand.left", "instrument"], ["instrument", "fingers.left"], ["instrument", "arm.right"], ["instrument", "bow"], ["bow", "hand.right"]] },
  bass: { name: "double bass", behind: [["torso", "instrument"], ["arm.left", "instrument"], ["hand.left", "instrument"], ["instrument", "fingers.left"], ["instrument", "arm.right"], ["instrument", "bow"], ["bow", "hand.right"]] },
  guitar: fretted("guitar"),
  harp: { name: "harp", behind: [["torso", "instrument"], ["arm.far", "instrument"], ["instrument", "arm.near"], ["instrument", "hand.near"]] },
  piano: keyed("piano"),
  // A stage keyboard faces the audience with its back: the case is in front of the palms, the fingertips show on the keys over its top edge.
  keyboard: { name: "keyboard", behind: [["torso", "instrument"], ["hand.left", "instrument"], ["hand.right", "instrument"]] },
  flute: blown("flute"),
  reed: blown("reed"),
  brass: blown("brass"),
  tuba: { name: "tuba", behind: [["torso", "instrument"], ["lap.left", "instrument"], ["lap.right", "instrument"], ["head", "instrument"], ["hand.right", "instrument"], ["instrument", "fingers.right"]] },
  drums: struck("drum kit", "sticks"),
  timpani: struck("timpani", "sticks"),
  mallets: struck("mallets", "mallets"),
  handDrum: struck("hand drum", "instrument"),
  kendang: { name: "kendang", behind: [["lap.left", "instrument"], ["lap.right", "instrument"], ["instrument", "hand.left"], ["instrument", "hand.right"]] },
  accordion: { name: "accordion", behind: [["torso", "instrument"], ["instrument", "hand.left"], ["instrument", "hand.right"]] },
  koto: keyed("koto"),
  kalimba: { name: "kalimba", behind: [["torso", "instrument"], ["instrument", "hand.left"], ["instrument", "hand.right"]] },
  musicBox: { name: "music box", behind: [["instrument", "hand.right"]] },
  mic: { name: "microphone", behind: [["torso", "mic"], ["mic", "hand.right"]] },
  decks: keyed("decks"),
} satisfies Record<string, Hold>;
