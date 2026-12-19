/*
 * The cinematic director, for the Stylized 3D style. Where the poster's
 * director holds one composed shot per beat, this one moves through a pass
 * like a film crew would:
 *
 * - while the bull stands and paws, a wide establishing shot easing in;
 * - as it charges, a low tracking shot running beside the bull, looking
 *   along its line at the cape it is going for;
 * - at the closest moment, a slow orbit round the matador through the dust;
 * - as the bull goes by and he recovers, a cut to the crowd's reaction.
 *
 * Between passes it borrows the poster director's composed shots. Locked,
 * it stays with the gameplay camera (the poster director's) throughout, for
 * players who would rather read the pass than watch it filmed.
 */

import { PLAZA } from "@/lib/sol-y-sombra/plaza";
import type { Ring } from "@/lib/sol-y-sombra/rig/ring";
import { TICK } from "@/lib/sol-y-sombra/rig/choreography";
import { addScaled, flat, headingOf, headingRight, lerp, normalize, scale, smoothstep, sub, type Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import type { Camera } from "../render/camera";
import { Director, type Framing } from "./director";

const up = (p: Vec3, y: number): Vec3 => ({ x: p.x, y, z: p.z });

/** Keeps a camera position on the sand, inside the barrier. */
function inside(p: Vec3, margin = 1.4): Vec3 {
  const r = Math.hypot(p.x, p.z);
  const limit = PLAZA.ring - margin;
  return r <= limit ? p : { x: (p.x / r) * limit, y: p.y, z: (p.z / r) * limit };
}

export type CinematicShot = "establishing" | "tracking" | "orbit" | "crowd" | "gameplay";

export class CinematicDirector {
  /** Stay with the gameplay camera, without the film crew's moves. */
  locked = false;
  /** Which shot the last frame used, for the screen's credits and for tests. */
  shot: CinematicShot = "gameplay";
  private readonly gameplay = new Director();

  frame(ring: Ring, camera: Camera, framing: Framing = "ring") {
    const act = ring.passing;
    if (this.locked || framing !== "ring" || !act || act.passer !== ring.matador) {
      this.shot = "gameplay";
      this.gameplay.frame(ring, camera, framing);
      return;
    }
    const pass = act.pass;
    const tick = ring.tick;
    const charge = act.startTick + pass.chargeTick;
    const closest = act.closestTick;
    const m = pass.centrePoint();
    const bull = flat(ring.bull.front);
    const toBull = normalize(sub(bull, m));
    const side = scale(headingRight(headingOf(toBull)), -pass.side);

    if (tick < charge) {
      // Establishing: wide and high from the side, easing in as the bull paws.
      const k = smoothstep(act.startTick, charge, tick);
      const mid = lerp(m, bull, 0.5);
      this.shot = "establishing";
      camera.look(inside(up(addScaled(addScaled(mid, side, 15 - 3 * k), toBull, -2), 5.5 - 1.5 * k)), up(mid, 1.1), 0.62);
      return;
    }
    const toClosest = (closest - tick) * TICK;
    if (toClosest > 0.55) {
      // Tracking: low behind the charging bull's shoulder, its body filling one side of the picture, the cape ahead.
      const head = flat(ring.bullPose.poll);
      const run = normalize(sub(m, head));
      const beside = scale(headingRight(headingOf(run)), pass.side);
      this.shot = "tracking";
      camera.look(inside(up(addScaled(addScaled(head, beside, 1.9), run, -3.4), 0.85)), up(lerp(head, m, 0.6), 1.05), 0.74);
      return;
    }
    const after = -toClosest;
    if (after < 1.2) {
      // The orbit: round the matador, slowly, through the closest moment.
      const turn = (0.55 - toClosest) * 0.55;
      const base = headingOf(side);
      const angle = base + turn * pass.side;
      const around = { x: Math.cos(angle), y: 0, z: -Math.sin(angle) };
      this.shot = "orbit";
      camera.look(inside(up(addScaled(m, around, 4.2), 1.35)), up(m, 1.2), 0.6);
      return;
    }
    // The crowd: from the sand behind the matador, up at the stands beyond him.
    const out = normalize(flat(m), toBull);
    this.shot = "crowd";
    camera.look(inside(up(addScaled(m, out, -6), 0.8)), up(addScaled(m, out, 24), 6.5), 0.9);
  }
}
