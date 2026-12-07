/*
 * Lifeline's friend on the rim: taller and thinner than the kid, two round
 * puffs of hair over a headband, a plum duffle coat with toggles, a long
 * yellow scarf and a coil of rope over one shoulder. Brave enough to come,
 * not brave enough to look down for long. Units are the friend's own: feet
 * on (0, 0), about 2.1 tall to the top of the hair. Seen from the front on
 * the far side of the pit and from behind on the near side.
 */

import { blobOf, ellipse, furTufts, inkLine, limb, paintFigure, type FigurePaint, type Part } from "./figure";
import type { Look } from "./look";
import { alpha, type Pt } from "./paint";

export type FriendFace = "nervous" | "peek" | "whoa" | "strain" | "joy";

export type RescuerPose = {
  back: boolean;
  face: FriendFace;
  /** Where the eyes look, -1 to 1 each way. */
  look: Pt;
  /** Gloves, in the body's own frame (before the lean). */
  hands: { left: Pt; right: Pt };
  /** Where each boot is: y below 0 is a foot lifted off the ground. */
  feet: { left: Pt; right: Pt };
  /** The body above the hips tips this far, in radians: positive leans to the right of the picture. */
  lean: number;
  /** 0 standing tall, 1 knees bent deep (digging in to haul). */
  crouch: number;
  /** Whole-body lift off the ground, in the friend's units: a startled jump. */
  hop: number;
  /** The scarf's tail streams this way. */
  wind: Pt;
  /** Little ink arcs round the arms: the wobble of a stumble. */
  wobble?: boolean;
  time: number;
};

export const FRIEND_STANDING: RescuerPose = {
  back: false,
  face: "nervous",
  look: { x: 0, y: 0.3 },
  hands: { left: { x: -0.12, y: -0.98 }, right: { x: 0.12, y: -1.0 } },
  feet: { left: { x: -0.13, y: 0 }, right: { x: 0.13, y: 0 } },
  lean: 0,
  crouch: 0,
  hop: 0,
  wind: { x: 0.15, y: 0 },
  time: 0,
};

const LINE = 0.024;
const HIP_Y = -0.72;
const SHOULDER = { left: { x: -0.19, y: -1.3 }, right: { x: 0.19, y: -1.3 } };
const HEAD = { x: 0, y: -1.62, rx: 0.27, ry: 0.3 };

function paints(look: Look) {
  const f = look.friend;
  const base = { ink: look.ink, line: LINE, light: look.lightScreen, shadeDepth: 0.06, rim: f.rim ? { color: f.rim, width: 0.022 } : undefined };
  return {
    skin: { ...base, fill: f.skin, shade: f.skinShade } satisfies FigurePaint,
    hair: { ...base, fill: f.hair, shade: f.hairShade, shadeDepth: 0.04 } satisfies FigurePaint,
    band: { ...base, fill: f.band, shade: alpha(f.band, 0.75), shadeDepth: 0.02 } satisfies FigurePaint,
    coat: { ...base, fill: f.coat, shade: f.coatShade } satisfies FigurePaint,
    scarf: { ...base, fill: f.scarf, shade: f.scarfShade } satisfies FigurePaint,
    glove: { ...base, fill: f.glove, shade: alpha(f.glove, 0.8), shadeDepth: 0.025 } satisfies FigurePaint,
    trousers: { ...base, fill: f.trousers, shade: alpha(look.ink, 0.9), shadeDepth: 0.03 } satisfies FigurePaint,
    boots: { ...base, fill: f.boots, shade: f.bootsShade } satisfies FigurePaint,
  };
}

/** A leg from the hip to the boot, its knee pushed out as the friend crouches. */
function leg(hip: Pt, foot: Pt, crouch: number, side: -1 | 1): Part {
  const knee = { x: (hip.x + foot.x) / 2 + side * (0.03 + crouch * 0.16), y: (hip.y + foot.y) / 2 - crouch * 0.04 };
  return limb([hip, knee, { x: foot.x, y: foot.y - 0.08 }], (t) => 0.11 - t * 0.01, 12);
}

/** A welly boot: a shaft and a rounded toe, pointing outwards. */
function boot(foot: Pt, side: -1 | 1): Part[] {
  return [ellipse(foot.x + side * 0.03, foot.y - 0.05, 0.12, 0.075, side * 0.12), limb([{ x: foot.x, y: foot.y - 0.26 }, { x: foot.x, y: foot.y - 0.06 }], () => 0.15, 8)];
}

