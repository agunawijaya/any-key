/*
 * The 1970s Graph Paper's pen: strokes the way a plotter draws them, a hair
 * off true and redrawn a few times a second (the boil of a pen going over
 * the same lines), with a blot where the pen comes down. On the phosphor
 * screen every stroke glows. Also the two pen sketches: the kid in blue and
 * the rabbit in red, upright on the plan, in figure units (feet at 0, up is
 * negative y), and a few small plotted symbols.
 */

import type { KidView, RabbitView } from "../../scene/view";
import { noise2, type Pt } from "../storybook/paint";
import type { Sheet } from "./look";

const TAU = Math.PI * 2;

export type Pen = { color: string; width: number; wobble: number; seed: number; glow: number };

/** A pen for a sheet: the redraw tick moves every quarter second unless the picture holds still. */
export const penFor = (sheet: Sheet, color: string, width: number, seed: number, wobble = 0.6): Pen => ({ color, width, wobble, seed, glow: sheet.glow });

function wobbled(pts: Pt[], pen: Pen): Pt[] {
  if (pen.wobble <= 0) return pts;
  return pts.map((p, i) => ({ x: p.x + (noise2(i * 0.7, pen.seed, 3) - 0.5) * pen.wobble * pen.width, y: p.y + (noise2(i * 0.7, pen.seed, 5) - 0.5) * pen.wobble * pen.width }));
}

