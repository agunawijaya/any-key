import { CAMP, type Warmth } from "@/lib/mugwump-co/creatures/muffle";
import type { Cell } from "@/lib/mugwump-co/grid";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { lineAcross, sideOf, warmthLine } from "../fieldGuide/thermometer";
import { clamp01, easeOut, markFor, mercury, WALK } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { cellGround, project, scaleAt, squashAt, type PondCamera } from "./camera";
import { dashedOnWater, pill, shadeWater, type GroundPt } from "./marks";
import type { PondStage } from "./pebble";

/*
 * The thermometer on the pond is a wading stick: a staff with a scale and a
 * glass of red, carried from the last stop through the shallows (its wake
 * follows) and planted on the square. The red runs up for warmer, down for
 * colder. A dashed line halfway between the two stops runs across the
 * water; the muffle's side warms with a glow and, in a hunt, the other side
 * sinks into cool shade. Camp is a little raft with a tent on it.
 */

const sizeOf = (cam: PondCamera) => Math.sqrt(10 / cam.size);
export const warmInk = (night: boolean) => (night ? "#ffa45c" : "#c4501c");
export const coldInk = (night: boolean) => (night ? "#9fd8ff" : "#2f6fa8");

/** Where the wader stood before this reading: the try before it, whatever its tool, or camp. */
const stopBefore = (scene: Scene, probe: ProbeMark): Cell => scene.probes[probe.number - 2]?.at ?? CAMP;

/** How high the red stands after a number of readings: a notch up for every "warmer", down for every "colder". */
function levelAfter(scene: Scene, upTo: number): number {
  let steps = 0;
  for (const probe of scene.probes.slice(0, upTo)) {
    const mark = markFor(probe, scene, "muffle");
    if (mark?.kind === "clue") steps += mark.value === "warmer" ? 1 : mark.value === "colder" ? -1 : 0;
  }
  return Math.max(0.08, Math.min(0.94, 0.42 + steps * 0.08));
}

