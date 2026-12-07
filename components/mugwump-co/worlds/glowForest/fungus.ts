import { CAMP, type Warmth } from "@/lib/mugwump-co/creatures/muffle";
import type { Cell } from "@/lib/mugwump-co/grid";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { lineAcross, sideOf, warmthLine } from "../fieldGuide/thermometer";
import { clamp01, easeOut, markFor, mercury, WALK } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { flash, forestTag, glowLine, liftFloor, mapRect, shadeFloor, squareOf, type ForestStage } from "./shade";
import { cellCentre } from "./swarm";

/*
 * The forest's thermometer is a glowing fungus. Walk to a square (a trail
 * of faint lights follows from the last stop) and a toadstool pushes up out
 * of the moss there, glowing brighter and warmer than the last if it is
 * warmer, dimmer and cooler if colder. A glowing dashed line runs halfway
 * between the two stops; the muffle's side is lit and, in a hunt, the other
 * side sinks into shade. Camp is a small tent with a lamp.
 */

export const warmInk = (night: boolean) => (night ? "#ffb35c" : "#b8501c");
export const coldInk = (night: boolean) => (night ? "#7fd0ff" : "#2a6aa8");

const stopBefore = (scene: Scene, probe: ProbeMark): Cell => scene.probes[probe.number - 2]?.at ?? CAMP;

/** How warm the fungus glows after a number of readings, 0 to 1: a notch up for every "warmer", down for every "colder". */
function glowAfter(scene: Scene, upTo: number): number {
  let steps = 0;
  for (const probe of scene.probes.slice(0, upTo)) {
    const mark = markFor(probe, scene, "muffle");
    if (mark?.kind === "clue") steps += mark.value === "warmer" ? 1 : mark.value === "colder" ? -1 : 0;
  }
  return Math.max(0.08, Math.min(1, 0.45 + steps * 0.1));
}

/** Cool blue for a faint glow, through gold, to a hot amber for a strong one. */
function warmthColour(level: number): string {
  const stops = [
    [0, [90, 170, 255]],
    [0.5, [255, 214, 110]],
    [1, [255, 130, 60]],
  ] as const;
  const i = level < 0.5 ? 0 : 1;
  const [a, ca] = stops[i];
  const [b, cb] = stops[i + 1];
  const t = (level - a) / (b - a);
  const mix = ca.map((v, k) => Math.round(v + (cb[k] - v) * t));
  return `#${((mix[0] << 16) | (mix[1] << 8) | mix[2]).toString(16).padStart(6, "0")}`;
}

