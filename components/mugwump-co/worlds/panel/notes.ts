import type { CreatureId } from "@/lib/mugwump-co/creature";
import type { Cell } from "@/lib/mugwump-co/grid";
import { journalEntry } from "@/lib/mugwump-co/journal";
import { artFor } from "../fieldGuide/art";
import { rgba } from "../fieldGuide/ink";
import type { PageLayout } from "../fieldGuide/layout";
import { warmthLevels } from "../fieldGuide/thermometerTool";
import type { Margin, ProbeMark, SafariMargin, Scene } from "../world";
import { hairline, keyDot, lineCount, roundRect, say, tickMark, type PanelTheme } from "./theme";

/*
 * The notes on the card beside the map, for any tool: what the tool has said
 * so far (a table of distances, readings, a warmth chart, the ground left), an
 * aside, the quarry's portrait and the keys at the foot; on a safari, the
 * knapsack. While a find is being admired the card turns into its journal
 * entry instead. Positions follow the Field Guide's margin, so the three
 * worlds read the same way.
 */

const ORDINALS = ["1st", "2nd", "3rd"];
const ordinal = (n: number) => ORDINALS[n - 1] ?? `${n}th`;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** The clock for things that only move for the fun of it: stopped when the player asks for less motion. */
const still = (scene: Scene) => (scene.reduced ? 0 : scene.now);

type Notes = { ctx: CanvasRenderingContext2D; layout: PageLayout; theme: PanelTheme; scene: Scene; u: number };

/** The card the notes sit on, in page pixels. */
export function cardRect(layout: PageLayout) {
  const u = layout.unit;
  return { x: layout.notesX - 34 * u, y: layout.mapY - 40 * u, w: layout.notesWidth + 68 * u, h: layout.mapSide + 80 * u };
}

/** Where the pouch's tokens sit: the live try flies from the next one. */
export function tokenAt(layout: PageLayout, tries: number, index: number) {
  const { notesX, notesY, notesWidth, unit: u } = layout;
  const gap = Math.min(40 * u, (notesWidth - 210 * u) / Math.max(1, tries - 1));
  return { x: notesX + 14 * u + index * gap, y: notesY + 198 * u, gap };
}

export function drawNotes(ctx: CanvasRenderingContext2D, layout: PageLayout, theme: PanelTheme, scene: Scene, margin: Margin) {
  const n: Notes = { ctx, layout, theme, scene, u: layout.unit };
  const { notesX, notesY, notesWidth } = layout;
  const u = n.u;
  // While a find is admired the card shows its entry; the notes come back as it closes.
  const card = scene.sketch ? clamp01((scene.now - scene.sketch.time) / 0.4) : 0;
  if (card > 0) {
    drawFoundEntry(n, card);
    if (card >= 1) return;
  }
  ctx.save();
  // The notes are gone by the time the entry is half in, so the two never muddle.
  ctx.globalAlpha *= clamp01(1 - card * 2);
  say(ctx, theme, u, `Mugwump & Co.  ·  ${margin.head}`, notesX, notesY + 18 * u, { size: 19, weight: 700, colour: theme.soft, tracking: 0.12, caps: true });
  hairline(ctx, theme, notesX, notesY + 36 * u, notesWidth, u, 0.8);
  const titleBottom = say(ctx, theme, u, margin.title, notesX, notesY + 96 * u, { font: "title", size: 54, weight: 600, width: notesWidth, lineHeight: 1.1 });
  const ledeBottom = say(ctx, theme, u, margin.lede, notesX, titleBottom + 4 * u, { size: 25, colour: theme.soft, width: notesWidth });
  const shift = Math.max(0, ledeBottom - (notesY + 176 * u));
  ctx.translate(0, shift);
  let y: number;
  if (margin.safari) y = safariNotes(n, margin.safari);
  else y = aside(n, margin, toolNotes(n, margin));
  ctx.translate(0, -shift);
  if (!margin.safari) quarry(n, y + shift);
  hints(n, margin);
  ctx.restore();
}

function toolNotes(n: Notes, margin: Margin): number {
  switch (n.scene.tool) {
    case "vane":
      return vaneNotes(n, margin);
    case "lantern":
      return lanternNotes(n, margin);
    case "thermometer":
      return thermometerNotes(n, margin);
    case "steps":
      return stepsNotes(n, margin);
    default:
      return pebbleNotes(n, margin);
  }
}

