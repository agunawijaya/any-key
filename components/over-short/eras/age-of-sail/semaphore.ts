import { css, mix, shade, type Rgb } from "../../scene/color";
import { clamp, smoothstep } from "../../scene/noise";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import type { Teller, Telling } from "../types";
import { paletteFor, type Palette } from "./palette";

/*
 * The signaller on the church tower spelling the report with two flags,
 * one letter at a time, in flag semaphore: each letter is a pair of arm
 * positions on a clock face (6 is straight down, 3 is out to the viewer's
 * right). The letters spelled so far run along the foot of the picture,
 * so a player can read along.
 */

/** Each letter as two clock positions, as the viewer sees the signaller. */
const LETTERS: Record<string, [number, number]> = {
  A: [6, 7.5],
  B: [6, 9],
  C: [6, 10.5],
  D: [6, 12],
  E: [6, 1.5],
  F: [6, 3],
  G: [6, 4.5],
  H: [7.5, 9],
  I: [7.5, 10.5],
  J: [12, 3],
  K: [7.5, 12],
  L: [7.5, 1.5],
  M: [7.5, 3],
  N: [7.5, 4.5],
  O: [9, 10.5],
  P: [9, 12],
  Q: [9, 1.5],
  R: [9, 3],
  S: [9, 4.5],
  T: [10.5, 12],
  U: [10.5, 1.5],
  V: [12, 4.5],
  W: [1.5, 3],
  X: [1.5, 4.5],
  Y: [10.5, 3],
  Z: [3, 4.5],
};

/** Both flags down in front: the signaller at rest between words. */
const REST: [number, number] = [6.6, 5.4];

const LETTER_SECONDS = 0.7;
const MOVE_SECONDS = 0.22;

/** Which clock positions each shoulder takes: the viewer's left shoulder covers 6 to 12 through 9; an arm on the wrong side crosses low over the body. */
function arms([a, b]: [number, number]): { left: number; right: number } {
  const side = (h: number) => (h === 6 || h === 12 ? 0 : h > 6 && h < 12 ? -1 : 1);
  const [sa, sb] = [side(a), side(b)];
  if (sa === -1 && sb !== -1) return { left: a, right: b };
  if (sb === -1 && sa !== -1) return { left: b, right: a };
  if (sa === 1 && sb !== 1) return { left: b, right: a };
  if (sb === 1 && sa !== 1) return { left: a, right: b };
  if (sa === 0 && sb === 0) return { left: a, right: b };
  // Both on one side: the one nearer straight down crosses over.
  const nearDown = Math.abs(a - 6) < Math.abs(b - 6) ? a : b;
  const other = nearDown === a ? b : a;
  return sa === -1 ? { left: other, right: nearDown } : { left: nearDown, right: other };
}

/** A clock position as an angle for an arm on screen (0 points up, growing clockwise). */
const angleOf = (hour: number) => (hour / 12) * Math.PI * 2;

/** Turns between two clock positions the short way round. */
function turn(from: number, to: number, t: number) {
  let d = to - from;
  if (d > 6) d -= 12;
  if (d < -6) d += 12;
  return from + d * t;
}

function letterOf(code: string, index: number): [number, number] {
  return LETTERS[code[index]] ?? REST;
}

/** The arms' positions `seconds` into spelling `code`. */
function pose(code: string, seconds: number) {
  const index = Math.floor(seconds / LETTER_SECONDS);
  const into = seconds - index * LETTER_SECONDS;
  const target = index < code.length ? arms(letterOf(code, index)) : arms(REST);
  const before = index === 0 ? arms(REST) : arms(index - 1 < code.length ? letterOf(code, index - 1) : REST);
  const t = smoothstep(0, MOVE_SECONDS, into);
  return { left: turn(before.left, target.left, t), right: turn(before.right, target.right, t), shown: Math.min(code.length, index + (into > MOVE_SECONDS ? 1 : 0)) };
}