/** An arm from the shoulder to the glove, bending at an elbow outside the straight line. */
function arm(shoulder: Pt, hand: Pt, side: -1 | 1): Part {
  const mid = { x: (shoulder.x + hand.x) / 2, y: (shoulder.y + hand.y) / 2 };
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.max(0, 0.5 - len) * 0.55 + 0.035;
  const elbow = { x: mid.x + (-dy / len) * bend * -side, y: mid.y + (dx / len) * bend * -side };
  return limb([shoulder, elbow, hand], (t) => 0.12 - t * 0.025, 14);
}

const coatShape = (): Part =>
  blobOf([
    { x: -0.13, y: -1.36 },
    { x: -0.24, y: -1.28 },
    { x: -0.27, y: -1.02 },
    { x: -0.33, y: -0.74 },
    { x: -0.36, y: -0.6 },
    { x: 0, y: -0.57 },
    { x: 0.36, y: -0.6 },
    { x: 0.33, y: -0.74 },
    { x: 0.27, y: -1.02 },
    { x: 0.24, y: -1.28 },
    { x: 0.13, y: -1.36 },
  ]);

function scarfTail(wind: Pt, time: number, back: boolean): Part {
  const flap = Math.sin(time * 8) * 0.04 * (0.4 + Math.hypot(wind.x, wind.y));
  const root = { x: back ? -0.1 : 0.09, y: -1.32 };
  const tip = { x: root.x + wind.x * 0.45 + 0.02, y: root.y + 0.48 * (1 - Math.min(1, Math.abs(wind.x) * 0.9)) - wind.y * 0.4 };
  const mid = { x: (root.x + tip.x) / 2 + flap, y: (root.y + tip.y) / 2 + 0.03 };
  return limb([root, mid, { x: tip.x + flap, y: tip.y }], (t) => 0.13 - t * 0.015, 14);
}

/** The scarf's fringe: short ink strokes off the end of its tail. */
function fringe(ctx: CanvasRenderingContext2D, look: Look, tail: Part) {
  const n = tail.length;
  const a = tail[Math.floor(n / 2) - 3];
  const b = tail[Math.floor(n / 2) + 3];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const out = { x: -dy / len, y: dx / len };
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const base = { x: a.x + dx * t, y: a.y + dy * t };
    inkLine(ctx, [base, { x: base.x + out.x * 0.07, y: base.y + out.y * 0.07 }], 0.022, look.friend.scarfShade);
  }
}

/** The coil of rope slung over one shoulder and down to the other hip: three loops, inked, with the twist showing. */
function ropeCoil(ctx: CanvasRenderingContext2D, look: Look, back: boolean) {
  const side = back ? -1 : 1;
  const tilt = -0.95 * side;
  for (let k = 0; k < 3; k++) {
    const cx = (0.02 + k * 0.02) * side;
    const cy = -1.0 + k * 0.028;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 0.32, 0.085, tilt, 0, Math.PI * 2);
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = 0.075;
    ctx.stroke();
    ctx.strokeStyle = look.friend.rope;
    ctx.lineWidth = 0.045;
    ctx.stroke();
  }
  ctx.strokeStyle = alpha(look.friend.ropeShade, 0.95);
  ctx.lineWidth = 0.014;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const x = Math.cos(a) * 0.32;
    const y = Math.sin(a) * 0.085;
    const px = 0.06 * side + x * c - y * s;
    const py = -0.944 + x * s + y * c;
    ctx.beginPath();
    ctx.moveTo(px - 0.012, py - 0.018);
    ctx.lineTo(px + 0.012, py + 0.018);
    ctx.stroke();
  }
}