/** The answer a reading gave, or "…" while its effect still plays. */
function answerOf(n: Notes, probe: ProbeMark, found = "found it!"): { text: string; live: boolean } {
  const mark = probe.marks[0];
  if (mark?.kind === "found") return { text: found, live: false };
  if (!n.scene.reduced && n.scene.now - probe.time < n.theme.settle(probe.tool) * 0.45) return { text: "…", live: true };
  return { text: mark?.text ?? "", live: false };
}

/* ---------- The pebble: a table of distances ---------- */

function pebbleNotes(n: Notes, margin: Margin): number {
  const { ctx, layout, theme, scene, u } = n;
  const { notesX, notesY, notesWidth } = layout;
  const first = tokenAt(layout, margin.tries, 0);
  for (let i = 0; i < margin.tries; i++) theme.token(ctx, { x: first.x + i * first.gap, y: first.y }, 22 * u, i < margin.used, i);
  const left = margin.tries - margin.used;
  say(ctx, theme, u, `${left} ${left === 1 ? margin.triesWord[0] : margin.triesWord[1]} left`, notesX + notesWidth, notesY + 206 * u, { size: 22, colour: theme.soft, align: "right" });

  let y = notesY + 262 * u;
  const recent = scene.probes.slice(-2);
  say(ctx, theme, u, recent.length ? "Distance from each throw" : "Nothing thrown yet", notesX, y, { size: 17, weight: 700, colour: theme.soft, tracking: 0.1, caps: true });
  const columns = recent.map((_, k) => notesX + notesWidth * (recent.length === 1 ? 0.86 : 0.62 + 0.24 * k));
  recent.forEach((p, k) => say(ctx, theme, u, ordinal(p.number), columns[k], y, { size: 17, weight: 700, colour: theme.soft, align: "center", tracking: 0.06 }));
  y += 16 * u;
  const rowGap = scene.individuals > 4 ? 44 * u : 52 * u;
  for (let i = 0; i < scene.individuals; i++) {
    const row = y + 30 * u + i * rowGap;
    const colour = theme.rings[i % theme.rings.length];
    keyDot(ctx, theme, { x: notesX + 12 * u, y: row - 9 * u }, colour, u);
    say(ctx, theme, u, `Mugwump no. ${i + 1}`, notesX + 36 * u, row, { size: 26 });
    const find = scene.finds.find((f) => f.individual === i);
    if (find) {
      say(ctx, theme, u, `found at (${find.at.x}, ${find.at.y})`, notesX + notesWidth, row, { size: 24, weight: 700, colour: theme.accent, align: "right" });
      tickMark(ctx, { x: notesX + notesWidth * 0.43, y: row - 8 * u }, colour, u);
    } else {
      recent.forEach((p, k) => {
        const mark = p.marks[i];
        const text = mark?.kind === "clue" ? mark.text : "";
        say(ctx, theme, u, text, columns[k], row, { size: 27, weight: 700, colour, align: "center" });
      });
    }
    hairline(ctx, theme, notesX, row + 16 * u, notesWidth, u, 0.5);
  }
  return y + 30 * u + scene.individuals * rowGap + 4 * u;
}

/* ---------- Readings: the vane, the lantern, the footsteps ---------- */

function readingRows(n: Notes, top: number, label: (p: ProbeMark) => string, said: (p: ProbeMark) => { text: string; colour: string }, header: [string, string]): number {
  const { ctx, layout, theme, scene, u } = n;
  const { notesX, notesWidth } = layout;
  let y = top;
  say(ctx, theme, u, header[0], notesX, y, { size: 17, weight: 700, colour: theme.soft, tracking: 0.1, caps: true });
  say(ctx, theme, u, header[1], notesX + notesWidth, y, { size: 17, weight: 700, colour: theme.soft, align: "right", tracking: 0.06, caps: true });
  y += 46 * u;
  const rows = scene.probes.slice(-3);
  if (!rows.length) {
    say(ctx, theme, u, "Nothing yet: pick a square anywhere.", notesX, y, { size: 24, colour: theme.soft });
    return y + 52 * u;
  }
  rows.forEach((probe) => {
    const answer = said(probe);
    say(ctx, theme, u, label(probe), notesX, y, { size: 25 });
    say(ctx, theme, u, answer.text, notesX + notesWidth, y, { size: 25, weight: 700, colour: answer.colour, align: "right" });
    hairline(ctx, theme, notesX, y + 16 * u, notesWidth, u, 0.5);
    y += 52 * u;
  });
  return y;
}