function draw(ctx: Ctx, width: number, height: number, telling: Telling, seconds: number, appearance: Appearance) {
  const pal = paletteFor(appearance);
  const night = appearance === "night";
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, css(pal.skyTop));
  g.addColorStop(1, css(mix(pal.skyMid, pal.skyLow, 0.5)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  backdrop(ctx, width, height, pal, night);

  const code = telling.code;
  const { left, right, shown } = pose(code, seconds);
  const cx = width * 0.5;
  const roof = height * 0.72;
  tower(ctx, cx, roof, width, height, night, pal.stone);
  if (night) dab(ctx, cx + height * 0.24, roof - height * 0.08, height * 0.5, pal.torch, 0.35);
  signaller(ctx, cx, roof, height * 0.5, left, right, night);
  if (night) torch(ctx, cx + height * 0.24, roof - height * 0.02, height * 0.05);

  // The letters read so far.
  ctx.save();
  ctx.font = `600 ${Math.round(height * 0.12)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const spelled = code.slice(0, shown).split("").join(" ");
  ctx.fillStyle = night ? "rgb(255 236 200 / 0.95)" : "rgb(30 28 24 / 0.9)";
  ctx.fillText(spelled, cx, height * 0.95);
  ctx.restore();
}

/** What lies behind the tower: a cloud or the moon, the sea to its horizon and a headland across the bay. */
function backdrop(ctx: Ctx, width: number, height: number, pal: Palette, night: boolean) {
  const horizon = height * 0.66;
  if (night) {
    dab(ctx, width * 0.82, height * 0.2, height * 0.5, [150, 170, 200], 0.3);
    ctx.fillStyle = "rgb(236 238 228)";
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.2, height * 0.055, 0, Math.PI * 2);
    ctx.fill();
  } else {
    dab(ctx, width * 0.2, height * 0.2, width * 0.3, [255, 255, 250], 0.5, 0.5);
    for (const [x, y, r] of [
      [0.74, 0.3, 0.16],
      [0.82, 0.26, 0.2],
      [0.9, 0.31, 0.15],
    ])
      dab(ctx, width * x, height * y, height * r, pal.cloudLight, 0.85, 0.7);
  }
  const sea = ctx.createLinearGradient(0, horizon, 0, height);
  sea.addColorStop(0, css(mix(pal.sea, pal.haze, 0.4)));
  sea.addColorStop(1, css(pal.sea));
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, width, height - horizon);
  ctx.fillStyle = css(mix(pal.far, pal.haze, 0.25));
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.quadraticCurveTo(width * 0.1, horizon - height * 0.09, width * 0.26, horizon - height * 0.03);
  ctx.lineTo(width * 0.3, horizon);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(pal.seaLight, night ? 0.35 : 0.5);
  ctx.lineWidth = 1;
  for (let k = 0; k < 9; k++) {
    const y = horizon + height * (0.02 + k * 0.028);
    const x = width * (0.04 + ((k * 0.37) % 0.9));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width * 0.05, y);
    ctx.stroke();
  }
}

/**
 * The top of a stone tower: ashlar in courses with the joints staggered, the
 * right face turned away from the light, battlements either side of the gap
 * the signaller stands in, a pennant on its staff at the corner.
 */
function tower(ctx: Ctx, cx: number, roof: number, width: number, height: number, night: boolean, stone: Rgb) {
  const w = width * 0.62;
  const left = cx - w / 2;
  const turn = cx + w * 0.18;
  const merlon = height * 0.07;
  ctx.fillStyle = css(stone);
  ctx.fillRect(left, roof, w, height - roof);
  ctx.fillStyle = css(shade(stone, 0.78));
  ctx.fillRect(turn, roof, w * 0.32, height - roof);
  for (let k = 0; k < 6; k++) {
    if (k === 2 || k === 3) continue;
    const mx = left + (k / 6) * w;
    ctx.fillStyle = css(k > 3 ? shade(stone, 0.78) : stone);
    ctx.fillRect(mx + w * 0.01, roof - merlon, w / 6 - w * 0.02, merlon);
    ctx.fillStyle = css(shade(stone, 0.6), 0.5);
    ctx.fillRect(mx + w * 0.01, roof - merlon * 0.12, w / 6 - w * 0.02, merlon * 0.12);
  }
  // The leads the signaller stands on show dark in the gap, and a string course runs under the battlements.
  ctx.fillStyle = css(shade(stone, 0.5));
  ctx.fillRect(left + (2 / 6) * w, roof - merlon * 0.18, (2 / 6) * w, merlon * 0.18);
  ctx.fillStyle = css(shade(stone, night ? 1.15 : 1.08));
  ctx.fillRect(left - w * 0.012, roof, w * 1.024, height * 0.014);
  ctx.strokeStyle = css(shade(stone, 0.62), 0.55);
  ctx.lineWidth = 1;
  const course = height * 0.055;
  for (let k = 1; roof + k * course < height; k++) {
    const y = roof + height * 0.014 + k * course;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + w, y);
    for (let j = 0; j < 9; j++) {
      const x = left + ((j + (k % 2) * 0.5) / 8) * w;
      if (x <= left || x >= left + w) continue;
      ctx.moveTo(x, y - course);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  pennant(ctx, left + w * 0.045, roof - merlon, height * 0.3, night);
}

/** A long pennant streaming from a staff on the tower's corner. */
function pennant(ctx: Ctx, x: number, y: number, h: number, night: boolean) {
  ctx.strokeStyle = night ? "rgb(70 60 50)" : "rgb(96 78 56)";
  ctx.lineWidth = Math.max(1, h * 0.03);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  ctx.fillStyle = night ? "rgb(120 44 40)" : "rgb(200 48 40)";
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x - h * 0.3, y - h * 1.02, x - h * 0.62, y - h * 0.86);
  ctx.quadraticCurveTo(x - h * 0.3, y - h * 0.9, x, y - h * 0.8);
  ctx.closePath();
  ctx.fill();
}

/**
 * The signaller from the front: shako, blue coat, white trousers, an arm
 * from each shoulder ending in a square flag, red and yellow corner to corner.
 */
function signaller(ctx: Ctx, cx: number, feet: number, h: number, left: number, right: number, night: boolean) {
  const coat: Rgb = night ? [34, 40, 66] : [40, 54, 98];
  const white: Rgb = night ? [120, 118, 112] : [236, 232, 220];
  const skin: Rgb = night ? [140, 104, 84] : [220, 176, 140];
  ctx.fillStyle = css(white);
  ctx.fillRect(cx - h * 0.1, feet - h * 0.46, h * 0.085, h * 0.46);
  ctx.fillRect(cx + h * 0.015, feet - h * 0.46, h * 0.085, h * 0.46);
  ctx.fillStyle = css(coat);
  ctx.beginPath();
  ctx.moveTo(cx - h * 0.14, feet - h * 0.84);
  ctx.lineTo(cx + h * 0.14, feet - h * 0.84);
  ctx.lineTo(cx + h * 0.12, feet - h * 0.44);
  ctx.lineTo(cx - h * 0.12, feet - h * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(white);
  ctx.lineWidth = h * 0.03;
  ctx.beginPath();
  ctx.moveTo(cx - h * 0.13, feet - h * 0.82);
  ctx.lineTo(cx + h * 0.12, feet - h * 0.5);
  ctx.moveTo(cx + h * 0.13, feet - h * 0.82);
  ctx.lineTo(cx - h * 0.12, feet - h * 0.5);
  ctx.stroke();
  ctx.fillStyle = css(skin);
  ctx.beginPath();
  ctx.arc(cx, feet - h * 0.92, h * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(shade(coat, 0.6));
  ctx.fillRect(cx - h * 0.075, feet - h * 1.12, h * 0.15, h * 0.15);
  ctx.fillRect(cx - h * 0.09, feet - h * 0.98, h * 0.18, h * 0.03);
  arm(ctx, cx - h * 0.14, feet - h * 0.8, h, left, coat, night, -1);
  arm(ctx, cx + h * 0.14, feet - h * 0.8, h, right, coat, night, 1);
}

/** One arm and its flag; `outward` is the side of the body the shoulder is on, and the flag flies on that side of its staff. */
function arm(ctx: Ctx, x: number, y: number, h: number, hour: number, coat: Rgb, night: boolean, outward: 1 | -1) {
  const a = angleOf(hour);
  const dir = { x: Math.sin(a), y: -Math.cos(a) };
  const reach = h * 0.4;
  const hand = { x: x + dir.x * reach, y: y + dir.y * reach };
  ctx.strokeStyle = css(coat);
  ctx.lineCap = "round";
  ctx.lineWidth = h * 0.07;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  // The staff carries on the line of the arm; the flag hangs off it, square.
  const staff = h * 0.34;
  const tip = { x: hand.x + dir.x * staff, y: hand.y + dir.y * staff };
  ctx.strokeStyle = night ? "rgb(90 76 60)" : "rgb(120 96 64)";
  ctx.lineWidth = h * 0.018;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  const side = h * 0.22;
  // The flag sits on the outer half of the staff, on the side away from the body (above it when the arm points straight out).
  const normal = { x: -dir.y, y: dir.x };
  const flip = Math.abs(normal.x) > 0.2 ? Math.sign(normal.x) * outward : normal.y < 0 ? 1 : -1;
  const n = { x: normal.x * flip, y: normal.y * flip };
  const p0 = { x: tip.x, y: tip.y };
  const p1 = { x: tip.x - dir.x * side, y: tip.y - dir.y * side };
  const p2 = { x: p1.x + n.x * side, y: p1.y + n.y * side };
  const p3 = { x: p0.x + n.x * side, y: p0.y + n.y * side };
  ctx.fillStyle = night ? "rgb(150 50 40)" : "rgb(206 44 36)";
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? "rgb(170 150 60)" : "rgb(246 206 60)";
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.fill();
}

function torch(ctx: Ctx, x: number, y: number, size: number) {
  ctx.fillStyle = "rgb(60 46 34)";
  ctx.fillRect(x - size * 0.08, y - size * 0.2, size * 0.16, size * 1.4);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  dab(ctx, x, y - size * 0.4, size * 1.6, [255, 150, 60], 0.6);
  dab(ctx, x, y - size * 0.4, size * 0.5, [255, 230, 170], 0.9);
  ctx.restore();
}

export const semaphoreTeller: Teller = {
  aspect: 16 / 9,
  duration: (telling) => clamp(telling.code.length * LETTER_SECONDS + 0.6, 1, 8),
  draw,
};
