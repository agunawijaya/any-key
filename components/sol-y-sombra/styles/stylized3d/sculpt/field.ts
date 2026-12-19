/*
 * Shapes as distance fields, for sculpting bodies in code.
 *
 * A body is lofted: cross-sections (an ellipse, or a squarer superellipse,
 * fuller on one side than the other where anatomy says so) placed along a
 * path, their radii following smooth curves (the calf's bulge, the narrow
 * waist, the bull's hump). Lofts are welded where they meet with a smooth
 * union, so a thigh grows out of the seat and an arm out of the shoulder
 * without a seam, and features are carved with a smooth subtraction (eye
 * sockets, nostrils). Welding rings of vertices by hand cannot branch at a
 * hip or a shoulder without holes; a field welds anything, and the surface
 * net that meshes it (surfaceNets.ts) is watertight by construction.
 *
 * Every shape knows its bounding box, so a union skips the parts that are
 * nowhere near the point it is asked about. Leaves also say which bones move
 * them, for skinning (skin.ts).
 */

import type { Vec3 } from "@/lib/sol-y-sombra/rig/vec";

export type Box = { min: Vec3; max: Vec3 };

/** Which bones move a point of a leaf, and how much, given how far along the leaf it is (0–1). */
export type Binding = (s: number) => [number, number][];

export interface Shape {
  readonly box: Box;
  /** Signed distance (approximate, exact on the surface): negative inside. */
  at(x: number, y: number, z: number): number;
  /** The leaves this shape is a union of, for skinning; carved-away parts are left out. */
  leaves(): Leaf[];
}

export interface Leaf extends Shape {
  /** The distance and the bones for a point, together. */
  bind(x: number, y: number, z: number): { d: number; bones: [number, number][] };
}

/* ---------- Small maths ---------- */

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const sub = (a: Vec3, b: Vec3) => v(a.x - b.x, a.y - b.y, a.z - b.z);
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const len = (a: Vec3) => Math.hypot(a.x, a.y, a.z);
const unit = (a: Vec3) => {
  const l = len(a) || 1;
  return v(a.x / l, a.y / l, a.z / l);
};

/** Polynomial smooth minimum: like min, rounded over a width of k. */
export function smin(a: number, b: number, k: number) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Smooth maximum, for carving and trimming. */
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

