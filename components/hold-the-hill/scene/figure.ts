import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "@/components/over-short/scene/color";
import type { Ctx } from "@/components/over-short/scene/paint";
import type { Pose } from "./camp";
import type { Palette } from "./palette";

/*
 * One man of a company, drawn like a painted tin soldier: forage cap with
 * its peak, a coat in his side's colour with a white cross-belt, trousers,
 * boots, a face that turns the way he faces. `f` is his scale in pixels: a
 * man standing is about two and a half of it tall. Every pose is built
 * from the same few parts, posed differently.
 */

export type Uniform = { coat: Rgb; trousers: Rgb; cap: Rgb };

export type ManOptions = {
  pose: Pose | "walk" | "fallen";
  /** 1 faces right, -1 faces left. */
  facing: number;
  seed: number;
  time: number;
  reduced: boolean;
  /** For a man falling: how far he has gone over, 0 to 1. */
  fall?: number;
};

const SKINS: Rgb[] = [
  [236, 196, 160],
  [214, 168, 128],
  [190, 140, 100],
  [160, 110, 76],
  [124, 84, 58],
  [96, 64, 44],
];

const BOOTS: Rgb = [34, 28, 26];
const BELT: Rgb = [236, 230, 214];
const BRASS: Rgb = [196, 158, 76];
const PACK: Rgb = [128, 104, 70];

type Parts = { ctx: Ctx; f: number; uniform: Uniform; palette: Palette; skin: Rgb; lit: number };

