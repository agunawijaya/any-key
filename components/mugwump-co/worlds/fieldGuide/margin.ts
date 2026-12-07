import type { Cell } from "@/lib/mugwump-co/grid";
import type { Margin, ProbeMark, SafariMargin, Scene } from "../world";
import { drawCreature } from "./creatures";
import { artFor } from "./art";
import type { FieldPage } from "./FieldPage";
import { soilInks } from "./footsteps";
import { arc, blob, inkLine, rgba, wash } from "./ink";
import { pebblePouch, rule, swatch, tick, write, type Writer } from "./notes";
import { thermoInks } from "./thermometer";
import { warmthLevels } from "./thermometerTool";
import { drawToolIcon } from "./tools";
import { vaneReading } from "./vane";

/*
 * The margin beside the map: the field notes. A running head, the hunt's
 * title, what the tool has said so far set out the way a naturalist would
 * keep it (a table of distances, readings, a warmth chart, the ground left),
 * a boxed aside, a sketch of the quarry and the keys at the foot. A safari
 * keeps the knapsack instead: a row per creature with its tool, its key,
 * its latest clue and the squares left.
 */

const ORDINALS = ["1st", "2nd", "3rd"];
const ordinal = (n: number) => ORDINALS[n - 1] ?? `${n}th`;

export function drawMargin(page: FieldPage, scene: Scene, margin: Margin) {
  const w: Writer = { ctx: page.ctx, palette: page.palette, u: page.layout.unit };
  const { notesX, notesY, notesWidth } = page.layout;
  const u = w.u;
  write(w, `Mugwump & Co.  ·  ${margin.head}`, notesX, notesY + 18 * u, { font: page.fonts.caps, size: 24, colour: w.palette.inkSoft });
  rule(w, notesX, notesY + 34 * u, notesWidth, 801, 0.8);
  let y = write(w, margin.title, notesX, notesY + 96 * u, { font: page.fonts.plate, size: 58, width: notesWidth });
  const ledeBottom = write(w, margin.lede, notesX, y + 2 * u, { font: page.fonts.hand, size: 31, colour: w.palette.inkSoft, width: notesWidth });
  // The notes below expect a one-line title and lede; anything longer pushes them down instead of under.
  const shift = Math.max(0, ledeBottom - (notesY + 176 * u));
  w.ctx.save();
  w.ctx.translate(0, shift);

  if (margin.safari) safariNotes(page, w, scene, margin.safari);
  else y = aside(page, w, margin, toolNotes(page, w, scene, margin));
  w.ctx.restore();
  if (!margin.safari) quarry(page, w, scene, y + shift);
  hints(page, w, margin);
}

function toolNotes(page: FieldPage, w: Writer, scene: Scene, margin: Margin): number {
  switch (scene.tool) {
    case "vane":
      return vaneNotes(page, w, scene, margin);
    case "lantern":
      return lanternNotes(page, w, scene, margin);
    case "thermometer":
      return thermometerNotes(page, w, scene, margin);
    case "steps":
      return stepsNotes(page, w, scene, margin);
    default:
      return pebbleNotes(page, w, scene, margin);
  }
}

/* ---------- The pebble's notes: a table of distances ---------- */

/** Where the pouch's first pebble sits: the live toss flies from the next one. */
export function pouchPebble(page: FieldPage, tries: number, index: number) {
  const { notesX, notesY, notesWidth, unit: u } = page.layout;
  const gap = Math.min(40 * u, (notesWidth - 210 * u) / Math.max(1, tries - 1));
  return { x: notesX + 14 * u + index * gap, y: notesY + 198 * u, gap };
}

