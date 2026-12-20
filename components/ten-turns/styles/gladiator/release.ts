/*
 * The Gladiator Arena's last page: we stand on the sand and look up at the
 * stands. A rope ladder has come down the podium wall; the challenger climbs
 * it and stands on the coping, shield raised, and the crowd erupts: arms up,
 * cloths waving, flowers and little banners raining down. In front of us the
 * champion rabbit sulks and flings its crested helmet away in disgust.
 */

import type { ReleaseMoment } from "../style";
import { paperFinish, softEllipse } from "../storybook/fx";
import { drawKid, type KidPose, STANDING } from "../storybook/kid";
import type { Look } from "../storybook/look";
import { alpha, mix, noise2, paperTile, scatter, type Pt } from "../storybook/paint";
import { drawRabbit, RESTING } from "../storybook/rabbit";
import type { ReleasePainter } from "../storybook/theme";
import { CHALLENGER, CHAMPION } from "./dress";
import { type ArenaStone, gladiatorLook, stoneFor } from "./look";

const TAU = Math.PI * 2;

type Layout = { w: number; h: number; wallTop: number; wallFoot: number; ladderX: number; sun: Pt & { r: number } };

const layoutFor = (w: number, h: number): Layout => ({ w, h, wallTop: h * 0.56, wallFoot: h * 0.8, ladderX: w * 0.56, sun: { x: w * 0.82, y: h * 0.1, r: h * 0.07 } });

export class GladiatorRelease implements ReleasePainter {
  private look: Look = gladiatorLook(false);
  private width = 1;
  private height = 1;
  private dpr = 1;
  private still: HTMLCanvasElement | null = null;
  private paper: CanvasPattern | null = null;

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.rebuild();
  }

  setNight(night: boolean) {
    if (this.look.night === night) return;
    this.look = gladiatorLook(night);
    if (this.still) this.rebuild();
  }

  /** The sky, the awning, the empty tiers, the wall and the sand never move, so they are painted once. */
  private rebuild() {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(this.dpr, this.dpr);
    const l = layoutFor(this.width, this.height);
    const stone = stoneFor(this.look);
    sky(ctx, this.look, stone, l);
    tiers(ctx, stone, l);
    wall(ctx, this.look, stone, l);
    sand(ctx, stone, l);
    this.still = canvas;
    this.paper = this.ctx.createPattern(paperTile(256, 5), "repeat");
  }

  draw(m: ReleaseMoment) {
    const ctx = this.ctx;
    if (!this.still) return;
    const look = this.look;
    const stone = stoneFor(look);
    const l = layoutFor(this.width, this.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.drawImage(this.still, 0, 0, this.width, this.height);
    crowd(ctx, look, stone, l, m);
    if (look.night) torches(ctx, stone, l, m.time);
    ladder(ctx, look, l, m);
    challenger(ctx, look, l, m);
    rainOfFlowers(ctx, look, stone, l, m);
    champion(ctx, look, l, m);
    if (this.paper) paperFinish(ctx, look, this.paper, this.width, this.height);
  }
}

/* ---------- Painted once ---------- */

