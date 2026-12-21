import { css, mix, shade } from "@/components/over-short/scene/color";
import { clamp } from "@/components/over-short/scene/noise";
import { dab, type Ctx } from "@/components/over-short/scene/paint";
import type { Palette } from "./palette";

/*
 * The things a camp is made of: bell tents, the company flag, the cook
 * fire with its pot and smoke, a windsock, a stack of ammunition boxes.
 * `unit` is their scale in pixels, three quarters of a man's figure scale.
 */

export type Side = 0 | 1;

/** An A-frame tent seen from the side: its gable towards us, the ridge running back, a flap open, guy ropes pegged out. */
export function drawTent(ctx: Ctx, x: number, groundY: number, unit: number, palette: Palette, away: number, variant: number) {
  const w = unit * (5.6 - variant * 0.6);
  const h = unit * (3.4 - variant * 0.3);
  const back = unit * 1.4;
  const cloth = palette.canvas;
  const shadowSide = mix(cloth, palette.shadow, 0.45);
  ctx.save();
  // The far side of the roof, seen behind the gable.
  ctx.fillStyle = css(shadowSide);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, groundY);
  ctx.lineTo(x + away * back - w / 2 * 0.1, groundY - h - back * 0.5);
  ctx.lineTo(x + away * back + w / 2, groundY - back * 0.5);
  ctx.lineTo(x + w / 2, groundY);
  ctx.fill();
  // The gable, its two roof slopes lit and shaded.
  ctx.fillStyle = css(cloth);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, groundY);
  ctx.lineTo(x, groundY - h);
  ctx.lineTo(x + w / 2, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shadowSide, 0.55);
  ctx.beginPath();
  ctx.moveTo(x, groundY - h);
  ctx.lineTo(x + (palette.lightFrom < 0 ? 1 : -1) * w / 2, groundY);
  ctx.lineTo(x, groundY);
  ctx.closePath();
  ctx.fill();
  // The door flap, pinned back to show the dark inside.
  ctx.fillStyle = css(mix(palette.shadow, [20, 16, 14], 0.5), 0.9);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.12, groundY);
  ctx.lineTo(x, groundY - h * 0.62);
  ctx.lineTo(x + w * 0.16, groundY);
  ctx.fill();
  // Seams, the pole's tip and the guy ropes.
  ctx.strokeStyle = css(shade(cloth, 0.7), 0.8);
  ctx.lineWidth = unit * 0.08;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, groundY);
  ctx.lineTo(x, groundY - h);
  ctx.lineTo(x + w / 2, groundY);
  ctx.moveTo(x, groundY - h);
  ctx.lineTo(x, groundY - h - unit * 0.6);
  ctx.stroke();
  ctx.strokeStyle = css(mix(cloth, palette.shadow, 0.2), 0.6);
  ctx.lineWidth = unit * 0.05;
  ctx.beginPath();
  ctx.moveTo(x, groundY - h - unit * 0.4);
  ctx.lineTo(x - w * 0.85, groundY);
  ctx.moveTo(x, groundY - h - unit * 0.4);
  ctx.lineTo(x + w * 0.85, groundY);
  ctx.stroke();
  ctx.restore();
}

