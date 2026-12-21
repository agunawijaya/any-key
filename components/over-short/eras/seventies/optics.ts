import { prefersReducedMotion } from "@/lib/kit/appearance";
import { hash1 } from "../../scene/noise";
import { context, makeCanvas, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";

/*
 * How the forward observer sees the fall of shot. By day through the
 * jeep's binocular rangefinder: one wide field with rounded ends and a mil
 * scale etched in the glass. By night through a thermal sight: the whole view turned to
 * heat, white-hot, on a small tube with scan lines, a bright reticle and
 * the sight's read-outs in its corners.
 *
 * The thermal picture is made here, over everything the view has drawn:
 * colour is taken out of it, the hot end is pushed up, and the tube's
 * lines and noise are laid on. Fire and bursts are bright already, so
 * they come out white.
 */

type Mask = { canvas: HTMLCanvasElement; key: string };
let dayMask: Mask | null = null;
let nightMask: Mask | null = null;
let scan: HTMLCanvasElement | null = null;

/** `time` is the scene's clock, so the tube's noise holds while the game is paused; with less motion it does not move at all. */
export function observerSight(ctx: Ctx, width: number, height: number, appearance: Appearance, time: number) {
  if (appearance === "night") thermalSight(ctx, width, height, prefersReducedMotion() ? 0 : time);
  else rangefinder(ctx, width, height);
}

const keyOf = (width: number, height: number) => `${Math.ceil(width)}x${Math.ceil(height)}`;

/** The field of view: a wide rounded window, soft at its edge, in whatever is drawn round it. */
function cutWindow(m: Ctx, width: number, height: number, inset: number, radius: number, feather: number) {
  m.globalCompositeOperation = "destination-out";
  m.filter = `blur(${feather}px)`;
  m.fillStyle = "#000";
  m.beginPath();
  m.roundRect(inset, inset * 0.8, width - inset * 2, height - inset * 1.6, radius);
  m.fill();
  m.filter = "none";
  m.globalCompositeOperation = "source-over";
}

/* ---------- Day: the rangefinder ---------- */

function rangefinder(ctx: Ctx, width: number, height: number) {
  const key = keyOf(width, height);
  if (!dayMask || dayMask.key !== key) {
    dayMask = { canvas: makeCanvas(width, height), key };
    const m = context(dayMask.canvas);
    m.fillStyle = "#070706";
    m.fillRect(0, 0, width, height);
    cutWindow(m, width, height, height * 0.07, height * 0.42, height * 0.02);
  }
  ctx.drawImage(dayMask.canvas, 0, 0, width, height);
  milScale(ctx, width / 2, height / 2, height, "rgb(18 16 12 / 0.7)");
}

/** The scale etched in the glass: tens of mils along the horizontal, range ticks down the vertical. */
function milScale(ctx: Ctx, cx: number, cy: number, height: number, ink: string) {
  const unit = height * 0.02;
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = Math.max(1, height * 0.0016);
  ctx.beginPath();
  ctx.moveTo(cx - unit * 15, cy);
  ctx.lineTo(cx - unit * 1.2, cy);
  ctx.moveTo(cx + unit * 1.2, cy);
  ctx.lineTo(cx + unit * 15, cy);
  ctx.moveTo(cx, cy + unit * 1.2);
  ctx.lineTo(cx, cy + unit * 7);
  ctx.moveTo(cx, cy - unit * 1.2);
  ctx.lineTo(cx, cy - unit * 2.4);
  for (let k = -15; k <= 15; k++) {
    if (Math.abs(k) < 2) continue;
    const tall = k % 5 === 0 ? unit * 0.9 : unit * 0.4;
    ctx.moveTo(cx + k * unit, cy - tall);
    ctx.lineTo(cx + k * unit, cy + tall);
  }
  for (let k = 2; k <= 7; k++) {
    ctx.moveTo(cx - unit * (k % 2 ? 0.4 : 0.8), cy + k * unit);
    ctx.lineTo(cx + unit * (k % 2 ? 0.4 : 0.8), cy + k * unit);
  }
  ctx.stroke();
  ctx.font = `500 ${Math.round(unit * 0.62)}px ui-monospace, monospace`;
  ctx.textAlign = "center";
  for (const k of [-10, -5, 5, 10]) ctx.fillText(String(Math.abs(k) * 10), cx + k * unit, cy - unit * 1.3);
  ctx.restore();
}

/* ---------- Night: the thermal sight ---------- */

function thermalSight(ctx: Ctx, width: number, height: number, time: number) {
  ctx.save();
  // Heat has no colour.
  ctx.globalCompositeOperation = "saturation";
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, width, height);
  // Push the warm end up, so what is hot burns out to white the way the tube does.
  ctx.globalCompositeOperation = "color-dodge";
  ctx.fillStyle = "rgb(56 56 56)";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";
  scanLines(ctx, width, height, time);
  ctx.restore();

  const key = keyOf(width, height);
  if (!nightMask || nightMask.key !== key) {
    nightMask = { canvas: makeCanvas(width, height), key };
    const m = context(nightMask.canvas);
    m.fillStyle = "#030403";
    m.fillRect(0, 0, width, height);
    cutWindow(m, width, height, height * 0.06, height * 0.09, height * 0.012);
    // The tube is dimmer towards its corners.
    const v = m.createRadialGradient(width / 2, height / 2, height * 0.35, width / 2, height / 2, width * 0.62);
    v.addColorStop(0, "rgb(0 0 0 / 0)");
    v.addColorStop(1, "rgb(0 0 0 / 0.55)");
    m.fillStyle = v;
    m.fillRect(0, 0, width, height);
    readOuts(m, width, height);
  }
  ctx.drawImage(nightMask.canvas, 0, 0, width, height);
  thermalReticle(ctx, width / 2, height / 2, height);
}

