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
    if (!this.locked && framing === "ring" && ring.rasetting) return this.raset(ring, camera);
    if (!this.locked && framing === "ring" && ring.recorting) return this.recorte(ring, camera);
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

  /**
   * A raset: tracking beside the raseteur as he runs in across the bull's
   * line, close on the snatch, then low along the boards for the vault, the
   * stands rising behind him and the bull driving in below.
   */
  private raset(ring: Ring, camera: Camera) {
    const raset = ring.rasetting!;
    const time = ring.time;
    const man = flat(ring.skeleton.pelvis);
    const at = raset.barrierPoint;
    const out = normalize(flat(at));
    const along = { x: -out.z, y: 0, z: out.x };
    const bull = flat(ring.bull.front);
    const side = Math.sign(along.x * (bull.x - at.x) + along.z * (bull.z - at.z)) || 1;
    if (time < raset.snatchTime - 0.5) {
      // Running in: from behind his shoulder, the bull ahead across his line.
      const run = normalize(sub(bull, man));
      this.shot = "tracking";
      camera.look(inside(up(addScaled(addScaled(man, run, -3.6), headingRight(headingOf(run)), 1.6), 1.5)), up(lerp(man, bull, 0.55), 1.1), 0.72);
      return;
    }
    if (time < raset.vault.start - 0.15) {
      // The snatch: square on to the crossing, the hook going across the forehead.
      const head = flat(ring.bullPose.poll);
      const mid = lerp(man, head, 0.5);
      const across = scale(headingRight(headingOf(sub(head, man))), side);
      this.shot = "orbit";
      camera.look(inside(up(addScaled(mid, across, 4.6), 1.5)), up(mid, 1.25), 0.62);
      return;
    }
    if (time < raset.vault.land + 1.4) {
      // Over the boards: low on the sand along them, looking up at the vault.
      this.shot = "tracking";
      camera.look(inside(up(addScaled(addScaled(at, out, -3), along, 3.3 * side), 1.9), 0.6), up(addScaled(addScaled(at, out, -0.2), along, -0.3 * side), 1.75), 0.74);
      return;
    }
    this.shot = "crowd";
    camera.look(inside(up(addScaled(at, out, -7), 1)), up(addScaled(at, out, 20), 6), 0.85);
  }

  /** A recorte: wide as the bull comes, then square to its run at the man's height for the dodge or the jump, slowly closing in. */
  private recorte(ring: Ring, camera: Camera) {
    const act = ring.recorting!;
    const time = ring.time;
    const m = ring.matador.feet.centre();
    const bull = flat(ring.bull.front);
    const toBull = normalize(sub(bull, m));
    let across = { x: -toBull.z, y: 0, z: toBull.x };
    if (Math.hypot(m.x + across.x * 6, m.z + across.z * 6) > PLAZA.ring - 2) across = scale(across, -1);
    const height = act.leap ? 1.6 : 1.3;
    const closest = act.leap ? (act.leap.start + act.leap.land) / 2 : act.closestTime;
    if (time < closest - 1.4) {
      const mid = lerp(m, bull, 0.5);
      this.shot = "establishing";
      camera.look(inside(up(addScaled(mid, across, 12), 4)), up(mid, 1.1), 0.62);
      return;
    }
    if (time < closest + 1.3) {
      const k = smoothstep(closest - 1.4, closest + 1.3, time);
      this.shot = "orbit";
      camera.look(inside(up(addScaled(addScaled(m, across, 6.5 - 1.2 * k), toBull, 0.6), height)), up(addScaled(m, toBull, 0.4), height + 0.15), 0.6);
      return;
    }
    this.shot = "crowd";
    const out = normalize(flat(m), toBull);
    camera.look(inside(up(addScaled(m, out, -6), 0.8)), up(addScaled(m, out, 24), 6.5), 0.9);
  }
}