/** Draws a man standing (or sitting, crouching, lying) with his feet at (x, y). */
export function drawMan(ctx: Ctx, x: number, y: number, f: number, uniform: Uniform, palette: Palette, man: ManOptions) {
  const random = createRng(`man/${man.seed}`).float;
  const height = 0.94 + random() * 0.12;
  const skin = SKINS[Math.floor(random() * SKINS.length)];
  const parts: Parts = { ctx, f: f * height, uniform: { coat: shade(uniform.coat, 0.94 + random() * 0.12), trousers: uniform.trousers, cap: uniform.cap }, palette, skin, lit: palette.night ? 0 : 1 };
  const breathe = man.reduced ? 0 : Math.sin(man.time * 1.4 + man.seed * 40) * f * 0.012;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(man.facing < 0 ? -1 : 1, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (man.pose === "fallen") {
    // He goes over backwards from his feet, then lies where he stood.
    const t = man.fall ?? 1;
    ctx.save();
    ctx.translate(0, -t * 0.2 * f);
    ctx.rotate(-t * Math.PI * 0.5 * (random() < 0.5 ? 1 : 0.94));
    standing(parts, "stand", 0, 0);
    ctx.restore();
    if (t >= 1) drawCapOnGround(parts, random);
  } else if (man.pose === "walk") {
    walking(parts, man);
  } else if (man.pose === "sit") {
    sitting(parts, random);
  } else if (man.pose === "lay") {
    crouching(parts);
  } else {
    standing(parts, man.pose, breathe, random());
  }
  ctx.restore();
}

/* ---------- The poses ---------- */

function standing({ ctx, f, uniform, palette, skin, lit }: Parts, pose: Pose, breathe: number, lean: number) {
  const parts = { ctx, f, uniform, palette, skin, lit };
  legs(parts, [-0.09, 0], [0.09, 0], -1.12);
  const top = -2.08 + breathe / f;
  coat(parts, top, lean);
  if (pose === "load") {
    // A shell held across the chest, nose forward.
    arm(parts, [0, top + 0.12], [0.3, top + 0.42], [0.42, top + 0.3]);
    shell(parts, 0.05, top + 0.3, 0.62);
    arm(parts, [0.02, top + 0.12], [0.16, top + 0.5], [0.02, top + 0.38], true);
  } else if (pose === "ram") {
    // The rammer, held across the body and pointing at the breech.
    staff(parts, [-0.35, top + 0.9], [0.95, top - 0.1], palette.wood);
    arm(parts, [0, top + 0.12], [0.18, top + 0.45], [0.35, top + 0.4]);
    arm(parts, [0.02, top + 0.12], [-0.1, top + 0.55], [-0.05, top + 0.62], true);
  } else if (pose === "carry") {
    // A box of shells on the shoulder.
    arm(parts, [0, top + 0.12], [0.12, top - 0.1], [0.1, top - 0.18]);
    ctx.fillStyle = css(mix(palette.wood, [60, 50, 40], 0.2));
    ctx.fillRect(-0.2 * f, (top - 0.42) * f, 0.55 * f, 0.3 * f);
    ctx.strokeStyle = css(shade(palette.wood, 0.6));
    ctx.lineWidth = f * 0.03;
    ctx.strokeRect(-0.2 * f, (top - 0.42) * f, 0.55 * f, 0.3 * f);
  } else if (pose === "watch") {
    // A hand up to shade the eyes.
    arm(parts, [0, top + 0.12], [0.2, top - 0.05], [0.18, top - 0.28]);
    arm(parts, [0.02, top + 0.12], [0.02, top + 0.55], [0.05, top + 0.85], true);
  } else if (pose === "glasses") {
    // The officer with his field glasses.
    arm(parts, [0, top + 0.12], [0.22, top + 0.02], [0.2, top - 0.24]);
    arm(parts, [0.02, top + 0.12], [0.24, top + 0.08], [0.21, top - 0.2], true);
    ctx.fillStyle = css([30, 30, 32]);
    ctx.fillRect(0.12 * f, (top - 0.34) * f, 0.16 * f, 0.12 * f);
  } else if (pose === "cook") {
    // Bent over the pot with the ladle.
    arm(parts, [0, top + 0.12], [0.3, top + 0.45], [0.55, top + 0.6]);
    staff(parts, [0.5, top + 0.55], [0.75, top + 1.15], [90, 80, 70]);
    arm(parts, [0.02, top + 0.12], [0.02, top + 0.55], [0.08, top + 0.85], true);
  } else {
    arm(parts, [0, top + 0.12], [0.05 + lean * 0.06, top + 0.55], [0.06 + lean * 0.08, top + 0.9]);
  }
  head(parts, 0.02, top - 0.2);
}

function sitting(parts: Parts, random: () => number) {
  const { ctx, f, uniform } = parts;
  // Thighs forward along the ground, shins up to the knees, then the coat sitting on them.
  ctx.strokeStyle = css(uniform.trousers);
  ctx.lineWidth = f * 0.17;
  ctx.beginPath();
  ctx.moveTo(-0.08 * f, -0.12 * f);
  ctx.lineTo(0.42 * f, -0.42 * f);
  ctx.lineTo(0.62 * f, -0.06 * f);
  ctx.stroke();
  ctx.fillStyle = css(BOOTS);
  ctx.fillRect(0.55 * f, -0.12 * f, 0.22 * f, 0.12 * f);
  const top = -1.32;
  coat(parts, top, 0.1, -0.12);
  const hands = random() < 0.5;
  // Hands out to the fire, or round the knees.
  arm(parts, [0, top + 0.12], [0.22, top + 0.5], hands ? [0.5, top + 0.62] : [0.4, top + 0.82]);
  head(parts, 0.04, top - 0.2);
}

function crouching(parts: Parts) {
  const { ctx, f, uniform } = parts;
  // One knee down behind the shield, the eye at the sight.
  ctx.strokeStyle = css(uniform.trousers);
  ctx.lineWidth = f * 0.17;
  ctx.beginPath();
  ctx.moveTo(0, -0.7 * f);
  ctx.lineTo(-0.35 * f, -0.08 * f);
  ctx.lineTo(-0.62 * f, -0.06 * f);
  ctx.moveTo(0.02 * f, -0.7 * f);
  ctx.lineTo(0.32 * f, -0.48 * f);
  ctx.lineTo(0.34 * f, -0.02 * f);
  ctx.stroke();
  ctx.fillStyle = css(BOOTS);
  ctx.fillRect(-0.72 * f, -0.12 * f, 0.18 * f, 0.12 * f);
  ctx.fillRect(0.26 * f, -0.12 * f, 0.2 * f, 0.12 * f);
  ctx.save();
  ctx.translate(0.02 * f, -0.72 * f);
  ctx.rotate(0.35);
  coat(parts, -0.95, 0, 0);
  arm(parts, [0, -0.83], [0.3, -0.55], [0.5, -0.7]);
  head(parts, 0.08, -1.12);
  ctx.restore();
}

function walking(parts: Parts, man: ManOptions) {
  const { ctx, f } = parts;
  const step = man.reduced ? 0.4 : Math.sin(man.time * 7 + man.seed * 20);
  const bob = man.reduced ? 0 : Math.abs(Math.cos(man.time * 7 + man.seed * 20)) * 0.04;
  ctx.translate(0, -bob * f);
  legs(parts, [-0.08 - step * 0.22, 0], [0.08 + step * 0.22, 0], -1.12);
  const top = -2.04;
  // The pack on his back with a blanket rolled on top: the plainest sign that a man is leaving.
  ctx.fillStyle = css(PACK);
  ctx.beginPath();
  ctx.roundRect(-0.62 * f, (top + 0.08) * f, 0.42 * f, 0.72 * f, 0.08 * f);
  ctx.fill();
  ctx.fillStyle = css(mix(PACK, [70, 60, 50], 0.5));
  ctx.fillRect(-0.62 * f, (top + 0.42) * f, 0.42 * f, 0.06 * f);
  ctx.fillStyle = css([150, 60, 50]);
  ctx.beginPath();
  ctx.ellipse(-0.42 * f, (top + 0.02) * f, 0.27 * f, 0.11 * f, 0, 0, Math.PI * 2);
  ctx.fill();
  coat(parts, top, 0.15);
  // One hand on the strap, the other swinging.
  arm(parts, [0, top + 0.12], [0.06, top + 0.32], [-0.08, top + 0.18]);
  arm(parts, [0.02, top + 0.12], [0.12 - step * 0.2, top + 0.55], [0.14 - step * 0.3, top + 0.85], true);
  // Head down: he isn't looking back.
  head(parts, 0.06, top - 0.16, 0.25);
}

/* ---------- The parts ---------- */

function legs({ ctx, f, uniform }: Parts, left: [number, number], right: [number, number], hip: number) {
  ctx.strokeStyle = css(uniform.trousers);
  ctx.lineWidth = f * 0.17;
  ctx.beginPath();
  ctx.moveTo(-0.07 * f, hip * f);
  ctx.lineTo(left[0] * f, (left[1] - 0.2) * f);
  ctx.moveTo(0.07 * f, hip * f);
  ctx.lineTo(right[0] * f, (right[1] - 0.2) * f);
  ctx.stroke();
  ctx.fillStyle = css(BOOTS);
  for (const [bx, by] of [left, right]) {
    ctx.beginPath();
    ctx.roundRect((bx - 0.09) * f, (by - 0.26) * f, 0.26 * f, 0.26 * f, 0.05 * f);
    ctx.fill();
  }
}

/** The coat from the collar down to its skirt, lit on the light's side, with the cross-belt and the buttons. */
function coat({ ctx, f, uniform, palette }: Parts, top: number, lean: number, skirt = 0) {
  const bottom = top + 1.05 + skirt;
  ctx.fillStyle = css(uniform.coat);
  ctx.beginPath();
  ctx.moveTo(-0.22 * f, top * f);
  ctx.lineTo(0.22 * f, top * f);
  ctx.lineTo((0.27 + lean * 0.05) * f, bottom * f);
  ctx.lineTo(-0.27 * f, bottom * f);
  ctx.closePath();
  ctx.fill();
  // Shade on the back, the front catching the light.
  ctx.fillStyle = css(shade(uniform.coat, 0.72), 0.75);
  ctx.beginPath();
  ctx.moveTo(-0.22 * f, top * f);
  ctx.lineTo(-0.06 * f, top * f);
  ctx.lineTo(-0.1 * f, bottom * f);
  ctx.lineTo(-0.27 * f, bottom * f);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(mix(BELT, palette.shadow, palette.night * 0.5));
  ctx.lineWidth = f * 0.06;
  ctx.beginPath();
  ctx.moveTo(-0.18 * f, (top + 0.04) * f);
  ctx.lineTo(0.22 * f, (top + 0.72) * f);
  ctx.moveTo(-0.26 * f, (top + 0.7) * f);
  ctx.lineTo(0.26 * f, (top + 0.7) * f);
  ctx.stroke();
  ctx.fillStyle = css(BRASS);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0.16 * f, (top + 0.2 + i * 0.18) * f, f * 0.025, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** An arm from the shoulder through the elbow to the hand; the far arm is drawn darker. */
function arm({ ctx, f, uniform, skin }: Parts, shoulder: [number, number], elbow: [number, number], hand: [number, number], far = false) {
  ctx.strokeStyle = css(shade(uniform.coat, far ? 0.68 : 0.88));
  ctx.lineWidth = f * 0.13;
  ctx.beginPath();
  ctx.moveTo(shoulder[0] * f, shoulder[1] * f);
  ctx.lineTo(elbow[0] * f, elbow[1] * f);
  ctx.lineTo(hand[0] * f, hand[1] * f);
  ctx.stroke();
  ctx.fillStyle = css(skin);
  ctx.beginPath();
  ctx.arc(hand[0] * f, hand[1] * f, f * 0.06, 0, Math.PI * 2);
  ctx.fill();
}

/** Head, ear, nose and the forage cap with its peak, facing forward (to the right before the mirror). */
function head({ ctx, f, uniform, skin, lit, palette }: Parts, x: number, y: number, bow = 0) {
  ctx.save();
  ctx.translate(x * f, y * f);
  ctx.rotate(bow);
  ctx.fillStyle = css(skin);
  ctx.beginPath();
  ctx.ellipse(0, 0, f * 0.15, f * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(f * 0.13, -f * 0.02);
  ctx.lineTo(f * 0.21, f * 0.03);
  ctx.lineTo(f * 0.13, f * 0.06);
  ctx.fill();
  ctx.fillStyle = css(shade(skin, 0.8));
  ctx.beginPath();
  ctx.arc(-f * 0.03, f * 0.01, f * 0.04, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = css([255, 230, 190], 0.35);
    ctx.beginPath();
    ctx.arc(f * 0.06, -f * 0.04, f * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  // The cap: crown, darker band, peak forward.
  ctx.fillStyle = css(uniform.cap);
  ctx.beginPath();
  ctx.moveTo(-f * 0.17, -f * 0.08);
  ctx.lineTo(-f * 0.13, -f * 0.3);
  ctx.lineTo(f * 0.15, -f * 0.27);
  ctx.lineTo(f * 0.17, -f * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(uniform.cap, 0.6));
  ctx.fillRect(-f * 0.17, -f * 0.12, f * 0.34, f * 0.05);
  ctx.fillStyle = css([24, 22, 22]);
  ctx.beginPath();
  ctx.moveTo(f * 0.12, -f * 0.09);
  ctx.lineTo(f * 0.3, -f * 0.06);
  ctx.lineTo(f * 0.13, -f * 0.04);
  ctx.closePath();
  ctx.fill();
  if (palette.night) {
    // The moon catches the edge of his cap, so the company shows against the dark hill.
    ctx.strokeStyle = css(palette.lit, 0.6);
    ctx.lineWidth = Math.max(0.6, f * 0.035);
    ctx.beginPath();
    ctx.moveTo(-f * 0.13, -f * 0.3);
    ctx.lineTo(f * 0.15, -f * 0.27);
    ctx.stroke();
  }
  ctx.restore();
}

/** A shell: brass case and a dark nose. */
function shell({ ctx, f }: Parts, x: number, y: number, length: number) {
  ctx.fillStyle = css(BRASS);
  ctx.fillRect(x * f, (y - 0.07) * f, length * 0.62 * f, 0.14 * f);
  ctx.fillStyle = css([70, 74, 62]);
  ctx.beginPath();
  ctx.moveTo((x + length * 0.62) * f, (y - 0.07) * f);
  ctx.lineTo((x + length) * f, y * f);
  ctx.lineTo((x + length * 0.62) * f, (y + 0.07) * f);
  ctx.closePath();
  ctx.fill();
}

function staff({ ctx, f }: Parts, from: [number, number], to: [number, number], color: Rgb) {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = f * 0.05;
  ctx.beginPath();
  ctx.moveTo(from[0] * f, from[1] * f);
  ctx.lineTo(to[0] * f, to[1] * f);
  ctx.stroke();
}

function drawCapOnGround({ ctx, f, uniform }: Parts, random: () => number) {
  ctx.fillStyle = css(uniform.cap);
  ctx.beginPath();
  ctx.ellipse(-(2.6 + random() * 0.4) * f, -0.08 * f, f * 0.15, f * 0.07, 0.3, 0, Math.PI * 2);
  ctx.fill();
}
