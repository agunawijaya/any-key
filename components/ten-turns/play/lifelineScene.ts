/*
 * Lifeline's picture of a moment: a SceneFrame built from the rules' state,
 * with the friend on the rim, the rope, the footprints ahead of them and
 * every rabbit's danger tiles. Play screens and the hero stage both start
 * from here and then set the poses for the beat they are showing.
 */

import type { Cell } from "@/lib/ten-turns/geometry";
import { dangerTiles, footprints, type LifelineState, ropeCell } from "@/lib/ten-turns/lifeline";
import { type BoardView, type FootprintView, type LifelineView, noEffects, noMarks, type RabbitView, type RescuerView, restingRabbit, type SceneFrame, standingKid } from "../scene/view";

/** Where a rim cell sits round the pit, in radians from the east, anticlockwise. */
export const rimAngle = (c: Cell) => Math.atan2(c.y, c.x);

/** How strongly each of the next footprints shows: the nearest clearly, the third only just. */
const PRINT_STRENGTH = [0.95, 0.62, 0.36];

export function lifelineBoard(state: LifelineState): BoardView {
  return { radius: state.board.pit.radius, rocks: state.board.pit.rocks, burrows: [], caved: [], tunnels: [], patches: [], stones: [], carrots: [], layout: "lifeline" };
}

export function lifelineView(state: LifelineState, rescuer: Partial<RescuerView> = {}): LifelineView {
  const rope = ropeCell(state);
  const prints: FootprintView[] = footprints(state, 3).map((c, k) => ({ angle: rimAngle(c), cell: c, heading: state.rescuer.heading, strength: PRINT_STRENGTH[k], wobble: state.rescuer.whoa ? 1 : 0 }));
  return {
    rescuer: { angle: rimAngle(rope), heading: state.rescuer.heading, pose: state.rescuer.whoa ? "whoa" : "idle", age: 0, stride: 0, ...rescuer },
    rope: { end: rope, lift: 0, raised: state.rescuer.ropeUp ? 1 : 0, taut: 0 },
    footprints: prints,
    danger: dangerTiles(state).map((d) => ({ kind: state.rabbits[d.rabbit].kind, cells: d.cells, nip: d.nip })),
  };
}

/** A rabbit as the rules have it: sitting, or crouched low with its ears flat when it is ready to nip. */
export function lifelineRabbit(state: LifelineState, index: number): RabbitView {
  const r = state.rabbits[index];
  const base = { ...restingRabbit(r.at, "plain"), kind: r.kind, menace: 0.35, facing: (state.player.x >= r.at.x ? 1 : -1) as 1 | -1 };
  return r.crouched ? { ...base, pose: "crouch", squash: 0.78, earsBack: 1, menace: 0.75 } : base;
}

export function lifelineScene(state: LifelineState, time: number): SceneFrame {
  const kid = standingKid(state.player);
  const rope = ropeCell(state);
  return {
    time,
    board: lifelineBoard(state),
    kid: { ...kid, facing: rope.x >= state.player.x ? 1 : -1, look: { x: Math.sign(rope.x - state.player.x) * 0.6, y: -0.5 } },
    rabbits: state.rabbits.map((_, i) => lifelineRabbit(state, i)),
    marks: noMarks(),
    effects: noEffects(),
    zoom: { factor: 1, focus: { x: 0, y: 0 } },
    lifeline: lifelineView(state),
  };
}
