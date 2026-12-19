/*
 * The Arena's hero frames, each a real game state posed at one moment: the
 * shadow target blooming under the running kid while the rabbit crouches,
 * and a near miss, the rabbit landing a whisker behind a dashing kid with its
 * fur flying past and the world holding its breath.
 */

import { arenaPlan, type ArenaState, startArena } from "@/lib/ten-turns/arena";
import { ArenaPresenter } from "../play/arenaScene";
import type { SceneFrame } from "../scene/view";
import type { HeroShot } from "./heroShots";

function posed(edit: (state: ArenaState) => void): ArenaState {
  const state = startArena(arenaPlan("survival", "normal"), () => 0.5);
  edit(state);
  return state;
}

const target: HeroShot = {
  name: "arena-target",
  frame: (time) => {
    const state = posed((s) => {
      s.round = 6;
      s.player = { ...s.player, at: { x: 0.9, y: -1.6 }, velocity: { x: 3.4, y: -2.6 }, facing: 1 };
      s.rabbit = { ...s.rabbit, at: { x: -2.4, y: 1.9 }, phase: "crouch", clock: 0.3, length: 0.42, target: { x: 1.3, y: -2.0 }, facing: 1 };
    });
    const frame = new ArenaPresenter(false).frame(state, time);
    frame.kid = { ...frame.kid!, mood: "scared", look: { x: -0.7, y: 0.6 } };
    return frame;
  },
};

const near: HeroShot = {
  name: "arena-near",
  frame: (time) => {
    const state = posed((s) => {
      s.round = 8;
      s.player = { ...s.player, at: { x: 2.3, y: -1.7 }, velocity: { x: 17, y: -2 }, facing: 1, dashing: 0.05 };
      s.rabbit = { ...s.rabbit, at: { x: -1.3, y: -1.1 }, phase: "leap", clock: 0.3, length: 0.33, from: { x: -4, y: 1.4 }, target: { x: -1.2, y: -1.2 }, facing: 1 };
    });
    const presenter = new ArenaPresenter(false);
    const frame: SceneFrame = presenter.frame(state, time);
    frame.kid = { ...frame.kid!, pose: "dash", mood: "shock", look: { x: -1, y: 0.3 }, squash: 0.92 };
    frame.rabbits = [{ ...frame.rabbits[0], at: { x: -1.15, y: -1.2 }, lift: 0.25, flight: 0.93, mouth: 1, look: { x: 1, y: -0.2 } }];
    frame.arena = {
      ...frame.arena!,
      dash: { from: { x: -0.6, y: -1.35 }, to: { x: 2.3, y: -1.7 }, strength: 0.9 },
      whoosh: { at: { x: 0.55, y: -1.45 }, away: { x: 1, y: -0.12 }, age: 0.2 },
      slow: 1,
    };
    frame.effects.dust = [{ at: { x: -1.2, y: -1.2 }, age: 0.12, size: 1.7 }];
    frame.effects.shout = { text: "Whoosh!", at: { x: 2.6, y: -0.6 }, lift: 3.4, age: 0.6, size: 0.75 };
    return frame;
  },
};

export const ARENA_SHOTS: Record<string, HeroShot> = { "arena-target": target, "arena-near": near };
