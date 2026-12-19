import type { Ring } from "@/lib/sol-y-sombra/rig/ring";
import { flat } from "@/lib/sol-y-sombra/rig/vec";
import type { Camera } from "../render/camera";

/*
 * The Arena's camera: behind and above the matador's shoulder away from the
 * cape, looking down the bull's line as it was when the pass began, so the
 * bull comes straight at the player and the moment to sweep reads at a
 * glance. It holds still through the pass: timing needs a steady picture.
 */

export class ArenaCamera {
  private line: { pass: number; x: number; z: number } | null = null;

  /** Fixes the line down which the bull will come, once per pass, as it begins. */
  follow(ring: Ring) {
    const act = ring.passing;
    if (!act || this.line?.pass === act.startTick) return;
    const centre = act.pass.centrePoint();
    const bull = flat(ring.bull.front);
    const len = Math.hypot(bull.x - centre.x, bull.z - centre.z) || 1;
    this.line = { pass: act.startTick, x: (bull.x - centre.x) / len, z: (bull.z - centre.z) / len };
  }

  frame(ring: Ring, camera: Camera) {
    this.follow(ring);
    const act = ring.passing;
    const centre = act ? act.pass.centrePoint() : flat(ring.skeleton.pelvis);
    const fx = this.line?.x ?? 1;
    const fz = this.line?.z ?? 0;
    camera.look({ x: centre.x - fx * 4.2 + fz * 1.7, y: 2.25, z: centre.z - fz * 4.2 - fx * 1.7 }, { x: centre.x + fx * 4, y: 0.9, z: centre.z + fz * 4 }, 0.72);
  }
}

/** The middle of a cape's cloth on the sand: where the horns will cross it. */
export function clothCentre(pos: ArrayLike<number>) {
  let x = 0;
  let z = 0;
  for (let i = 0; i < pos.length; i += 3) {
    x += pos[i];
    z += pos[i + 2];
  }
  const n = pos.length / 3;
  return { x: x / n, z: z / n };
}
