import type { Rng } from "@/lib/kit/rng";
import type { Bed, Synth } from "../sound";
import type { Camera, Vec3 } from "../scene/camera";
import type { Effects } from "../scene/effects";

/*
 * A venue is everything around the throw: the place, its light, the board's
 * paint, its sounds and how it celebrates. It gets told what happened and
 * when; it never decides anything. The engine, the meter and the odds don't
 * know venues exist, which is what keeps a daily the same in every one.
 *
 * The scene paints in this order:
 *   venue.paintBehind (calling frame.paintSkyEffects after its sky) → the board (game, with the venue's skin and light)
 *   → venue.paintBooth → darts, trail, hand, meter (game)
 *   → effects → venue.paintFront
 */

export type BoardSkin = {
  /** Ring paint from the gold outwards. */
  rings: [string, string, string, string];
  /** The painted numbers on each ring, in the same order. */
  numbers: [string, string, string, string];
  /** The thin metal rings between the bands. */
  wire: string;
  /** The board's wooden rim and the disc behind it. */
  rim: string;
  rimEdge: string;
};

/** How the board is lit at the moment: the scene shades the board with it. */
export type BoardLight = {
  /** A spot from above: 0 off, 1 full. */
  spot: number;
  /** Sunlight raking across from one side: 0 none, 1 full. */
  sun: number;
  /** Ambient brightness over the whole board, 0 to 1. */
  ambient: number;
  /** The colour the light carries. */
  tint: string;
};

export type VenueEvent =
  | { kind: "release" }
  | { kind: "thunk"; points: number; at: Vec3 }
  | { kind: "bullseye"; at: Vec3 }
  | { kind: "miss"; at: Vec3 }
  | { kind: "win"; colour: string };

/**
 * Seconds since the last dart of each kind, on the venue's clock, or null if
 * there has been none yet. Venues are shared by every scene on the page, so
 * they keep no memory of their own; this is how a CRT knows it should still
 * be cheering.
 */
export type Moments = Record<"release" | "thunk" | "bullseye" | "miss", number | null>;

/**
 * How loose things move in a venue. Only the picture: the dart still lands
 * exactly where the engine put it.
 */
export type VenueMotion = {
  /** A dart that misses the board drops and clatters, sticks in the wall, or drifts off weightless. */
  miss: "drop" | "stick" | "drift";
  /** Metres of extra rise and sideways sway at mid-flight; 0 is a plain arc. The ends of the flight never move. */
  float: number;
};

export const GROUND_MOTION: VenueMotion = { miss: "drop", float: 0 };

/** What a venue sounds like. The game plays these from its events, through the collection's sound settings. */
export type VenueSounds = {
  /** The bed under a game, from the first throw until a pause. */
  bed(synth: Synth): Bed | null;
  release(synth: Synth): void;
  /** A scoring dart going in, 10 to 40. */
  thunk(synth: Synth, points: number): void;
  miss(synth: Synth): void;
  /** On top of the thunk. */
  bullseye(synth: Synth): void;
  win(synth: Synth, dark: boolean): void;
};

export type VenueFrame = {
  ctx: CanvasRenderingContext2D;
  dpr: number;
  camera: Camera;
  /** Seconds since the scene began; drives every idle motion. */
  time: number;
  dark: boolean;
  reducedMotion: boolean;
  /** 0 calm to 1 roaring: lanterns sway and crowds bob with it. */
  excitement: number;
  /** The winner's colour while a win is being celebrated. */
  winnerColour: string | null;
  /** Seconds since the win was announced, or null. */
  winAge: number | null;
  since: Moments;
  /** Paints the far-off celebrations (fireworks): call it once the sky is down, before anything nearer. */
  paintSkyEffects: () => void;
};

export interface Venue {
  readonly id: string;
  readonly name: string;
  /** One line for the venue picker. */
  readonly blurb: string;
  /** Left out, the venue is on the ground (`GROUND_MOTION`). */
  readonly motion?: VenueMotion;
  /** Left out, the venue is silent (the meter lab's plain wall). */
  readonly sounds?: VenueSounds;
  skin(dark: boolean): BoardSkin;
  boardLight(frame: VenueFrame): BoardLight;
  /** Sky, surroundings and the booth's back wall: everything behind the board. */
  paintBehind(frame: VenueFrame): void;
  /** The frame around the board, the sign, the counter: in front of the board, behind the dart. */
  paintBooth(frame: VenueFrame): void;
  /** Things between the thrower and the booth, light in the air, the lens. */
  paintFront(frame: VenueFrame): void;
  /** Something happened: start the venue's own reaction (effects are shared, so all venues can throw confetti). */
  react(event: VenueEvent, effects: Effects, rng: Rng, dark: boolean): void;
}
