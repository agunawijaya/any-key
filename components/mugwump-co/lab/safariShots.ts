import { CAMP, warmth } from "@/lib/mugwump-co/creatures/muffle";
import { stepsBetween } from "@/lib/mugwump-co/creatures/rootle";
import { lanternAnswer } from "@/lib/mugwump-co/creatures/snark";
import { allCells, ringCandidates, shownDistance, type Cell } from "@/lib/mugwump-co/grid";
import { MUGWUMP, drawCreature, mugwumpColours, type CreatureColours, type Drawing } from "../worlds/fieldGuide/creatures";
import { drawFireflies, drawPebble, drawRippleRing } from "../worlds/fieldGuide/effects";
import { drawStamp, drawStepRing, soilInks } from "../worlds/fieldGuide/footsteps";
import type { FieldPage } from "../worlds/fieldGuide/FieldPage";
import { arc, blob, glow, inkLine, rgba, wash, type Pt } from "../worlds/fieldGuide/ink";
import { cellCentre, type PageLayout } from "../worlds/fieldGuide/layout";
import { inPond, waterOutlines } from "../worlds/fieldGuide/marsh";
import { drawLantern, drawLanternLight, drawLanternRing, drawMoth, drawMothsOver, drawRingHandle, lanternInks, ringOpen, type LanternLight, type Rect } from "../worlds/fieldGuide/lantern";
import { MUFFLE, ROOTLE, SNARK, SNARK_SQUINTING, muffleColours, rootleColours, snarkColours } from "../worlds/fieldGuide/newcomers";
import { rule, write, type Writer } from "../worlds/fieldGuide/notes";
import type { FieldPalette } from "../worlds/fieldGuide/palette";
import { drawToolIcon } from "../worlds/fieldGuide/tools";
import { drawCamp, drawFootprints, drawReadingWord, drawThermometer, drawWarmth, drawWarmthLine, thermoInks, warmthLine } from "../worlds/fieldGuide/thermometer";
import type { HeroShot } from "./heroShots";
import { clipToMap, keyHints, runningHead, writerOf } from "./pageBits";

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/*
 * The hero frames for the second batch: the lantern ring, the thermometer
 * moment and a Mixed Safari map. `sheet` lays the three newcomers side by
 * side for judging the drawings on their own.
 */

export const sheetShot: HeroShot = {
  still: 4,
  loop: 6,
  paint(page: FieldPage, t: number) {
    const ctx = page.begin();
    const { layout, palette } = page;
    const u = layout.unit;
    // Plain paper behind them, as on a plate in the journal.
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, layout.width, layout.height);
    const w = { ctx, palette, u };
    write(w, "Three newcomers to the field guide", layout.width / 2, layout.height * 0.13, { font: page.fonts.plate, size: 60, align: "center" });
    const ink = Math.min(1, t / 3);
    const row = layout.height * 0.5;
    const cols = [0.22, 0.52, 0.8].map((f) => layout.width * f);
    drawCreature(ctx, SNARK, snarkColours(palette), palette, { x: cols[0] + 40 * u, y: row, scale: 1.9 * u, ink });
    drawCreature(ctx, MUFFLE, muffleColours(palette), palette, { x: cols[1], y: row, scale: 2.3 * u, ink });
    drawCreature(ctx, ROOTLE, rootleColours(palette), palette, { x: cols[2], y: row, scale: 2.3 * u, ink });
    const names: [string, string][] = [
      ["The Snark", "slinky, masked, and shy of lanterns"],
      ["The Muffle", "asleep in its own tail, warm as toast"],
      ["The Rootle", "velvet, spade-handed, star-nosed"],
    ];
    names.forEach(([name, note], i) => {
      write(w, name, cols[i], row + 80 * u, { font: page.fonts.plate, size: 44, align: "center" });
      write(w, note, cols[i], row + 122 * u, { font: page.fonts.hand, size: 30, align: "center", colour: palette.inkSoft });
    });
    // Smaller, as they sit on the map, and the snark caught in the light.
    const lower = layout.height * 0.86;
    const small = 0.62 * u;
    drawCreature(ctx, SNARK, snarkColours(palette), palette, { x: cols[0] - 60 * u, y: lower, scale: small });
    drawCreature(ctx, SNARK_SQUINTING, snarkColours(palette), palette, { x: cols[0] + 150 * u, y: lower, scale: small });
    drawCreature(ctx, MUFFLE, muffleColours(palette), palette, { x: cols[1], y: lower, scale: small });
    drawCreature(ctx, ROOTLE, rootleColours(palette), palette, { x: cols[2], y: lower, scale: small });
    write(w, "and squinting", cols[0] + 150 * u, lower + 34 * u, { font: page.fonts.hand, size: 24, align: "center", colour: palette.inkSoft });
  },
};