function pebbleNotes(page: FieldPage, w: Writer, scene: Scene, margin: Margin): number {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  const pouch = pouchPebble(page, margin.tries, 0);
  pebblePouch(w, pouch.x, pouch.y, margin.tries, margin.used, pouch.gap);
  const left = margin.tries - margin.used;
  write(w, `${left} ${left === 1 ? margin.triesWord[0] : margin.triesWord[1]} left`, notesX + notesWidth, notesY + 206 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, align: "right" });

  let y = notesY + 262 * u;
  const recent = scene.probes.slice(-2);
  write(w, recent.length ? "Distance from each pebble" : "No pebbles thrown yet", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  const columns = recent.map((_, k) => notesX + notesWidth * (recent.length === 1 ? 0.86 : 0.62 + 0.24 * k));
  recent.forEach((p, k) => write(w, ordinal(p.number), columns[k], y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "center" }));
  y += 16 * u;
  const rowGap = scene.individuals > 4 ? 44 * u : 52 * u;
  for (let i = 0; i < scene.individuals; i++) {
    const row = y + 30 * u + i * rowGap;
    const colour = palette.rings[i % palette.rings.length];
    swatch(w, { x: notesX + 14 * u, y: row - 9 * u }, colour, 3 + i);
    write(w, `Mugwump no. ${i + 1}`, notesX + 40 * u, row, { font: page.fonts.hand, size: 33 });
    const find = scene.finds.find((f) => f.individual === i);
    if (find) {
      write(w, `found at (${find.at.x}, ${find.at.y})`, notesX + notesWidth, row, { font: page.fonts.hand, size: 31, colour: palette.accent, align: "right" });
      tick(w, { x: notesX + notesWidth * 0.43, y: row - 8 * u }, 970 + i, colour);
    } else {
      recent.forEach((p, k) => {
        const mark = p.marks[i];
        const text = mark?.kind === "clue" ? mark.text : "";
        write(w, text, columns[k], row, { font: page.fonts.hand, size: 33, colour, align: "center" });
      });
    }
    rule(w, notesX, row + 16 * u, notesWidth, 810 + i, 0.25);
  }
  return y + 30 * u + scene.individuals * rowGap + 4 * u;
}

/* ---------- The vane's notes: readings and the ground left ---------- */

