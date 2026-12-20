/*
 * Lifeline's hero frames, each a moment set up on a real pit with the real
 * rules, then posed: the friend walking the rim, the friend stumbling while
 * a crouched rabbit's tiles close in, and the haul out of the pit.
 */

import { type Cell, same } from "@/lib/ten-turns/geometry";
import { type LifelineState, startLifeline } from "@/lib/ten-turns/lifeline";
import { lifelinePitById } from "@/lib/ten-turns/lifelinePits";
import { lifelineScene, rimAngle } from "../play/lifelineScene";
import type { SceneFrame } from "../scene/view";
import { pitShape, wallRadius } from "../styles/storybook/pit";

import type { ReleaseMoment } from "../styles/style";

/** A hero frame: a moment in the pit, or with `release` the last page. */
export type HeroShot = {
  name: string;
  frame: (time: number) => SceneFrame;
  release?: (time: number) => ReleaseMoment;
  /** Frames painted once before the shot, for styles that remember what came before (the plotter's teletype). */
  prelude?: () => SceneFrame[];
};

const c = (x: number, y: number): Cell => ({ x, y });

/** The draft chapter-two pit, with the player, the rabbit and the rope placed for the picture. */
function setUp(player: Cell, rabbit: Cell, rope: Cell, heading: 1 | -1, extra: Partial<LifelineState> = {}): LifelineState {
  const state = startLifeline(lifelinePitById("cold-feet")!);
  const at = state.board.rim.findIndex((r) => same(r, rope));
  return { ...state, player, rabbits: state.rabbits.map((r) => ({ ...r, at: rabbit })), rescuer: { ...state.rescuer, at, heading }, ...extra };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

const walk: HeroShot = {
  name: "walk",
  frame: (time) => {
    const state = setUp(c(2, -1), c(-1, 1), c(3, 4), 1);
    const frame = lifelineScene(state, time);
    // Shuffling from the rope's cell towards the next, one careful step a second.
    const next = state.board.rim[(state.rescuer.at + 1) % state.board.rim.length];
    const step = time % 1;
    const angle = rimAngle(c(3, 4)) + (rimAngle(next) - rimAngle(c(3, 4))) * smooth(step) * 0.4;
    frame.lifeline!.rescuer = { ...frame.lifeline!.rescuer, angle, pose: "walk", stride: step };
    frame.kid = { ...frame.kid!, look: { x: 0.5, y: -0.8 } };
    return frame;
  },
};

const stumble: HeroShot = {
  name: "stumble",
  frame: (time) => {
    const base = setUp(c(2, -2), c(-1, 1), c(-4, 3), 1);
    const state = { ...base, rescuer: { ...base.rescuer, whoa: true }, rabbits: base.rabbits.map((r) => ({ ...r, crouched: true })) };
    const frame = lifelineScene(state, time);
    frame.lifeline!.rescuer = { ...frame.lifeline!.rescuer, pose: "whoa", age: time };
    frame.kid = { ...frame.kid!, mood: "scared", look: { x: 0.4, y: -0.6 } };
    frame.effects.dust = [{ at: c(0, 1), age: 0.55, size: 1.2 }];
    return frame;
  },
};

const haul: HeroShot = {
  name: "haul",
  frame: (time) => {
    const rope = c(-4, 3);
    const state = setUp(rope, c(-2, 1), rope, 1);
    const frame = lifelineScene(state, time);
    // The lift, halfway up the wall and just off it, where the haul puts the kid: both hands on the rope, knees bent.
    const shape = pitShape(state.board.pit.radius, "lifeline");
    const lift = shape.depth / 2;
    const out = { x: rope.x / Math.hypot(rope.x, rope.y), y: rope.y / Math.hypot(rope.x, rope.y) };
    const fromCentre = Math.max(Math.hypot(rope.x, rope.y), wallRadius(shape, lift) - 0.35);
    const kidAt = { x: out.x * fromCentre, y: out.y * fromCentre };
    frame.kid = { ...frame.kid!, at: kidAt, lift, pose: "hauled", mood: "joy", squash: 1.08, facing: 1, look: { x: 0, y: -0.8 } };
    frame.lifeline!.rope = { end: kidAt, lift, raised: 0, taut: 1, held: true };
    frame.lifeline!.rescuer = { ...frame.lifeline!.rescuer, pose: "haul", age: time };
    frame.lifeline!.danger = [];
    frame.lifeline!.footprints = [];
    // The last lunge, its jaws snapping shut just under the boots.
    frame.rabbits = [{ ...frame.rabbits[0], at: { x: rope.x - 0.3, y: rope.y + 0.1 }, lift: 0.2, pose: "leap", flight: 0.28, menace: 1, mouth: 0.05, earsBack: 1, facing: -1, look: { x: -0.4, y: -1 } }];
    frame.effects.dust = [{ at: rope, age: 0.3, size: 1.0 }];
    frame.effects.shout = { text: "Snap!", at: { x: rope.x + 2.4, y: rope.y - 0.6 }, lift: 1.4, age: 0.6, size: 0.4 };
    frame.zoom = { factor: 1.6, focus: { x: -4.2, y: 3.6 } };
    return frame;
  },
};

/** Two kinds at once, for judging the coats and the cross-hatching where their tiles overlap. */
const two: HeroShot = {
  name: "two",
  frame: (time) => {
    const base = startLifeline(lifelinePitById("odd-couple")!);
    const state: LifelineState = { ...base, player: c(3, -2), rabbits: [{ ...base.rabbits[0], at: c(-1, -2), crouched: true }, { ...base.rabbits[1], at: c(1, 1) }] };
    const frame = lifelineScene(state, time);
    frame.lifeline!.rescuer = { ...frame.lifeline!.rescuer, pose: "idle", age: time };
    return frame;
  },
};

const longEar: HeroShot = {
  name: "long-ear",
  frame: (time) => {
    const base = startLifeline(lifelinePitById("long-ears")!);
    const state: LifelineState = { ...base, player: c(3, 0), rabbits: [{ ...base.rabbits[0], at: c(-2, -2) }, { ...base.rabbits[1], at: c(0, 1) }] };
    const frame = lifelineScene(state, time);
    frame.lifeline!.rescuer = { ...frame.lifeline!.rescuer, pose: "idle", age: time };
    return frame;
  },
};

export const HERO_SHOTS: Record<string, HeroShot> = { walk, stumble, haul, two, "long-ear": longEar };