function sky(ctx: CanvasRenderingContext2D, look: Look, stone: ArenaStone, l: Layout) {
  const g = ctx.createLinearGradient(0, 0, 0, l.h * 0.3);
  g.addColorStop(0, stone.sky.top);
  g.addColorStop(1, stone.sky.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, l.w, l.h);
  if (look.night) {
    const rand = scatter(17);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgb(255 250 230 / ${0.3 + rand() * 0.6})`;
      ctx.fillRect(rand() * l.w, rand() * l.h * 0.14, 1.5, 1.5);
    }
  }
  // The sun at noon, or the moon, over the awning.
  softEllipse(ctx, l.sun, l.sun.r * 3, l.sun.r * 3, 0, look.night ? "#b9c6f0" : "#fff2b0", look.night ? 0.25 : 0.6, 1);
  ctx.fillStyle = stone.sky.sun;
  ctx.beginPath();
  ctx.arc(l.sun.x, l.sun.y, l.sun.r, 0, TAU);
  ctx.fill();
  // The awning's edge across the top, scalloped, in stripes.
  const stripes = 22;
  for (let i = 0; i < stripes; i++) {
    const x0 = (i / stripes) * l.w;
    const x1 = ((i + 1) / stripes) * l.w;
    ctx.fillStyle = stone.awning[i % 2];
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x1, 0);
    ctx.lineTo(x1, l.h * 0.06);
    ctx.quadraticCurveTo((x0 + x1) / 2, l.h * 0.085, x0, l.h * 0.06);
    ctx.closePath();
    ctx.fill();
  }
}

/** The row's line across the picture: tiers seen from inside a round arena rise towards the sides. */
const tierY = (l: Layout, i: number, x: number) => l.h * (0.16 + i * 0.05) - l.h * 0.09 * ((x - l.w / 2) / l.w) ** 2 * 4;

function tiers(ctx: CanvasRenderingContext2D, stone: ArenaStone, l: Layout) {
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? stone.seat : mix(stone.seat, stone.stoneLit, 0.2);
    ctx.beginPath();
    ctx.moveTo(0, l.h);
    for (let x = 0; x <= l.w; x += 12) ctx.lineTo(x, tierY(l, i, x));
    ctx.lineTo(l.w, l.h);
    ctx.closePath();
    ctx.fill();
    // Each tier's riser, a shadowed step below the seat in front of it.
    ctx.fillStyle = stone.seatShade;
    ctx.beginPath();
    for (let x = 0; x <= l.w; x += 12) ctx.lineTo(x, tierY(l, i, x) + l.h * 0.035);
    for (let x = l.w; x >= 0; x -= 12) ctx.lineTo(x, tierY(l, i, x) + l.h * 0.05);
    ctx.closePath();
    ctx.fill();
  }
}

function wall(ctx: CanvasRenderingContext2D, look: Look, stone: ArenaStone, l: Layout) {
  ctx.fillStyle = stone.stone;
  ctx.fillRect(0, l.wallTop, l.w, l.wallFoot - l.wallTop);
  const courses = 5;
  const rows = (l.wallFoot - l.wallTop) / courses;
  ctx.strokeStyle = alpha(stone.mortar, 0.6);
  ctx.lineWidth = 2;
  for (let k = 0; k < courses; k++) {
    const y = l.wallTop + k * rows;
    ctx.fillStyle = alpha(k % 2 ? stone.stoneShade : stone.stoneLit, 0.18);
    ctx.fillRect(0, y, l.w, rows);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(l.w, y);
    for (let x = (k % 2) * rows * 1.2; x < l.w; x += rows * 2.4) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rows);
    }
    ctx.stroke();
  }
  // The coping along the top and its shadow on the stone.
  ctx.fillStyle = stone.coping;
  ctx.fillRect(0, l.wallTop - l.h * 0.025, l.w, l.h * 0.03);
  ctx.fillStyle = alpha(look.shadow, 0.3);
  ctx.fillRect(0, l.wallTop + l.h * 0.005, l.w, l.h * 0.012);
  ctx.strokeStyle = alpha(look.ink, 0.6);
  ctx.strokeRect(-2, l.wallTop - l.h * 0.025, l.w + 4, l.h * 0.03);
  // Banners down the wall either side of the ladder.
  for (const [i, x] of [0.12, 0.3, 0.78, 0.94].entries()) {
    const c = stone.banners[i % stone.banners.length];
    const bx = l.w * x;
    const bw = l.w * 0.045;
    const top = l.wallTop;
    const bottom = l.wallTop + (l.wallFoot - l.wallTop) * 0.7;
    ctx.fillStyle = c.cloth;
    ctx.beginPath();
    ctx.moveTo(bx - bw, top);
    ctx.lineTo(bx + bw, top);
    ctx.lineTo(bx + bw, bottom);
    ctx.lineTo(bx, bottom - bw * 0.7);
    ctx.lineTo(bx - bw, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = c.emblem;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, (top + bottom) / 2, bw * 0.5, Math.PI * 0.6, Math.PI * 2.4);
    ctx.stroke();
  }
}

function sand(ctx: CanvasRenderingContext2D, stone: ArenaStone, l: Layout) {
  const g = ctx.createLinearGradient(0, l.wallFoot, 0, l.h);
  g.addColorStop(0, stone.sand.dark);
  g.addColorStop(0.3, stone.sand.base);
  g.addColorStop(1, stone.sand.light);
  ctx.fillStyle = g;
  ctx.fillRect(0, l.wallFoot, l.w, l.h - l.wallFoot);
  ctx.strokeStyle = alpha(stone.sand.rake, 0.45);
  ctx.lineWidth = 2;
  for (let k = 1; k < 9; k++) {
    const y = l.wallFoot + (l.h - l.wallFoot) * (k / 9) ** 1.3;
    ctx.beginPath();
    for (let x = 0; x <= l.w; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.01 + k) * 3);
    ctx.stroke();
  }
}

/* ---------- Every frame ---------- */

/**
 * The crowd on each tier, drawn every frame because it moves: at first leaning
 * forward to watch, then on its feet, arms in the air, cloths waving.
 */
function crowd(ctx: CanvasRenderingContext2D, look: Look, stone: ArenaStone, l: Layout, m: ReleaseMoment) {
  const roar = m.cheer;
  for (let i = 0; i < 8; i++) {
    const rand = scatter(100 + i);
    const s = l.h * (0.03 + i * 0.004);
    for (let x = -s + (i % 2) * s * 0.6; x < l.w + s; x += s * (1.05 + rand() * 0.3)) {
      const seat = tierY(l, i, x) + l.h * 0.034;
      const phase = rand() * TAU;
      const jump = roar * Math.max(0, Math.sin(m.time * (5 + rand() * 3) + phase)) * s * 0.35;
      const y = seat - jump;
      const color = stone.crowd[Math.floor(rand() * stone.crowd.length)];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y - s * 0.3, s * 0.3, s * 0.34, 0, Math.PI, TAU);
      ctx.lineTo(x + s * 0.3, seat + s * 0.2);
      ctx.lineTo(x - s * 0.3, seat + s * 0.2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - s * 0.72, s * 0.17, 0, TAU);
      ctx.fill();
      // Arms: down while they watch, up and waving once the challenger is out.
      const armsUp = rand() < 0.25 + roar * 0.7;
      if (armsUp && roar > 0) {
        ctx.strokeStyle = color;
        ctx.lineWidth = s * 0.1;
        ctx.lineCap = "round";
        const wave = Math.sin(m.time * 7 + phase) * s * 0.12;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + side * s * 0.2, y - s * 0.5);
          ctx.lineTo(x + side * s * 0.36 + wave, y - s * 1.12);
          ctx.stroke();
        }
        // Now and then a cloth waved overhead.
        if (rand() < 0.18) {
          const c = stone.banners[Math.floor(rand() * stone.banners.length)];
          ctx.fillStyle = rand() < 0.5 ? c.cloth : "#f6efe0";
          ctx.beginPath();
          ctx.moveTo(x + s * 0.36 + wave, y - s * 1.12);
          ctx.quadraticCurveTo(x + s * 0.7 + wave, y - s * 1.3 + Math.sin(m.time * 9 + phase) * s * 0.1, x + s * 0.8 + wave, y - s * 1.05);
          ctx.lineTo(x + s * 0.4 + wave, y - s * 0.95);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (look.night && rand() < 0.4) {
        ctx.fillStyle = stone.eyes;
        for (const dx of [-0.06, 0.06]) ctx.fillRect(x + dx * s - 1, y - s * 0.74, 2, 2);
      } else if (!look.night) {
        ctx.fillStyle = alpha(stone.crowdLit, 0.5);
        ctx.beginPath();
        ctx.arc(x - s * 0.03, y - s * 0.76, s * 0.1, Math.PI * 1.05, Math.PI * 1.85);
        ctx.fill();
      }
    }
  }
}

function torches(ctx: CanvasRenderingContext2D, stone: ArenaStone, l: Layout, time: number) {
  for (const x of [0.06, 0.22, 0.4, 0.7, 0.88]) {
    const tx = l.w * x;
    const ty = l.wallTop - l.h * 0.07;
    const flicker = 0.85 + Math.sin(time * 13 + x * 20) * 0.08 + Math.sin(time * 7.1 + x * 9) * 0.07;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, l.h * 0.16);
    g.addColorStop(0, alpha(stone.torch.glow, 0.5 * flicker));
    g.addColorStop(1, alpha(stone.torch.glow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(tx - l.h * 0.16, ty - l.h * 0.16, l.h * 0.32, l.h * 0.32);
    ctx.restore();
    ctx.strokeStyle = "#1a1210";
    ctx.lineWidth = l.h * 0.008;
    ctx.beginPath();
    ctx.moveTo(tx, l.wallTop - l.h * 0.02);
    ctx.lineTo(tx, ty + l.h * 0.012);
    ctx.stroke();
    ctx.fillStyle = stone.torch.flame;
    const f = l.h * 0.028 * flicker;
    ctx.beginPath();
    ctx.moveTo(tx, ty - f * 1.4);
    ctx.quadraticCurveTo(tx + f * 0.6, ty, tx, ty + f * 0.4);
    ctx.quadraticCurveTo(tx - f * 0.6, ty, tx, ty - f * 1.4);
    ctx.fill();
  }
}

function ladder(ctx: CanvasRenderingContext2D, look: Look, l: Layout, m: ReleaseMoment) {
  const top = l.wallTop - l.h * 0.01;
  const bottom = top + (l.wallFoot + l.h * 0.02 - top) * m.ladder;
  const half = l.h * 0.032;
  const rope = look.night ? "#b49a6a" : "#d9b779";
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = l.h * 0.008;
    ctx.beginPath();
    ctx.moveTo(l.ladderX + side * half, top);
    ctx.lineTo(l.ladderX + side * half, bottom);
    ctx.stroke();
    ctx.strokeStyle = rope;
    ctx.lineWidth = l.h * 0.005;
    ctx.stroke();
  }
  ctx.fillStyle = look.night ? "#6d5338" : "#a8703e";
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = 2;
  for (let y = top + l.h * 0.03; y < bottom; y += l.h * 0.032) {
    ctx.beginPath();
    ctx.roundRect(l.ladderX - half - 3, y, half * 2 + 6, l.h * 0.01, 2);
    ctx.fill();
    ctx.stroke();
  }
}

function challenger(ctx: CanvasRenderingContext2D, look: Look, l: Layout, m: ReleaseMoment) {
  const scale = l.h * 0.12;
  const standing = m.cheer > 0;
  const top = l.wallTop - l.h * 0.022;
  const x = standing ? l.ladderX + l.w * 0.03 * m.cheer : l.ladderX;
  const y = standing ? top : l.wallFoot + l.h * 0.03 - (l.wallFoot + l.h * 0.03 - top) * m.climb + scale * 0.15;
  const stride = Math.sin(m.climb * Math.PI * 8);
  const bob = standing ? -Math.abs(Math.sin(m.time * 5)) * scale * 0.06 * m.cheer : 0;
  const pose: KidPose = standing
    ? {
        ...STANDING,
        time: m.time,
        face: "joy",
        hat: m.hat,
        // The shield arm punches the air; the other waves.
        hands: { left: { x: -0.5, y: -1.75 + Math.sin(m.time * 6) * 0.06 }, right: { x: 0.62, y: -1.6 - Math.sin(m.time * 6) * 0.06 } },
        wind: { x: 0.55, y: 0.1 },
        dress: CHALLENGER,
      }
    : { ...STANDING, time: m.time, back: true, legs: "climb", stride, hat: m.hat, hands: { left: { x: -0.32, y: -1.6 + stride * 0.16 }, right: { x: 0.32, y: -1.6 - stride * 0.16 } }, wind: { x: 0.6, y: 0.2 }, dress: CHALLENGER };
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  drawKid(ctx, look, pose);
  ctx.restore();
}

/** Flowers and little pennants thrown from the stands, falling and tumbling, more of them as the cheer grows. */
function rainOfFlowers(ctx: CanvasRenderingContext2D, look: Look, stone: ArenaStone, l: Layout, m: ReleaseMoment) {
  if (m.cheer <= 0) return;
  const count = Math.round(70 * m.cheer);
  for (let i = 0; i < count; i++) {
    const speed = l.h * (0.12 + noise2(i, 1, 5) * 0.12);
    const x = l.w * noise2(i, 2, 7) + Math.sin(m.time * 1.5 + i) * l.w * 0.02;
    const y = ((m.time * speed + noise2(i, 3, 9) * l.h * 1.2) % (l.h * 1.2)) - l.h * 0.1;
    const spin = m.time * (1 + noise2(i, 4, 11) * 3) + i;
    const size = l.h * (0.012 + noise2(i, 5, 13) * 0.01);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    if (i % 3 === 0) {
      // A pennant.
      const c = stone.banners[i % stone.banners.length];
      ctx.fillStyle = c.cloth;
      ctx.beginPath();
      ctx.moveTo(-size, -size * 0.6);
      ctx.lineTo(size * 1.4, 0);
      ctx.lineTo(-size, size * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c.trim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      // A flower: five round petals and a gold heart.
      const petal = [look.night ? "#d98a9a" : "#f05a6a", look.night ? "#e8dcc8" : "#fff6e8", look.night ? "#c8a0e0" : "#f2a8d8"][i % 3];
      ctx.fillStyle = petal;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.55, size * 0.45, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "#f2c23a";
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The champion, beaten: arms folded, back to the cheering, and its helmet flung through the air. */
function champion(ctx: CanvasRenderingContext2D, look: Look, l: Layout, m: ReleaseMoment) {
  const scale = l.h * 0.2;
  const foot = { x: l.w * 0.2, y: l.h * 0.985 };
  softEllipse(ctx, { x: foot.x + scale * 0.1, y: foot.y - scale * 0.02 }, scale * 0.85, scale * 0.12, 0, look.shadow, look.night ? 0.6 : 0.4, 0.5);
  // The throw: the helmet leaves the head as the crowd starts to cheer, and lands far off on the sand.
  const thrown = Math.max(0, Math.min(1, (m.cheer - 0.08) / 0.6));
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.scale(-scale, scale);
  drawRabbit(ctx, look, {
    ...RESTING,
    time: m.time,
    sulk: thrown > 0 ? 1 : 0.4,
    menace: look.night ? 0.6 : 0.15,
    look: { x: -0.8, y: -0.4 },
    wearsHat: !m.hat,
    dress: thrown > 0 ? { snatched: CHAMPION.snatched } : CHAMPION,
  });
  ctx.restore();
  if (thrown <= 0) return;
  const from = { x: foot.x - scale * 0.1, y: foot.y - scale * 1.25 };
  const to = { x: l.w * 0.4, y: l.h * 0.9 };
  const hx = from.x + (to.x - from.x) * thrown;
  const hy = from.y + (to.y - from.y) * thrown - Math.sin(Math.PI * thrown) * l.h * 0.22;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(thrown * 9);
  ctx.scale(scale * 0.7, scale * 0.7);
  ctx.translate(-0.08, 1.18);
  CHAMPION.head!(ctx, look, "sit", 0);
  ctx.restore();
  if (thrown >= 1) softEllipse(ctx, { x: to.x, y: to.y + scale * 0.12 }, scale * 0.3, scale * 0.06, 0, look.shadow, 0.35, 0.5);
}