function vaneNotes(n: Notes, margin: Margin): number {
  const { layout, theme, scene, u } = n;
  const y = readingRows(
    n,
    layout.notesY + 222 * u,
    (p) => `${p.number}.  Square (${p.at.x}, ${p.at.y})`,
    (p) => {
      const latest = p === scene.probes[scene.probes.length - 1];
      const live = latest ? theme.vaneWhile(scene, p) : null;
      const mark = p.marks[0];
      return { text: live ?? (mark?.kind === "found" ? "found it!" : (mark?.text ?? "")), colour: live ? theme.soft : theme.accent };
    },
    ["Readings", `Try ${Math.min(margin.used + 1, margin.tries)} of ${margin.tries}`],
  );
  return groundLeft(n, y + 12 * u, 0.55);
}

function lanternNotes(n: Notes, margin: Margin): number {
  const { ctx, layout, theme, u } = n;
  const ink = theme.inkOf("snark");
  const par = margin.par ?? 7;
  const y = readingRows(
    n,
    layout.notesY + 222 * u,
    (p) => `${p.number}.  (${p.at.x}, ${p.at.y}), ring of ${p.reach ?? 0}`,
    (p) => {
      const a = answerOf(n, p);
      const text = !a.live && p.marks[0]?.kind === "clue" && (p.reach ?? 0) === 0 ? "not here" : a.text.replace(" the ring", "");
      return { text, colour: a.live ? theme.soft : ink };
    },
    ["Readings", `Try ${margin.used + 1}  ·  par ${par}`],
  );
  say(ctx, theme, u, `Medals:  gold in ${par}  ·  silver in ${par + 3}  ·  bronze found`, layout.notesX, y + 28 * u, { size: 21, colour: theme.soft, width: layout.notesWidth });
  return y + 44 * u;
}

function stepsNotes(n: Notes, margin: Margin): number {
  const { layout, theme, u } = n;
  const ink = theme.inkOf("rootle");
  const y = readingRows(
    n,
    layout.notesY + 222 * u,
    (p) => `${p.number}.  Square (${p.at.x}, ${p.at.y})`,
    (p) => {
      const a = answerOf(n, p);
      return { text: a.live ? "counting…" : a.text, colour: a.live ? theme.soft : ink };
    },
    ["Thumps", `Try ${Math.min(margin.used + 1, margin.tries)} of ${margin.tries}`],
  );
  return groundLeft(n, y + 12 * u, 0.6);
}

/* ---------- The thermometer: the warmth chart ---------- */

function thermometerNotes(n: Notes, margin: Margin): number {
  const { ctx, layout, theme, scene, u } = n;
  const { notesX, notesY, notesWidth } = layout;
  const warm = theme.inkOf("muffle");
  const cold = theme.night ? "#8fd3ff" : "#2f6fa8";
  let y = notesY + 210 * u;
  say(ctx, theme, u, "Warmth at each stop", notesX, y, { size: 17, weight: 700, colour: theme.soft, tracking: 0.1, caps: true });
  say(ctx, theme, u, `Try ${Math.min(margin.used + 1, margin.tries)} of ${margin.tries}`, notesX + notesWidth, y, { size: 17, weight: 700, colour: theme.soft, align: "right", tracking: 0.06, caps: true });
  const box = { x: notesX + 10 * u, y: y + 22 * u, w: notesWidth - 20 * u, h: 120 * u };
  const levels = warmthLevels(scene).slice(-8);
  const lo = Math.min(-1, ...levels.map((l) => l.level));
  const hi = Math.max(2, ...levels.map((l) => l.level));
  const px = (i: number) => box.x + 26 * u + (i * (box.w - 52 * u)) / 7;
  const py = (level: number) => box.y + box.h - 20 * u - ((level - lo) / Math.max(1, hi - lo)) * (box.h - 34 * u);
  for (let k = 0; k <= 3; k++) hairline(ctx, theme, box.x, box.y + 8 * u + (k * (box.h - 22 * u)) / 3, box.w, u, 0.35);
  ctx.save();
  ctx.lineWidth = 3 * u;
  ctx.lineCap = "round";
  levels.forEach((l, i) => {
    if (i === 0) return;
    ctx.strokeStyle = l.warmer === false ? cold : warm;
    ctx.beginPath();
    ctx.moveTo(px(i - 1), py(levels[i - 1].level));
    ctx.lineTo(px(i), py(l.level));
    ctx.stroke();
  });
  levels.forEach((l, i) => {
    ctx.fillStyle = i === 0 ? theme.soft : l.warmer === false ? cold : warm;
    ctx.beginPath();
    ctx.arc(px(i), py(l.level), 6 * u, 0, Math.PI * 2);
    ctx.fill();
    say(ctx, theme, u, l.label, px(i), box.y + box.h + 8 * u, { size: 16, colour: theme.soft, align: "center" });
  });
  ctx.restore();
  say(ctx, theme, u, "warmer", box.x + box.w, box.y + 6 * u, { size: 16, weight: 700, colour: warm, align: "right" });
  say(ctx, theme, u, "colder", box.x + box.w, box.y + box.h - 4 * u, { size: 16, weight: 700, colour: cold, align: "right" });
  y = box.y + box.h + 36 * u;
  const latest = scene.probes[scene.probes.length - 1];
  if (latest) {
    const a = answerOf(n, latest);
    const word = a.live ? "reading…" : latest.marks[0]?.kind === "found" ? "found it!" : a.text;
    say(ctx, theme, u, `${latest.number}.  (${latest.at.x}, ${latest.at.y})`, notesX, y + 10 * u, { size: 25 });
    say(ctx, theme, u, word, notesX + notesWidth, y + 10 * u, { size: 25, weight: 700, colour: a.live ? theme.soft : warm, align: "right" });
    y += 34 * u;
  }
  return groundLeft(n, y + 6 * u, 0.6);
}