/** The staff, planted at `g` with its foot under water, its red at `level` (0 to 1). */
function stick(stage: PondStage, g: GroundPt, level: number, lift = 0, scale = 1) {
  const { ctx, cam, pal, u } = stage;
  const k = sizeOf(cam) * scale;
  const s = scaleAt(cam, g.sy);
  const foot = project(cam, g.sx, g.sy, lift);
  const top = project(cam, g.sx, g.sy, lift + 1.0 * k);
  const w = 0.09 * k * s;
  ctx.save();
  // Reflection.
  ctx.fillStyle = rgba(pal.woodShade, pal.night ? 0.45 : 0.3);
  if (lift <= 0.01) ctx.fillRect(foot.x - w / 2, foot.y, w, (foot.y - top.y) * 0.35);
  ctx.fillStyle = pal.wood;
  ctx.fillRect(foot.x - w / 2, top.y, w, foot.y - top.y);
  ctx.fillStyle = pal.woodLit;
  ctx.fillRect(foot.x - w / 2, top.y, w * 0.3, foot.y - top.y);
  // The scale plate and its glass of red.
  const plate = { x: foot.x + w * 0.45, y: top.y + (foot.y - top.y) * 0.08, w: w * 1.3, h: (foot.y - top.y) * 0.72 };
  ctx.fillStyle = pal.night ? "#e8eef8" : "#fbf4e6";
  ctx.beginPath();
  ctx.roundRect(plate.x, plate.y, plate.w, plate.h, w * 0.3);
  ctx.fill();
  ctx.fillStyle = rgba("#3a2733", 0.6);
  for (let i = 1; i < 8; i++) ctx.fillRect(plate.x + plate.w * 0.62, plate.y + (plate.h * i) / 8, plate.w * 0.28, Math.max(0.8, 0.9 * u));
  const tube = { x: plate.x + plate.w * 0.22, w: plate.w * 0.24 };
  const red = pal.night ? "#ff7d63" : "#d23a26";
  ctx.fillStyle = rgba(red, 0.25);
  ctx.fillRect(tube.x, plate.y + plate.h * 0.05, tube.w, plate.h * 0.9);
  const height = plate.h * 0.9 * level;
  ctx.fillStyle = red;
  ctx.fillRect(tube.x, plate.y + plate.h * 0.95 - height, tube.w, height);
  ctx.beginPath();
  ctx.arc(tube.x + tube.w / 2, plate.y + plate.h * 0.97, tube.w * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Where it stands in the water.
  ctx.save();
  ctx.strokeStyle = rgba(pal.crest, 0.7);
  ctx.lineWidth = 1.3 * u;
  ctx.beginPath();
  ctx.ellipse(foot.x, foot.y, w * 1.6, w * 1.6 * squashAt(cam, g.sy), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  return top;
}

/** The wake from the last stop to this one: little rings left in the shallows, one after another. */
function wake(stage: PondStage, from: GroundPt, to: GroundPt, walked: number, alpha: number) {
  const { ctx, cam, pal, u } = stage;
  const length = Math.hypot(to.sx - from.sx, to.sy - from.sy);
  const steps = Math.max(2, Math.floor(length / 0.45));
  ctx.save();
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (t > walked) break;
    const p = { sx: from.sx + (to.sx - from.sx) * t + (i % 2 ? 0.06 : -0.06), sy: from.sy + (to.sy - from.sy) * t };
    const c = project(cam, p.sx, p.sy);
    const r = 0.09 * scaleAt(cam, p.sy);
    ctx.strokeStyle = rgba(pal.crest, alpha * (0.35 + 0.5 * t));
    ctx.lineWidth = 1.2 * u;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * squashAt(cam, p.sy), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

type Reading = { here: GroundPt; before: GroundPt; answer: Warmth; age: number; faded: boolean; unshaded: boolean };

const MAP = { x: 0, y: 0, w: 10, h: 10 };
const asPt = (g: GroundPt): Pt => ({ x: g.sx, y: g.sy });
const toScreen = (cam: PondCamera, points: Pt[]) => points.map((p) => project(cam, p.x, p.y));

/** The reading on the water: the warm side glowing out from the nearer stop, cool shade on the other side, the line between. */
function warmthOnWater(stage: PondStage, reading: Reading, drawnLine: number) {
  const { ctx, cam, pal, u } = stage;
  const line = warmthLine(asPt(reading.here), asPt(reading.before));
  const warmSide: 1 | -1 | 0 = reading.answer === "warmer" ? 1 : reading.answer === "colder" ? -1 : 0;
  const t = reading.faded ? 99 : reading.age;
  const settle = easeOut((t - 0.5) / 1.4);
  if (!reading.unshaded) {
    for (const side of [1, -1] as const) {
      if (side === warmSide) continue;
      const area = sideOf(MAP, line, side);
      if (area.length >= 3) shadeWater(stage, [toScreen(cam, area)], (reading.faded ? 0.7 : 0.85) * settle);
    }
  }
  if (warmSide !== 0 && !reading.faded) {
    const area = sideOf(MAP, line, warmSide);
    const origin = warmSide === 1 ? reading.here : reading.before;
    if (area.length >= 3) {
      ctx.save();
      ctx.beginPath();
      toScreen(cam, area).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.clip();
      ctx.globalCompositeOperation = "screen";
      const c = project(cam, origin.sx, origin.sy);
      glow(ctx, c.x, c.y, scaleAt(cam, origin.sy) * 3.2 * settle, warmInk(pal.night), pal.night ? 0.4 : 0.32);
      ctx.restore();
    }
  }
  const ends = lineAcross(MAP, line);
  if (ends && drawnLine > 0) {
    const [a, b] = ends.map((p) => ({ sx: p.x, sy: p.y }));
    const mid = { sx: line.mid.x, sy: line.mid.y };
    // Drawn out both ways from the middle.
    const colour = warmSide === 0 ? warmInk(pal.night) : pal.night ? "#ffe2b0" : "#6a3a2a";
    dashedOnWater(stage, mid, a, colour, (reading.faded ? 2 : 3) * u, drawnLine, pal.night);
    dashedOnWater(stage, mid, b, colour, (reading.faded ? 2 : 3) * u, drawnLine, pal.night);
  }
}

function readingOf(stage: PondStage, probe: ProbeMark, scene: Scene, age: number, faded: boolean): Reading | null {
  const mark = markFor(probe, scene, "muffle");
  if (mark?.kind !== "clue") return null;
  return { here: cellGround(stage.cam, probe.at), before: cellGround(stage.cam, stopBefore(scene, probe)), answer: mark.value as Warmth, age, faded, unshaded: !!scene.members };
}

/** The latest reading, live: the wade over, the stick going in, the red moving, the water answering. */
export function drawLiveThermometer(stage: PondStage, probe: ProbeMark, scene: Scene) {
  const { cam, pal, u } = stage;
  const t = scene.reduced ? 99 : scene.now - probe.time;
  const here = cellGround(cam, probe.at);
  const before = cellGround(cam, stopBefore(scene, probe));
  const age = t - WALK - 0.15;
  wake(stage, before, here, clamp01(t / WALK), scene.reduced ? 0.6 : clamp01(1 - (t - WALK) / 3));
  const reading = readingOf(stage, probe, scene, age, false);
  if (reading && age > 0) warmthOnWater(stage, reading, scene.reduced ? 1 : easeOut(age / 0.9));
  const mark = markFor(probe, scene, "muffle");
  if (mark?.kind === "found" || (t < WALK && !scene.reduced)) return;
  const drop = scene.reduced ? 1 : easeOut((t - WALK) / 0.2);
  const start = levelAfter(scene, probe.number - 1);
  const end = levelAfter(scene, probe.number);
  const top = stick(stage, here, start + (end - start) * mercury(scene.reduced ? 2 : age), (1 - drop) * 0.5);
  if (mark?.kind === "clue") {
    const shown = scene.reduced ? 1 : clamp01((age - 0.5) / 0.6);
    const colour = mark.value === "colder" ? coldInk(pal.night) : warmInk(pal.night);
    pill(stage, mark.value === "warmer" ? "warmer ↑" : mark.value === "colder" ? "colder ↓" : mark.text, { x: top.x + 46 * u, y: top.y - 4 * u }, colour, 20, shown);
  }
}

/** An earlier reading: its shade (in a hunt), a quiet line, and a smaller stick with its number. Drawn into the settled layer. */
export function drawOldThermometer(stage: PondStage, probe: ProbeMark, scene: Scene) {
  const reading = readingOf(stage, probe, scene, 99, true);
  if (reading) warmthOnWater(stage, reading, 1);
  if (markFor(probe, scene, "muffle")?.kind === "found") return;
  const top = stick(stage, cellGround(stage.cam, probe.at), levelAfter(scene, probe.number), 0, 0.7);
  pill(stage, String(probe.number), { x: top.x + 20 * stage.u, y: top.y + 10 * stage.u }, warmInk(stage.pal.night), 18);
}

/** Camp: a little raft with a tent on it, where the first reading is compared. */
export function drawCamp(stage: PondStage) {
  const { ctx, cam, pal, u } = stage;
  const g = cellGround(cam, CAMP);
  const k = sizeOf(cam);
  const s = scaleAt(cam, g.sy);
  const c = project(cam, g.sx, g.sy);
  const half = 0.34 * k * s;
  const sq = squashAt(cam, g.sy);
  ctx.save();
  // The raft: planks side by side.
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 ? pal.wood : pal.woodShade;
    ctx.fillRect(c.x - half + ((i + 2) * half * 2) / 5, c.y - half * sq, (half * 2) / 5 - 1, half * 2 * sq);
  }
  ctx.strokeStyle = rgba(pal.woodLit, 0.8);
  ctx.lineWidth = 1.2 * u;
  ctx.strokeRect(c.x - half, c.y - half * sq, half * 2, half * 2 * sq);
  // The tent: a lit canvas side, a shaded side and an open door.
  const apex = { x: c.x, y: c.y - half * 1.35 };
  const left = { x: c.x - half * 0.8, y: c.y + half * sq * 0.35 };
  const right = { x: c.x + half * 0.8, y: c.y + half * sq * 0.35 };
  const canvas = pal.night ? "#5a78b0" : "#f0b25a";
  ctx.fillStyle = canvas;
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y);
  ctx.lineTo(left.x, left.y);
  ctx.lineTo(c.x, left.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.night ? "#3b5486" : "#c9803a";
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y);
  ctx.lineTo(c.x, right.y);
  ctx.lineTo(right.x, right.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.night ? "#ffd98a" : "#4a2a1e";
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y + half * 0.55);
  ctx.lineTo(c.x - half * 0.22, left.y);
  ctx.lineTo(c.x + half * 0.22, right.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(pal.rim, 0.9);
  ctx.lineWidth = 1.4 * u;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(apex.x, apex.y);
  ctx.lineTo(right.x, right.y);
  ctx.stroke();
  if (pal.night) glow(ctx, c.x, c.y - half * 0.2, half * 2, "#ffd98a", 0.35);
  ctx.restore();
  pill(stage, "camp", { x: c.x, y: c.y + half * sq + 16 * u }, warmInk(pal.night), 17);
}