/* ---------- (d) The lantern ring ---------- */

const SNARK_AT: Cell = { x: 7, y: 2 };
const FIRST_LANTERN = { at: { x: 2, y: 6 }, reach: 4 };
const SECOND_LANTERN = { at: { x: 6, y: 3 }, reach: 4 };
/** When the second ring is let go. */
const LET_GO = 0.6;

/** The squares whose centres lie exactly on a ring: they glitter when the answer is "on". */
function onRing(layout: PageLayout, probe: { at: Cell; reach: number }): Pt[] {
  return allCells(10)
    .filter((c) => (c.x - probe.at.x) ** 2 + (c.y - probe.at.y) ** 2 === probe.reach ** 2)
    .map((c) => cellCentre(layout, c.x, c.y));
}

function lightOf(layout: PageLayout, probe: { at: Cell; reach: number }, age: number, faded: boolean, seed: number): LanternLight {
  return { centre: cellCentre(layout, probe.at.x, probe.at.y), radius: probe.reach * layout.cell, answer: lanternAnswer(probe, SNARK_AT), age, faded, onPoints: onRing(layout, probe), seed };
}

export const lanternShot: HeroShot = {
  still: LET_GO + 1.55,
  loop: 7,
  paint(page, t) {
    const ctx = page.begin();
    const { layout, palette } = page;
    const u = layout.unit;
    const w = writerOf(page);
    const map = { x: layout.mapX, y: layout.mapY, w: layout.mapSide, h: layout.mapSide };
    const age = t - LET_GO;
    const first = lightOf(layout, FIRST_LANTERN, 99, true, 610);
    const second = lightOf(layout, SECOND_LANTERN, age, false, 620);

    drawLanternLight(ctx, first, map, palette, u);
    if (age > 0) drawLanternLight(ctx, second, map, palette, u);
    ctx.save();
    clipToMap(ctx, layout);
    drawLanternRing(ctx, first, palette, u, t);
    if (age > 0) drawLanternRing(ctx, second, palette, u, t);
    // Moths find the squares still possible: lit now, and not shaded before.
    const settled = age - 0.9;
    const possible = allCells(10).filter((c) => [FIRST_LANTERN, SECOND_LANTERN].every((p) => lanternAnswer(p, c) === lanternAnswer(p, SNARK_AT)));
    possible.forEach((c, k) => {
      const home = cellCentre(layout, c.x, c.y);
      if (k % 4 === 1) drawMothsOver(ctx, home, second.centre, settled - k * 0.03, 640 + k, layout.cell, palette, u);
    });
    ctx.restore();
    // The spent lantern from the first try, and the lit one.
    drawLantern(ctx, { x: first.centre.x, y: first.centre.y + layout.cell * 0.32 }, layout.cell * 0.72, palette, u, t, 0);
    const base = { x: second.centre.x, y: second.centre.y + layout.cell * 0.36 };
    drawLantern(ctx, base, layout.cell, palette, u, t, 1);
    for (let k = 0; k < 3; k++) {
      const a = t * (1.6 + k * 0.4) + k * 2.1;
      const p = { x: base.x + Math.cos(a) * layout.cell * (0.55 + 0.1 * k), y: base.y - layout.cell * 0.8 + Math.sin(a * 1.3) * layout.cell * 0.3 };
      drawMoth(ctx, p, 10 * u, t * 24 + k, a + Math.PI / 2, palette);
    }
    const open = ringOpen(age);
    if (age > 0) drawRingHandle(ctx, second.centre, second.radius * open, -1.02, layout.cell, SECOND_LANTERN.reach, palette, u, page.fonts.hand);
    lanternNotes(page, w, age);
  },
};

