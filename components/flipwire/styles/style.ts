/*
 * The style layer. A style draws one board from a BoardScene: the panel,
 * the switches and lamps, the wires (hidden, pencilled, proven), ghosts, the
 * echo wiring and the celebration when every lamp is lit. It is a React
 * component, so a style can draw with SVG, a canvas, or both.
 *
 * Styles are cosmetic. Rules, boards, pars and dailies never read them, and
 * the player picks one in Settings. Adding a style: make a folder under
 * components/flipwire/styles/, export a StyleEntry, list it in styles/index.ts.
 */

import type { Circuit, Layer } from "@/lib/flipwire/circuit";

export type StyleId = "brass" | "neon" | "lanterns" | "glow-sea";

/** A wire the player has proven, and when (ms on the scene clock), for its reveal. */
export type ProvenWire = {
  from: number;
  to: number;
  layer: Layer;
  at: number;
  /** Wiring in plain sight from the start (a Light Board's neighbours), as opposed to a discovery. */
  shown?: boolean;
};

/** A pencilled guess. "wrong" once the wiring of `from` is known and doesn't include it. */
export type PencilMark = { from: number; to: number; verdict: "open" | "wrong" };

export type BoardScene = {
  circuit: Circuit;
  lamps: readonly boolean[];
  /** When each lamp last changed (ms), for the flip animation; -Infinity if never. */
  changedAt: readonly number[];
  proven: readonly ProvenWire[];
  pencil: readonly PencilMark[];
  /** A wire being drawn with the mouse or the M key: from a switch to a point or another switch. */
  drafting?: { from: number; to: number | null; point?: { x: number; y: number } };
  /** Ghost switch index → when the player first caught it. */
  ghostsFound: ReadonlyMap<number, number>;
  /** The press being shown: which switch, which wiring, when. */
  lastPress?: { switch: number; layer: Layer; at: number };
  solvedAt?: number;
  /** The switch under the keyboard cursor, shown only while the player uses keys. */
  cursor?: number;
  /** Switches the notebook suggests trying, when the player asked for suggestions. */
  suggested?: readonly number[];
  /** Panel readouts. */
  presses: number;
  /** The number to beat: 12 in Classic, the par elsewhere. */
  target: number;
  targetLabel: string;
  title: string;
  subtitle: string;
};

export type BoardInput = {
  onPress?: (index: number) => void;
  /** A finished pencil drag between two switches. */
  onMark?: (from: number, to: number) => void;
  onDraft?: (draft: BoardScene["drafting"] | undefined) => void;
};

export type StyleProps = BoardInput & {
  scene: BoardScene;
  /** The scene clock, in ms. Frozen in the lab, performance.now() in play. */
  time: number;
  dark: boolean;
  reducedMotion: boolean;
  /** Draw without input (the Hall's demo, the menu backdrop). */
  inert?: boolean;
};

export type StyleEntry = {
  id: StyleId;
  name: string;
  blurb: string;
  Board: React.ComponentType<StyleProps> | null;
  /** The room or world behind the board, full-bleed; `warmth` is how much of the board is lit. */
  Backdrop?: React.ComponentType<{ warmth: number }>;
  /** True while the style still has something moving at `time` (keeps the clock running). */
  animating?: (scene: BoardScene, time: number, dark: boolean, reducedMotion: boolean) => boolean;
};
