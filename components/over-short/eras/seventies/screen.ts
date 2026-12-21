import { clamp } from "../../scene/noise";
import type { Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import type { Teller, Telling } from "../types";

/*
 * The fire direction centre's computer taking the observer's report: a
 * green-phosphor tube in a steel case, printing the report one character
 * at a time behind a block cursor, each new line brighter than the ones
 * above it until the phosphor settles. By day the case is putty-grey under
 * tent light; by night only the tube and the panel's lamps show.
 */

const CHARS_PER_SECOND = 26;
const LINE_PAUSE = 0.28;
const LEAD_IN = 0.35;

/** Every line the screen prints, top to bottom: a fixed heading, then the report as the slip gives it. */
const linesOf = (telling: Telling) => ["FIRE DIRECTION  BTY A", ...telling.lines, telling.destroyed ? "END OF MISSION" : "READY"];

/** When each line starts printing, in seconds from the start. */
function schedule(lines: string[]) {
  const starts: number[] = [];
  let at = LEAD_IN;
  for (const line of lines) {
    starts.push(at);
    at += line.length / CHARS_PER_SECOND + LINE_PAUSE;
  }
  return { starts, end: at };
}

function draw(ctx: Ctx, width: number, height: number, telling: Telling, seconds: number, appearance: Appearance) {
  const night = appearance === "night";
  const unit = height / 100;
  casing(ctx, width, height, unit, night);

  // The tube: a dark green glass, brighter in the middle, behind a rounded bezel.
  const tube = { x: unit * 9, y: unit * 9, w: width - unit * 44, h: height - unit * 18 };
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(tube.x, tube.y, tube.w, tube.h, unit * 7);
  ctx.clip();
  const glass = ctx.createRadialGradient(tube.x + tube.w / 2, tube.y + tube.h / 2, unit * 4, tube.x + tube.w / 2, tube.y + tube.h / 2, tube.w * 0.7);
  glass.addColorStop(0, "rgb(10 36 20)");
  glass.addColorStop(1, "rgb(3 12 8)");
  ctx.fillStyle = glass;
  ctx.fillRect(tube.x, tube.y, tube.w, tube.h);

  const lines = linesOf(telling);
  const { starts } = schedule(lines);
  const size = Math.min((tube.h - unit * 14) / (lines.length * 1.34), tube.w / 15.5);
  ctx.font = `600 ${size.toFixed(1)}px ui-monospace, "Cascadia Mono", Menlo, monospace`;
  ctx.textBaseline = "top";
  const left = tube.x + unit * 8;
  let cursor = { x: left, y: tube.y + unit * 8 };
  for (const [i, line] of lines.entries()) {
    const since = seconds - starts[i];
    if (since < 0) break;
    const shown = Math.min(line.length, Math.floor(since * CHARS_PER_SECOND));
    const text = line.slice(0, shown);
    const y = tube.y + unit * 8 + i * size * 1.34;
    // Fresh phosphor glows; it settles to a steadier green within a second.
    const fresh = 1 - clamp((since - line.length / CHARS_PER_SECOND) / 0.9);
    const dim = i === 0 ? 0.62 : 1;
    ctx.shadowColor = `rgb(80 255 140 / ${0.55 + fresh * 0.4})`;
    ctx.shadowBlur = size * (0.35 + fresh * 0.5);
    ctx.fillStyle = `rgb(${150 + fresh * 90} 255 ${170 + fresh * 70} / ${dim})`;
    ctx.fillText(text, left, y);
    cursor = shown < line.length ? { x: left + ctx.measureText(text).width, y } : { x: left, y: y + size * 1.34 };
  }
  // The block cursor: solid while printing, blinking once the report is in.
  const printing = seconds < schedule(lines).end - LINE_PAUSE;
  if (printing || Math.floor(seconds * 2.4) % 2 === 0) {
    ctx.shadowColor = "rgb(80 255 140 / 0.9)";
    ctx.shadowBlur = size * 0.6;
    ctx.fillStyle = "rgb(190 255 200)";
    ctx.fillRect(cursor.x + size * 0.08, cursor.y, size * 0.56, size * 0.95);
  }
  ctx.shadowBlur = 0;
  // The raster's lines, and the room reflected faintly in the curve of the glass.
  ctx.fillStyle = "rgb(0 0 0 / 0.2)";
  for (let y = tube.y; y < tube.y + tube.h; y += 3) ctx.fillRect(tube.x, y, tube.w, 1);
  const shine = ctx.createLinearGradient(tube.x, tube.y, tube.x + tube.w * 0.6, tube.y + tube.h * 0.7);
  shine.addColorStop(0, `rgb(220 255 230 / ${night ? 0.05 : 0.13})`);
  shine.addColorStop(0.4, "rgb(220 255 230 / 0)");
  ctx.fillStyle = shine;
  ctx.fillRect(tube.x, tube.y, tube.w, tube.h);
  ctx.restore();

  // The bezel's inner edge.
  ctx.strokeStyle = night ? "rgb(4 6 5)" : "rgb(38 40 36)";
  ctx.lineWidth = unit * 1.6;
  ctx.beginPath();
  ctx.roundRect(tube.x, tube.y, tube.w, tube.h, unit * 7);
  ctx.stroke();
  if (night) {
    // The tube lights the panel beside it.
    const spill = ctx.createRadialGradient(tube.x + tube.w, height / 2, 0, tube.x + tube.w, height / 2, unit * 40);
    spill.addColorStop(0, "rgb(70 220 120 / 0.16)");
    spill.addColorStop(1, "rgb(70 220 120 / 0)");
    ctx.fillStyle = spill;
    ctx.fillRect(0, 0, width, height);
  }
  panel(ctx, width - unit * 31, unit * 9, unit * 24, height - unit * 18, unit, seconds, printing, night);
}

/** The steel case: putty paint by day, almost black by night, with its screws. */
function casing(ctx: Ctx, width: number, height: number, unit: number, night: boolean) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, night ? "rgb(26 30 28)" : "rgb(172 174 156)");
  g.addColorStop(1, night ? "rgb(12 14 13)" : "rgb(128 130 114)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = night ? "rgb(50 56 52)" : "rgb(92 94 84)";
  for (const [x, y] of [
    [4, 4],
    [4, 96],
  ] as const) {
    for (const sx of [x * unit, width - x * unit]) {
      ctx.beginPath();
      ctx.arc(sx, y * unit, unit * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The control panel beside the tube: a row of lamps, two knobs, a key switch, a stencilled plate. */
function panel(ctx: Ctx, x: number, y: number, w: number, h: number, unit: number, seconds: number, printing: boolean, night: boolean) {
  ctx.fillStyle = night ? "rgb(16 19 18)" : "rgb(110 112 98)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, unit * 2);
  ctx.fill();
  // Lamps: power steady, the receive lamp flickering while the report comes in, a spare unlit.
  const lamps: [string, boolean][] = [
    ["255 90 60", true],
    ["255 190 70", printing && Math.floor(seconds * 9) % 2 === 0],
    ["120 255 150", !printing],
  ];
  for (const [k, [color, lit]] of lamps.entries()) {
    const lx = x + w * (0.22 + k * 0.28);
    const ly = y + h * 0.16;
    ctx.fillStyle = lit ? `rgb(${color})` : night ? "rgb(34 38 36)" : "rgb(70 72 64)";
    if (lit) {
      ctx.shadowColor = `rgb(${color} / 0.9)`;
      ctx.shadowBlur = unit * 4;
    }
    ctx.beginPath();
    ctx.arc(lx, ly, unit * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  for (const [k, turn] of [0.7, 2.1].entries()) {
    const kx = x + w * (0.3 + k * 0.4);
    const ky = y + h * 0.46;
    ctx.fillStyle = night ? "rgb(8 9 9)" : "rgb(36 36 34)";
    ctx.beginPath();
    ctx.arc(kx, ky, unit * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = night ? "rgb(120 126 120)" : "rgb(226 226 214)";
    ctx.lineWidth = unit * 0.9;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + Math.cos(turn) * unit * 4.2, ky - Math.sin(turn) * unit * 4.2);
    ctx.stroke();
  }
  // The plate: yellow stencil on black, as on every box the army owned.
  ctx.fillStyle = night ? "rgb(8 9 9)" : "rgb(30 30 28)";
  ctx.fillRect(x + w * 0.12, y + h * 0.7, w * 0.76, h * 0.2);
  ctx.fillStyle = night ? "rgb(140 120 50)" : "rgb(232 200 80)";
  ctx.font = `700 ${(w * 0.15).toFixed(1)}px ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FDC-70", x + w / 2, y + h * 0.8);
  ctx.textAlign = "left";
}

export const greenScreenTeller: Teller = {
  aspect: 16 / 9,
  duration: (telling) => clamp(schedule(linesOf(telling)).end + 0.4, 1.5, 9),
  draw,
};