function lanternNotes(page: FieldPage, w: Writer, age: number) {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  const ink = lanternInks(palette);
  runningHead(w, page, "The Snark Hunt");
  let y = write(w, "One snark, shy of the light", notesX, notesY + 96 * u, { font: page.fonts.plate, size: 54 });
  y = write(w, "Set the lantern down, then draw out its ring.", notesX, y + 2 * u, { font: page.fonts.hand, size: 31, colour: palette.inkSoft });

  y = notesY + 200 * u;
  write(w, "Readings", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, "Try 2  ·  par 7", notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  y += 46 * u;
  const answerColour = palette.night ? ink.ring : ink.brass;
  write(w, "1.  (2, 6), ring of 4", notesX, y, { font: page.fonts.hand, size: 33 });
  write(w, "outside", notesX + notesWidth, y, { font: page.fonts.hand, size: 33, colour: answerColour, align: "right" });
  rule(w, notesX, y + 16 * u, notesWidth, 640, 0.25);
  y += 52 * u;
  write(w, "2.  (6, 3), ring of 4", notesX, y, { font: page.fonts.hand, size: 33 });
  write(w, age < 0.45 ? "…" : age < 1.2 ? "lighting…" : "inside!", notesX + notesWidth, y, { font: page.fonts.hand, size: 33, colour: age < 1.2 ? palette.inkSoft : answerColour, align: "right" });
  rule(w, notesX, y + 16 * u, notesWidth, 641, 0.25);
  y += 70 * u;

  // The three ways the light can fall, as a little key.
  const key = { size: 78 * u, gap: (notesWidth - 3 * 78 * u) / 2 };
  (["inside", "outside", "on"] as const).forEach((answer, i) => {
    const x = notesX + i * (key.size + key.gap);
    legendTile(page, { x, y, w: key.size, h: key.size }, answer);
    write(w, answer, x + key.size / 2, y + key.size + 34 * u, { font: page.fonts.hand, size: 29, align: "center", colour: palette.inkSoft });
  });
  y += key.size + 82 * u;
  y = write(w, "The lit side is where the snark can be. On the ring, the whole edge glitters.", notesX, y, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, width: notesWidth });

  // No limit on tries, only a par: the lanterns you can earn.
  y += 30 * u;
  const medals: [string, string, string][] = [
    ["gold", "in 7", palette.night ? "#ffd66b" : "#d9a520"],
    ["silver", "in 10", palette.night ? "#dfe6f5" : "#a9b1bd"],
    ["bronze", "found", palette.night ? "#e8a070" : "#b8733d"],
  ];
  medals.forEach(([name, text, colour], i) => {
    const x = notesX + 30 * u + i * (notesWidth / 3);
    drawMedal(w, { x, y }, colour, 700 + i);
    write(w, `${name}, ${text}`, x + 30 * u, y + 9 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft });
  });

  // The quarry, squinting at all this light.
  const sketchY = page.layout.mapY + page.layout.mapSide - 120 * u;
  drawCreature(w.ctx, SNARK_SQUINTING, snarkColours(palette), palette, { x: notesX + notesWidth * 0.56, y: sketchY, scale: 0.82 * u });
  write(w, "the snark: slinky, and squints at lanterns", notesX + notesWidth * 0.5, sketchY + 38 * u, { font: page.fonts.hand, size: 26, colour: palette.inkSoft, align: "center" });
  keyHints(w, page, "Click a square, drag the ring  ·  0–9 sets it  ·  Esc pauses");
}