/** One stroke through the points; on the phosphor screen it is drawn twice, the first time as a glow. */
export function stroke(ctx: CanvasRenderingContext2D, pts: Pt[], pen: Pen, closed = false, dash: number[] = []) {
  if (pts.length < 2) return;
  const path = wobbled(pts, pen);
  const draw = () => {
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    if (closed) ctx.closePath();
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = pen.color;
  ctx.lineWidth = pen.width;
  ctx.setLineDash(dash);
  if (pen.glow) {
    ctx.shadowColor = pen.color;
    ctx.shadowBlur = pen.width * 5;
    draw();
    ctx.shadowBlur = 0;
  }
  draw();
  // A tiny blot where the pen came down.
  if (!closed && !dash.length) {
    ctx.fillStyle = pen.color;
    ctx.beginPath();
    ctx.arc(path[0].x, path[0].y, pen.width * 0.7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function ellipsePts(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 28): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    pts.push({ x: cx + x * Math.cos(rot) - y * Math.sin(rot), y: cy + x * Math.sin(rot) + y * Math.cos(rot) });
  }
  return pts;
}

/** Parallel hatching inside a closed shape. */
export function hatch(ctx: CanvasRenderingContext2D, outline: Pt[], spacing: number, angle: number, pen: Pen) {
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const reach = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(outline[0].x, outline[0].y);
  for (const p of outline.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.clip();
  const d = { x: Math.cos(angle), y: Math.sin(angle) };
  const n = { x: -d.y, y: d.x };
  for (let k = -reach; k <= reach; k += spacing) {
    stroke(ctx, [
      { x: cx + n.x * k - d.x * reach, y: cy + n.y * k - d.y * reach },
      { x: cx + n.x * k + d.x * reach, y: cy + n.y * k + d.y * reach },
    ], { ...pen, wobble: 0, glow: 0 });
  }
  ctx.restore();
}

/* ---------- The kid ---------- */

/** The kid in blue pen: bobble hat, round head, a coat with its hatching, scarf, arms and legs as lines. */
export function sketchKid(ctx: CanvasRenderingContext2D, sheet: Sheet, kid: KidView, s: number, tick: number) {
  const pen = penFor(sheet, sheet.ink, Math.max(1.3, s * 0.05), tick);
  const thin = { ...pen, width: pen.width * 0.6 };
  const p = (x: number, y: number): Pt => ({ x: x * s * kid.facing, y: y * s });
  const pose = kid.pose;
  const lean = pose === "dash" ? 0.35 : pose === "run" ? 0.18 : 0;
  const q = (x: number, y: number): Pt => p(x - y * lean, y);
  // Legs and boots.
  const stride = pose === "run" ? Math.sin(tick * 2.2) : 0;
  const legs: [Pt, Pt][] =
    pose === "dash"
      ? [
          [q(-0.08, -0.4), q(-0.45, -0.18)],
          [q(0.1, -0.4), q(0.4, -0.1)],
        ]
      : pose === "sit"
        ? [
            [q(-0.1, -0.25), q(-0.3, -0.05)],
            [q(0.1, -0.25), q(0.32, -0.05)],
          ]
        : [
            [q(-0.1, -0.4), q(-0.14 + stride * 0.15, -0.04 - Math.max(0, stride) * 0.12)],
            [q(0.1, -0.4), q(0.14 - stride * 0.15, -0.04 - Math.max(0, -stride) * 0.12)],
          ];
  for (const [a, b] of legs) {
    stroke(ctx, [a, b], pen);
    stroke(ctx, ellipsePts(b.x + s * 0.05 * kid.facing, b.y, s * 0.1, s * 0.05), thin, true);
  }
  // The coat: a trapezoid, hatched.
  const coat = [q(-0.22, -0.8), q(0.22, -0.8), q(0.32, -0.32), q(-0.32, -0.32)];
  hatch(ctx, coat, s * 0.08, 0.9, thin);
  stroke(ctx, coat, pen, true);
  // Arms to where the hands go for each pose.
  const hands: [Pt, Pt] =
    pose === "cower"
      ? [q(-0.25, -1.05), q(0.18, -1.2)]
      : pose === "cheer"
        ? [q(-0.55, -1.6), q(0.55, -1.6)]
        : pose === "fall"
          ? [q(-0.5, -1.1), q(0.5, -1.15)]
          : pose === "dash"
            ? [q(-0.55, -0.5), q(0.45, -0.85)]
            : pose === "run"
              ? [q(-0.28 - stride * 0.15, -0.45), q(0.3 + stride * 0.15, -0.55)]
              : [q(-0.33, -0.36), q(0.33, -0.36)];
  stroke(ctx, [q(-0.2, -0.74), hands[0]], pen);
  stroke(ctx, [q(0.2, -0.74), hands[1]], pen);
  for (const h of hands) stroke(ctx, ellipsePts(h.x, h.y, s * 0.06, s * 0.06), thin, true);
  // Scarf: a loop and a tail in the wind.
  stroke(ctx, ellipsePts(q(0, -0.8).x, q(0, -0.8).y, s * 0.2, s * 0.06), thin, true);
  stroke(ctx, [q(0.12, -0.78), q(0.3, -0.62), q(0.42, -0.66)], thin);
  // The head, the face for the mood, and the hat.
  const head = q(0, -1.14);
  stroke(ctx, ellipsePts(head.x, head.y, s * 0.36, s * 0.35), pen, true);
  const eye = (dx: number) => q(dx, -1.12);
  const scared = kid.mood === "scared" || kid.mood === "shock";
  for (const dx of [-0.12, 0.12]) {
    const e = eye(dx + kid.look.x * 0.04);
    if (scared) stroke(ctx, ellipsePts(e.x, e.y, s * 0.06, s * 0.07), thin, true);
    ctx.fillStyle = sheet.ink;
    ctx.beginPath();
    ctx.arc(e.x, e.y, s * 0.025, 0, TAU);
    ctx.fill();
  }
  const mouth = q(0, -0.98);
  if (kid.mood === "joy") stroke(ctx, [q(-0.1, -1.0), q(0, -0.94), q(0.1, -1.0)], thin);
  else if (scared) stroke(ctx, ellipsePts(mouth.x, mouth.y, s * 0.05, s * 0.06), thin, true);
  else stroke(ctx, [q(-0.08, -0.98), q(0.08, -0.98)], thin);
  if (kid.hat) {
    stroke(ctx, [q(-0.38, -1.25), q(-0.3, -1.52), q(0, -1.62), q(0.3, -1.52), q(0.38, -1.25)], pen);
    stroke(ctx, [q(-0.4, -1.26), q(0.4, -1.26)], pen);
    const bob = q(0.06, -1.7);
    stroke(ctx, ellipsePts(bob.x, bob.y, s * 0.09, s * 0.09), thin, true);
  } else {
    // Hair, scribbled.
    stroke(ctx, [q(-0.3, -1.38), q(-0.18, -1.5), q(-0.05, -1.4), q(0.08, -1.52), q(0.2, -1.4), q(0.3, -1.46)], thin);
  }
}

/* ---------- The rabbit ---------- */

/** The rabbit in red pen: round body, head, long ears, a cotton tail; stretched out long in a leap. */
export function sketchRabbit(ctx: CanvasRenderingContext2D, sheet: Sheet, r: RabbitView, s: number, tick: number) {
  const pen = penFor(sheet, sheet.rabbit, Math.max(1.3, s * 0.05), tick + 7);
  const thin = { ...pen, width: pen.width * 0.6 };
  const f = r.facing;
  const leap = r.pose === "leap";
  const flat = r.pose === "flat";
  if (flat) {
    const body = ellipsePts(0, -0.1 * s, s * 0.9, s * 0.22);
    hatch(ctx, body, s * 0.09, 0.4, thin);
    stroke(ctx, body, pen, true);
    stroke(ctx, [{ x: s * 0.6 * f, y: -s * 0.2 }, { x: s * 1.2 * f, y: -s * 0.35 }], pen);
    stroke(ctx, [{ x: s * 0.6 * f, y: -s * 0.1 }, { x: s * 1.25 * f, y: -s * 0.05 }], pen);
    for (const dx of [0.55, 0.7]) stroke(ctx, [{ x: (dx - 0.04) * s * f, y: -s * 0.16 }, { x: (dx + 0.04) * s * f, y: -s * 0.08 }], thin);
    return;
  }
  const stretch = leap ? 1 + 0.35 * Math.sin(Math.PI * r.flight) : 1;
  const squash = leap ? 1 : r.squash;
  const pitch = leap ? (r.flight - 0.5) * 0.9 * f : 0;
  ctx.save();
  ctx.rotate(pitch);
  const body = ellipsePts(0, -0.5 * s * squash, 0.52 * s * stretch, 0.42 * s * squash);
  hatch(ctx, body.filter((p) => p.y > -0.5 * s * squash), s * 0.09, -0.6, thin);
  stroke(ctx, body, pen, true);
  stroke(ctx, ellipsePts(-0.52 * s * stretch * f, -0.62 * s * squash, s * 0.12, s * 0.12), thin, true);
  // Legs: tucked feet, or flung back and reaching in a leap.
  if (leap) {
    stroke(ctx, [{ x: -0.4 * s * f * stretch, y: -0.35 * s }, { x: -0.95 * s * f * stretch, y: -0.1 * s }], pen);
    stroke(ctx, [{ x: 0.35 * s * f * stretch, y: -0.4 * s }, { x: 0.85 * s * f * stretch, y: -0.15 * s }], pen);
  } else {
    stroke(ctx, ellipsePts(0.15 * s * f, -0.04 * s, s * 0.24, s * 0.07), thin, true);
    stroke(ctx, ellipsePts(-0.18 * s * f, -0.05 * s, s * 0.2, s * 0.06), thin, true);
  }
  // Head and ears.
  const head = { x: (leap ? 0.62 * stretch : 0.1) * s * f, y: (leap ? -0.7 : -1.0 * squash) * s };
  stroke(ctx, ellipsePts(head.x, head.y, s * 0.33, s * 0.3), pen, true);
  const back = leap ? 1 : r.earsBack;
  for (const [dx, spread] of [
    [-0.08, -0.25],
    [0.12, 0.1],
  ]) {
    const base = { x: head.x + dx * s * f, y: head.y - 0.24 * s };
    const angle = -Math.PI / 2 + (spread - back * 1.1) * f;
    const tip = { x: base.x + Math.cos(angle) * s * 0.85, y: base.y + Math.sin(angle) * s * 0.85 };
    const mid = { x: (base.x + tip.x) / 2, y: (base.y + tip.y) / 2 };
    stroke(ctx, ellipsePts(mid.x, mid.y, s * 0.44, s * 0.1, angle), pen, true);
  }
  // The kid's snatched bobble hat, worn between the ears.
  if (r.hat) {
    stroke(ctx, [{ x: head.x - s * 0.22, y: head.y - s * 0.18 }, { x: head.x - s * 0.12, y: head.y - s * 0.42 }, { x: head.x + s * 0.12, y: head.y - s * 0.42 }, { x: head.x + s * 0.22, y: head.y - s * 0.18 }], { ...pen, color: sheet.ink }, true);
    stroke(ctx, ellipsePts(head.x, head.y - s * 0.5, s * 0.07, s * 0.07), { ...thin, color: sheet.ink }, true);
  }
  // Eating: a carrot held to the mouth.
  if (r.pose === "eat") stroke(ctx, [{ x: head.x + 0.2 * s * f, y: head.y + 0.2 * s }, { x: head.x + 0.55 * s * f, y: head.y + 0.4 * s }], { ...pen, width: pen.width * 2 });
  // The face: an eye, angry brows when it means it, teeth when the mouth is open.
  const eye = { x: head.x + 0.12 * s * f, y: head.y - 0.03 * s };
  ctx.fillStyle = pen.color;
  ctx.beginPath();
  ctx.arc(eye.x, eye.y, s * 0.04, 0, TAU);
  ctx.fill();
  if (r.menace > 0.5) stroke(ctx, [{ x: eye.x - 0.1 * s * f, y: eye.y - 0.12 * s }, { x: eye.x + 0.06 * s * f, y: eye.y - 0.06 * s }], pen);
  if (r.mouth > 0.4) {
    const m = { x: head.x + 0.24 * s * f, y: head.y + 0.12 * s };
    stroke(ctx, ellipsePts(m.x, m.y, s * 0.08, s * 0.06 * r.mouth), thin, true);
    stroke(ctx, [{ x: m.x - 0.02 * s, y: m.y - 0.05 * s }, { x: m.x - 0.02 * s, y: m.y }], thin);
  }
  ctx.restore();
}

/** A plotted rock: a rough circle, cross-hatched. */
export function plottedRock(ctx: CanvasRenderingContext2D, sheet: Sheet, at: Pt, s: number, seed: number) {
  const pen = penFor(sheet, sheet.ink, Math.max(1, s * 0.05), seed, 0.3);
  const pts = ellipsePts(at.x, at.y, s * 0.42, s * 0.36).map((p, i) => ({ x: p.x + (noise2(i, seed, 7) - 0.5) * s * 0.08, y: p.y + (noise2(i, seed, 9) - 0.5) * s * 0.08 }));
  hatch(ctx, pts, s * 0.1, 0.8, { ...pen, width: pen.width * 0.5 });
  hatch(ctx, pts, s * 0.1, -0.8, { ...pen, width: pen.width * 0.5 });
  stroke(ctx, pts, pen, true);
}