/** The friend, in any pose. */
export function drawRescuer(ctx: CanvasRenderingContext2D, look: Look, pose: RescuerPose, night: boolean) {
  const p = paints(look);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.translate(0, -pose.hop);

  const drop = pose.crouch * 0.2;
  const hips = { left: { x: -0.09, y: HIP_Y + drop }, right: { x: 0.09, y: HIP_Y + drop } };
  for (const side of ["left", "right"] as const) {
    const sign = side === "left" ? -1 : 1;
    paintFigure(ctx, [leg(hips[side], pose.feet[side], pose.crouch, sign)], p.trousers);
    paintFigure(ctx, boot(pose.feet[side], sign), p.boots);
  }

  ctx.save();
  leanUpperBody(ctx, pose);
  const tail = scarfTail(pose.wind, pose.time, pose.back);
  if (pose.back) {
    drawArms(ctx, pose, p);
    paintFigure(ctx, [coatShape()], p.coat);
    hood(ctx, look, p.coat);
    ropeCoil(ctx, look, true);
    paintFigure(ctx, [ellipse(0, -1.34, 0.2, 0.07)], p.scarf);
    paintFigure(ctx, [tail], p.scarf);
    fringe(ctx, look, tail);
    backOfHead(ctx, p);
  } else {
    paintFigure(ctx, [coatShape()], p.coat);
    toggles(ctx, look);
    ropeCoil(ctx, look, false);
    if (night) lantern(ctx, look, pose.time);
    paintFigure(ctx, [ellipse(0, -1.34, 0.2, 0.07)], p.scarf);
    paintFigure(ctx, [tail], p.scarf);
    fringe(ctx, look, tail);
    head(ctx, look, pose, p);
    drawArms(ctx, pose, p);
  }
  if (pose.wobble) wobbleMarks(ctx, look, pose);
  ctx.restore();
  ctx.restore();
}

/** Everything above the hips leans and sinks together. */
function leanUpperBody(ctx: CanvasRenderingContext2D, pose: RescuerPose) {
  ctx.translate(0, HIP_Y + pose.crouch * 0.2);
  ctx.rotate(pose.lean);
  ctx.translate(0, -HIP_Y);
}

/**
 * The gloves alone, painted again once the rope is drawn from them, so the friend's hands close round the
 * cord instead of the cord lying across them. Seen from behind, the gloves are hidden by the body anyway.
 */
export function drawGlovesOverRope(ctx: CanvasRenderingContext2D, look: Look, pose: RescuerPose) {
  if (pose.back) return;
  const glove = paints(look).glove;
  ctx.save();
  ctx.translate(0, -pose.hop);
  leanUpperBody(ctx, pose);
  for (const side of ["left", "right"] as const) paintFigure(ctx, [ellipse(pose.hands[side].x, pose.hands[side].y, 0.07, 0.065)], glove);
  ctx.restore();
}

/** Short curved strokes beside each glove, the way a cartoon shows arms going round and round. */
function wobbleMarks(ctx: CanvasRenderingContext2D, look: Look, pose: RescuerPose) {
  for (const side of ["left", "right"] as const) {
    const hand = pose.hands[side];
    const sign = side === "left" ? -1 : 1;
    for (const [k, r] of [0.17, 0.25].entries()) {
      const start = pose.time * 11 + (sign < 0 ? 0 : Math.PI) + k * 0.4;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = start - (i / 5) * 1.1 * sign;
        return { x: hand.x + Math.cos(a) * r, y: hand.y + Math.sin(a) * r };
      });
      inkLine(ctx, pts, 0.018, alpha(look.ink, 0.55 - k * 0.2));
    }
  }
}

/** Where the rope leaves the gloves, in the friend's units, carried through the lean, the crouch and any hop. */
export function gripOf(pose: RescuerPose): Pt {
  const grip = { x: (pose.hands.left.x + pose.hands.right.x) / 2, y: Math.max(pose.hands.left.y, pose.hands.right.y) - HIP_Y };
  const c = Math.cos(pose.lean);
  const s = Math.sin(pose.lean);
  return { x: grip.x * c - grip.y * s, y: HIP_Y + pose.crouch * 0.2 + grip.x * s + grip.y * c - pose.hop };
}

function drawArms(ctx: CanvasRenderingContext2D, pose: RescuerPose, p: ReturnType<typeof paints>) {
  for (const side of ["left", "right"] as const) {
    const sign = side === "left" ? -1 : 1;
    paintFigure(ctx, [arm(SHOULDER[side], pose.hands[side], sign)], p.coat);
    paintFigure(ctx, [ellipse(pose.hands[side].x, pose.hands[side].y, 0.07, 0.065)], p.glove);
  }
}

function toggles(ctx: CanvasRenderingContext2D, look: Look) {
  for (const y of [-1.18, -1.02, -0.86]) {
    ctx.fillStyle = look.friend.toggle;
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.roundRect(-0.065, y - 0.018, 0.13, 0.036, 0.018);
    ctx.fill();
    ctx.stroke();
  }
  inkLine(ctx, [{ x: 0, y: -1.3 }, { x: 0.005, y: -0.6 }], 0.012, alpha(look.ink, 0.45));
  // Two deep pockets.
  for (const x of [-0.2, 0.13]) inkLine(ctx, [{ x, y: -0.78 }, { x: x + 0.08, y: -0.775 }], 0.014, alpha(look.ink, 0.6));
}