/** A little lantern medal: a disc of colour, an inked rim and a flame stamped in it. */
function drawMedal(w: Writer, at: Pt, colour: string, seed: number) {
  const { ctx, palette, u } = w;
  const rim = arc(at.x, at.y, 17 * u, 17 * u, seed, seed + Math.PI * 2.05, 30);
  wash(ctx, rim, colour, { alpha: 0.95, bleed: 0.5 * u, seed, coats: 2, rim: 0.5 });
  inkLine(ctx, rim, { color: palette.ink, width: 1.5 * u, wobble: 0.3, seed: seed + 1 });
  inkLine(ctx, arc(at.x, at.y, 12 * u, 12 * u, 0, Math.PI * 2, 24), { color: palette.ink, width: 0.9 * u, wobble: 0.2, seed: seed + 2, alpha: 0.6 });
  const flame = [{ x: at.x, y: at.y + 6 * u }, { x: at.x - 4.5 * u, y: at.y + 1 * u }, { x: at.x, y: at.y - 8 * u }, { x: at.x + 4.5 * u, y: at.y + 1 * u }, { x: at.x, y: at.y + 6 * u }];
  wash(ctx, flame, palette.night ? "#3a2a10" : "#6b4510", { alpha: 0.8, bleed: 0.2 * u, seed: seed + 3, coats: 1, rim: 0 });
}

/** A small framed square showing how one answer lights the ground. */
function legendTile(page: FieldPage, box: Rect, answer: "inside" | "outside" | "on") {
  const { ctx, palette } = page;
  const u = page.layout.unit;
  const centre = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const light: LanternLight = { centre, radius: box.w * 0.3, answer, age: answer === "on" ? 2.2 : 99, faded: false, onPoints: [], seed: 660 + box.x };
  ctx.save();
  ctx.fillStyle = rgba(palette.meadow, palette.night ? 0.35 : 0.3);
  ctx.fillRect(box.x, box.y, box.w, box.h);
  drawLanternLight(ctx, light, box, palette, u);
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  drawLanternRing(ctx, light, palette, u * 0.7, 1.3);
  ctx.restore();
  inkLine(ctx, [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y }, { x: box.x + box.w, y: box.y + box.h }, { x: box.x, y: box.y + box.h }, { x: box.x, y: box.y }], { color: palette.ink, width: 1.3 * u, wobble: 0.4 * u, seed: 670 + box.x });
  ctx.fillStyle = lanternInks(palette).flame;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, 3.2 * u, 0, Math.PI * 2);
  ctx.fill();
}

/* ---------- (e) The thermometer ---------- */

const MUFFLE_AT: Cell = { x: 8, y: 7 };
const STOPS: Cell[] = [CAMP, { x: 2, y: 3 }, { x: 5, y: 8 }];
/** The walk from the first stop to the second, then the reading. */
const WALK = 0.7;
const READ_AT = WALK + 0.15;

export const thermometerShot: HeroShot = {
  still: READ_AT + 1.8,
  loop: 7.5,
  paint(page, t) {
    const ctx = page.begin();
    const { layout, palette } = page;
    const u = layout.unit;
    const w = writerOf(page);
    const map = { x: layout.mapX, y: layout.mapY, w: layout.mapSide, h: layout.mapSide };
    const at = STOPS.map((c) => cellCentre(layout, c.x, c.y));
    const age = t - READ_AT;
    const answers = STOPS.slice(1).map((c, i) => warmth(c, STOPS[i], MUFFLE_AT));

    ctx.save();
    clipToMap(ctx, layout);
    drawWarmth(ctx, { here: at[1], before: at[0], answer: answers[0], age: 99, faded: true, seed: 680 }, map, palette, u);
    if (age > 0) drawWarmth(ctx, { here: at[2], before: at[1], answer: answers[1], age, faded: false, seed: 690, water: waterOutlines(layout) }, map, palette, u);
    drawFootprints(ctx, at[0], at[1], 1, layout.cell, palette, 0.6);
    drawFootprints(ctx, at[1], at[2], clamp01(t / WALK), layout.cell, palette);
    if (age > 0) drawWarmthLine(ctx, warmthLine(at[2], at[1]), map, easeOut(age / 0.9), palette, u, page.fonts.hand);
    ctx.restore();
    drawCamp(ctx, at[0], layout.cell * 1.25, palette, u);
    // The first stop keeps a small marker: where the red stood then.
    drawThermometer(ctx, { x: at[1].x, y: at[1].y + layout.cell * 0.3 }, layout.cell * 0.45, palette, u, 0.42);
    write(w, "1", at[1].x + 16 * u, at[1].y + 30 * u, { font: page.fonts.hand, size: 28, colour: palette.inkSoft });
    const drop = easeOut((t - WALK) / 0.2);
    const level = 0.42 + 0.26 * mercury(age);
    drawThermometer(ctx, { x: at[2].x, y: at[2].y + layout.cell * 0.34 - (1 - drop) * layout.cell * 0.5 }, layout.cell, palette, u, level);
    drawReadingWord(ctx, { x: at[2].x + layout.cell * 0.32, y: at[2].y - layout.cell * 1.0 }, answers[1], (age - 0.5) / 0.8, palette, u, page.fonts.hand);
    thermometerNotes(page, w, age);
  },
};

