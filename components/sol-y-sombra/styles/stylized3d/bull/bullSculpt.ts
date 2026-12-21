/*
 * The fighting bull sculpted in code, in the rig's standing pose.
 *
 * A toro bravo is built forward: the great morrillo (the hump of muscle on
 * the neck) rising behind the head higher than the withers, a deep brisket
 * with the dewlap hanging under the throat, a barrel of ribs that tucks up
 * into a lean flank, and round but lighter haunches with the tail set high.
 * The barrel is one loft whose cross-sections change shape along it (deep
 * and narrow at the chest, broad over the ribs, tucked at the flank); the
 * neck, the hump, the shoulders and the haunches are welded on; each leg is
 * a muscled upper part, a defined knee or hock, a slim cannon, the fetlock
 * and the pastern, down to cloven hooves. The head is finer work: the broad
 * curly forehead, the ridge over each eye, a deep jaw and the wide wet
 * muzzle with its nostrils.
 */

import { hornsFor, LEGS, type BullBreed, type LegName } from "@/lib/sol-y-sombra/rig/bull";
import { add, cross, local, normalize, rotate, scale, sub, type Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import { blend, carve, chain, ellipsoid, loft, roundCone, trim, type Leaf, type Shape } from "../sculpt/field";
import { along, only } from "../sculpt/skin";
import { BB, bullRig, SPINE_BONES } from "./bullRig";

const UP: Vec3 = { x: 0, y: 1, z: 0 };
const X: Vec3 = { x: 1, y: 0, z: 0 };
const Z: Vec3 = { x: 0, y: 0, z: 1 };
const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

/** A binding that runs along the spine bones from the tail (s = 0) to the withers (s = 1). */
function alongSpine(from: number, to: number): (s: number) => [number, number][] {
  const stops: [number, number][] = [];
  for (let i = 0; i < SPINE_BONES; i++) {
    const at = (i + 0.5) / SPINE_BONES;
    stops.push([from + (to - from) * at, BB.spine(i)]);
  }
  return along(...stops);
}

/** The hide: barrel, hump, neck, shoulders, haunches and legs, as one welded body. */
export function hideShape(): Shape {
  const r = bullRig().rest;
  const barrel = loft({
    path: [v(-1.52, 1.17, 0), v(-1.32, 1.14, 0), v(-0.92, 1.1, 0), v(-0.5, 1.07, 0), v(-0.08, 1.07, 0), v(0.25, 1.04, 0), v(0.46, 0.93, 0)],
    axis: UP,
    sections: [
      { s: 0, a: 0.1, a2: 0.13, b: 0.12, n: 2.2 },
      { s: 0.1, a: 0.21, a2: 0.24, b: 0.22, n: 2.3 },
      { s: 0.3, a: 0.25, a2: 0.21, b: 0.24, n: 2.3 },
      { s: 0.52, a: 0.31, a2: 0.33, b: 0.31, n: 2.4 },
      { s: 0.72, a: 0.34, a2: 0.41, b: 0.3, n: 2.4 },
      { s: 0.87, a: 0.3, a2: 0.41, b: 0.27, n: 2.3 },
      { s: 1, a: 0.14, a2: 0.24, b: 0.16, n: 2.2 },
    ],
    bind: alongSpine(0.05, 0.95),
  });
  const neck = trim(neckLoft(), (x, y, z) => neckCut(v(x, y, z)) - NECK_OVERLAP);
  // The morrillo: the bull's crest of muscle, highest a little in front of the withers.
  const hump = ellipsoid(v(0.24, 1.4, 0), v(0.5, 0.17, 0.2), [[BB.spine(5), 0.45], [BB.neck, 0.55]], [normalize(v(1, 0.08, 0)), normalize(v(-0.08, 1, 0)), Z]);
  const withers = ellipsoid(v(-0.05, 1.33, 0), v(0.3, 0.12, 0.2), [[BB.spine(5), 1]]);
  const brisket = ellipsoid(v(0.44, 0.74, 0), v(0.18, 0.15, 0.15), [[BB.spine(5), 0.7], [BB.neck, 0.3]]);
  const tailhead = ellipsoid(add(r.tailhead, v(0.02, -0.02, 0)), v(0.12, 0.07, 0.09), [[BB.spine(0), 1]]);
  const dewlap = loft({
    path: r.dewlap,
    axis: UP,
    sections: [
      { s: 0, a: 0.04, a2: 0.03, b: 0.05 },
      { s: 0.5, a: 0.07, a2: 0.07, b: 0.035 },
      { s: 1, a: 0.08, a2: 0.05, b: 0.07 },
    ],
    bind: along([0, BB.dewlap(0)], [0.33, BB.dewlap(1)], [0.66, BB.dewlap(2)], [1, BB.dewlap(3)]),
  });
  const sides: Leaf[] = [];
  for (const side of [-1, 1]) {
    // The shoulder blade's muscle over each foreleg, and the round haunch over each hind leg.
    sides.push(ellipsoid(v(0.08, 1.12, 0.21 * side), v(0.26, 0.32, 0.1), [[BB.spine(5), 0.55], [BB.leg(side < 0 ? "LF" : "RF", 0), 0.45]], [normalize(v(1, -0.35, 0)), normalize(v(0.35, 1, 0)), Z]));
    sides.push(ellipsoid(v(-1.25, 1.1, 0.12 * side), v(0.26, 0.25, 0.12), [[BB.spine(0), 0.5], [BB.leg(side < 0 ? "LH" : "RH", 0), 0.5]]));
  }
  return blend(0.025, blend(0.085, barrel, neck, hump, withers, brisket, tailhead, ...sides), dewlap);
}

/**
 * The neck, deep below: its underside runs from the throat down to the
 * brisket (as the rig's dewlap does), its crest up into the hump. The hide
 * and the head both carry it, and hand over part-way along it: the head's
 * finer mesh owns the last of the neck, so the neck flows into the head.
 */
function neckLoft(): Leaf {
  const r = bullRig().rest;
  return loft({
    path: [v(0.18, 1.0, 0), v(0.48, 1.1, 0), v(0.72, 1.24, 0), r.poll],
    axis: UP,
    sections: [
      { s: 0, a: 0.36, a2: 0.36, b: 0.25 },
      { s: 0.35, a: 0.3, a2: 0.38, b: 0.22 },
      { s: 0.75, a: 0.2, a2: 0.36, b: 0.17 },
      { s: 1, a: 0.13, a2: 0.28, b: 0.15 },
    ],
    bind: along([0, BB.spine(5)], [0.3, BB.neck], [0.85, BB.neck], [1, BB.head]),
  });
}

/**
 * The head's copy of the neck: a hair proud of the hide's near the head, it
 * sinks gently under the hide's surface towards the body, so where the two
 * meshes meet there is no edge, only one surface passing under the other.
 */
function sinkingNeck(): Shape {
  const base = neckLoft();
  const depth = (x: number, y: number, z: number) => {
    const t = Math.min(1, Math.max(0, (neckCut(v(x, y, z)) + NECK_OVERLAP) / NECK_OVERLAP));
    const e = t * t * (3 - 2 * t);
    // A shallow slope over a long hand-over: a steep one would tilt the normals and draw a collar round the neck.
    return -0.005 + 0.0065 * e;
  };
  const shape: Shape = {
    box: base.box,
    leaves: () => base.leaves(),
    at: (x, y, z) => base.at(x, y, z) - depth(x, y, z),
  };
  return trim(shape, (x, y, z) => -neckCut(v(x, y, z)) - NECK_OVERLAP * 1.5);
}

/** How far the hide's neck and the head's neck overlap where they hand over, metres. */
const NECK_OVERLAP = 0.12;

/** Signed distance along the neck from where the hide hands it to the head: negative towards the body. */
function neckCut(p: Vec3) {
  const r = bullRig().rest;
  const at = v(0.66, 1.2, 0);
  const dir = normalize(sub(r.poll, v(0.48, 1.1, 0)));
  return (p.x - at.x) * dir.x + (p.y - at.y) * dir.y + (p.z - at.z) * dir.z;
}

/**
 * A pair of legs (the forelegs or the hind legs), meshed apart from the body
 * so the bull sculpts in parallel: each grows out of a copy of its shoulder
 * or haunch muscle, which lies inside the body's own, so the join is hidden.
 */
export function legsShape(fore: boolean): Shape {
  return blend(
    0.035,
    ...LEGS.filter((leg) => leg.endsWith("F") === fore).flatMap((leg) => {
      const side = leg.startsWith("L") ? -1 : 1;
      const top = fore
        ? ellipsoid(v(0.08, 1.08, 0.19 * side), v(0.18, 0.22, 0.07), [[BB.spine(5), 0.55], [BB.leg(leg, 0), 0.45]], [normalize(v(1, -0.35, 0)), normalize(v(0.35, 1, 0)), Z])
        : ellipsoid(v(-1.26, 1.08, 0.13 * side), v(0.2, 0.2, 0.09), [[BB.spine(0), 0.5], [BB.leg(leg, 0), 0.5]]);
      return [top, ...legShape(leg)];
    }),
  );
}

function lerpV(a: Vec3, b: Vec3, t: number): Vec3 {
  return v(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
}

/** A leg: the muscled upper part, a bony knee (or hock), the slim cannon, the fetlock's knob, the pastern. */
function legShape(leg: LegName): Leaf[] {
  const j = bullRig().rest.legs[leg];
  const fore = leg.endsWith("F");
  const bone = (k: number) => BB.leg(leg, k);
  const sideways = rotate(bullRig().rest.q, Z);
  const front = (a: Vec3, b: Vec3) => normalize(cross(sub(b, a), sideways));
  const upper = loft({
    path: [j.root, j.mid],
    axis: front(j.root, j.mid),
    sections: fore
      ? [
          { s: 0, a: 0.13, b: 0.11 },
          { s: 1, a: 0.1, b: 0.085 },
        ]
      : [
          { s: 0, a: 0.17, b: 0.12 },
          { s: 0.6, a: 0.15, b: 0.105 },
          { s: 1, a: 0.105, b: 0.085 },
        ],
    bind: along([0, fore ? BB.spine(5) : BB.spine(0)], [0.3, bone(0)], [0.85, bone(0)], [1, bone(1)]),
  });
  // The forearm (or gaskin): muscle high, tapering into the knee (or the hock).
  const lower = loft({
    path: [j.mid, j.knee],
    axis: front(j.mid, j.knee),
    sections: fore
      ? [
          { s: 0, a: 0.088, a2: 0.08, b: 0.075 },
          { s: 0.3, a: 0.082, a2: 0.07, b: 0.068 },
          { s: 0.8, a: 0.05, a2: 0.045, b: 0.047 },
          { s: 1, a: 0.048, a2: 0.045, b: 0.05 },
        ]
      : [
          { s: 0, a: 0.1, a2: 0.11, b: 0.08 },
          { s: 0.35, a: 0.08, a2: 0.09, b: 0.068 },
          { s: 0.85, a: 0.045, a2: 0.05, b: 0.042 },
          { s: 1, a: 0.042, a2: 0.05, b: 0.045 },
        ],
    bind: along([0, bone(0)], [0.15, bone(1)], [0.88, bone(1)], [1, bone(2)]),
  });
  const knee = fore
    ? ellipsoid(add(j.knee, v(0.01, 0, 0)), v(0.052, 0.06, 0.05), [[bone(1), 0.5], [bone(2), 0.5]])
    : // The point of the hock stands out behind.
      ellipsoid(add(j.knee, v(-0.035, 0.02, 0)), v(0.06, 0.055, 0.04), [[bone(1), 0.6], [bone(2), 0.4]]);
  const cannon = chain([j.knee, lerpV(j.knee, j.fetlock, 0.5), j.fetlock], [0.04, 0.034, 0.04], (i) => along([0, i === 0 ? bone(1) : bone(2)], [0.3, bone(2)]));
  const fetlock = ellipsoid(add(j.fetlock, v(-0.012, 0, 0)), v(0.05, 0.045, 0.043), [[bone(2), 0.5], [bone(3), 0.5]]);
  const pastern = roundCone(j.fetlock, add(j.hoof, v(-0.01, 0.07, 0)), 0.036, 0.042, along([0, bone(2)], [0.4, bone(3)]));
  return [upper, lower, knee, ...cannon, fetlock, pastern];
}

/* ---------- The head ---------- */

/** A point in the rest head's frame (forward, up, right from the poll). */
export function bullHeadPoint(f: number, u: number, r: number): Vec3 {
  const rest = bullRig().rest;
  return local(rest.poll, rest.headQ, f, u, r);
}

function headAxes(): [Vec3, Vec3, Vec3] {
  const q = bullRig().rest.headQ;
  return [rotate(q, X), rotate(q, UP), rotate(q, Z)];
}

const headLeaf = (f: number, u: number, r: number, radii: Vec3) => ellipsoid(bullHeadPoint(f, u, r), radii, [[BB.head, 1]], headAxes());

/** Where the nostrils open on the nose pad, in the head frame, for the sculpt and for the breathing shader. */
export const NOSTRIL = { f: 0.365, u: -0.357, r: 0.05 };

/** The face's own axes at rest: down its length from the poll to the muzzle, out of the forehead, and across. */
function faceFrame() {
  const rest = bullRig().rest;
  const down = normalize(sub(rest.muzzle, rest.poll));
  const side = rotate(rest.headQ, Z);
  const brow = normalize(cross(side, down));
  return { down, brow, side, poll: rest.poll, length: Math.hypot(rest.muzzle.x - rest.poll.x, rest.muzzle.y - rest.poll.y, rest.muzzle.z - rest.poll.z) };
}

/** A point on the face: `along` from the poll towards the muzzle, `out` from the forehead's plane, `across`. */
function facePoint(along: number, out: number, across: number): Vec3 {
  const f = faceFrame();
  return add(f.poll, add(scale(f.down, along), add(scale(f.brow, out), scale(f.side, across))));
}

const faceLeaf = (along: number, out: number, across: number, radii: Vec3) => {
  const f = faceFrame();
  return ellipsoid(facePoint(along, out, across), radii, [[BB.head, 1]], [f.down, f.brow, f.side]);
};

/** The eyes: dark and wet, set out on the side planes of the face under the ridge, standing a little proud of the socket. */
export const BULL_EYE = { along: 0.15, out: -0.009, across: 0.129, radius: 0.028 };

/** The middle of the curly tuft on the forehead, for the shader. */
export const FOREHEAD = { along: 0.1, out: 0.045, across: 0 };

export { facePoint };

/**
 * The head, built in planes as a sculptor blocks it: a flat forehead
 * between the horns, the bony ridge over each eye, the cheek's muscle
 * over the deep jaw, the face running down straight (a touch convex, as a
 * fighting bull's is) into a broad, deep, squarish muzzle: a soft wet nose
 * pad facing forward and down with the nostrils flared at its corners, and
 * the lower jaw and chin carried right under it; the ears behind and below
 * the horns; and the last of the neck, so the neck runs into the head
 * without a join.
 */
export function bullHeadShape(): Shape {
  const rest = bullRig().rest;
  const f = faceFrame();
  const L = f.length;
  // The face block: squarish sections (n high) keep the forehead, the sides and the underside as planes.
  const face = loft({
    path: [facePoint(-0.06, 0, 0), facePoint(L * 0.35, 0, 0), facePoint(L * 0.75, 0, 0), facePoint(L + 0.02, 0, 0)],
    axis: f.brow,
    sections: [
      { s: 0, a: 0.06, a2: 0.16, b: 0.15, n: 3.4 },
      { s: 0.32, a: 0.056, a2: 0.165, b: 0.135, n: 3.6 },
      { s: 0.7, a: 0.056, a2: 0.13, b: 0.112, n: 3.2 },
      { s: 0.9, a: 0.055, a2: 0.13, b: 0.118, n: 3 },
      { s: 1, a: 0.05, a2: 0.115, b: 0.11, n: 3.1 },
    ],
    bind: only(BB.head),
  });
  const poll = faceLeaf(-0.03, -0.02, 0, v(0.08, 0.07, 0.155));
  const ridges = [-1, 1].map((side) => faceLeaf(0.12, 0.012, 0.118 * side, v(0.045, 0.022, 0.028)));
  const cheeks = [-1, 1].map((side) => faceLeaf(0.2, -0.085, 0.105 * side, v(0.1, 0.07, 0.045)));
  const jaw = faceLeaf(0.2, -0.14, 0, v(0.15, 0.05, 0.085));
  // The lower jaw runs on under the face to a firm chin below the nose: no bill.
  const mandible = faceLeaf(0.36, -0.148, 0, v(0.14, 0.056, 0.08));
  const chin = faceLeaf(L - 0.055, -0.132, 0, v(0.065, 0.054, 0.076));
  // Its front flush with the face's line, so the profile runs on straight to the nose rather than tipping up.
  const muzzle = faceLeaf(L - 0.035, -0.052, 0, v(0.072, 0.098, 0.114));
  // The wings of the nostrils, flared out at the nose pad's corners.
  const flares = [-1, 1].map((side) => headLeaf(NOSTRIL.f - 0.006, NOSTRIL.u + 0.006, (NOSTRIL.r + 0.013) * side, { x: 0.021, y: 0.022, z: 0.016 }));
  const ears = [-1, 1].map((side) => {
    const out = normalize(rotate(rest.headQ, v(-0.35, -0.25, side)));
    const flat = normalize(cross(out, rotate(rest.headQ, X)));
    return ellipsoid(bullHeadPoint(-0.07, -0.07, 0.21 * side), v(0.1, 0.038, 0.016), [[BB.head, 1]], [out, flat, normalize(cross(out, flat))]);
  });
  // The neck's end, a hair proud of the hide's so the two never flicker where they overlap.
  const neck = sinkingNeck();
  let head: Shape = blend(0.03, face, poll, jaw, mandible, chin, muzzle, ...cheeks);
  head = blend(0.012, head, ...ridges, ...ears);
  head = blend(0.009, head, ...flares);
  head = blend(0.05, head, neck);
  for (const side of [-1, 1]) {
    head = carve(head, headLeaf(NOSTRIL.f + 0.022, NOSTRIL.u - 0.012, NOSTRIL.r * side, { x: 0.024, y: 0.016, z: 0.012 }), 0.008);
    // A shallow socket round each eye, under the ridge.
    head = carve(head, faceLeaf(BULL_EYE.along, BULL_EYE.out, (BULL_EYE.across + 0.012) * side, v(0.039, 0.03, 0.017)), 0.01);
  }
  return head;
}

/**
 * The horns: each one smooth tapering curve through the rig's horn points,
 * from a thick base in the poll to a fine point. The corrida's bull carries
 * them forward; the Camargue bull high in a lyre, a little finer.
 */
export function hornShape(breed: BullBreed = "brave"): Shape {
  const rest = bullRig().rest;
  const horns = hornsFor(breed, rest.poll, rest.headQ);
  const radii = breed === "camargue" ? [0.042, 0.038, 0.031, 0.022, 0.005] : [0.048, 0.044, 0.036, 0.026, 0.006];
  return blend(
    0.01,
    ...horns.flatMap((points) => {
      const smooth = catmull(points, 4);
      const r = smooth.map((_, i) => {
        const t = (i / (smooth.length - 1)) * (radii.length - 1);
        const k = Math.floor(t);
        const f = t - k;
        return radii[k] + (radii[Math.min(radii.length - 1, k + 1)] - radii[k]) * f;
      });
      return chain(smooth, r, () => only(BB.head));
    }),
  );
}

/** A Catmull–Rom curve through points, `per` samples between each pair. */
function catmull(points: Vec3[], per: number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push(v(c(p0.x, p1.x, p2.x, p3.x), c(p0.y, p1.y, p2.y, p3.y), c(p0.z, p1.z, p2.z, p3.z)));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** The tail: a smooth tapering cord set high, ending in a switch of long hair. */
export function tailShape(): Shape {
  const tail = bullRig().rest.tail;
  const radii = tail.map((_, i) => 0.034 - (0.018 * i) / (tail.length - 1));
  const cord = chain(tail, radii, (i) => along([0, BB.tail(Math.max(0, i - 1))], [0.5, BB.tail(i)]));
  const last = tail[tail.length - 1];
  const before = tail[tail.length - 2];
  const dir = normalize(sub(last, before));
  const tuft = loft({
    path: [add(before, scale(dir, 0.04)), add(last, scale(dir, 0.16))],
    axis: X,
    sections: [
      { s: 0, a: 0.016, b: 0.016 },
      { s: 0.4, a: 0.045, b: 0.04 },
      { s: 1, a: 0.012, b: 0.012 },
    ],
    bind: only(BB.tail(tail.length - 2)),
  });
  return blend(0.02, ...cord, tuft);
}

/** The cloven hooves, each two toes with a cleft between, and the dew claws behind the fetlock. */
export function hoofShape(): Shape {
  const rest = bullRig().rest;
  const parts: Shape[] = [];
  for (const leg of LEGS) {
    const j = rest.legs[leg];
    const bone = BB.leg(leg, 3);
    const toes = [-1, 1].map((side) => ellipsoid(add(j.hoof, v(0.015, 0.03, 0.021 * side)), v(0.05, 0.042, 0.026), [[bone, 1]], [normalize(v(1, 0.5, 0)), normalize(v(-0.5, 1, 0)), Z]));
    const claws = [-1, 1].map((side) => ellipsoid(add(j.fetlock, v(-0.045, -0.035, 0.02 * side)), v(0.014, 0.01, 0.01), [[BB.leg(leg, 2), 1]]));
    let hoof: Shape = blend(0.006, ...toes);
    hoof = carve(hoof, ellipsoid(add(j.hoof, v(0.04, 0.03, 0)), v(0.06, 0.06, 0.0035), [[bone, 1]]), 0.003);
    parts.push(trim(hoof, (_x, y) => -y), ...claws);
  }
  return blend(0.002, ...parts);
}