function vaneNotes(page: FieldPage, w: Writer, scene: Scene, margin: Margin): number {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  let y = notesY + 222 * u;
  write(w, "Readings", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, `Try ${Math.min(margin.used + 1, margin.tries)} of ${margin.tries}`, notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  y += 46 * u;
  const shown = scene.probes.slice(-3);
  if (!shown.length) {
    write(w, "Nothing yet: plant the vane anywhere.", notesX, y, { font: page.fonts.hand, size: 31, colour: palette.inkSoft });
    y += 52 * u;
  }
  shown.forEach((probe, k) => {
    const latest = k === shown.length - 1;
    const live = latest ? vaneReading(scene, probe) : null;
    const mark = probe.marks[0];
    const text = live ?? (mark?.kind === "found" ? "found it!" : (mark?.text ?? ""));
    write(w, `${probe.number}.  Square (${probe.at.x}, ${probe.at.y})`, notesX, y, { font: page.fonts.hand, size: 33 });
    write(w, text, notesX + notesWidth, y, { font: page.fonts.hand, size: 33, colour: live ? palette.inkSoft : palette.accent, align: "right" });
    rule(w, notesX, y + 16 * u, notesWidth, 840 + k, 0.25);
    y += 52 * u;
  });
  y += 12 * u;
  const keep = scene.candidates[0] ?? [];
  const latest = scene.probes[scene.probes.length - 1];
  // The thumbnail catches up once the fade on the map has begun.
  const caught = !latest || scene.reduced || scene.now - latest.time > 1.6;
  const cells = caught ? keep : (scene.candidatesBefore[0] ?? keep);
  thumbnail(page, w, notesX, y, 150 * u, scene.size, cells);
  write(w, `${cells.length} square${cells.length === 1 ? "" : "s"} left`, notesX + 174 * u, y + 46 * u, { font: page.fonts.plate, size: 40 });
  return y + 150 * u + 10 * u;
}

function thumbnail(page: FieldPage, w: Writer, x: number, y: number, side: number, size: number, keep: Cell[]) {
  const { palette } = page;
  const cell = side / size;
  const live = new Set(keep.map((c) => `${c.x},${c.y}`));
  for (let gy = 0; gy < size; gy++) {
    for (let gx = 0; gx < size; gx++) {
      w.ctx.fillStyle = live.has(`${gx},${gy}`) ? rgba(palette.accent, palette.night ? 0.7 : 0.55) : rgba(palette.inkSoft, 0.12);
      w.ctx.fillRect(x + gx * cell + 0.5, y + (size - 1 - gy) * cell + 0.5, cell - 1, cell - 1);
    }
  }
  inkLine(w.ctx, [{ x, y }, { x: x + side, y }, { x: x + side, y: y + side }, { x, y: y + side }, { x, y }], { color: palette.ink, width: 1.4 * w.u, wobble: 0.5 * w.u, seed: 850 });
}

/* ---------- The lantern's notes: rings and answers, the par ---------- */

function readingRows(page: FieldPage, w: Writer, scene: Scene, top: number, label: (probe: ProbeMark) => string, said: (probe: ProbeMark) => { text: string; colour: string }, header: [string, string], shown = 3): number {
  const { notesX, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  let y = top;
  write(w, header[0], notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, header[1], notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  y += 46 * u;
  const rows = scene.probes.slice(-shown);
  if (!rows.length) {
    write(w, "Nothing yet: pick a square anywhere.", notesX, y, { font: page.fonts.hand, size: 31, colour: palette.inkSoft });
    return y + 52 * u;
  }
  rows.forEach((probe, k) => {
    const answer = said(probe);
    write(w, label(probe), notesX, y, { font: page.fonts.hand, size: 33 });
    write(w, answer.text, notesX + notesWidth, y, { font: page.fonts.hand, size: 33, colour: answer.colour, align: "right" });
    rule(w, notesX, y + 16 * u, notesWidth, 840 + k, 0.25);
    y += 52 * u;
  });
  return y;
}

/** The answer a reading gave about the hunt's creature, or "…" while its effect still plays. */
function answerOf(scene: Scene, probe: ProbeMark, settle: number, found = "found it!"): { text: string; live: boolean } {
  const mark = probe.marks[0];
  if (mark?.kind === "found") return { text: found, live: false };
  if (!scene.reduced && scene.now - probe.time < settle * 0.45) return { text: "…", live: true };
  return { text: mark?.text ?? "", live: false };
}

function lanternNotes(page: FieldPage, w: Writer, scene: Scene, margin: Margin): number {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  const ink = artFor("snark")!.ink(palette);
  const par = margin.par ?? 7;
  let y = readingRows(
    page,
    w,
    scene,
    notesY + 222 * u,
    (p) => `${p.number}.  (${p.at.x}, ${p.at.y}), ring of ${p.reach ?? 0}`,
    (p) => {
      const a = answerOf(scene, p, 2.1);
      const text = !a.live && p.marks[0]?.kind === "clue" && (p.reach ?? 0) === 0 ? "not here" : a.text.replace(" the ring", "");
      return { text, colour: a.live ? palette.inkSoft : ink };
    },
    ["Readings", `Try ${margin.used + 1}  ·  par ${par}`],
  );
  y += 16 * u;
  const medals: [string, string][] = [
    ["gold", `in ${par}`],
    ["silver", `in ${par + 3}`],
    ["bronze", "found"],
  ];
  write(w, `Medals:  ${medals.map(([m, t]) => `${m} ${t}`).join("  ·  ")}`, notesX, y + 12 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, width: notesWidth });
  return y + 40 * u;
}

/* ---------- The thermometer's notes: the warmth chart and the readings ---------- */

function thermometerNotes(page: FieldPage, w: Writer, scene: Scene, margin: Margin): number {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  const ink = thermoInks(palette);
  let y = notesY + 210 * u;
  write(w, "Warmth at each stop", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, `Try ${Math.min(margin.used + 1, margin.tries)} of ${margin.tries}`, notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  const box = { x: notesX + 10 * u, y: y + 22 * u, w: notesWidth - 20 * u, h: 120 * u };
  const levels = warmthLevels(scene).slice(-8);
  const lo = Math.min(-1, ...levels.map((l) => l.level));
  const hi = Math.max(2, ...levels.map((l) => l.level));
  const px = (i: number) => box.x + 26 * u + (i * (box.w - 52 * u)) / 7;
  const py = (level: number) => box.y + box.h - 20 * u - ((level - lo) / Math.max(1, hi - lo)) * (box.h - 34 * u);
  for (let k = 0; k <= 3; k++) {
    const ry = box.y + 8 * u + (k * (box.h - 22 * u)) / 3;
    inkLine(w.ctx, [{ x: box.x, y: ry }, { x: box.x + box.w, y: ry }], { color: palette.inkSoft, width: 0.8 * u, wobble: 0.4 * u, seed: 730 + k, alpha: 0.3 });
  }
  levels.forEach((l, i) => {
    if (i > 0) inkLine(w.ctx, [{ x: px(i - 1), y: py(levels[i - 1].level) }, { x: px(i), y: py(l.level) }], { color: l.warmer === false ? ink.frostInk : ink.liquid, width: 2.4 * u, wobble: 0.4, seed: 740 + i, taper: true });
    const dot = blob(px(i), py(l.level), 5.5 * u, 5.5 * u, 750 + i, 0.05, 14);
    wash(w.ctx, dot, i === 0 ? palette.inkSoft : ink.liquid, { alpha: 0.95, bleed: 0.3 * u, seed: 760 + i, coats: 1, rim: 0.3 });
    write(w, l.label, px(i), box.y + box.h + 6 * u, { font: page.fonts.hand, size: 22, colour: palette.inkSoft, align: "center" });
  });
  write(w, "warmer", box.x + box.w, box.y + 4 * u, { font: page.fonts.hand, size: 21, colour: ink.liquid, align: "right" });
  write(w, "colder", box.x + box.w, box.y + box.h - 4 * u, { font: page.fonts.hand, size: 21, colour: ink.frostInk, align: "right" });
  y = box.y + box.h + 34 * u;
  const latest = scene.probes[scene.probes.length - 1];
  if (latest) {
    const a = answerOf(scene, latest, 2.9);
    const word = a.live ? "reading…" : latest.marks[0]?.kind === "found" ? "found it!" : a.text;
    write(w, `${latest.number}.  (${latest.at.x}, ${latest.at.y})`, notesX, y + 10 * u, { font: page.fonts.hand, size: 33 });
    write(w, word, notesX + notesWidth, y + 10 * u, { font: page.fonts.hand, size: 33, colour: a.live ? palette.inkSoft : ink.liquid, align: "right" });
    y += 34 * u;
  }
  return groundLeft(page, w, scene, y + 6 * u, 2.9);
}

/* ---------- The footsteps' notes: the counts and the ground left ---------- */

function stepsNotes(page: FieldPage, w: Writer, scene: Scene, margin: Margin): number {
  const { notesY } = page.layout;
  const u = w.u;
  const ink = soilInks(page.palette).line;
  const y = readingRows(
    page,
    w,
    scene,
    notesY + 222 * u,
    (p) => `${p.number}.  Square (${p.at.x}, ${p.at.y})`,
    (p) => {
      const a = answerOf(scene, p, 2.1);
      return { text: a.live ? "counting…" : a.text, colour: a.live ? page.palette.inkSoft : ink };
    },
    ["Thumps", `Try ${Math.min(margin.used + 1, margin.tries)} of ${margin.tries}`],
  );
  return groundLeft(page, w, scene, y + 12 * u, 2.1);
}

/** A thumbnail of the ground still in play and how many squares that is, catching up once the effect has played. */
function groundLeft(page: FieldPage, w: Writer, scene: Scene, top: number, settle: number): number {
  const { notesX } = page.layout;
  const u = w.u;
  const latest = scene.probes[scene.probes.length - 1];
  const caught = !latest || scene.reduced || scene.now - latest.time > settle * 0.6;
  const cells = caught ? (scene.candidates[0] ?? []) : (scene.candidatesBefore[0] ?? []);
  thumbnail(page, w, notesX, top, 130 * u, scene.size, cells);
  write(w, `${cells.length} square${cells.length === 1 ? "" : "s"} left`, notesX + 154 * u, top + 42 * u, { font: page.fonts.plate, size: 38 });
  return top + 140 * u;
}

/* ---------- A safari's notes: the knapsack and the creatures ---------- */

function safariNotes(page: FieldPage, w: Writer, scene: Scene, safari: SafariMargin): number {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  let y = notesY + 206 * u;
  write(w, "Actions", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, `${safari.used} of ${safari.budget}  ·  par ${safari.par}`, notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  y += 32 * u;
  const slot = notesWidth / safari.budget;
  for (let i = 0; i < safari.budget; i++) {
    const c = { x: notesX + slot * (i + 0.5), y };
    const tool = safari.log[i];
    if (tool) drawToolIcon(w.ctx, tool, c, Math.min(30 * u, slot * 0.8), palette, u * 0.7, 0);
    else inkLine(w.ctx, arc(c.x, c.y, Math.min(9 * u, slot * 0.28), Math.min(9 * u, slot * 0.28), i, i + Math.PI * 2.05, 16), { color: palette.inkSoft, width: 1.1 * u, wobble: 0.3, seed: 860 + i, alpha: 0.55 });
  }
  y += 36 * u;
  const rowHeight = Math.min(84 * u, (page.layout.mapY + page.layout.mapSide - 70 * u - y) / Math.max(1, safari.rows.length));
  safari.rows.forEach((row, i) => {
    const top = y + i * rowHeight;
    const ink = artFor(row.creature)?.ink(palette) ?? palette.ink;
    if (row.selected) {
      w.ctx.save();
      w.ctx.fillStyle = rgba(ink, palette.night ? 0.16 : 0.1);
      w.ctx.fillRect(notesX - 10 * u, top, notesWidth + 20 * u, rowHeight - 6 * u);
      w.ctx.restore();
      inkLine(w.ctx, [{ x: notesX - 10 * u, y: top }, { x: notesX + notesWidth + 10 * u, y: top + 1 * u }, { x: notesX + notesWidth + 10 * u, y: top + rowHeight - 6 * u }, { x: notesX - 10 * u, y: top + rowHeight - 7 * u }, { x: notesX - 10 * u, y: top }], { color: ink, width: 2 * u, wobble: 0.8 * u, seed: 870 + i });
    }
    const mid = top + rowHeight * 0.5;
    drawToolIcon(w.ctx, row.tool, { x: notesX + 50 * u, y: mid - 4 * u }, Math.min(44 * u, rowHeight * 0.6), palette, u * 0.85, scene.now);
    const art = artFor(row.creature);
    if (art) drawCreature(w.ctx, art.drawing, art.colours(palette), palette, { x: notesX + 118 * u, y: mid + rowHeight * 0.3, scale: Math.min(0.3 * u, rowHeight * 0.0042) * art.marginScale, peeking: art.peeks });
    const name = art?.caption.split(":")[0].replace("the ", "") ?? row.creature;
    write(w, name.charAt(0).toUpperCase() + name.slice(1), notesX + 168 * u, mid - 6 * u, { font: page.fonts.hand, size: 31 });
    write(w, row.clue || "not heard from yet", notesX + 168 * u, mid + 24 * u, { font: page.fonts.hand, size: 25, colour: row.clue ? ink : palette.inkSoft });
    if (row.left === null) tick(w, { x: notesX + notesWidth - 14 * u, y: mid - 12 * u }, 880 + i, ink);
    else write(w, `${row.left} sq.`, notesX + notesWidth, mid - 6 * u, { font: page.fonts.hand, size: 26, colour: palette.inkSoft, align: "right" });
  });
  return y + safari.rows.length * rowHeight;
}

/* ---------- The aside, the quarry, the keys ---------- */

function aside(page: FieldPage, w: Writer, margin: Margin, top: number): number {
  const { notesX, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  const note = margin.aside;
  if (!note) return top;
  const y = top + 10 * u;
  const textTop = y + 66 * u;
  // Measure first, then draw the box round it.
  const bottom = measureLines(w, note.text, notesWidth - 36 * u, page.fonts.hand, 28) * 28 * 1.18 * u + textTop - 8 * u;
  const box = { x: notesX, y, w: notesWidth, h: bottom - y + 20 * u };
  inkLine(w.ctx, [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + 2 * u }, { x: box.x + box.w - 2 * u, y: box.y + box.h }, { x: box.x + 1 * u, y: box.y + box.h - 1 * u }, { x: box.x, y: box.y }], {
    color: palette.accent,
    width: 1.6 * u,
    wobble: 1.2 * u,
    seed: 820,
  });
  write(w, note.title, box.x + 18 * u, box.y + 34 * u, { font: page.fonts.caps, size: 22, colour: palette.accent });
  write(w, note.text, box.x + 18 * u, textTop, { font: page.fonts.hand, size: 28, width: box.w - 36 * u });
  return box.y + box.h;
}

function measureLines(w: Writer, text: string, width: number, font: string, size: number): number {
  const { ctx, u } = w;
  ctx.save();
  ctx.font = `${Math.round(size * u)}px ${font}`;
  let lines = 0;
  for (const paragraph of text.split("\n")) {
    let line = "";
    lines++;
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > width && line) {
        lines++;
        line = word;
      } else line = next;
    }
  }
  ctx.restore();
  return lines;
}

/** The quarry, sketched in the margin, if there is room above the keys. */
function quarry(page: FieldPage, w: Writer, scene: Scene, top: number) {
  const { notesX, notesWidth, mapY, mapSide } = page.layout;
  const u = w.u;
  const floor = mapY + mapSide - 60 * u;
  const room = floor - top;
  if (room < 96 * u) return;
  const art = artFor(scene.creature);
  if (!art) return;
  const scale = Math.min(1, room / (230 * u)) * art.marginScale * u;
  const y = top + Math.min(room - 46 * u, 150 * u);
  drawCreature(w.ctx, art.drawing, art.colours(page.palette), page.palette, { x: notesX + notesWidth * 0.5, y, scale, peeking: art.peeks });
  write(w, art.caption, notesX + notesWidth * 0.5, y + 40 * u, { font: page.fonts.hand, size: 27, colour: page.palette.inkSoft, align: "center" });
}

function hints(page: FieldPage, w: Writer, margin: Margin) {
  const { notesX, mapY, mapSide, notesWidth } = page.layout;
  const u = w.u;
  rule(w, notesX, mapY + mapSide - 46 * u, notesWidth, 802, 0.5);
  const typed = margin.typed;
  const text = typed ? `Square (${typed})  ·  Enter to use it, Backspace to undo` : margin.hints;
  write(w, text, notesX, mapY + mapSide - 14 * u, { font: page.fonts.hand, size: 25, colour: typed ? page.palette.accent : page.palette.inkSoft, width: notesWidth });
}