/** A thumbnail of the ground still in play, catching up once the effect has played. */
function groundLeft(n: Notes, top: number, share: number): number {
  const { ctx, layout, theme, scene, u } = n;
  const latest = scene.probes[scene.probes.length - 1];
  const caught = !latest || scene.reduced || scene.now - latest.time > theme.settle(latest.tool) * share;
  const cells = caught ? (scene.candidates[0] ?? []) : (scene.candidatesBefore[0] ?? []);
  thumbnail(n, layout.notesX, top, 130 * u, cells);
  say(ctx, theme, u, `${cells.length} square${cells.length === 1 ? "" : "s"} left`, layout.notesX + 154 * u, top + 44 * u, { font: "title", size: 36, weight: 600 });
  return top + 140 * u;
}

function thumbnail(n: Notes, x: number, y: number, side: number, keep: Cell[]) {
  const { ctx, theme, scene, u } = n;
  const cell = side / scene.size;
  const live = new Set(keep.map((c) => `${c.x},${c.y}`));
  ctx.save();
  roundRect(ctx, x - 4 * u, y - 4 * u, side + 8 * u, side + 8 * u, 8 * u);
  ctx.fillStyle = rgba(theme.text, theme.night ? 0.06 : 0.05);
  ctx.fill();
  for (let gy = 0; gy < scene.size; gy++) {
    for (let gx = 0; gx < scene.size; gx++) {
      ctx.fillStyle = live.has(`${gx},${gy}`) ? rgba(theme.accent, theme.night ? 0.85 : 0.7) : rgba(theme.soft, 0.14);
      ctx.fillRect(x + gx * cell + 0.6, y + (scene.size - 1 - gy) * cell + 0.6, cell - 1.2, cell - 1.2);
    }
  }
  ctx.restore();
}

/* ---------- A safari's knapsack ---------- */