/** The hood of the duffle coat, folded down on the back. */
function hood(ctx: CanvasRenderingContext2D, look: Look, paint: FigurePaint) {
  const shape = blobOf([
    { x: -0.2, y: -1.36 },
    { x: 0.2, y: -1.36 },
    { x: 0.17, y: -1.12 },
    { x: 0, y: -1.02 },
    { x: -0.17, y: -1.12 },
  ]);
  paintFigure(ctx, [shape], { ...paint, shadeDepth: 0.03 });
  inkLine(ctx, [{ x: -0.12, y: -1.16 }, { x: 0, y: -1.09 }, { x: 0.12, y: -1.16 }], 0.012, alpha(look.ink, 0.5));
}

function hairParts(): Part[] {
  const cap = blobOf([
    { x: -0.28, y: -1.62 },
    { x: -0.26, y: -1.8 },
    { x: -0.12, y: -1.92 },
    { x: 0.12, y: -1.92 },
    { x: 0.26, y: -1.8 },
    { x: 0.28, y: -1.62 },
    { x: 0.16, y: -1.76 },
    { x: -0.16, y: -1.76 },
  ]);
  const puffs = [ellipse(-0.24, -1.97, 0.15, 0.14), ellipse(0.24, -1.97, 0.15, 0.14)];
  return [cap, ...puffs, ...furTufts(puffs, { seed: 5, spacing: 0.07, length: 0.04, width: 0.06, where: (e) => e.n.y < 0.4 })];
}

function head(ctx: CanvasRenderingContext2D, look: Look, pose: RescuerPose, p: ReturnType<typeof paints>) {
  const ears = [ellipse(-HEAD.rx * 0.98, HEAD.y + 0.03, 0.06, 0.08), ellipse(HEAD.rx * 0.98, HEAD.y + 0.03, 0.06, 0.08)];
  paintFigure(ctx, [ellipse(HEAD.x, HEAD.y, HEAD.rx, HEAD.ry), ...ears], p.skin);
  paintFigure(ctx, hairParts(), p.hair);
  // The headband crosses just behind the hairline.
  paintFigure(ctx, [limb([{ x: -0.26, y: -1.76 }, { x: 0, y: -1.84 }, { x: 0.26, y: -1.76 }], () => 0.06, 12)], p.band);
  face(ctx, look, pose);
}

function backOfHead(ctx: CanvasRenderingContext2D, p: ReturnType<typeof paints>) {
  const ears = [ellipse(-HEAD.rx * 0.98, HEAD.y + 0.03, 0.06, 0.08), ellipse(HEAD.rx * 0.98, HEAD.y + 0.03, 0.06, 0.08)];
  paintFigure(ctx, [ellipse(HEAD.x, HEAD.y + 0.02, HEAD.rx * 0.96, HEAD.ry * 0.9), ...ears], p.skin);
  paintFigure(ctx, [ellipse(HEAD.x, HEAD.y - 0.03, HEAD.rx * 1.02, HEAD.ry * 0.95), ...hairParts()], p.hair);
  paintFigure(ctx, [limb([{ x: -0.27, y: -1.74 }, { x: 0, y: -1.7 }, { x: 0.27, y: -1.74 }], () => 0.06, 12)], p.band);
}

/** Brow heights for each feeling: negative raises an end. */
const BROWS: Record<FriendFace, { inner: number; outer: number }> = {
  nervous: { inner: -0.05, outer: 0.02 },
  peek: { inner: -0.035, outer: 0.01 },
  whoa: { inner: -0.06, outer: -0.03 },
  strain: { inner: 0.035, outer: -0.02 },
  joy: { inner: -0.02, outer: 0 },
};