/** The red rising to its new mark: quick at first, a small overshoot, then still. */
function mercury(age: number): number {
  if (age <= 0) return 0;
  const t = clamp01(age / 1.1);
  return 1 - Math.exp(-5 * t) * Math.cos(4.5 * t);
}

function thermometerNotes(page: FieldPage, w: Writer, age: number) {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  const ink = thermoInks(palette);
  runningHead(w, page, "The Muffle Hunt");
  let y = write(w, "One muffle, fast asleep", notesX, notesY + 96 * u, { font: page.fonts.plate, size: 56 });
  y = write(w, "Carry the thermometer. Warmer means nearer.", notesX, y + 2 * u, { font: page.fonts.hand, size: 31, colour: palette.inkSoft });

  // The warmth chart: each stop against the one before, as a naturalist would plot it.
  y = notesY + 196 * u;
  write(w, "Warmth at each stop", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, "Try 2 of 10", notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  const chart = { x: notesX + 10 * u, y: y + 24 * u, w: notesWidth - 20 * u, h: 150 * u };
  warmthChart(page, w, chart, age);
  y = chart.y + chart.h + 44 * u;
  const rows: [string, string, boolean][] = [
    ["1.  (2, 3)", "warmer than camp", true],
    ["2.  (5, 8)", age < 0.6 ? "reading…" : "warmer still!", age >= 0.6],
  ];
  rows.forEach(([where, said, done], i) => {
    write(w, where, notesX, y, { font: page.fonts.hand, size: 33 });
    write(w, said, notesX + notesWidth, y, { font: page.fonts.hand, size: 33, colour: done ? (palette.night ? ink.warmCore : ink.liquid) : palette.inkSoft, align: "right" });
    rule(w, notesX, y + 16 * u, notesWidth, 700 + i, 0.25);
    y += 52 * u;
  });
  y += 18 * u;
  const tip = { x: notesX, y, w: notesWidth, h: 104 * u };
  inkLine(w.ctx, [{ x: tip.x, y: tip.y }, { x: tip.x + tip.w, y: tip.y + 2 * u }, { x: tip.x + tip.w - 2 * u, y: tip.y + tip.h }, { x: tip.x + 1 * u, y: tip.y + tip.h - 1 * u }, { x: tip.x, y: tip.y }], { color: ink.line, width: 1.6 * u, wobble: 1.2 * u, seed: 720 });
  write(w, "Field tip", tip.x + 18 * u, tip.y + 34 * u, { font: page.fonts.caps, size: 22, colour: ink.line });
  write(w, "The dashed line runs halfway between your last two stops. Pick stops that cut what's left in two.", tip.x + 18 * u, tip.y + 64 * u, { font: page.fonts.hand, size: 26, width: tip.w - 36 * u });

  const sketch = { x: notesX + notesWidth * 0.5, y: page.layout.mapY + page.layout.mapSide - 118 * u };
  glow(w.ctx, sketch.x, sketch.y - 30 * u, 90 * u, ink.warm, palette.night ? 0.3 : 0.22);
  drawCreature(w.ctx, MUFFLE, muffleColours(palette), palette, { x: sketch.x, y: sketch.y, scale: 1.08 * u });
  warmthWisps(w, { x: sketch.x - 6 * u, y: sketch.y - 96 * u }, age);
  write(w, "the muffle: asleep, and warm as toast", sketch.x, sketch.y + 40 * u, { font: page.fonts.hand, size: 26, colour: palette.inkSoft, align: "center" });
  keyHints(w, page, "Click a square to read it  ·  arrows, Enter  ·  Esc pauses");
}

/** Camp, then each stop, plotted a step up for warmer and a step down for colder. */
function warmthChart(page: FieldPage, w: Writer, box: Rect, age: number) {
  const { ctx, palette, u } = w;
  const ink = thermoInks(palette);
  const levels = [0, 1, 2];
  const labels = ["camp", "1", "2"];
  const columns = 5;
  const px = (i: number) => box.x + 30 * u + (i * (box.w - 60 * u)) / (columns - 1);
  const py = (level: number) => box.y + box.h - 26 * u - (level + 1) * ((box.h - 40 * u) / 4);
  // Faint ruled paper behind the plot.
  for (let k = 0; k < 4; k++) inkLine(ctx, [{ x: box.x, y: py(k - 1) }, { x: box.x + box.w, y: py(k - 1) }], { color: palette.inkSoft, width: 0.8 * u, wobble: 0.4 * u, seed: 730 + k, alpha: 0.35 });
  const shown = age > 0.3 ? 3 : 2;
  const pts = levels.slice(0, shown).map((level, i) => ({ x: px(i), y: py(i === 2 ? 1 + mercury(age) : level) }));
  for (let i = 1; i < pts.length; i++) {
    const warmer = levels[i] > levels[i - 1];
    inkLine(ctx, [pts[i - 1], pts[i]], { color: warmer ? ink.liquid : ink.frostInk, width: 2.6 * u, wobble: 0.4, seed: 740 + i, taper: true });
  }
  pts.forEach((p, i) => {
    const dot = blob(p.x, p.y, 6 * u, 6 * u, 750 + i, 0.05, 14);
    wash(ctx, dot, i === 0 ? palette.inkSoft : ink.liquid, { alpha: 0.95, bleed: 0.3 * u, seed: 760 + i, coats: 1, rim: 0.3 });
    inkLine(ctx, dot, { color: palette.ink, width: 1.2 * u, wobble: 0.2, seed: 770 + i });
  });
  labels.forEach((label, i) => write(w, label, px(i), box.y + box.h + 4 * u, { font: page.fonts.hand, size: 24, colour: palette.inkSoft, align: "center" }));
  for (let i = 3; i < columns; i++) write(w, String(i), px(i), box.y + box.h + 4 * u, { font: page.fonts.hand, size: 24, colour: rgba(palette.inkSoft, 0.4), align: "center" });
  write(w, "warmer", box.x + box.w, py(2.55), { font: page.fonts.hand, size: 22, colour: ink.liquid, align: "right" });
  write(w, "colder", box.x + box.w, py(-0.75), { font: page.fonts.hand, size: 22, colour: ink.frostInk, align: "right" });
}

/** Warmth rising off the sleeping muffle in the margin. */
function warmthWisps(w: Writer, at: Pt, t: number) {
  const ink = thermoInks(w.palette);
  [-24, -4, 16].forEach((dx, i) => {
    const phase = (t * 0.35 + i * 0.33) % 1;
    const pts: Pt[] = [];
    for (let k = 0; k <= 12; k++) {
      const f = k / 12;
      pts.push({ x: at.x + dx + Math.sin(f * Math.PI * 2 + t * 2 + i) * 5 * w.u, y: at.y - phase * 14 * w.u - f * 34 * w.u });
    }
    inkLine(w.ctx, pts, { color: w.palette.night ? ink.warmCore : ink.warm, width: 1.6 * w.u, wobble: 0.2, seed: 780 + i, taper: true, alpha: 0.35 + 0.5 * Math.sin(Math.PI * phase) });
  });
}

/* ---------- (f) Mixed Safari ---------- */

const SAFARI = {
  mugwump: { at: { x: 4, y: 6 }, probe: { x: 1, y: 1 } },
  snark: { at: { x: 6, y: 9 }, probe: { x: 8, y: 8 }, reach: 3 },
  rootle: { at: { x: 7, y: 2 }, probe: { x: 5, y: 3 } },
};
const STAMP_AT = 0.35;

export const safariShot: HeroShot = {
  still: STAMP_AT + 0.95,
  loop: 6,
  paint(page, t) {
    const ctx = page.begin();
    const { layout, palette } = page;
    const u = layout.unit;
    const w = writerOf(page);
    const map = { x: layout.mapX, y: layout.mapY, w: layout.mapSide, h: layout.mapSide };
    const centreOf = (c: Cell) => cellCentre(layout, c.x, c.y);

    // Action 2: the lantern, settled.
    const snarkProbe = { at: SAFARI.snark.probe, reach: SAFARI.snark.reach };
    const light: LanternLight = { centre: centreOf(snarkProbe.at), radius: snarkProbe.reach * layout.cell, answer: lanternAnswer(snarkProbe, SAFARI.snark.at), age: 4, faded: false, unshaded: true, onPoints: [], seed: 820 };
    drawLanternLight(ctx, light, map, palette, u);
    ctx.save();
    clipToMap(ctx, layout);
    drawLanternRing(ctx, light, palette, u, t);
    // Action 1: the pebble's ring for the one mugwump, and fireflies where it could be.
    const mugwumpShown = shownDistance(SAFARI.mugwump.probe, SAFARI.mugwump.at);
    const pebbleAt = centreOf(SAFARI.mugwump.probe);
    drawRippleRing(ctx, { centre: pebbleAt, radius: mugwumpShown * layout.cell, colour: palette.rings[0], settled: 1, label: mugwumpShown.toFixed(1), labelAngle: -1.42, seed: 830 }, palette, u, page.fonts.hand);
    ringCandidates(10, [{ at: SAFARI.mugwump.probe, shown: mugwumpShown }]).forEach((c, k) => {
      const home = centreOf(c);
      drawFireflies(ctx, { home, age: 3 + t, count: 6, seed: 840 + k * 10, spread: layout.cell * 0.34, origin: home, colour: palette.rings[0] }, palette, u);
    });
    // Action 3, now: the stamp, and the rootle's thumps marching out into a diamond.
    const stampAt = centreOf(SAFARI.rootle.probe);
    const steps = stepsBetween(SAFARI.rootle.probe, SAFARI.rootle.at);
    const { x: px, y: py } = SAFARI.rootle.probe;
    drawStepRing(
      ctx,
      {
        centre: stampAt,
        steps,
        age: t - STAMP_AT,
        faded: false,
        cell: layout.cell,
        wet: (dx, dy) => inPond(px + dx + 0.5, py + dy + 0.5),
        onMap: (dx, dy) => px + dx >= 0 && px + dx < 10 && py + dy >= 0 && py + dy < 10,
        seed: 850,
      },
      palette,
      u,
      page.fonts.hand,
    );
    if (t > STAMP_AT) drawStamp(ctx, stampAt, layout.cell, palette, u);
    ctx.restore();
    drawPebble(ctx, pebbleAt, palette, u);
    drawLantern(ctx, { x: light.centre.x, y: light.centre.y + layout.cell * 0.36 }, layout.cell * 0.9, palette, u, t, 1);
    safariNotes(page, w, t - STAMP_AT, steps);
  },
};

type RosterRow = { creature: string; drawing: Drawing; colours: (p: FieldPalette) => CreatureColours; tool: string; key: string; clue: string; left: string; ink: (p: FieldPalette) => string; scale: number };

function safariNotes(page: FieldPage, w: Writer, since: number, steps: number) {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  runningHead(w, page, "Mixed Safari");
  let y = write(w, "Three in the marsh", notesX, notesY + 96 * u, { font: page.fonts.plate, size: 58 });
  y = write(w, "Each try, choose a tool. Each tool hears only its own creature.", notesX, y + 2 * u, { font: page.fonts.hand, size: 29, colour: palette.inkSoft, width: notesWidth });

  // The action log: one slot per try in the budget, filled with the tool used.
  y += 30 * u;
  write(w, "Tries", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, "3 of 12", notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  y += 34 * u;
  const used = ["pebble", "lantern", "steps"];
  const slot = notesWidth / 12;
  for (let i = 0; i < 12; i++) {
    const c = { x: notesX + slot * (i + 0.5), y };
    if (i < used.length) drawToolIcon(w.ctx, used[i], c, slot * 0.7, palette, u * 0.75, 0);
    else inkLine(w.ctx, arc(c.x, c.y, slot * 0.22, slot * 0.22, i, i + Math.PI * 2.05, 18), { color: palette.inkSoft, width: 1.2 * u, wobble: 0.3, seed: 860 + i, alpha: 0.6 });
  }
  y += 52 * u;

  const rows: RosterRow[] = [
    { creature: "Mugwump", drawing: MUGWUMP, colours: mugwumpColours, tool: "pebble", key: "1", clue: "5.8 from (1, 1)", left: "2 squares", ink: (p) => p.rings[0], scale: 0.32 },
    { creature: "Snark", drawing: SNARK, colours: snarkColours, tool: "lantern", key: "2", clue: "inside ring 3 at (8, 8)", left: "16 squares", ink: (p) => (p.night ? lanternInks(p).ring : lanternInks(p).brass), scale: 0.3 },
    { creature: "Rootle", drawing: ROOTLE, colours: rootleColours, tool: "steps", key: "3", clue: since > 0.5 ? `${steps} steps from (5, 3)` : "counting…", left: since > 0.5 ? "12 squares" : "…", ink: (p) => soilInks(p).line, scale: 0.34 },
  ];
  rows.forEach((row, i) => {
    const top = y + i * 92 * u;
    const chosen = row.tool === "steps";
    if (chosen) {
      const box = { x: notesX - 10 * u, y: top - 8 * u, w: notesWidth + 20 * u, h: 84 * u };
      w.ctx.save();
      w.ctx.fillStyle = rgba(row.ink(palette), palette.night ? 0.16 : 0.12);
      w.ctx.fillRect(box.x, box.y, box.w, box.h);
      w.ctx.restore();
      inkLine(w.ctx, [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + 1 * u }, { x: box.x + box.w, y: box.y + box.h }, { x: box.x, y: box.y + box.h - 1 * u }, { x: box.x, y: box.y }], { color: row.ink(palette), width: 2 * u, wobble: 0.8 * u, seed: 870 + i });
    }
    // The key, the tool, the creature it hears, what it said and how much ground is left.
    write(w, row.key, notesX + 6 * u, top + 44 * u, { font: page.fonts.plate, size: 30, colour: palette.inkSoft });
    drawToolIcon(w.ctx, row.tool, { x: notesX + 58 * u, y: top + 32 * u }, 48 * u, palette, u * 0.9, 0);
    drawCreature(w.ctx, row.drawing, row.colours(palette), palette, { x: notesX + 132 * u, y: top + 60 * u, scale: row.scale * u, peeking: row.drawing === MUGWUMP });
    write(w, row.creature, notesX + 186 * u, top + 30 * u, { font: page.fonts.hand, size: 33 });
    write(w, row.clue, notesX + 186 * u, top + 64 * u, { font: page.fonts.hand, size: 27, colour: row.ink(palette) });
    write(w, row.left, notesX + notesWidth, top + 30 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, align: "right" });
  });
  y += 3 * 92 * u + 26 * u;
  const tip = { x: notesX, y, w: notesWidth, h: 104 * u };
  inkLine(w.ctx, [{ x: tip.x, y: tip.y }, { x: tip.x + tip.w, y: tip.y + 2 * u }, { x: tip.x + tip.w - 2 * u, y: tip.y + tip.h }, { x: tip.x + 1 * u, y: tip.y + tip.h - 1 * u }, { x: tip.x, y: tip.y }], { color: palette.accent, width: 1.6 * u, wobble: 1.2 * u, seed: 880 });
  write(w, "Field tip", tip.x + 18 * u, tip.y + 34 * u, { font: page.fonts.caps, size: 22, colour: palette.accent });
  write(w, "Spend each try where it rules out most. Any tool set down right on a creature finds it.", tip.x + 18 * u, tip.y + 64 * u, { font: page.fonts.hand, size: 26, width: tip.w - 36 * u });
  y += tip.h + 52 * u;
  write(w, "Medals by tries:  gold in 8  ·  silver in 10  ·  bronze in 12", notesX, y, { font: page.fonts.hand, size: 27, colour: palette.inkSoft });
  keyHints(w, page, "Tab or 1–3 picks a tool  ·  click a square  ·  Esc pauses");
}

export const SAFARI_SHOTS: Record<string, HeroShot> = { sheet: sheetShot, lantern: lanternShot, thermometer: thermometerShot, safari: safariShot };
