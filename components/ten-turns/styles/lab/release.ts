/*
 * The Sci-Fi Lab's last page: the chamber's wall, seen from the floor. The
 * light over the great door turns from red to green, the door hisses open
 * in a cloud of vapour that rolls across the floor, the kid walks out
 * through it and turns in the doorway to cheer, and behind the window the
 * watchers clap. In front of us the specimen sulks, markings glowing.
 */

import type { ReleaseMoment } from "../style";
import { paperFinish, softEllipse } from "../storybook/fx";
import { drawKid, type KidPose, STANDING } from "../storybook/kid";
import type { Look } from "../storybook/look";
import { alpha, noise2, paperTile, type Pt } from "../storybook/paint";
import { drawRabbit, RESTING } from "../storybook/rabbit";
import type { ReleasePainter } from "../storybook/theme";
import { SCIENTIST, SPECIMEN } from "./dress";
import { type Chamber, chamberFor, labLook } from "./look";

const TAU = Math.PI * 2;

type Layout = { w: number; h: number; floorY: number; door: { x: number; top: number; half: number }; window: { x0: number; x1: number; y0: number; y1: number } };

const layoutFor = (w: number, h: number): Layout => ({
  w,
  h,
  floorY: h * 0.8,
  door: { x: w * 0.6, top: h * 0.3, half: w * 0.11 },
  window: { x0: w * 0.06, x1: w * 0.4, y0: h * 0.12, y1: h * 0.36 },
});

const GREEN = "#3ce08a";
const RED = "#ff4a3a";

export class LabRelease implements ReleasePainter {
  private look: Look = labLook(false);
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
    this.look = labLook(night);
    if (this.still) this.rebuild();
  }

  private rebuild() {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(this.dpr, this.dpr);
    const l = layoutFor(this.width, this.height);
    const c = chamberFor(this.look);
    wall(ctx, this.look, c, l);
    floor(ctx, c, l);
    this.still = canvas;
    this.paper = this.ctx.createPattern(paperTile(256, 5), "repeat");
  }

  draw(m: ReleaseMoment) {
    const ctx = this.ctx;
    if (!this.still) return;
    const look = this.look;
    const c = chamberFor(look);
    const l = layoutFor(this.width, this.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.drawImage(this.still, 0, 0, this.width, this.height);
    watchers(ctx, look, c, l, m);
    door(ctx, look, c, l, m);
    scientist(ctx, look, l, m);
    vapour(ctx, look, l, m);
    specimen(ctx, look, l, m);
    greenLight(ctx, l, m);
    if (this.paper) paperFinish(ctx, look, this.paper, this.width, this.height);
  }
}

/* ---------- Painted once ---------- */

