import { CAMP } from "@/lib/mugwump-co/creatures/muffle";
import type { Cell } from "@/lib/mugwump-co/grid";
import type { ClueMark, ProbeMark, Scene } from "../world";
import type { FieldPage } from "./FieldPage";
import { cellCentre } from "./layout";
import { waterOutlines } from "./marsh";
import { drawCamp, drawFootprints, drawReadingWord, drawThermometer, drawWarmth, drawWarmthLine, warmthLine, type Warmth } from "./thermometer";
import { write } from "./notes";

/*
 * The thermometer, as the Field Guide draws it: footprints walk from the
 * last place you stood, the thermometer goes in, the red runs up or down,
 * and the line halfway between the two places is drawn across the map. In
 * a hunt, frost creeps over the side the muffle cannot be on and stays; in
 * a safari only the line and the word are drawn, since frost would seem to
 * speak for every creature. Camp, where the first reading is compared, has
 * its tent in the south-west corner.
 */

export const WALK = 0.7;
/** Seconds from the click until the reading has settled. */
export const THERMOMETER_SETTLE = WALK + 2.2;

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** The muffle's mark in a reading. */
function muffleMark(probe: ProbeMark, scene: Scene): ClueMark | undefined {
  return probe.marks.find((m) => (scene.members ? scene.members[m.individual] === "muffle" : true) && m.kind !== "silent");
}

/** Where the naturalist stood before this reading: the try before it, whatever its tool, or camp. */
export function stopBefore(scene: Scene, probe: ProbeMark): Cell {
  return scene.probes[probe.number - 2]?.at ?? CAMP;
}

const mapRect = (page: FieldPage) => ({ x: page.layout.mapX, y: page.layout.mapY, w: page.layout.mapSide, h: page.layout.mapSide });

/** How high the red stands after a reading: a notch up for every "warmer", down for every "colder". */
function levelAfter(scene: Scene, upTo: number): number {
  let steps = 0;
  for (const probe of scene.probes.slice(0, upTo)) {
    const mark = muffleMark(probe, scene);
    if (mark?.kind === "clue") steps += mark.value === "warmer" ? 1 : mark.value === "colder" ? -1 : 0;
  }
  return Math.max(0.08, Math.min(0.94, 0.42 + steps * 0.08));
}

const thermometerSize = (page: FieldPage) => Math.max(page.layout.cell, page.layout.mapSide / 12);

export function drawCampTent(ctx: CanvasRenderingContext2D, page: FieldPage) {
  const at = cellCentre(page.layout, CAMP.x, CAMP.y);
  drawCamp(ctx, at, Math.max(page.layout.cell, page.layout.mapSide / 11) * 1.1, page.palette, page.layout.unit);
}

/** An earlier reading: its frost (in a hunt) and a small thermometer with its number. Drawn into the settled layer. */
export function drawOldThermometer(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene) {
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  const mark = muffleMark(probe, scene);
  const here = cellCentre(layout, probe.at.x, probe.at.y);
  if (mark?.kind === "clue" && !scene.members) {
    const before = stopBefore(scene, probe);
    drawWarmth(ctx, { here, before: cellCentre(layout, before.x, before.y), answer: mark.value as Warmth, age: 99, faded: true, seed: 680 + probe.number }, mapRect(page), palette, u);
  }
  drawThermometer(ctx, { x: here.x, y: here.y + layout.cell * 0.3 }, thermometerSize(page) * 0.45, palette, u, levelAfter(scene, probe.number));
  write({ ctx, palette, u }, String(probe.number), here.x + 14 * u, here.y + 26 * u, { font: fonts.hand, size: 24, colour: palette.inkSoft });
}

/** The latest reading, live. */
export function drawLiveThermometer(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene) {
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  const t = scene.reduced ? 99 : scene.now - probe.time;
  const before = stopBefore(scene, probe);
  const from = cellCentre(layout, before.x, before.y);
  const here = cellCentre(layout, probe.at.x, probe.at.y);
  const age = t - WALK - 0.15;
  const mark = muffleMark(probe, scene);
  drawFootprints(ctx, from, here, clamp01(t / WALK), layout.cell, palette);
  if (mark?.kind === "clue" && age > 0) {
    const answer = mark.value as Warmth;
    drawWarmth(ctx, { here, before: from, answer, age, faded: false, seed: 690, water: waterOutlines(layout), frostless: !!scene.members }, mapRect(page), palette, u);
    drawWarmthLine(ctx, warmthLine(here, from), mapRect(page), scene.reduced ? 1 : easeOut(age / 0.9), palette, u, fonts.hand);
  }
  if (mark?.kind === "found") return;
  const drop = scene.reduced ? 1 : easeOut((t - WALK) / 0.2);
  if (t < WALK && !scene.reduced) return;
  const size = thermometerSize(page);
  const start = levelAfter(scene, probe.number - 1);
  const end = levelAfter(scene, probe.number);
  const level = start + (end - start) * mercury(scene.reduced ? 2 : age);
  drawThermometer(ctx, { x: here.x, y: here.y + layout.cell * 0.34 - (1 - drop) * size * 0.5 }, size, palette, u, level);
  if (mark?.kind === "clue") drawReadingWord(ctx, { x: here.x + size * 0.32, y: here.y - size * 1.0 }, mark.value as Warmth, scene.reduced ? 1 : (age - 0.5) / 0.8, palette, u, fonts.hand);
}

/** The red running to its new mark: quick, a small overshoot, then still. */
function mercury(age: number): number {
  if (age <= 0) return 0;
  const t = clamp01(age / 1.1);
  return 1 - Math.exp(-5 * t) * Math.cos(4.5 * t);
}

/** The warmth chart for the margin: camp, then each reading a notch up or down. */
export function warmthLevels(scene: Scene): { label: string; level: number; warmer: boolean | null }[] {
  const out: { label: string; level: number; warmer: boolean | null }[] = [{ label: "camp", level: 0, warmer: null }];
  let level = 0;
  for (const probe of scene.probes) {
    const mark = muffleMark(probe, scene);
    if (mark?.kind !== "clue") continue;
    const step = mark.value === "warmer" ? 1 : mark.value === "colder" ? -1 : 0;
    level += step;
    out.push({ label: String(probe.number), level, warmer: step === 0 ? null : step > 0 });
  }
  return out;
}