/** The cook fire: a ring of stones, logs, flames that flicker and a pot on its tripod, its smoke leaning with the wind. */
export function drawFire(ctx: Ctx, x: number, y: number, unit: number, palette: Palette, time: number, wind: number, reduced: boolean) {
  const flicker = reduced ? 0.8 : 0.75 + 0.25 * Math.sin(time * 13) * Math.sin(time * 7.3 + 1);
  dab(ctx, x, y - unit * 0.5, unit * (palette.night ? 9 : 3), [255, 170, 80], (palette.night ? 0.35 : 0.12) * flicker);
  ctx.fillStyle = css(mix([110, 104, 96], palette.shadow, palette.night * 0.6));
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(x + i * unit * 0.45, y - unit * 0.12, unit * 0.28, unit * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = css(palette.wood);
  ctx.lineWidth = unit * 0.18;
  ctx.beginPath();
  ctx.moveTo(x - unit * 0.7, y - unit * 0.15);
  ctx.lineTo(x + unit * 0.6, y - unit * 0.45);
  ctx.moveTo(x + unit * 0.7, y - unit * 0.15);
  ctx.lineTo(x - unit * 0.5, y - unit * 0.5);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const fx = x + (i - 1.5) * unit * 0.25;
    const tall = unit * (0.9 + 0.5 * Math.abs(Math.sin(time * (8 + i * 2.7) + i))) * (reduced ? 0.9 : 1);
    dab(ctx, fx, y - unit * 0.4 - tall * 0.4, unit * 0.35, [255, 150 + i * 20, 60], 0.85 * flicker, 1.8);
  }
  // Tripod and pot.
  ctx.strokeStyle = css(shade(palette.metal, 0.6));
  ctx.lineWidth = unit * 0.07;
  ctx.beginPath();
  ctx.moveTo(x - unit * 0.9, y);
  ctx.lineTo(x, y - unit * 2.1);
  ctx.lineTo(x + unit * 0.9, y);
  ctx.stroke();
  ctx.fillStyle = css([30, 28, 26]);
  ctx.beginPath();
  ctx.arc(x, y - unit * 1.2, unit * 0.38, 0, Math.PI);
  ctx.fill();
  // Smoke: a column of soft puffs that rises and bends downwind.
  const lean = clamp(wind / 40, -1.2, 1.2);
  for (let i = 0; i < 6; i++) {
    const age = ((time * 0.35 + i / 6) % 1) * (reduced ? 0.6 : 1);
    const rise = age * unit * 11;
    dab(ctx, x + lean * rise * 0.9 + Math.sin(age * 6 + i) * unit * 0.4, y - unit * 2 - rise, unit * (0.7 + age * 1.8), mix([150, 146, 140], palette.shadow, palette.night * 0.4), 0.28 * (1 - age));
  }
}