/** A toadstool seen from a little above, pushing up to `grow` of its height and glowing by `level`. */
function toadstool(stage: ForestStage, foot: Pt, size: number, level: number, grow: number) {
  const { ctx, pal } = stage;
  const colour = warmthColour(level);
  const h = size * 1.1 * grow;
  flash(stage, { x: foot.x, y: foot.y - h * 0.7 }, size * (1.2 + level * 1.8), colour, (pal.night ? 0.35 : 0.3) + level * 0.45);
  ctx.save();
  ctx.fillStyle = pal.night ? "#d9fff0" : "#f3ead2";
  ctx.beginPath();
  ctx.roundRect(foot.x - size * 0.14, foot.y - h * 0.7, size * 0.28, h * 0.7, size * 0.1);
  ctx.fill();
  const cap = { x: foot.x, y: foot.y - h * 0.72 };
  const g = ctx.createRadialGradient(cap.x - size * 0.15, cap.y - size * 0.2, 0, cap.x, cap.y, size * 0.6);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.35, colour);
  g.addColorStop(1, pal.night ? rgba(colour, 0.6) : shade(colour));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cap.x, cap.y, size * 0.6 * grow, size * 0.38 * grow, 0, Math.PI, 0);
  ctx.quadraticCurveTo(cap.x, cap.y + size * 0.14 * grow, cap.x - size * 0.6 * grow, cap.y);
  ctx.fill();
  ctx.fillStyle = rgba("#ffffff", 0.85);
  for (const [dx, dy, r] of [
    [-0.25, -0.18, 0.07],
    [0.12, -0.26, 0.06],
    [0.3, -0.1, 0.05],
  ]) {
    ctx.beginPath();
    ctx.arc(cap.x + dx * size * grow, cap.y + dy * size * grow, r * size * grow, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return { x: cap.x, y: cap.y - size * 0.4 * grow };
}

function shade(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${Math.round(((n >> 16) & 255) * 0.7)},${Math.round(((n >> 8) & 255) * 0.62)},${Math.round((n & 255) * 0.6)})`;
}

/** Faint lights trailing from the last stop to this one. */
function trail(stage: ForestStage, from: Pt, to: Pt, walked: number, alpha: number) {
  const { ctx, pal, u } = stage;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(2, Math.floor(length / (16 * u)));
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (t > walked) break;
    const side = (i % 2 ? 1 : -1) * 4 * u;
    const nx = -(to.y - from.y) / length;
    const ny = (to.x - from.x) / length;
    glow(ctx, from.x + (to.x - from.x) * t + nx * side, from.y + (to.y - from.y) * t + ny * side, 6 * u, pal.night ? pal.mossGlow : "#fff6c8", alpha * (0.35 + 0.55 * t));
  }
  ctx.restore();
}

type Reading = { here: Pt; before: Pt; answer: Warmth; age: number; faded: boolean; unshaded: boolean };

function readingOn(stage: ForestStage, reading: Reading, drawnLine: number) {
  const { ctx, layout, pal, u } = stage;
  const map = mapRect(layout);
  const line = warmthLine(reading.here, reading.before);
  const warmSide: 1 | -1 | 0 = reading.answer === "warmer" ? 1 : reading.answer === "colder" ? -1 : 0;
  const settle = reading.faded ? 1 : easeOut((reading.age - 0.5) / 1.4);
  if (!reading.unshaded) {
    for (const side of [1, -1] as const) {
      if (side === warmSide) continue;
      const area = sideOf(map, line, side);
      if (area.length >= 3) shadeFloor(stage, [area], (reading.faded ? 0.75 : 1) * settle);
    }
  }
  if (warmSide !== 0) {
    const area = sideOf(map, line, warmSide);
    if (area.length >= 3) {
      if (!reading.unshaded && !reading.faded) liftFloor(stage, [area], settle);
      if (!reading.faded) {
        ctx.save();
        ctx.beginPath();
        area.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        ctx.clip();
        flash(stage, warmSide === 1 ? reading.here : reading.before, squareOf(layout) * 3 * settle, warmInk(pal.night), 0.35);
        ctx.restore();
      }
    }
  }
  const ends = lineAcross(map, line);
  if (ends && drawnLine > 0) {
    const colour = warmSide === 0 ? warmInk(pal.night) : pal.night ? "#fff0c8" : "#4a3020";
    glowLine(stage, line.mid, ends[0], colour, (reading.faded ? 2 : 3) * u, drawnLine);
    glowLine(stage, line.mid, ends[1], colour, (reading.faded ? 2 : 3) * u, drawnLine);
  }
}

function readingOf(stage: ForestStage, probe: ProbeMark, scene: Scene, age: number, faded: boolean): Reading | null {
  const mark = markFor(probe, scene, "muffle");
  if (mark?.kind !== "clue") return null;
  return { here: cellCentre(stage.layout, probe.at), before: cellCentre(stage.layout, stopBefore(scene, probe)), answer: mark.value as Warmth, age, faded, unshaded: !!scene.members };
}

const fungusSize = (stage: ForestStage) => Math.max(squareOf(stage.layout) * 0.55, 22 * stage.u);

export function drawLiveFungus(stage: ForestStage, probe: ProbeMark, scene: Scene) {
  const { layout, pal, u } = stage;
  const t = scene.reduced ? 99 : scene.now - probe.time;
  const here = cellCentre(layout, probe.at);
  const before = cellCentre(layout, stopBefore(scene, probe));
  const age = t - WALK - 0.15;
  trail(stage, before, here, clamp01(t / WALK), scene.reduced ? 0.6 : clamp01(1 - (t - WALK) / 3));
  const reading = readingOf(stage, probe, scene, age, false);
  if (reading && age > 0) readingOn(stage, reading, scene.reduced ? 1 : easeOut(age / 0.9));
  const mark = markFor(probe, scene, "muffle");
  if (mark?.kind === "found" || (t < WALK && !scene.reduced)) return;
  const start = glowAfter(scene, probe.number - 1);
  const end = glowAfter(scene, probe.number);
  const level = start + (end - start) * mercury(scene.reduced ? 2 : age);
  const grow = scene.reduced ? 1 : easeOut((t - WALK) / 0.35);
  const top = toadstool(stage, { x: here.x, y: here.y + squareOf(layout) * 0.3 }, fungusSize(stage), level, grow);
  if (mark?.kind === "clue") {
    const shown = scene.reduced ? 1 : clamp01((age - 0.5) / 0.6);
    const colour = mark.value === "colder" ? coldInk(pal.night) : warmInk(pal.night);
    forestTag(stage, mark.value === "warmer" ? "warmer ↑" : mark.value === "colder" ? "colder ↓" : mark.text, { x: top.x + 52 * u, y: top.y - 4 * u }, colour, 20, shown);
  }
}

/** An earlier reading: its shade and line (`part` "shade") or its smaller fungus and number (`part` "marks"), for the two settled layers. */
export function drawOldFungus(stage: ForestStage, probe: ProbeMark, scene: Scene, part: "shade" | "marks") {
  if (part === "shade") {
    const reading = readingOf(stage, probe, scene, 99, true);
    if (reading) readingOn(stage, reading, 1);
    return;
  }
  if (markFor(probe, scene, "muffle")?.kind === "found") return;
  const at = cellCentre(stage.layout, probe.at);
  toadstool(stage, { x: at.x, y: at.y + squareOf(stage.layout) * 0.3 }, fungusSize(stage) * 0.7, glowAfter(scene, probe.number), 1);
  forestTag(stage, String(probe.number), { x: at.x + 22 * stage.u, y: at.y + 12 * stage.u }, warmInk(stage.pal.night), 18);
}

/** Camp: a small tent with a lamp glowing in its door. */
export function drawForestCamp(stage: ForestStage) {
  const { ctx, layout, pal, u } = stage;
  const c = cellCentre(layout, CAMP);
  const s = Math.max(squareOf(layout) * 0.4, 16 * u);
  flash(stage, c, s * 2.4, "#ffc35a", pal.night ? 0.55 : 0.3);
  ctx.save();
  ctx.fillStyle = pal.night ? "#2c4a6a" : "#d9a35a";
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - s);
  ctx.lineTo(c.x - s, c.y + s * 0.6);
  ctx.lineTo(c.x, c.y + s * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.night ? "#1c3450" : "#b07a3a";
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - s);
  ctx.lineTo(c.x, c.y + s * 0.6);
  ctx.lineTo(c.x + s, c.y + s * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - s * 0.35);
  ctx.lineTo(c.x - s * 0.25, c.y + s * 0.6);
  ctx.lineTo(c.x + s * 0.25, c.y + s * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  forestTag(stage, "camp", { x: c.x + s * 1.9, y: c.y - s * 0.4 }, warmInk(pal.night), 17);
}