function face(ctx: CanvasRenderingContext2D, look: Look, pose: RescuerPose) {
  const ink = look.ink;
  const eyeY = -1.6;
  const eyes = [-0.1, 0.1];
  ctx.fillStyle = alpha(look.friend.cheek, 0.5);
  for (const ex of eyes) {
    ctx.beginPath();
    ctx.ellipse(ex * 1.6, -1.5, 0.055, 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [i, ex] of eyes.entries()) {
    const side = i === 0 ? -1 : 1;
    if (pose.face === "joy" || pose.face === "strain") {
      // Squeezed shut: happy arches, or tight lines with the effort.
      const arch = pose.face === "joy" ? -0.035 : 0.012;
      inkLine(ctx, [{ x: ex - 0.045, y: eyeY + 0.01 }, { x: ex, y: eyeY + arch }, { x: ex + 0.045, y: eyeY + 0.01 }], 0.026, ink);
    } else {
      const wide = pose.face === "whoa";
      ctx.fillStyle = "#fffdf7";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.018;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, wide ? 0.06 : 0.048, wide ? 0.072 : 0.058, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + pose.look.x * 0.022, eyeY + pose.look.y * 0.026, wide ? 0.019 : 0.026, 0, Math.PI * 2);
      ctx.fill();
    }
    const brow = BROWS[pose.face];
    const inner = brow.inner;
    const outer = brow.outer;
    inkLine(ctx, [{ x: ex - side * 0.05, y: eyeY - 0.1 + inner }, { x: ex + side * 0.05, y: eyeY - 0.1 + outer }], 0.026, ink);
  }
  inkLine(ctx, [{ x: -0.015, y: -1.53 }, { x: 0.0, y: -1.52 }, { x: 0.02, y: -1.53 }], 0.016, alpha(ink, 0.7));
  mouth(ctx, look, pose.face);
}

function mouth(ctx: CanvasRenderingContext2D, look: Look, face: FriendFace) {
  const ink = look.ink;
  const y = -1.45;
  const inside = look.night ? "#3a1620" : "#6e2a2a";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.02;
  switch (face) {
    case "nervous":
      // A wobbly, unsure line.
      inkLine(ctx, [{ x: -0.06, y }, { x: -0.02, y: y - 0.012 }, { x: 0.02, y: y + 0.008 }, { x: 0.06, y: y - 0.006 }], 0.02, ink);
      break;
    case "peek":
      // Biting the lower lip.
      inkLine(ctx, [{ x: -0.05, y: y - 0.005 }, { x: 0.05, y: y - 0.005 }], 0.02, ink);
      ctx.fillStyle = "#fffdf7";
      ctx.fillRect(-0.025, y - 0.004, 0.05, 0.016);
      break;
    case "whoa":
      ctx.fillStyle = inside;
      ctx.beginPath();
      ctx.ellipse(0, y + 0.01, 0.038, 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "strain":
      // Gritted teeth.
      ctx.fillStyle = "#fffdf7";
      ctx.beginPath();
      ctx.roundRect(-0.065, y - 0.02, 0.13, 0.04, 0.015);
      ctx.fill();
      ctx.stroke();
      inkLine(ctx, [{ x: -0.06, y }, { x: 0.06, y }], 0.01, ink);
      break;
    case "joy":
      ctx.fillStyle = inside;
      ctx.beginPath();
      ctx.moveTo(-0.08, y - 0.02);
      ctx.quadraticCurveTo(0, y - 0.005, 0.08, y - 0.02);
      ctx.quadraticCurveTo(0, y + 0.09, -0.08, y - 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
  }
}

/** By night a small lantern hangs at the friend's hip. Its light on the pit is painted by the style. */
function lantern(ctx: CanvasRenderingContext2D, look: Look, time: number) {
  const sway = Math.sin(time * 2.4) * 0.1;
  ctx.save();
  ctx.translate(-0.3, -0.74);
  ctx.rotate(sway);
  const flicker = 0.9 + Math.sin(time * 15) * 0.05 + Math.sin(time * 6.1) * 0.05;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const halo = ctx.createRadialGradient(0, 0.17, 0, 0, 0.17, 0.8);
  halo.addColorStop(0, alpha("#ffb54a", 0.6 * flicker));
  halo.addColorStop(0.35, alpha("#ff9a3a", 0.18 * flicker));
  halo.addColorStop(1, alpha("#ff9a3a", 0));
  ctx.fillStyle = halo;
  ctx.fillRect(-0.85, -0.65, 1.7, 1.7);
  ctx.restore();
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = 0.022;
  ctx.beginPath();
  ctx.arc(0, 0, 0.06, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.roundRect(-0.08, 0.04, 0.16, 0.22, 0.03);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff6d0";
  ctx.beginPath();
  ctx.ellipse(0, 0.16, 0.026, 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b4636";
  ctx.fillRect(-0.095, 0.02, 0.19, 0.035);
  ctx.fillRect(-0.095, 0.25, 0.19, 0.035);
  ctx.restore();
}