function wall(ctx: CanvasRenderingContext2D, look: Look, c: Chamber, l: Layout) {
  ctx.fillStyle = c.panel;
  ctx.fillRect(0, 0, l.w, l.floorY);
  // Curved panels: each a little lighter in its middle, with dark seams.
  const panels = 9;
  for (let i = 0; i < panels; i++) {
    const x0 = (i / panels) * l.w;
    const x1 = ((i + 1) / panels) * l.w;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, alpha(c.panelShade, 0.6));
    g.addColorStop(0.5, alpha(c.panelLit, 0.6));
    g.addColorStop(1, alpha(c.panelShade, 0.6));
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, x1 - x0, l.floorY);
    ctx.fillStyle = c.seam;
    ctx.fillRect(x1 - 1.5, 0, 3, l.floorY);
  }
  // The ceiling's light panels along the top.
  ctx.fillStyle = look.night ? "#1a1c22" : "#dfe6eb";
  ctx.fillRect(0, 0, l.w, l.h * 0.06);
  for (let i = 0; i < 6; i++) {
    const x = l.w * (0.05 + i * 0.16);
    ctx.fillStyle = look.night ? "#3a2024" : "#ffffff";
    ctx.fillRect(x, l.h * 0.015, l.w * 0.1, l.h * 0.025);
  }
  // Strips of light along the wall.
  for (const y of [l.h * 0.44, l.floorY - l.h * 0.06]) {
    ctx.save();
    ctx.shadowColor = c.stripGlow;
    ctx.shadowBlur = l.h * 0.02;
    ctx.fillStyle = c.strip;
    ctx.fillRect(0, y, l.w, l.h * 0.008);
    ctx.restore();
  }
  // The observation window, dark glass in a steel frame.
  const win = l.window;
  ctx.fillStyle = c.glass;
  ctx.fillRect(win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0);
  const wash = ctx.createLinearGradient(0, win.y0, 0, win.y1);
  wash.addColorStop(0, alpha(look.night ? "#3a1a1e" : "#6a8aa0", 0.9));
  wash.addColorStop(1, alpha(c.glass, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0);
  // The big chamber number by the door.
  ctx.fillStyle = alpha(c.accent, look.night ? 0.55 : 0.7);
  ctx.font = `800 ${Math.round(l.h * 0.11)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("07", l.door.x + l.door.half + l.w * 0.12, l.h * 0.66);
}

function floor(ctx: CanvasRenderingContext2D, c: Chamber, l: Layout) {
  const g = ctx.createLinearGradient(0, l.floorY, 0, l.h);
  g.addColorStop(0, c.floor.dark);
  g.addColorStop(1, c.floor.light);
  ctx.fillStyle = g;
  ctx.fillRect(0, l.floorY, l.w, l.h - l.floorY);
  ctx.strokeStyle = alpha(c.floor.line, 0.6);
  ctx.lineWidth = 1.5;
  for (let k = 1; k < 6; k++) {
    const y = l.floorY + (l.h - l.floorY) * (k / 6) ** 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(l.w, y);
    ctx.stroke();
  }
  // Tile joints run to a vanishing point behind the door.
  for (let k = -12; k <= 12; k++) {
    ctx.beginPath();
    ctx.moveTo(l.door.x + k * l.w * 0.04, l.floorY);
    ctx.lineTo(l.door.x + k * l.w * 0.16, l.h);
    ctx.stroke();
  }
  // The hazard stripe across the foot of the wall.
  for (let x = -l.h * 0.03; x < l.w; x += l.h * 0.03) {
    ctx.fillStyle = c.hazard[Math.round(x / (l.h * 0.03)) & 1];
    ctx.beginPath();
    ctx.moveTo(x, l.floorY - l.h * 0.02);
    ctx.lineTo(x + l.h * 0.03, l.floorY - l.h * 0.02);
    ctx.lineTo(x + l.h * 0.045, l.floorY);
    ctx.lineTo(x + l.h * 0.015, l.floorY);
    ctx.fill();
  }
}

/* ---------- Every frame ---------- */

function watchers(ctx: CanvasRenderingContext2D, look: Look, c: Chamber, l: Layout, m: ReleaseMoment) {
  const win = l.window;
  ctx.save();
  ctx.beginPath();
  ctx.rect(win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0);
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    const x = win.x0 + (win.x1 - win.x0) * ((i + 0.5) / 6);
    const s = l.h * 0.11;
    const clap = m.cheer > 0 ? Math.abs(Math.sin(m.time * 9 + i * 1.3)) : 0;
    const y = win.y1 + s * 0.05 - (m.cheer > 0 ? Math.abs(Math.sin(m.time * 4 + i)) * s * 0.06 : 0);
    ctx.fillStyle = c.watchers;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.38, y);
    ctx.quadraticCurveTo(x - s * 0.38, y - s * 0.5, x, y - s * 0.54);
    ctx.quadraticCurveTo(x + s * 0.38, y - s * 0.5, x + s * 0.38, y);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.78, s * 0.17, s * 0.2, 0, 0, TAU);
    ctx.fill();
    // The white collar of a lab coat.
    ctx.strokeStyle = alpha(look.night ? "#8a6a6e" : "#e8f0f6", 0.85);
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.13, y - s * 0.54);
    ctx.lineTo(x, y - s * 0.3);
    ctx.lineTo(x + s * 0.13, y - s * 0.54);
    ctx.stroke();
    if (m.cheer > 0) {
      // Hands up, clapping over their heads.
      ctx.strokeStyle = c.watchers;
      ctx.lineWidth = s * 0.09;
      ctx.lineCap = "round";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + side * s * 0.24, y - s * 0.46);
        ctx.lineTo(x + side * s * (0.1 + clap * 0.12), y - s * 1.15);
        ctx.stroke();
      }
    }
  }
  // Glints across the glass, over the watchers.
  ctx.strokeStyle = alpha(c.glassGlint, look.night ? 0.25 : 0.45);
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = l.h * (i % 2 ? 0.006 : 0.016);
    ctx.beginPath();
    ctx.moveTo(win.x0 + (win.x1 - win.x0) * (0.2 + i * 0.3), win.y0);
    ctx.lineTo(win.x0 + (win.x1 - win.x0) * (0.1 + i * 0.3), win.y1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = look.night ? "#5a5e6a" : "#7a8894";
  ctx.lineWidth = l.h * 0.012;
  ctx.strokeRect(win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0);
}

/** The door: two heavy leaves that slide apart, a frame, and the light over it, red until the end turns it green. */
function door(ctx: CanvasRenderingContext2D, look: Look, c: Chamber, l: Layout, m: ReleaseMoment) {
  const d = l.door;
  const open = m.ladder;
  const bottom = l.floorY;
  // The bright corridor beyond, running away from us: its floor, its walls and its ceiling lights.
  const beyond = ctx.createLinearGradient(0, d.top, 0, bottom);
  beyond.addColorStop(0, look.night ? "#2a6a4a" : "#e8fff2");
  beyond.addColorStop(1, look.night ? "#1a3a2a" : "#b8f0d0");
  ctx.fillStyle = beyond;
  ctx.fillRect(d.x - d.half, d.top, d.half * 2, bottom - d.top);
  const vanish = { x: d.x, y: d.top + (bottom - d.top) * 0.45 };
  const far = { half: d.half * 0.3, top: vanish.y - (bottom - d.top) * 0.18, bottom: vanish.y + (bottom - d.top) * 0.16 };
  ctx.strokeStyle = alpha(look.night ? "#7affb0" : "#5aa880", 0.6);
  ctx.lineWidth = 2;
  for (const [x0, y0, x1, y1] of [
    [d.x - d.half, bottom, d.x - far.half, far.bottom],
    [d.x + d.half, bottom, d.x + far.half, far.bottom],
    [d.x - d.half, d.top, d.x - far.half, far.top],
    [d.x + d.half, d.top, d.x + far.half, far.top],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.strokeRect(d.x - far.half, far.top, far.half * 2, far.bottom - far.top);
  ctx.fillStyle = alpha("#ffffff", look.night ? 0.5 : 0.9);
  for (let k = 0; k < 4; k++) {
    const t = k / 4;
    const y = d.top + (far.top - d.top) * t;
    const half = d.half + (far.half - d.half) * t;
    ctx.fillRect(d.x - half * 0.3, y + l.h * 0.01, half * 0.6, l.h * 0.008 * (1 - t * 0.6));
  }
  // The leaves.
  for (const side of [-1, 1]) {
    const inner = d.x + side * d.half * open;
    const outer = d.x + side * d.half * (1 + open * 0.95);
    const x0 = Math.min(inner, outer);
    const x1 = Math.max(inner, outer);
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, look.night ? "#4a4e5a" : "#c8d2da");
    g.addColorStop(1, look.night ? "#2e3240" : "#a8b4be");
    ctx.save();
    ctx.beginPath();
    ctx.rect(d.x - d.half, d.top, d.half * 2, bottom - d.top);
    ctx.clip();
    ctx.fillStyle = g;
    ctx.fillRect(x0, d.top, x1 - x0, bottom - d.top);
    // Hazard chevrons on the leading edge.
    ctx.fillStyle = c.hazard[0];
    for (let y = d.top; y < bottom; y += l.h * 0.05) {
      ctx.beginPath();
      ctx.moveTo(inner, y);
      ctx.lineTo(inner - side * d.half * 0.18, y + l.h * 0.025);
      ctx.lineTo(inner, y + l.h * 0.05);
      ctx.fill();
    }
    ctx.restore();
  }
  // The frame.
  ctx.strokeStyle = look.night ? "#6a6e7a" : "#8a96a2";
  ctx.lineWidth = l.h * 0.022;
  ctx.lineJoin = "round";
  ctx.strokeRect(d.x - d.half, d.top, d.half * 2, bottom - d.top);
  ctx.strokeStyle = alpha(look.ink, 0.7);
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x - d.half - l.h * 0.011, d.top - l.h * 0.011, d.half * 2 + l.h * 0.022, bottom - d.top + l.h * 0.011);
  // The light over the door.
  const lamp: Pt = { x: d.x, y: d.top - l.h * 0.05 };
  const color = mixHex(RED, GREEN, Math.min(1, m.rise * 1.4));
  softEllipse(ctx, lamp, l.h * 0.12, l.h * 0.06, 0, color, 0.5, 1);
  ctx.fillStyle = look.night ? "#2a2c32" : "#5a6470";
  ctx.fillRect(lamp.x - l.w * 0.05, lamp.y - l.h * 0.018, l.w * 0.1, l.h * 0.036);
  ctx.fillStyle = color;
  ctx.fillRect(lamp.x - l.w * 0.045, lamp.y - l.h * 0.012, l.w * 0.09, l.h * 0.024);
}

/** Two hex colours blended, as hex, so the result can take an opacity. */
function mixHex(a: string, b: string, t: number) {
  const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [parse(a), parse(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** The kid walking out through the door, then turning in the doorway to cheer, clipboard waving. */
function scientist(ctx: CanvasRenderingContext2D, look: Look, l: Layout, m: ReleaseMoment) {
  const scale = l.h * 0.14;
  const standing = m.cheer > 0;
  const startY = l.h * 0.97;
  const y = standing ? l.floorY + l.h * 0.01 : startY - (startY - l.floorY - l.h * 0.01) * m.climb;
  const size = scale * (standing ? 0.78 : 1 - m.climb * 0.22);
  const x = l.door.x + (standing ? 0 : -l.w * 0.05 * (1 - m.climb));
  const step = Math.sin(m.time * 9);
  const pose: KidPose = standing
    ? { ...STANDING, time: m.time, face: "joy", hat: m.hat, hands: { left: { x: -0.58, y: -1.62 + Math.sin(m.time * 6) * 0.06 }, right: { x: 0.64, y: -1.66 - Math.sin(m.time * 6) * 0.06 } }, wind: { x: 0.4, y: 0.1 }, dress: SCIENTIST }
    : { ...STANDING, time: m.time, back: true, legs: "run", stride: step, hat: m.hat, hands: { left: { x: -0.36, y: -0.5 + step * 0.1 }, right: { x: 0.36, y: -0.5 - step * 0.1 } }, wind: { x: 0.3, y: 0.2 }, dress: SCIENTIST };
  softEllipse(ctx, { x, y: y + size * 0.02 }, size * 0.45, size * 0.1, 0, look.shadow, 0.35, 0.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  drawKid(ctx, look, pose);
  ctx.restore();
}

/** Vapour pouring out of the door as it opens and rolling across the floor. */
function vapour(ctx: CanvasRenderingContext2D, look: Look, l: Layout, m: ReleaseMoment) {
  const amount = m.ladder;
  if (amount <= 0) return;
  const d = l.door;
  const color = look.night ? "#b8c8c0" : "#cfe4ee";
  for (let i = 0; i < 34; i++) {
    const age = (m.time * 0.18 + noise2(i, 1, 3)) % 1;
    const side = noise2(i, 2, 5) < 0.5 ? -1 : 1;
    const x = d.x + side * (d.half * 0.5 + age * l.w * (0.25 + noise2(i, 3, 7) * 0.2));
    const y = l.floorY - l.h * 0.01 + age * l.h * 0.08 - Math.sin(age * Math.PI) * l.h * 0.05;
    const r = l.h * (0.04 + age * 0.09);
    softEllipse(ctx, { x, y }, r * 1.4, r * 0.8, 0, color, 0.55 * amount * Math.sin(Math.PI * age), 0.85);
  }
}

function specimen(ctx: CanvasRenderingContext2D, look: Look, l: Layout, m: ReleaseMoment) {
  const scale = l.h * 0.19;
  const foot = { x: l.w * 0.2, y: l.h * 0.985 };
  softEllipse(ctx, { x: foot.x + scale * 0.1, y: foot.y - scale * 0.02 }, scale * 0.85, scale * 0.12, 0, look.shadow, look.night ? 0.6 : 0.3, 0.5);
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.scale(-scale, scale);
  drawRabbit(ctx, look, { ...RESTING, time: m.time, sulk: 1, menace: look.night ? 0.65 : 0.2, look: { x: -0.8, y: -0.4 }, wearsHat: !m.hat, dress: SPECIMEN });
  ctx.restore();
}

/** Once the door is open, a green glow spreads from it over the room. */
function greenLight(ctx: CanvasRenderingContext2D, l: Layout, m: ReleaseMoment) {
  const k = Math.max(0, m.rise - 0.3);
  if (k <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  const g = ctx.createRadialGradient(l.door.x, l.floorY - l.h * 0.2, 0, l.door.x, l.floorY - l.h * 0.2, l.w * 0.7);
  g.addColorStop(0, alpha(GREEN, 0.55 * k));
  g.addColorStop(1, alpha(GREEN, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, l.w, l.h);
  ctx.restore();
}