/** The company flag on its pole: streaming out downwind in a strong wind, hanging limp in a light one. */
export function drawFlag(ctx: Ctx, x: number, y: number, unit: number, palette: Palette, side: Side, wind: number, time: number, reduced: boolean) {
  const pole = unit * 8;
  ctx.strokeStyle = css(mix(palette.wood, palette.shadow, 0.2));
  ctx.lineWidth = unit * 0.16;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - pole);
  ctx.stroke();
  ctx.fillStyle = css([200, 170, 90]);
  ctx.beginPath();
  ctx.arc(x, y - pole, unit * 0.2, 0, Math.PI * 2);
  ctx.fill();
  const dir = wind < 0 ? -1 : 1;
  const strength = clamp(Math.abs(wind) / 35);
  const length = unit * 4.4;
  const height = unit * 2.6;
  // A limp flag hangs: its fly end droops towards the pole.
  const droop = (1 - strength) * 1.15;
  const { flag, mark } = palette.sides[side];
  const points: [number, number][] = [];
  const bottom: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const wave = reduced ? 0 : Math.sin(t * 7 - time * (4 + strength * 6)) * unit * 0.35 * t * (0.4 + strength);
    const ax = Math.cos(droop * t) * t * length;
    const ay = Math.sin(droop * t) * t * length;
    points.push([x + dir * ax, y - pole + ay + wave]);
    bottom.push([x + dir * (ax - Math.sin(droop * t) * height), y - pole + height * Math.cos(droop * t) + ay + wave]);
  }
  ctx.fillStyle = css(flag);
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const p of points) ctx.lineTo(p[0], p[1]);
  for (let i = bottom.length - 1; i >= 0; i--) ctx.lineTo(bottom[i][0], bottom[i][1]);
  ctx.closePath();
  ctx.fill();
  // The company's mark: a pale chevron on the left's blue, a gold disc on the right's red.
  const mid = (i: number) => [(points[i][0] + bottom[i][0]) / 2, (points[i][1] + bottom[i][1]) / 2];
  ctx.fillStyle = css(mark);
  if (side === 0) {
    ctx.beginPath();
    ctx.moveTo(points[1][0], points[1][1]);
    ctx.lineTo(mid(6)[0], mid(6)[1]);
    ctx.lineTo(bottom[1][0], bottom[1][1]);
    ctx.lineTo(bottom[3][0], bottom[3][1]);
    ctx.lineTo(mid(8)[0], mid(8)[1]);
    ctx.lineTo(points[3][0], points[3][1]);
    ctx.closePath();
    ctx.fill();
  } else {
    const [cx, cy] = mid(5);
    ctx.beginPath();
    ctx.arc(cx, cy, height * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(palette.shadow, 0.18);
  ctx.beginPath();
  ctx.moveTo(points[5][0], points[5][1]);
  for (let i = 5; i <= 10; i++) ctx.lineTo(points[i][0], points[i][1]);
  for (let i = 10; i >= 5; i--) ctx.lineTo(bottom[i][0], bottom[i][1]);
  ctx.closePath();
  ctx.fill();
}

/** A striped windsock on a short mast: it fills and points downwind as the wind rises, and droops when it's light. */
export function drawWindsock(ctx: Ctx, x: number, y: number, unit: number, palette: Palette, wind: number, time: number, reduced: boolean) {
  const mast = unit * 6;
  ctx.strokeStyle = css(mix(palette.metal, palette.shadow, 0.2));
  ctx.lineWidth = unit * 0.13;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - mast);
  ctx.stroke();
  const dir = wind < 0 ? -1 : 1;
  const strength = clamp(Math.abs(wind) / 30);
  const angle = (1 - strength) * 1.25 + (reduced ? 0 : Math.sin(time * 5) * 0.06 * strength);
  const length = unit * 3.4;
  const bands = 5;
  for (let b = 0; b < bands; b++) {
    const t0 = b / bands;
    const t1 = (b + 1) / bands;
    const r0 = unit * (0.62 - t0 * 0.32) * (0.6 + strength * 0.4);
    const r1 = unit * (0.62 - t1 * 0.32) * (0.6 + strength * 0.4);
    const p0 = { x: x + dir * Math.cos(angle) * t0 * length, y: y - mast + Math.sin(angle) * t0 * length };
    const p1 = { x: x + dir * Math.cos(angle) * t1 * length, y: y - mast + Math.sin(angle) * t1 * length };
    const nx = -Math.sin(angle) * dir;
    const ny = -Math.cos(angle);
    ctx.fillStyle = css(b % 2 ? mix([236, 232, 224], palette.shadow, palette.night * 0.5) : mix([214, 70, 40], palette.shadow, palette.night * 0.5));
    ctx.beginPath();
    ctx.moveTo(p0.x + nx * r0, p0.y + ny * r0 * -1);
    ctx.lineTo(p1.x + nx * r1, p1.y + ny * r1 * -1);
    ctx.lineTo(p1.x - nx * r1, p1.y - ny * r1 * -1);
    ctx.lineTo(p0.x - nx * r0, p0.y - ny * r0 * -1);
    ctx.closePath();
    ctx.fill();
  }
}


/** A stack of ammunition boxes with rope handles, the top one open with the shells' brass showing. */
export function drawCrates(ctx: Ctx, x: number, y: number, unit: number, palette: Palette) {
  const box = (bx: number, by: number, w: number, h: number) => {
    ctx.fillStyle = css(mix(palette.wood, [90, 80, 60], 0.3));
    ctx.fillRect(bx, by - h, w, h);
    ctx.strokeStyle = css(shade(palette.wood, 0.55));
    ctx.lineWidth = unit * 0.06;
    ctx.strokeRect(bx, by - h, w, h);
    ctx.beginPath();
    ctx.moveTo(bx, by - h * 0.5);
    ctx.lineTo(bx + w, by - h * 0.5);
    ctx.stroke();
  };
  box(x - unit * 1.4, y, unit * 1.3, unit * 0.7);
  box(x + unit * 0.05, y, unit * 1.3, unit * 0.7);
  box(x - unit * 0.7, y - unit * 0.7, unit * 1.3, unit * 0.62);
  ctx.fillStyle = css([196, 158, 76]);
  for (let i = 0; i < 4; i++) ctx.fillRect(x - unit * 0.6 + i * unit * 0.28, y - unit * 1.42, unit * 0.16, unit * 0.12);
  dab(ctx, x, y, unit * 2.2, palette.shadow, 0.2, 0.25);
}