function boxDistance(b: Box, x: number, y: number, z: number) {
  const dx = Math.max(b.min.x - x, 0, x - b.max.x);
  const dy = Math.max(b.min.y - y, 0, y - b.max.y);
  const dz = Math.max(b.min.z - z, 0, z - b.max.z);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

const grow = (b: Box, by: number): Box => ({ min: v(b.min.x - by, b.min.y - by, b.min.z - by), max: v(b.max.x + by, b.max.y + by, b.max.z + by) });

function boxOf(points: Vec3[], pad: number): Box {
  const min = v(Infinity, Infinity, Infinity);
  const max = v(-Infinity, -Infinity, -Infinity);
  for (const p of points) {
    min.x = Math.min(min.x, p.x);
    min.y = Math.min(min.y, p.y);
    min.z = Math.min(min.z, p.z);
    max.x = Math.max(max.x, p.x);
    max.y = Math.max(max.y, p.y);
    max.z = Math.max(max.z, p.z);
  }
  return grow({ min, max }, pad);
}

function unionBox(boxes: Box[]): Box {
  return boxOf(
    boxes.flatMap((b) => [b.min, b.max]),
    0,
  );
}

/* ---------- Profiles: radii that follow smooth curves ---------- */

/**
 * A cross-section at `s` (0 at the loft's start, 1 at its end): half-widths
 * along the loft's first axis (`a`, both ways, or `a2` for the negative side)
 * and its second (`b`, `b2`); offsets of its centre; and how square it is
 * (2 an ellipse, higher boxier).
 */
export type Section = { s: number; a: number; b: number; a2?: number; b2?: number; oa?: number; ob?: number; n?: number };

type Channel = "a" | "b" | "a2" | "b2" | "oa" | "ob" | "n";
const CHANNELS: Channel[] = ["a", "b", "a2", "b2", "oa", "ob", "n"];

/**
 * Monotone cubic interpolation (Fritsch–Carlson) through the sections: smooth
 * like a spline, but never overshooting, so a radius curve bulges where the
 * sections say and nowhere else.
 */
export class Profile {
  private readonly s: number[];
  private readonly values: Record<Channel, number[]>;
  private readonly slopes: Record<Channel, number[]>;
  /** The channels that actually vary; the rest keep their first value and are never recomputed. */
  private readonly used: Channel[];

  constructor(sections: Section[]) {
    const sorted = [...sections].sort((p, q) => p.s - q.s);
    this.s = sorted.map((x) => x.s);
    this.values = {} as Record<Channel, number[]>;
    this.slopes = {} as Record<Channel, number[]>;
    for (const c of CHANNELS) {
      const ys = sorted.map((x) => {
        if (c === "a2") return x.a2 ?? x.a;
        if (c === "b2") return x.b2 ?? x.b;
        if (c === "n") return x.n ?? 2;
        return x[c] ?? 0;
      });
      this.values[c] = ys;
      this.slopes[c] = monotoneSlopes(this.s, ys);
    }
    this.used = CHANNELS.filter((c) => this.values[c].some((y) => y !== this.values[c][0]));
    this.constant = CHANNELS.filter((c) => !this.used.includes(c));
  }

  private readonly constant: Channel[];

  /** Fills the channels that never vary once; `at` then leaves them alone. */
  prime(out: Record<Channel, number>) {
    for (const c of this.constant) out[c] = this.values[c][0];
  }

  at(s: number, out: Record<Channel, number>) {
    const xs = this.s;
    const n = xs.length;
    const channels = this.used;
    if (n === 1 || s <= xs[0] || s >= xs[n - 1]) {
      const i = n === 1 || s <= xs[0] ? 0 : n - 1;
      for (const c of CHANNELS) out[c] = this.values[c][i];
      return out;
    }
    let i = 0;
    while (s > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (s - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = (t3 - 2 * t2 + t) * h;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = (t3 - t2) * h;
    for (const c of channels) {
      const y = this.values[c];
      const m = this.slopes[c];
      out[c] = h00 * y[i] + h10 * m[i] + h01 * y[i + 1] + h11 * m[i + 1];
    }
    return out;
  }

  /** The largest radius anywhere along the profile, for bounding boxes. */
  get reach() {
    let r = 0;
    for (let i = 0; i < this.s.length; i++) {
      const a = Math.max(this.values.a[i], this.values.a2[i]) + Math.abs(this.values.oa[i]);
      const b = Math.max(this.values.b[i], this.values.b2[i]) + Math.abs(this.values.ob[i]);
      r = Math.max(r, a, b);
    }
    return r;
  }
}

function monotoneSlopes(xs: number[], ys: number[]) {
  const n = xs.length;
  const m = new Array<number>(n).fill(0);
  if (n < 2) return m;
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return m;
}

/* ---------- Lofts ---------- */

export type LoftSpec = {
  /** The path the sections are threaded on, at least two points. */
  path: Vec3[];
  /** Roughly the first cross axis (`a`) at each path point, or one for all; made square to the path. */
  axis: Vec3 | Vec3[];
  sections: Section[];
  bind: Binding;
};


/** How long the steps are when a bent loft path is smoothed into a curve, metres. */
const SMOOTH_STEP = 0.05;

/** A Catmull–Rom curve through the path in steps of about `step`, with the cross axes blended along it. */
function resample(path: Vec3[], axes: Vec3[], step: number) {
  const outPath: Vec3[] = [];
  const outAxes: Vec3[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const p0 = path[Math.max(0, i - 1)];
    const p1 = path[i];
    const p2 = path[i + 1];
    const p3 = path[Math.min(path.length - 1, i + 2)];
    const a1 = axes[Math.min(i, axes.length - 1)];
    const a2 = axes[Math.min(i + 1, axes.length - 1)];
    const n = Math.max(1, Math.ceil(len(sub(p2, p1)) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      outPath.push(v(c(p0.x, p1.x, p2.x, p3.x), c(p0.y, p1.y, p2.y, p3.y), c(p0.z, p1.z, p2.z, p3.z)));
      outAxes.push(unit(v(a1.x + (a2.x - a1.x) * t, a1.y + (a2.y - a1.y) * t, a1.z + (a2.z - a1.z) * t)));
    }
  }
  outPath.push(path[path.length - 1]);
  outAxes.push(axes[Math.min(path.length - 1, axes.length - 1)]);
  return { path: outPath, axes: outAxes };
}

class Loft implements Leaf {
  readonly box: Box;
  private readonly path: Vec3[];
  private readonly along: Vec3[];
  private readonly lengths: number[];
  private readonly total: number;
  private readonly axisA: Vec3[];
  private readonly axisB: Vec3[];
  private readonly profile: Profile;
  private readonly binding: Binding;
  private lastS = 0;
  private readonly radii = { a: 0, b: 0, a2: 0, b2: 0, oa: 0, ob: 0, n: 2 };

  constructor(spec: LoftSpec) {
    const rawAxes = Array.isArray(spec.axis) ? spec.axis : spec.path.map(() => spec.axis as Vec3);
    // A bent path is first drawn through as a smooth curve in short steps: at a sharp corner between two
    // long segments the nearest-point switch would leave a crease, and the sections would bulge like pillows.
    const smooth = spec.path.length > 2 ? resample(spec.path, rawAxes, SMOOTH_STEP) : { path: spec.path, axes: rawAxes };
    spec = { ...spec, path: smooth.path, axis: smooth.axes };
    this.path = spec.path;
    this.profile = new Profile(spec.sections);
    this.binding = spec.bind;
    this.along = [];
    this.lengths = [];
    let total = 0;
    for (let i = 0; i < spec.path.length - 1; i++) {
      const d = sub(spec.path[i + 1], spec.path[i]);
      const l = len(d);
      this.along.push(unit(d));
      this.lengths.push(l);
      total += l;
    }
    this.total = total;
    // One first axis per segment, made square to it.
    const axes = Array.isArray(spec.axis) ? spec.axis : spec.path.map(() => spec.axis as Vec3);
    this.axisA = this.along.map((t, i) => {
      const raw = axes[Math.min(i, axes.length - 1)];
      const next = axes[Math.min(i + 1, axes.length - 1)];
      const mid = v((raw.x + next.x) / 2, (raw.y + next.y) / 2, (raw.z + next.z) / 2);
      const k = dot(mid, t);
      return unit(v(mid.x - t.x * k, mid.y - t.y * k, mid.z - t.z * k));
    });
    this.axisB = this.along.map((t, i) => cross(t, this.axisA[i]));
    this.box = boxOf(spec.path, this.profile.reach * 1.05 + 0.002);
    this.profile.prime(this.radii);
  }

  leaves() {
    return [this];
  }

  at(x: number, y: number, z: number) {
    return this.measure(x, y, z);
  }

  bind(x: number, y: number, z: number) {
    const d = this.measure(x, y, z);
    return { d, bones: this.binding(this.lastS) };
  }

  private measure(x: number, y: number, z: number) {
    // The nearest point on the path, and how far along the whole loft it is.
    let best = Infinity;
    let seg = 0;
    let tSeg = 0;
    let start = 0;
    let bestStart = 0;
    for (let i = 0; i < this.along.length; i++) {
      const p = this.path[i];
      const t = this.along[i];
      const l = this.lengths[i];
      const rel = (x - p.x) * t.x + (y - p.y) * t.y + (z - p.z) * t.z;
      const c = Math.min(Math.max(rel, i === 0 ? -Infinity : 0), i === this.along.length - 1 ? Infinity : l);
      const qx = p.x + t.x * c - x;
      const qy = p.y + t.y * c - y;
      const qz = p.z + t.z * c - z;
      const d2 = qx * qx + qy * qy + qz * qz;
      if (d2 < best) {
        best = d2;
        seg = i;
        tSeg = c;
        bestStart = start;
      }
      start += l;
    }
    const raw = (bestStart + tSeg) / this.total;
    const s = Math.min(1, Math.max(0, raw));
    this.lastS = s;
    // Beyond either end, the loft is capped round.
    const beyond = raw < 0 ? -raw * this.total : raw > 1 ? (raw - 1) * this.total : 0;
    const p = this.path[seg];
    const t = this.along[seg];
    const c = Math.min(Math.max(tSeg, 0), this.lengths[seg]);
    const ax = this.axisA[seg];
    const bx = this.axisB[seg];
    const r = this.profile.at(s, this.radii);
    const qx = x - (p.x + t.x * c);
    const qy = y - (p.y + t.y * c);
    const qz = z - (p.z + t.z * c);
    const u = qx * ax.x + qy * ax.y + qz * ax.z - r.oa;
    const w = qx * bx.x + qy * bx.y + qz * bx.z - r.ob;
    const ra = Math.max(1e-4, u >= 0 ? r.a : r.a2);
    const rb = Math.max(1e-4, w >= 0 ? r.b : r.b2);
    const radial = superRadius(u / ra, w / rb, r.n);
    const q = Math.sqrt(u * u + w * w);
    const dr = radial < 1e-6 ? -Math.min(ra, rb) : q * (1 - 1 / radial);
    if (beyond <= 0) return dr;
    // Beyond an end the loft closes in a dome as deep as its last section is wide, so lofts never end in a flat cut.
    const rim = radial < 1e-6 ? Math.min(ra, rb) : q / radial;
    return Math.sqrt(q * q + beyond * beyond) - rim;
  }
}

function superRadius(u: number, w: number, n: number) {
  if (n === 2) return Math.sqrt(u * u + w * w);
  return (Math.abs(u) ** n + Math.abs(w) ** n) ** (1 / n);
}

export const loft = (spec: LoftSpec): Leaf => new Loft(spec);

/* ---------- Ellipsoids ---------- */

/** An ellipsoid at `centre` with radii along three axes (x, y, z of the given frame). */
class Ellipsoid implements Leaf {
  readonly box: Box;

  constructor(
    private readonly centre: Vec3,
    private readonly radii: Vec3,
    private readonly axes: [Vec3, Vec3, Vec3],
    private readonly bones: [number, number][],
  ) {
    const r = Math.max(radii.x, radii.y, radii.z);
    this.box = boxOf([centre], r);
  }

  leaves() {
    return [this];
  }

  at(x: number, y: number, z: number) {
    const qx = x - this.centre.x;
    const qy = y - this.centre.y;
    const qz = z - this.centre.z;
    const [ax, ay, az] = this.axes;
    const px = (qx * ax.x + qy * ax.y + qz * ax.z) / this.radii.x;
    const py = (qx * ay.x + qy * ay.y + qz * ay.z) / this.radii.y;
    const pz = (qx * az.x + qy * az.y + qz * az.z) / this.radii.z;
    const k0 = Math.sqrt(px * px + py * py + pz * pz);
    // Inigo Quilez's bound: exact on the surface, close nearby.
    const qx2 = px / this.radii.x;
    const qy2 = py / this.radii.y;
    const qz2 = pz / this.radii.z;
    const k1 = Math.sqrt(qx2 * qx2 + qy2 * qy2 + qz2 * qz2);
    if (k1 < 1e-9) return -Math.min(this.radii.x, this.radii.y, this.radii.z);
    return (k0 * (k0 - 1)) / k1;
  }

  bind(x: number, y: number, z: number) {
    return { d: this.at(x, y, z), bones: this.bones };
  }
}

const AXES: [Vec3, Vec3, Vec3] = [v(1, 0, 0), v(0, 1, 0), v(0, 0, 1)];

/** An ellipsoid; `axes` turns it (rows are its own x, y, z in the world). */
export const ellipsoid = (centre: Vec3, radii: Vec3, bones: [number, number][], axes: [Vec3, Vec3, Vec3] = AXES): Leaf => new Ellipsoid(centre, radii, axes.map(unit) as [Vec3, Vec3, Vec3], bones);

/* ---------- Round cones ---------- */

/**
 * A cone between two spheres (Inigo Quilez's exact distance): a finger's
 * bone, a horn's length, a tail's link. Rounded at both ends, so a chain of
 * them is smooth from knuckle to tip.
 */
class RoundCone implements Leaf {
  readonly box: Box;
  private readonly ba: Vec3;
  private readonly l2: number;
  private readonly rr: number;
  private readonly a2: number;

  constructor(
    private readonly a: Vec3,
    private readonly b: Vec3,
    private readonly r1: number,
    private readonly r2: number,
    private readonly binding: Binding,
  ) {
    this.ba = sub(b, a);
    this.l2 = Math.max(1e-10, dot(this.ba, this.ba));
    this.rr = r1 - r2;
    this.a2 = this.l2 - this.rr * this.rr;
    this.box = unionBox([boxOf([a], r1), boxOf([b], r2)]);
  }

  leaves() {
    return [this];
  }

  at(x: number, y: number, z: number) {
    const { a, ba, l2, rr, a2, r1, r2 } = this;
    const px = x - a.x;
    const py = y - a.y;
    const pz = z - a.z;
    const yy = px * ba.x + py * ba.y + pz * ba.z;
    const zz = yy - l2;
    const qx = px * l2 - ba.x * yy;
    const qy = py * l2 - ba.y * yy;
    const qz = pz * l2 - ba.z * yy;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) / l2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) / l2 - r1;
    return (Math.sqrt((x2 * a2) / l2) + yy * rr) / l2 - r1;
  }

  bind(x: number, y: number, z: number) {
    const s = Math.min(1, Math.max(0, ((x - this.a.x) * this.ba.x + (y - this.a.y) * this.ba.y + (z - this.a.z) * this.ba.z) / this.l2));
    return { d: this.at(x, y, z), bones: this.binding(s) };
  }
}

export const roundCone = (a: Vec3, b: Vec3, r1: number, r2: number, bind: Binding): Leaf => new RoundCone(a, b, r1, r2, bind);

/** Round cones threaded through points, with a radius at each: a finger, a tail, a horn. */
export const chain = (points: Vec3[], radii: number[], bind: (i: number) => Binding): Leaf[] => points.slice(1).map((p, i) => roundCone(points[i], p, radii[i], radii[i + 1], bind(i)));

/* ---------- Combining ---------- */

class Union implements Shape {
  readonly box: Box;

  constructor(
    private readonly k: number,
    private readonly parts: Shape[],
  ) {
    this.box = grow(unionBox(parts.map((p) => p.box)), k);
  }

  leaves() {
    return this.parts.flatMap((p) => p.leaves());
  }

  at(x: number, y: number, z: number) {
    let d = Infinity;
    for (const part of this.parts) {
      // A part whose box is further than the best so far (plus the blend) cannot change the answer.
      if (boxDistance(part.box, x, y, z) > d + this.k) continue;
      d = smin(d, part.at(x, y, z), this.k);
    }
    return d === Infinity ? boxDistance(this.box, x, y, z) + 1 : d;
  }
}

/** Welds shapes together, rounding the seams over `k` metres. */
export const blend = (k: number, ...parts: Shape[]): Shape => new Union(k, parts);

class Carve implements Shape {
  readonly box: Box;

  constructor(
    private readonly base: Shape,
    private readonly cutter: Shape,
    private readonly k: number,
  ) {
    this.box = base.box;
  }

  leaves() {
    return this.base.leaves();
  }

  at(x: number, y: number, z: number) {
    const d = this.base.at(x, y, z);
    if (boxDistance(this.cutter.box, x, y, z) > Math.abs(d) + this.k) return d;
    return smax(d, -this.cutter.at(x, y, z), this.k);
  }
}

/** Cuts one shape out of another, rounding the cut's edge over `k`. */
export const carve = (base: Shape, cutter: Shape, k: number): Shape => new Carve(base, cutter, k);

class Trim implements Shape {
  readonly box: Box;

  constructor(
    private readonly base: Shape,
    private readonly keep: (x: number, y: number, z: number) => number,
    private readonly k: number,
  ) {
    this.box = base.box;
  }

  leaves() {
    return this.base.leaves();
  }

  at(x: number, y: number, z: number) {
    return smax(this.base.at(x, y, z), this.keep(x, y, z), this.k);
  }
}

/**
 * Keeps only the part of a shape where `keep` is negative (a signed distance
 * to the region kept): how a garment is cut from a dilated body.
 */
export const trim = (base: Shape, keep: (x: number, y: number, z: number) => number, k = 0): Shape => new Trim(base, keep, k);

class Dilate implements Shape {
  constructor(
    private readonly base: Shape,
    private readonly by: number,
  ) {}

  get box() {
    return grow(this.base.box, this.by);
  }

  leaves() {
    return this.base.leaves();
  }

  at(x: number, y: number, z: number) {
    return this.base.at(x, y, z) - this.by;
  }
}

/** The shape grown outward by a thickness: the cloth over a body. */
export const dilate = (base: Shape, by: number): Shape => new Dilate(base, by);

/** The numerical gradient of a shape: its outward normal near the surface. */
export function gradient(shape: Shape, x: number, y: number, z: number, e = 5e-4): Vec3 {
  return unit(v(shape.at(x + e, y, z) - shape.at(x - e, y, z), shape.at(x, y + e, z) - shape.at(x, y - e, z), shape.at(x, y, z + e) - shape.at(x, y, z - e)));
}
