import type { Cell } from "@/lib/mugwump-co/grid";
import type { Margin, Scene } from "../world";
import { drawCreature } from "./creatures";
import { artFor } from "./art";
import type { FieldPage } from "./FieldPage";
import { inkLine, rgba } from "./ink";
import { pebblePouch, rule, swatch, tick, write, type Writer } from "./notes";
import { vaneReading } from "./vane";

/*
 * The margin beside the map: the field notes. A running head, the hunt's
 * title, what the tool has said so far set out the way a naturalist would
 * keep it, a boxed aside, a sketch of the quarry and the keys at the foot.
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
  write(w, margin.lede, notesX, y + 2 * u, { font: page.fonts.hand, size: 31, colour: w.palette.inkSoft, width: notesWidth });

  y = scene.tool === "vane" ? vaneNotes(page, w, scene, margin) : pebbleNotes(page, w, scene, margin);
  y = aside(page, w, margin, y);
  quarry(page, w, scene, y);
  hints(page, w, margin);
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
