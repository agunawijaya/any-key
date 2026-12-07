/*
 * Shape builders for the poster: SVG path strings from plain numbers, so
 * the drawing components stay about what is drawn rather than how.
 */

export type Point = { x: number; y: number };

const f = (n: number) => (Math.round(n * 10) / 10).toString();
const pt = (p: Point) => `${f(p.x)} ${f(p.y)}`;

export const polar = (r: number, angle: number, cx = 0, cy = 0): Point => ({
  x: cx + r * Math.cos(angle),
  y: cy + r * Math.sin(angle),
});

export const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** A closed polygon through the points. */
export function polygon(points: Point[]) {
  return `M${points.map(pt).join("L")}Z`;
}

/** A smooth closed curve through the points (Catmull-Rom turned into Béziers). */
export function smoothClosed(points: Point[], tension = 1) {
  const n = points.length;
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1 = { x: p1.x + ((p2.x - p0.x) / 6) * tension, y: p1.y + ((p2.y - p0.y) / 6) * tension };
    const c2 = { x: p2.x - ((p3.x - p1.x) / 6) * tension, y: p2.y - ((p3.y - p1.y) / 6) * tension };
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return `${d}Z`;
}

/** A smooth open curve through the points. */
export function smoothOpen(points: Point[], tension = 1) {
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const c1 = { x: p1.x + ((p2.x - p0.x) / 6) * tension, y: p1.y + ((p2.y - p0.y) / 6) * tension };
    const c2 = { x: p2.x - ((p3.x - p1.x) / 6) * tension, y: p2.y - ((p3.y - p1.y) / 6) * tension };
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d;
}

/**
 * A limb between two joints: a tapered capsule whose ends are round, the way
 * a sleeve or a trouser leg reads on a poster.
 */
export function taper(a: Point, b: Point, ra: number, rb: number) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const n = angle + Math.PI / 2;
  const a1 = polar(ra, n, a.x, a.y);
  const a2 = polar(ra, n + Math.PI, a.x, a.y);
  const b1 = polar(rb, n, b.x, b.y);
  const b2 = polar(rb, n + Math.PI, b.x, b.y);
  return `M${pt(a1)}L${pt(b1)}A${f(rb)} ${f(rb)} 0 0 0 ${pt(b2)}L${pt(a2)}A${f(ra)} ${f(ra)} 0 0 0 ${pt(a1)}Z`;
}

/** A star with `points` tips, as on a poster's scattered sparkle. */
export function star(cx: number, cy: number, outer: number, inner: number, points = 5, turn = -Math.PI / 2) {
  const out: Point[] = [];
  for (let i = 0; i < points * 2; i++) {
    out.push(polar(i % 2 === 0 ? outer : inner, turn + (i * Math.PI) / points, cx, cy));
  }
  return polygon(out);
}

/** A four-pointed glint with curved sides. */
export function glint(cx: number, cy: number, r: number) {
  const k = r * 0.18;
  return (
    `M${f(cx)} ${f(cy - r)}Q${f(cx + k)} ${f(cy - k)} ${f(cx + r)} ${f(cy)}` +
    `Q${f(cx + k)} ${f(cy + k)} ${f(cx)} ${f(cy + r)}Q${f(cx - k)} ${f(cy + k)} ${f(cx - r)} ${f(cy)}` +
    `Q${f(cx - k)} ${f(cy - k)} ${f(cx)} ${f(cy - r)}Z`
  );
}

/** Wedges of a sunburst around a centre, every other one, out to `reach`. */
export function sunburst(cx: number, cy: number, reach: number, count: number, offset = 0) {
  let d = "";
  const step = (Math.PI * 2) / count;
  for (let i = 0; i < count; i += 2) {
    const a0 = offset + i * step;
    const a1 = a0 + step;
    d += `M${f(cx)} ${f(cy)}L${pt(polar(reach, a0, cx, cy))}L${pt(polar(reach, a1, cx, cy))}Z`;
  }
  return d;
}

/* ---------- Gears ---------- */

const PRESSURE_ANGLE = rad(20);
const involute = (alpha: number) => Math.tan(alpha) - alpha;

export type GearSpec = { teeth: number; module: number };

export const pitchRadius = (g: GearSpec) => (g.module * g.teeth) / 2;

/**
 * A spur gear's outline with true involute flanks, centred on the origin and
 * with tooth 0 pointing along +x. Two gears of the same module mesh when
 * their centres are the sum of their pitch radii apart.
 */
export function gearOutline({ teeth, module }: GearSpec, samples = 5) {
  const pitch = (module * teeth) / 2;
  const base = pitch * Math.cos(PRESSURE_ANGLE);
  const tip = pitch + module;
  const root = pitch - 1.25 * module;
  const halfTooth = Math.PI / (2 * teeth) + involute(PRESSURE_ANGLE);
  const flankAngle = (r: number) => halfTooth - involute(Math.acos(Math.min(1, base / r)));

  const flank: { r: number; a: number }[] = [];
  const start = Math.max(base, root);
  for (let i = 0; i <= samples; i++) {
    const r = start + ((tip - start) * i) / samples;
    flank.push({ r, a: flankAngle(r) });
  }

  let d = "";
  for (let t = 0; t < teeth; t++) {
    const centre = (t * Math.PI * 2) / teeth;
    const rising = [{ r: root, a: flank[0].a }, ...flank].map((p) => polar(p.r, centre - p.a));
    const falling = [...flank]
      .reverse()
      .concat([{ r: root, a: flank[0].a }])
      .map((p) => polar(p.r, centre + p.a));
    const nextStart = polar(root, centre + (Math.PI * 2) / teeth - flank[0].a);
    d += t === 0 ? `M${pt(rising[0])}` : `L${pt(rising[0])}`;
    for (const p of rising.slice(1)) d += `L${pt(p)}`;
    // The tip is a short arc; the root between teeth is drawn as an arc too.
    d += `A${f(tip)} ${f(tip)} 0 0 1 ${pt(falling[0])}`;
    for (const p of falling.slice(1)) d += `L${pt(p)}`;
    d += `A${f(root)} ${f(root)} 0 0 1 ${pt(nextStart)}`;
  }
  return `${d}Z`;
}

/** A circle as a path, so it can be combined with others under evenodd. */
export function circlePath(cx: number, cy: number, r: number) {
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
}

/** The windows cut between a gear's spokes, as a ring sector each. */
export function spokeWindows(inner: number, outer: number, spokes: number, spokeWidth: number) {
  let d = "";
  const step = (Math.PI * 2) / spokes;
  for (let i = 0; i < spokes; i++) {
    const pad0 = Math.asin(Math.min(0.9, spokeWidth / 2 / inner));
    const pad1 = Math.asin(Math.min(0.9, spokeWidth / 2 / outer));
    const a0 = i * step;
    const a1 = (i + 1) * step;
    const p1 = polar(inner, a0 + pad0);
    const p2 = polar(outer, a0 + pad1);
    const p3 = polar(outer, a1 - pad1);
    const p4 = polar(inner, a1 - pad0);
    const large = a1 - a0 - 2 * pad1 > Math.PI ? 1 : 0;
    d += `M${pt(p1)}L${pt(p2)}A${f(outer)} ${f(outer)} 0 ${large} 1 ${pt(p3)}L${pt(p4)}A${f(inner)} ${f(inner)} 0 0 0 ${pt(p1)}Z`;
  }
  return d;
}
