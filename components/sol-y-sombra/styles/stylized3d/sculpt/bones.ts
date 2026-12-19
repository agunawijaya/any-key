/*
 * Aiming a skinned mesh's bones from the rig's joints, every frame.
 *
 * The rig gives joint positions and a few orientations (the pelvis, the
 * chest, the head, each foot); a skin needs a full turn for every bone. Each
 * bone starts from a reference turn (one of the rig's, or its parent's
 * carried over from the rest pose, so a forearm keeps the twist its upper
 * arm has and never wraps like a candy) and is then swung, the shortest way,
 * until its length points at the next joint. Upper limbs also turn about
 * their own length to face the bend: knees forward, elbows back, so the mesh
 * bends the way the joint does. The same recipe run on the rest pose gives
 * the bind pose, so a skin deforms by exactly the difference.
 *
 * Every bone points its own y axis along its length, and stretches along it
 * to the live distance: its tip lands on the next joint exactly.
 */

import { axisAngle, cross, dot, mul, normalize, rotate, rotationBetween, sub, type Quat, type Vec3 } from "@/lib/sol-y-sombra/rig/vec";

const Y: Vec3 = { x: 0, y: 1, z: 0 };
const X: Vec3 = { x: 1, y: 0, z: 0 };

export type BoneRecipe<J> = {
  name: string;
  from: (joints: J) => Vec3;
  to: (joints: J) => Vec3;
  /** The bone's reference turn: a rig orientation, or the index of the parent bone to carry it from. */
  frame: ((joints: J) => Quat) | number;
  /** A two-bone limb's upper bone faces its bend: the middle and end joints, and whether the bend is to the bone's front (1) or back (-1). */
  bend?: { mid: (joints: J) => Vec3; end: (joints: J) => Vec3; facing: 1 | -1 };
};

export type BonePose = { p: Vec3; q: Quat; stretch: number };

const conj = (q: Quat): Quat => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });

/** Swings a turn, the shortest way, so its y axis points along `dir`. */
function swingTo(q: Quat, dir: Vec3) {
  return mul(rotationBetween(normalize(rotate(q, Y)), dir), q);
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class BoneAimer<J> {
  readonly rest: BonePose[];
  readonly restLength: number[];
  private readonly offsets: Quat[];

  constructor(
    readonly recipes: BoneRecipe<J>[],
    restJoints: J,
  ) {
    this.restLength = recipes.map((r) => Math.max(1e-5, length(sub(r.to(restJoints), r.from(restJoints)))));
    // The rest pose: every offset the identity, since the rest is what offsets are measured from.
    this.offsets = recipes.map(() => ({ x: 0, y: 0, z: 0, w: 1 }));
    this.rest = this.solve(restJoints, true);
    this.offsets = recipes.map((r, i) => {
      const ref = typeof r.frame === "number" ? this.rest[r.frame].q : r.frame(restJoints);
      return mul(conj(ref), this.rest[i].q);
    });
  }

  /** The bones for a live pose, in the same order as the recipes. */
  pose(joints: J): BonePose[] {
    return this.solve(joints, false);
  }

  private solve(joints: J, rest: boolean): BonePose[] {
    const out: BonePose[] = [];
    this.recipes.forEach((r, i) => {
      const from = r.from(joints);
      const to = r.to(joints);
      const span = sub(to, from);
      const l = length(span);
      const dir = l > 1e-6 ? scale(span, 1 / l) : rotate(out[typeof r.frame === "number" ? r.frame : 0]?.q ?? { x: 0, y: 0, z: 0, w: 1 }, Y);
      const ref = typeof r.frame === "number" ? out[r.frame].q : r.frame(joints);
      let q = swingTo(rest ? ref : mul(ref, this.offsets[i]), dir);
      if (r.bend) q = faceBend(q, dir, from, r.bend.mid(joints), r.bend.end(joints), r.bend.facing);
      out.push({ p: from, q, stretch: l / this.restLength[i] });
    });
    return out;
  }
}

/** Turns a limb's upper bone about its length so its front (or back) faces the way the limb bends; a straight limb keeps its carried twist. */
function faceBend(q: Quat, dir: Vec3, root: Vec3, mid: Vec3, end: Vec3, facing: 1 | -1) {
  const m = sub(mid, root);
  const line = sub(end, root);
  const ll = dot(line, line);
  if (ll < 1e-10) return q;
  const k = dot(m, line) / ll;
  const perp = sub(m, scale(line, k));
  const bend = length(perp) / Math.max(1e-6, length(m));
  const weight = smoothstep(0.02, 0.12, bend);
  if (weight <= 0) return q;
  const want = scale(normalize(perp), facing);
  // The wanted front, made square to the bone.
  const wp = normalize(sub(want, scale(dir, dot(want, dir))));
  const front = rotate(q, X);
  const angle = Math.atan2(dot(cross(front, wp), dir), dot(front, wp));
  return mul(axisAngle(dir, angle * weight), q);
}

const length = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
const scale = (v: Vec3, s: number): Vec3 => ({ x: v.x * s, y: v.y * s, z: v.z * s });

/** Where a bone's tip is: its start plus its stretched length along its y axis. */
export const tipOf = (bone: BonePose, restLength: number): Vec3 => {
  const along = rotate(bone.q, { x: 0, y: restLength * bone.stretch, z: 0 });
  return { x: bone.p.x + along.x, y: bone.p.y + along.y, z: bone.p.z + along.z };
};
