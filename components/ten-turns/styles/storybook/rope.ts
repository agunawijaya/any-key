/*
 * The rope, from the friend's gloves over the lip of the pit, down the wall
 * and across the floor to its knotted end. It is laid out in the world
 * (x east, y north, z up) so it bends round the bowl of earth, then drawn as
 * a twisted, inked cord. Where it runs down a stretch of wall the camera
 * can't see, it is left out, the way the wall itself hides it.
 */

import type { PitCamera, Point3 } from "../../scene/camera";
import type { RopeView } from "../../scene/view";
import type { Look } from "./look";
import { alpha, smoothOpen, type Pt } from "./paint";
import { type PitShape, wallFacesCamera, wallRadius } from "./pit";

export type RopeRun = { points: Point3[]; above: boolean };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Angles a and b, with b moved by whole turns to sit within half a turn of a. */
const near = (a: number, b: number) => a + ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

/**
 * The rope's whole path from the gloves to its end, as world points, with
 * the slack sagging below the rim and the end pulled up out of the pit as
 * `raised` goes to 1. While the kid holds on, `end` and `lift` are their top
 * mitten and `grip` carries the cord on through the lower mitten to the tail
 * that pokes out under it.
 */
export function ropePath(shape: PitShape, angle: number, hands: Point3, rope: RopeView, sway: number, grip: Point3[] = []): Point3[] {
  // Held up above the rim, it runs straight from the friend's gloves to the kid's.
  if (rope.lift >= shape.depth) return [...hanging(hands, { x: rope.end.x, y: rope.end.y, z: rope.lift }, rope.taut, sway, angle), ...grip];
  const endAngle = near(angle, Math.atan2(rope.end.y, rope.end.x));
  const lipAngle = lerp(angle, endAngle, 0.25);
  const lip: Point3 = { x: Math.cos(lipAngle) * (shape.rim - 0.08), y: Math.sin(lipAngle) * (shape.rim - 0.08), z: shape.depth + 0.04 };

  const points = hanging(hands, lip, rope.taut, sway, angle);

  // Down the wall to the end's height (the floor, or the kid's hands on the way up).
  const bottom = Math.max(0, Math.min(shape.depth, rope.lift));
  for (let k = 1; k <= 10; k++) {
    const z = lerp(shape.depth, bottom, k / 10);
    const a = lerp(lipAngle, endAngle, (k / 10) * 0.85);
    const r = wallRadius(shape, z) - 0.07;
    points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z });
  }
  // Across the floor (or straight out from the wall) to the knot.
  const last = points[points.length - 1];
  for (let k = 1; k <= 5; k++) {
    const t = k / 5;
    points.push({ x: lerp(last.x, rope.end.x, t), y: lerp(last.y, rope.end.y, t), z: lerp(last.z, rope.lift, t) + Math.sin(Math.PI * t) * 0.04 * (1 - rope.taut) });
  }
  return rope.raised > 0 ? shorten(points, rope.raised) : [...points, ...grip];
}

/** A free stretch of cord between two points, sagging unless pulled tight and swaying sideways. */
function hanging(from: Point3, to: Point3, taut: number, sway: number, angle: number): Point3[] {
  const sag = (1 - taut) * 0.55;
  const points: Point3[] = [];
  for (let k = 0; k <= 8; k++) {
    const t = k / 8;
    const bulge = Math.sin(Math.PI * t);
    points.push({
      x: lerp(from.x, to.x, t) - sway * bulge * 0.25 * Math.sin(angle),
      y: lerp(from.y, to.y, t) + sway * bulge * 0.25 * Math.cos(angle),
      z: lerp(from.z, to.z, t) - sag * bulge,
    });
  }
  return points;
}

/** Pulls the rope up: keeps a share of its length from the gloves, down to a short dangling end. */
function shorten(points: Point3[], raised: number): Point3[] {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y, points[i].z - points[i - 1].z));
  const keep = lerp(lengths[lengths.length - 1], 0.75, raised);
  const out: Point3[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (lengths[i] <= keep) {
      out.push(points[i]);
      continue;
    }
    const t = (keep - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
    out.push({ x: lerp(points[i - 1].x, points[i].x, t), y: lerp(points[i - 1].y, points[i].y, t), z: lerp(points[i - 1].z, points[i].z, t) });
    break;
  }
  // The pulled-up end swings down under its own weight.
  const end = out[out.length - 1];
  end.z = Math.min(end.z, points[0].z - 0.45 * raised);
  return out;
}