function safariNotes(n: Notes, safari: SafariMargin): number {
  const { ctx, layout, theme, scene, u } = n;
  const { notesX, notesY, notesWidth } = layout;
  let y = notesY + 206 * u;
  say(ctx, theme, u, "Actions", notesX, y, { size: 17, weight: 700, colour: theme.soft, tracking: 0.1, caps: true });
  say(ctx, theme, u, `${safari.used} of ${safari.budget}  ·  par ${safari.par}`, notesX + notesWidth, y, { size: 17, weight: 700, colour: theme.soft, align: "right", tracking: 0.06, caps: true });
  y += 32 * u;
  const slot = notesWidth / safari.budget;
  for (let i = 0; i < safari.budget; i++) {
    const c = { x: notesX + slot * (i + 0.5), y };
    const tool = safari.log[i];
    if (tool) theme.icon(ctx, tool, c, Math.min(30 * u, slot * 0.8), 0);
    else {
      ctx.save();
      ctx.strokeStyle = rgba(theme.soft, 0.6);
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.min(8 * u, slot * 0.26), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  y += 36 * u;
  const rowHeight = Math.min(84 * u, (layout.mapY + layout.mapSide - 70 * u - y) / Math.max(1, safari.rows.length));
  safari.rows.forEach((row, i) => {
    const top = y + i * rowHeight;
    const ink = theme.inkOf(row.creature);
    if (row.selected) {
      ctx.save();
      roundRect(ctx, notesX - 12 * u, top, notesWidth + 24 * u, rowHeight - 6 * u, 12 * u);
      ctx.fillStyle = rgba(ink, theme.night ? 0.18 : 0.12);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2 * u;
      ctx.stroke();
      ctx.restore();
    }
    const mid = top + rowHeight * 0.5;
    theme.icon(ctx, row.tool, { x: notesX + 30 * u, y: mid - 4 * u }, Math.min(40 * u, rowHeight * 0.55), still(scene));
    const art = artFor(row.creature);
    theme.portrait(ctx, row.creature, { x: notesX + 96 * u, y: mid + rowHeight * 0.28 }, Math.min(0.3 * u, rowHeight * 0.0042) * (art?.marginScale ?? 1), still(scene), 0);
    const name = creatureName(row.creature);
    say(ctx, theme, u, name, notesX + 150 * u, mid - 6 * u, { size: 25, weight: 700 });
    say(ctx, theme, u, row.clue || "not heard from yet", notesX + 150 * u, mid + 22 * u, { size: 20, colour: row.clue ? ink : theme.soft });
    if (row.left === null) tickMark(ctx, { x: notesX + notesWidth - 14 * u, y: mid - 12 * u }, ink, u);
    else say(ctx, theme, u, `${row.left} sq.`, notesX + notesWidth, mid - 6 * u, { size: 20, colour: theme.soft, align: "right" });
  });
  return y + safari.rows.length * rowHeight;
}

const creatureName = (creature: CreatureId) => {
  const name = artFor(creature)?.caption.split(":")[0].replace("the ", "") ?? creature;
  return name.charAt(0).toUpperCase() + name.slice(1);
};

/* ---------- The aside, the quarry, the keys ---------- */

function aside(n: Notes, margin: Margin, top: number): number {
  const { ctx, layout, theme, u } = n;
  const note = margin.aside;
  if (!note) return top;
  const { notesX, notesWidth } = layout;
  const y = top + 12 * u;
  const lines = lineCount(ctx, theme, u, note.text, { size: 22, width: notesWidth - 40 * u });
  const box = { x: notesX - 4 * u, y, w: notesWidth + 8 * u, h: 62 * u + lines * 22 * 1.25 * u };
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 14 * u);
  ctx.fillStyle = rgba(theme.accent, theme.night ? 0.12 : 0.1);
  ctx.fill();
  ctx.strokeStyle = rgba(theme.accent, 0.7);
  ctx.lineWidth = 1.6 * u;
  ctx.stroke();
  ctx.restore();
  say(ctx, theme, u, note.title, box.x + 20 * u, box.y + 34 * u, { size: 17, weight: 700, colour: theme.accent, tracking: 0.1, caps: true });
  say(ctx, theme, u, note.text, box.x + 20 * u, box.y + 64 * u, { size: 22, width: box.w - 40 * u });
  return box.y + box.h;
}

function quarry(n: Notes, top: number) {
  const { ctx, layout, theme, scene, u } = n;
  const floor = layout.mapY + layout.mapSide - 60 * u;
  const room = floor - top;
  if (room < 96 * u) return;
  const art = artFor(scene.creature);
  if (!art) return;
  const scale = Math.min(1, room / (230 * u)) * art.marginScale * u;
  const y = top + Math.min(room - 46 * u, 150 * u);
  const x = layout.notesX + layout.notesWidth * 0.5;
  theme.portrait(ctx, scene.creature, { x, y }, scale, still(scene), 0);
  say(ctx, theme, u, art.caption, x, y + 42 * u, { size: 21, colour: theme.soft, align: "center", italic: false });
}

function hints(n: Notes, margin: Margin) {
  const { ctx, layout, theme, u } = n;
  const { notesX, mapY, mapSide, notesWidth } = layout;
  hairline(ctx, theme, notesX, mapY + mapSide - 46 * u, notesWidth, u, 0.6);
  const typed = margin.typed;
  const text = typed ? `Square (${typed})  ·  Enter to use it, Backspace to undo` : margin.hints;
  say(ctx, theme, u, text, notesX, mapY + mapSide - 14 * u, { size: 19, colour: typed ? theme.accent : theme.soft, width: notesWidth });
}

/* ---------- A find, as its journal entry ---------- */

function drawFoundEntry(n: Notes, open: number) {
  const { ctx, layout, theme, scene, u } = n;
  const sketch = scene.sketch;
  const entry = sketch ? journalEntry(sketch.creature) : undefined;
  const art = sketch ? artFor(sketch.creature) : undefined;
  if (!sketch || !entry || !art) return;
  const { notesX, notesY, notesWidth, mapY, mapSide } = layout;
  const t = scene.now - sketch.time;
  ctx.save();
  ctx.globalAlpha *= open;
  ctx.translate(0, (1 - open) * 18 * u);
  say(ctx, theme, u, `Found  ·  Field Journal, ${entry.plate}`, notesX, notesY + 18 * u, { size: 19, weight: 700, colour: theme.accent, tracking: 0.12, caps: true });
  hairline(ctx, theme, notesX, notesY + 36 * u, notesWidth, u, 0.8);
  let y = say(ctx, theme, u, entry.name, notesX, notesY + 104 * u, { font: "title", size: 64, weight: 600 });
  y = say(ctx, theme, u, entry.latin, notesX, y - 6 * u, { size: 22, italic: true, colour: theme.soft });
  // The portrait, rising into a pool of light.
  const stage = { x: notesX + notesWidth / 2, y: y + 236 * u };
  const rise = scene.reduced ? 1 : 1 - Math.pow(1 - clamp01(t / 0.9), 3);
  theme.portrait(ctx, sketch.creature, { x: stage.x, y: stage.y + (1 - rise) * 30 * u }, 2.1 * u * art.marginScale, still(scene), 1);
  y = stage.y + 96 * u;
  y = say(ctx, theme, u, sketch.caption, notesX, y, { size: 24, width: notesWidth });
  y = say(ctx, theme, u, sketch.note, notesX, y + 8 * u, { size: 24, weight: 700, colour: theme.accent, width: notesWidth });
  const habit = entry.notes[0];
  const floor = mapY + mapSide - 60 * u;
  const tally = scene.individuals > 1 ? 96 * u : 0;
  if (habit && y + 24 * u + lineCount(ctx, theme, u, habit, { size: 21, width: notesWidth, italic: true }) * 26 * u < floor - tally) say(ctx, theme, u, habit, notesX, y + 24 * u, { size: 21, colour: theme.soft, width: notesWidth, italic: true });
  if (tally) foundTally(n, floor - 18 * u);
  hairline(ctx, theme, notesX, mapY + mapSide - 46 * u, notesWidth, u, 0.6);
  say(ctx, theme, u, scene.reduced ? "Space or click to go on" : "Space or click to skip", notesX, mapY + mapSide - 14 * u, { size: 19, colour: theme.soft });
  ctx.restore();
}

/** A row of small portraits, one per creature hiding: the found ones bright, the rest still shadows. */
function foundTally(n: Notes, base: number) {
  const { ctx, layout, theme, scene, u } = n;
  const { notesX, notesWidth } = layout;
  const count = Math.min(scene.individuals, 6);
  const found = scene.finds.length;
  say(ctx, theme, u, `${found} of ${scene.individuals} found`, notesX, base - 56 * u, { size: 17, weight: 700, colour: theme.soft, tracking: 0.1, caps: true });
  for (let i = 0; i < count; i++) {
    const kind = scene.members?.[i] ?? scene.creature;
    const art = artFor(kind);
    const at = { x: notesX + notesWidth * ((i + 0.5) / Math.max(4, count)), y: base };
    const done = scene.finds.some((f) => f.individual === i);
    ctx.save();
    ctx.globalAlpha *= done ? 1 : 0.22;
    theme.portrait(ctx, kind, at, 0.4 * u * (art?.marginScale ?? 1), still(scene), 0);
    ctx.restore();
    if (done) tickMark(ctx, { x: at.x + 36 * u, y: at.y - 30 * u }, theme.rings[i % theme.rings.length] ?? theme.accent, u);
  }
}
