import { vec, type Camera } from "../../scene/camera";
import { inPlane, mixHex, type Ctx } from "../paint";
import { forEachCell, GLYPH_HEIGHT, textWidth } from "./blockLetters";
import { CORK } from "./layout";
import type { RoomMood } from "./room";

/*
 * The win: a banner the computer printed earlier, just in case, drops from
 * the beam and unrolls across the top of the cork board. Tractor-feed paper
 * with its sprocket holes and fold lines, dot-matrix letters, and the
 * winner's colour scribbled in with a marker.
 */

const TEXT = "WINNER!";
const WIDTH = 2.16;
const HEIGHT = 0.46;
const TOP = 3.36;
const Z = CORK.z - 0.12;
const STRIP = 0.035;
const CELL = (HEIGHT - STRIP * 2 - 0.06) / GLYPH_HEIGHT;
const UNROLL = 0.9;

/** How much of the banner has come down: a quick fall, then a couple of bounces on its pins. */
function unrolled(age: number) {
  const t = Math.min(1, age / UNROLL);
  if (t < 0.6) return (t / 0.6) ** 2;
  const bounce = Math.sin(((t - 0.6) / 0.4) * Math.PI * 2) * 0.06 * (1 - (t - 0.6) / 0.4);
  return 1 - Math.abs(bounce);
}

export function paintBanner(ctx: Ctx, camera: Camera, mood: RoomMood & { winAge: number | null; winnerColour: string | null }) {
  if (mood.winAge === null || !mood.winnerColour) return;
  const shown = mood.reducedMotion ? 1 : unrolled(mood.winAge);
  const sway = mood.reducedMotion ? 0 : Math.sin(mood.winAge * 2.1) * 0.012 * Math.exp(-mood.winAge * 0.5);
  const height = HEIGHT * shown;
  inPlane(ctx, camera, mood.dpr, vec(0, TOP, Z), () => {
    ctx.rotate(sway);
    // Its shadow on the cork behind.
    ctx.fillStyle = mood.dark ? "rgba(0,0,0,0.4)" : "rgba(40,20,5,0.25)";
    ctx.fillRect(-WIDTH / 2 + 0.03, 0.04, WIDTH, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-WIDTH / 2, 0, WIDTH, height);
    ctx.clip();
    paintPaper(ctx, mood.dark);
    paintLetters(ctx, mood.winnerColour!, mood.dark);
    ctx.restore();
    // The roll still to come, at the bottom edge while it falls.
    if (shown < 0.999) {
      const roll = ctx.createLinearGradient(0, height - 0.03, 0, height + 0.03);
      roll.addColorStop(0, mood.dark ? "#9a958a" : "#f4f1e8");
      roll.addColorStop(1, mood.dark ? "#4a463e" : "#b8b2a2");
      ctx.fillStyle = roll;
      ctx.fillRect(-WIDTH / 2, height - 0.03, WIDTH, 0.06);
    }
    // Two pins in the beam.
    for (const x of [-WIDTH / 2 + 0.05, WIDTH / 2 - 0.05]) {
      ctx.fillStyle = "#d8402c";
      ctx.beginPath();
      ctx.arc(x, 0.018, 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function paintPaper(ctx: Ctx, dark: boolean) {
  const paper = dark ? "#b8b4a6" : "#faf8ef";
  ctx.fillStyle = paper;
  ctx.fillRect(-WIDTH / 2, 0, WIDTH, HEIGHT);
  // Pale green bars, the sprocket strips and their holes, and a fold every eleven inches.
  ctx.fillStyle = dark ? "rgba(90,130,90,0.18)" : "rgba(150,210,160,0.28)";
  for (let y = STRIP + 0.02; y < HEIGHT - STRIP; y += 0.084) ctx.fillRect(-WIDTH / 2, y, WIDTH, 0.042);
  ctx.strokeStyle = dark ? "rgba(0,0,0,0.25)" : "rgba(80,80,80,0.25)";
  ctx.lineWidth = 0.002;
  ctx.setLineDash([0.008, 0.006]);
  for (const y of [STRIP, HEIGHT - STRIP]) {
    ctx.beginPath();
    ctx.moveTo(-WIDTH / 2, y);
    ctx.lineTo(WIDTH / 2, y);
    ctx.stroke();
  }
  for (let x = -WIDTH / 2 + 0.28; x < WIDTH / 2; x += 0.28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = dark ? "#3a2a1c" : "#c9b89a";
  for (let x = -WIDTH / 2 + 0.0125; x < WIDTH / 2; x += 0.025)
    for (const y of [STRIP / 2, HEIGHT - STRIP / 2]) {
      ctx.beginPath();
      ctx.arc(x, y, 0.0055, 0, Math.PI * 2);
      ctx.fill();
    }
}

function paintLetters(ctx: Ctx, colour: string, dark: boolean) {
  const left = -(textWidth(TEXT) * CELL) / 2;
  const top = STRIP + 0.03;
  // The marker first, filling each letter in loose strokes; then the printer's dots over it.
  ctx.fillStyle = dark ? mixHex(colour, "#000000", 0.25) : colour;
  ctx.globalAlpha = 0.85;
  forEachCell(TEXT, 0, 0, 1, (col, row) => ctx.fillRect(left + col * CELL - 0.004, top + row * CELL - 0.004, CELL + 0.008, CELL + 0.008));
  ctx.globalAlpha = 1;
  ctx.fillStyle = dark ? "#16141a" : "#1e1c24";
  ctx.beginPath();
  forEachCell(TEXT, 0, 0, 1, (col, row) => {
    for (const [dx, dy] of [
      [0.25, 0.25],
      [0.75, 0.25],
      [0.25, 0.75],
      [0.75, 0.75],
    ]) {
      const x = left + (col + dx) * CELL;
      const y = top + (row + dy) * CELL;
      ctx.moveTo(x + CELL * 0.2, y);
      ctx.arc(x, y, CELL * 0.2, 0, Math.PI * 2);
    }
  });
  ctx.fill();
}