/** Splits the path into the stretch above the rim and the stretches inside the pit the camera can see. */
export function ropeRuns(camera: PitCamera, shape: PitShape, path: Point3[]): RopeRun[] {
  const runs: RopeRun[] = [];
  let current: RopeRun | undefined;
  for (const p of path) {
    const above = p.z >= shape.depth - 0.001 && Math.hypot(p.x, p.y) >= shape.rim - 0.12;
    const onWall = !above && p.z > 0.05;
    const seen = above || !onWall || wallFacesCamera(camera, shape, Math.atan2(p.y, p.x), p.z);
    if (!seen) {
      current = undefined;
      continue;
    }
    if (!current || current.above !== above) {
      // A new stretch starts where the last one ended, so the cord has no gap at the lip.
      const join = current ? [current.points[current.points.length - 1]] : [];
      current = { points: join, above };
      runs.push(current);
    }
    current.points.push(p);
  }
  return runs.filter((r) => r.points.length > 1);
}

/** Draws one stretch of rope: an inked cord with its twist showing, thick near the camera and thin far off. */
export function drawRopeRun(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, run: RopeRun, thickness: number) {
  const screen = run.points.map((p) => camera.project(p.x, p.y, p.z));
  const width = Math.max(1.6, (screen.reduce((sum, p) => sum + p.scale, 0) / screen.length) * thickness);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  smoothOpen(ctx, screen);
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = width * 1.75;
  ctx.stroke();
  ctx.strokeStyle = look.friend.rope;
  ctx.lineWidth = width;
  ctx.stroke();
  // The twist: short slanted ticks every few pixels along the cord.
  ctx.strokeStyle = alpha(look.friend.ropeShade, 0.95);
  ctx.lineWidth = Math.max(0.8, width * 0.28);
  const spacing = Math.max(3, width * 1.3);
  let carried = 0;
  for (let i = 1; i < screen.length; i++) {
    const a = screen[i - 1];
    const b = screen[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 0.01) continue;
    const dx = (b.x - a.x) / length;
    const dy = (b.y - a.y) / length;
    for (let s = spacing - carried; s < length; s += spacing) {
      const c = { x: a.x + dx * s, y: a.y + dy * s };
      const half = width * 0.42;
      ctx.beginPath();
      ctx.moveTo(c.x - dy * half - dx * half * 0.6, c.y + dx * half - dy * half * 0.6);
      ctx.lineTo(c.x + dy * half + dx * half * 0.6, c.y - dx * half + dy * half * 0.6);
      ctx.stroke();
    }
    carried = (carried + length) % spacing;
  }
  ctx.restore();
}

/** The knotted end of the rope, with a little frayed tassel. */
export function ropeKnot(ctx: CanvasRenderingContext2D, look: Look, at: Pt & { scale: number }, toward: Pt, time: number) {
  const u = at.scale;
  const r = Math.max(2.5, u * 0.11);
  const dx = at.x - toward.x;
  const dy = at.y - toward.y;
  const len = Math.hypot(dx, dy) || 1;
  const out = { x: dx / len, y: dy / len };
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = Math.max(1, u * 0.025);
  for (let i = -1; i <= 1; i++) {
    const spread = i * 0.45 + Math.sin(time * 3 + i) * 0.06;
    const c = Math.cos(spread);
    const s = Math.sin(spread);
    const dir = { x: out.x * c - out.y * s, y: out.x * s + out.y * c };
    ctx.beginPath();
    ctx.moveTo(at.x, at.y);
    ctx.lineTo(at.x + dir.x * r * 2.1, at.y + dir.y * r * 2.1);
    ctx.stroke();
  }
  ctx.fillStyle = look.friend.rope;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, r * 1.15, r, Math.atan2(out.y, out.x), 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, u * 0.03);
  ctx.stroke();
  ctx.strokeStyle = alpha(look.friend.ropeShade, 0.9);
  ctx.lineWidth = Math.max(0.8, u * 0.018);
  ctx.beginPath();
  ctx.arc(at.x - out.x * r * 0.2, at.y - out.y * r * 0.2, r * 0.55, 0.5, 2.6);
  ctx.stroke();
  ctx.restore();
}