/** The tube's raster: fine dark lines, and a band of noise that rolls slowly down the picture. */
function scanLines(ctx: Ctx, width: number, height: number, now: number) {
  if (!scan) {
    scan = makeCanvas(4, 4);
    const s = context(scan);
    s.fillStyle = "rgb(0 0 0 / 0.22)";
    s.fillRect(0, 0, 4, 1);
  }
  const pattern = ctx.createPattern(scan, "repeat");
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, width, height);
  }
  const band = ((now * 0.11) % 1.3) * height - height * 0.15;
  const g = ctx.createLinearGradient(0, band, 0, band + height * 0.15);
  g.addColorStop(0, "rgb(255 255 255 / 0)");
  g.addColorStop(0.5, "rgb(255 255 255 / 0.045)");
  g.addColorStop(1, "rgb(255 255 255 / 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, band, width, height * 0.15);
  // Sparkle: a few pixels of detector noise, different every frame.
  const frame = Math.floor(now * 30);
  ctx.fillStyle = "rgb(255 255 255 / 0.5)";
  for (let k = 0; k < 70; k++) ctx.fillRect(hash1(k, frame) * width, hash1(k + 500, frame) * height, 1.5, 1.5);
}

/** An open cross with corner brackets and a mil scale, white with a dark edge so it shows on hot and cold alike. */
function thermalReticle(ctx: Ctx, cx: number, cy: number, height: number) {
  const unit = height * 0.02;
  const draw = () => {
    ctx.beginPath();
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      ctx.moveTo(cx + dx * unit * 1.5, cy + dy * unit * 1.5);
      ctx.lineTo(cx + dx * unit * (dy === 1 ? 8 : 5), cy + dy * unit * (dy === 1 ? 8 : 5));
    }
    for (let k = 2; k <= 7; k++) {
      ctx.moveTo(cx - unit * 0.6, cy + k * unit);
      ctx.lineTo(cx + unit * 0.6, cy + k * unit);
    }
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.moveTo(cx + sx * unit * 11, cy + sy * unit * 7.2);
        ctx.lineTo(cx + sx * unit * 11, cy + sy * unit * 8.6);
        ctx.lineTo(cx + sx * unit * 9.6, cy + sy * unit * 8.6);
      }
    }
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = "square";
  ctx.strokeStyle = "rgb(0 0 0 / 0.7)";
  ctx.lineWidth = Math.max(3, height * 0.005);
  draw();
  ctx.strokeStyle = "rgb(236 244 236 / 0.92)";
  ctx.lineWidth = Math.max(1.2, height * 0.002);
  draw();
  ctx.fillStyle = "rgb(236 244 236 / 0.92)";
  ctx.fillRect(cx - 1.2, cy - 1.2, 2.4, 2.4);
  ctx.restore();
}

/** The sight's own lettering in the corners of the tube: polarity, field of view, gain. */
function readOuts(m: Ctx, width: number, height: number) {
  const size = Math.max(9, Math.round(height * 0.026));
  const inset = height * 0.1;
  m.save();
  m.font = `600 ${size}px ui-monospace, monospace`;
  m.fillStyle = "rgb(226 238 226 / 0.85)";
  m.shadowColor = "rgb(0 0 0 / 0.9)";
  m.shadowBlur = 3;
  m.textBaseline = "top";
  m.fillText("WHT HOT", inset, inset * 0.9);
  m.fillText("NARROW  x8", inset, inset * 0.9 + size * 1.4);
  m.textAlign = "right";
  m.fillText("GAIN AUTO", width - inset, inset * 0.9);
  m.fillText("LEVEL  52", width - inset, inset * 0.9 + size * 1.4);
  m.textBaseline = "bottom";
  m.fillText("OBS POST 1", width - inset, height - inset * 1.55);
  // A battery gauge, part used.
  m.textAlign = "left";
  m.fillText("BATT", inset, height - inset * 1.55);
  const bx = inset + size * 3.2;
  const by = height - inset * 1.55 - size * 0.95;
  m.strokeStyle = m.fillStyle;
  m.lineWidth = 1.2;
  m.strokeRect(bx, by, size * 2.2, size * 0.8);
  m.fillRect(bx + 2, by + 2, size * 1.4, size * 0.8 - 4);
  m.restore();
}
