import { compassAngle, compassTowards, distance, ringCandidates, shownDistance, vaneCandidates, type Cell } from "@/lib/mugwump-co/grid";
import { HURKLE, MUGWUMP, drawCreature, hurkleColours, mugwumpColours } from "../worlds/fieldGuide/creatures";
import { drawFade, drawFireflies, drawGroundArrow, drawKeepOutline, drawPebble, drawPebbleFlight, drawRippleRing, drawSplash, drawVane, type Rect, type RippleRing } from "../worlds/fieldGuide/effects";
import type { FieldPage } from "../worlds/fieldGuide/FieldPage";
import { arc, glow, inkLine, rgba, scratchLayer, stamp, tracePath, wash, type Pt } from "../worlds/fieldGuide/ink";
import { bloomShape, drawJournal, drawPen } from "../worlds/fieldGuide/journal";
import { cellCentre, toPage, type PageLayout } from "../worlds/fieldGuide/layout";
import { inPond } from "../worlds/fieldGuide/marsh";
import { pebblePouch, rule, swatch, tick, write, type Writer } from "../worlds/fieldGuide/notes";

/*
 * The three hero frames, each a little scene on a timeline: (a) a pebble's
 * ripples mid-spread with fireflies gathering where rings cross, (b) the
 * weathervane settling while the ground it rules out fades, (c) a mugwump
 * being sketched into the Field Journal. `still` is the moment the frame is
 * judged at; the live version loops.
 */

export type HeroShot = { still: number; loop: number; paint(page: FieldPage, t: number): void };

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/* ---------- Shared bits of the margin ---------- */

function writerOf(page: FieldPage): Writer {
  return { ctx: page.ctx, palette: page.palette, u: page.layout.unit };
}

function runningHead(w: Writer, page: FieldPage, label: string) {
  const { notesX, notesY, notesWidth } = page.layout;
  write(w, `Mugwump & Co.  ·  ${label}`, notesX, notesY + 18 * w.u, { font: page.fonts.caps, size: 24, colour: w.palette.inkSoft });
  rule(w, notesX, notesY + 34 * w.u, notesWidth, 801, 0.8);
}

function keyHints(w: Writer, page: FieldPage, hints: string) {
  const { notesX, mapY, mapSide, notesWidth } = page.layout;
  rule(w, notesX, mapY + mapSide - 46 * w.u, notesWidth, 802, 0.5);
  write(w, hints, notesX, mapY + mapSide - 14 * w.u, { font: page.fonts.hand, size: 25, colour: w.palette.inkSoft, width: notesWidth });
}

function clipToMap(ctx: CanvasRenderingContext2D, layout: PageLayout) {
  const pad = 9 * layout.unit;
  ctx.beginPath();
  ctx.rect(layout.mapX - pad, layout.mapY - pad, layout.mapSide + pad * 2, layout.mapSide + pad * 2);
  ctx.clip();
}

/* ---------- (a) The ripple ---------- */

const MUGWUMPS: Cell[] = [
  { x: 3, y: 8 },
  { x: 0, y: 6 },
  { x: 9, y: 8 },
  { x: 6, y: 1 },
];
const FIRST_TOSS: Cell = { x: 2, y: 3 };
const SECOND_TOSS: Cell = { x: 5, y: 5 };
const FLIGHT = 0.75;
/** The wavefront slows as it spreads, as real ripples do: radius in cells after `since` seconds. */
const RING_REACH = 6.4;
const RING_EASE = 0.55;
const wavefront = (since: number) => RING_REACH * (1 - Math.exp(-RING_EASE * Math.max(0, since)));
/** When the wavefront reaches a distance, in seconds after the splash. */
const arrivesAt = (d: number) => -Math.log(1 - Math.min(0.999, d / RING_REACH)) / RING_EASE;
const LABEL_ANGLES = [-2.3, 2.6, -0.6, 0.9];

function rippleRings(layout: PageLayout, toss: Cell, since: number, faded: boolean, colours: string[]): RippleRing[] {
  const centre = cellCentre(layout, toss.x, toss.y);
  return MUGWUMPS.map((m, i) => {
    const d = distance(toss, m);
    const travelled = wavefront(since);
    const settled = clamp01((since - arrivesAt(d)) / 0.7);
    return {
      centre,
      radius: Math.min(travelled, d) * layout.cell,
      colour: colours[i],
      settled: faded ? 1 : settled,
      label: shownDistance(toss, m).toFixed(1),
      labelAngle: faded ? LABEL_ANGLES[(i + 2) % 4] : LABEL_ANGLES[i],
      faded,
      seed: 20 + i * 7 + (faded ? 100 : 0),
    };
  });
}

export const rippleShot: HeroShot = {
  still: FLIGHT + 2.75,
  loop: 7.5,
  paint(page, t) {
    const ctx = page.begin();
    const { layout, palette } = page;
    const u = layout.unit;
    const w = writerOf(page);
    const since = t - FLIGHT;
    const target = cellCentre(layout, SECOND_TOSS.x, SECOND_TOSS.y);

    ctx.save();
    clipToMap(ctx, layout);
    // The first toss's pebble and its rings, already read.
    drawPebble(ctx, cellCentre(layout, FIRST_TOSS.x, FIRST_TOSS.y), palette, u);
    rippleRings(layout, FIRST_TOSS, 99, true, palette.rings).forEach((r) => drawRippleRing(ctx, r, palette, u, page.fonts.hand));
    if (since > 0) {
      const rings = rippleRings(layout, SECOND_TOSS, since, false, palette.rings);
      rings.forEach((r) => drawRippleRing(ctx, r, palette, u, page.fonts.hand));
      drawSplash(ctx, target, since, palette, layout.cell, u);
      plopMark(ctx, page, target, since);
      // Fireflies gather on every cell both of a mugwump's rings pass through.
      MUGWUMPS.forEach((m, i) => {
        const d = distance(SECOND_TOSS, m);
        const age = since - arrivesAt(d);
        if (age <= 0) return;
        const tosses = [FIRST_TOSS, SECOND_TOSS].map((at) => ({ at, shown: shownDistance(at, m) }));
        ringCandidates(10, tosses).forEach((cell, k) => {
          const home = cellCentre(layout, cell.x, cell.y);
          drawFireflies(ctx, { home, age, count: 7, seed: 40 + i * 10 + k, spread: layout.cell * 0.36, origin: { x: (home.x + target.x) / 2, y: (home.y + target.y) / 2 }, colour: palette.rings[i] }, palette, u);
        });
      });
    }
    ctx.restore();
    if (since <= 0) {
      drawPebbleFlight(ctx, pouchPebble(page, 1), target, clamp01(t / FLIGHT), palette, u);
    } else {
      drawPebbleFlight(ctx, pouchPebble(page, 1), target, 1, palette, u, clamp01(1 - since / 2.5) * 0.8);
    }
    rippleNotes(page, w, since);
  },
};

/** Where the pebble went in: small rings that keep lapping at the spot. */
function plopMark(ctx: CanvasRenderingContext2D, page: FieldPage, at: Pt, since: number) {
  const { palette, layout } = page;
  const u = layout.unit;
  for (let k = 0; k < 3; k++) {
    const phase = (since * 0.9 + k / 3) % 1;
    const r = layout.cell * (0.08 + 0.3 * phase);
    inkLine(ctx, arc(at.x, at.y, r, r * 0.62, 0, Math.PI * 2, 30), { color: palette.night ? palette.ink : palette.waterDeep, width: 1.6 * u, wobble: 0.3, seed: 700 + k, alpha: (1 - phase) * 0.9 });
  }
}

function pouchPebble(page: FieldPage, index: number): Pt {
  const { notesX, notesY, unit: u } = page.layout;
  return { x: notesX + 14 * u + index * 40 * u, y: notesY + 198 * u };
}

function rippleNotes(page: FieldPage, w: Writer, since: number) {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  runningHead(w, page, "The Mugwump Hunt");
  let y = write(w, "Four in the marsh", notesX, notesY + 96 * u, { font: page.fonts.plate, size: 58 });
  y = write(w, "Toss a pebble, then read the ripples.", notesX, y + 2 * u, { font: page.fonts.hand, size: 31, colour: palette.inkSoft });
  pebblePouch(w, notesX + 14 * u, notesY + 198 * u, 10, since > 0 ? 2 : 1, 40 * u);
  write(w, since > 0 ? "8 pebbles left" : "9 pebbles left", notesX + notesWidth, notesY + 206 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, align: "right" });

  y = notesY + 262 * u;
  write(w, "Distance from each pebble", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, "1st", notesX + notesWidth * 0.62, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "center" });
  write(w, "2nd", notesX + notesWidth * 0.86, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "center" });
  y += 16 * u;
  MUGWUMPS.forEach((m, i) => {
    const row = y + 30 * u + i * 52 * u;
    swatch(w, { x: notesX + 14 * u, y: row - 9 * u }, palette.rings[i], 3 + i);
    write(w, `Mugwump no. ${i + 1}`, notesX + 40 * u, row, { font: page.fonts.hand, size: 33 });
    write(w, shownDistance(FIRST_TOSS, m).toFixed(1), notesX + notesWidth * 0.62, row, { font: page.fonts.hand, size: 33, colour: palette.rings[i], align: "center" });
    const stopped = since >= arrivesAt(distance(SECOND_TOSS, m));
    write(w, stopped ? shownDistance(SECOND_TOSS, m).toFixed(1) : "…", notesX + notesWidth * 0.86, row, { font: page.fonts.hand, size: 33, colour: palette.rings[i], align: "center" });
    rule(w, notesX, row + 16 * u, notesWidth, 810 + i, 0.25);
  });
  y += 30 * u + 4 * 52 * u + 22 * u;
  // A boxed aside, as if pencilled in later.
  const box = { x: notesX, y, w: notesWidth, h: 128 * u };
  inkLine(w.ctx, [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + 2 * u }, { x: box.x + box.w - 2 * u, y: box.y + box.h }, { x: box.x + 1 * u, y: box.y + box.h - 1 * u }, { x: box.x, y: box.y }], {
    color: palette.accent,
    width: 1.6 * u,
    wobble: 1.2 * u,
    seed: 820,
  });
  write(w, "Field tip", box.x + 18 * u, box.y + 34 * u, { font: page.fonts.caps, size: 22, colour: palette.accent });
  write(w, "Two rings of one colour cross in at most two places, and the mugwump is in one of them. The fireflies know.", box.x + 18 * u, box.y + 66 * u, {
    font: page.fonts.hand,
    size: 28,
    width: box.w - 36 * u,
  });
  const sketchY = y + box.h + 112 * u;
  drawCreature(w.ctx, MUGWUMP, mugwumpColours(palette), palette, { x: notesX + notesWidth * 0.5, y: sketchY, scale: 0.95 * u, peeking: true });
  write(w, "the mugwump: all ears, keeps in fours", notesX + notesWidth * 0.5, sketchY + 40 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, align: "center" });
  keyHints(w, page, "Click a square to toss  ·  arrows, Enter  ·  Esc pauses");
}

/* ---------- (b) The weathervane ---------- */

const HURKLE_AT: Cell = { x: 8, y: 1 };
const FIRST_VANE: Cell = { x: 4, y: 5 };
const SECOND_VANE: Cell = { x: 7, y: 3 };
const PLANT = 0.35;

function keepRect(layout: PageLayout, cells: Cell[]): Rect {
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  const a = toPage(layout, Math.min(...xs), Math.max(...ys) + 1);
  const b = toPage(layout, Math.max(...xs) + 1, Math.min(...ys));
  return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
}

/** How far the pointer is from its final heading, τ seconds after it was let go: a spin that runs down, then a wobble. */
function vaneOffset(tau: number): number {
  if (tau <= 0) return Math.PI * 7;
  return Math.PI * 7 * Math.exp(-2.4 * tau) + 0.55 * Math.exp(-1.4 * tau) * Math.sin(7 * tau);
}

export const vaneShot: HeroShot = {
  still: PLANT + 1.6,
  loop: 7,
  paint(page, t) {
    const ctx = page.begin();
    const { layout, palette } = page;
    const u = layout.unit;
    const w = writerOf(page);
    const readings = [FIRST_VANE, SECOND_VANE].map((at) => ({ at, points: compassTowards(at, HURKLE_AT) }));
    const before = keepRect(layout, vaneCandidates(10, readings.slice(0, 1)));
    const after = keepRect(layout, vaneCandidates(10, readings));
    const map: Rect = { x: layout.mapX, y: layout.mapY, w: layout.mapSide, h: layout.mapSide };
    const tau = t - PLANT;
    const heading = compassAngle(readings[1].points!);
    const offset = vaneOffset(tau);
    const spin = (vaneOffset(tau - 0.016) - offset) / 0.016;
    const settled = Math.abs(offset) < 0.2;
    const fade = clamp01((tau - 1.1) / 1.4);
    const base = cellCentre(layout, SECOND_VANE.x, SECOND_VANE.y);

    ctx.save();
    clipToMap(ctx, layout);
    drawFade(ctx, map, before, fade > 0 ? after : before, base, fade, palette, u);
    drawKeepOutline(ctx, before, palette, u, palette.inkSoft, 0.5 * (1 - fade));
    drawKeepOutline(ctx, after, palette, u, palette.accent, easeOut((fade - 0.3) / 0.6));
    // The first vane, left standing small where it was planted.
    smallVaneMarker(ctx, page, FIRST_VANE, compassAngle(readings[0].points!));
    drawGroundArrow(ctx, base, heading, layout.cell * 2.2, easeOut((tau - 1.0) / 0.5), palette, u, palette.accent);
    ctx.restore();
    const drop = easeOut(t / PLANT);
    const tail = hurkleColours(palette);
    drawVane(ctx, { base: { x: base.x, y: base.y - (1 - drop) * layout.cell * 0.6 }, heading: heading + offset, spin, cell: layout.cell }, palette, u, page.fonts.caps, { light: tail.furLight, band: tail.band });
    if (tau > 0 && tau < 1.2) creakMarks(ctx, page, base, tau);
    const reading = settled ? "south-east again!" : Math.abs(offset) < 1.2 ? "settling…" : "spinning…";
    vaneNotes(page, w, reading, settled, fade);
  },
};

function smallVaneMarker(ctx: CanvasRenderingContext2D, page: FieldPage, cell: Cell, heading: number) {
  const { layout, palette } = page;
  const u = layout.unit;
  const p = cellCentre(layout, cell.x, cell.y);
  const top = { x: p.x, y: p.y - layout.cell * 0.55 };
  inkLine(ctx, [p, top], { color: palette.ink, width: 2 * u, wobble: 0.3, seed: 860 });
  const d = { x: Math.cos(heading) * layout.cell * 0.32, y: -Math.sin(heading) * layout.cell * 0.32 * 0.42 };
  inkLine(ctx, [{ x: top.x - d.x, y: top.y - d.y }, { x: top.x + d.x, y: top.y + d.y }], { color: palette.ink, width: 2 * u, wobble: 0.3, seed: 861 });
  const flag = [top, { x: top.x - d.x * 0.6, y: top.y - d.y * 0.6 - 9 * u }, { x: top.x - d.x, y: top.y - d.y - 4 * u }, { x: top.x - d.x, y: top.y - d.y }];
  wash(ctx, flag, palette.rings[0], { alpha: 0.9, bleed: 0.4 * u, seed: 862, coats: 1, rim: 0.3 });
  write({ ctx, palette, u }, "1", p.x + 12 * u, p.y + 24 * u, { font: page.fonts.hand, size: 28, colour: palette.inkSoft });
}

/** Little curved ticks round the pivot: the creak of a turning vane. */
function creakMarks(ctx: CanvasRenderingContext2D, page: FieldPage, base: Pt, tau: number) {
  const { layout, palette } = page;
  const u = layout.unit;
  const pivot = { x: base.x, y: base.y - layout.cell * 2.5 };
  const alpha = clamp01(1 - tau / 1.2);
  for (let k = 0; k < 3; k++) {
    const r = layout.cell * (0.95 + k * 0.12);
    inkLine(ctx, arc(pivot.x, pivot.y, r, r * 0.55, -0.5 + k * 0.08, 0.1 + k * 0.08, 10), { color: palette.inkSoft, width: 1.6 * u, wobble: 0.3, seed: 870 + k, taper: true, alpha });
    inkLine(ctx, arc(pivot.x, pivot.y, r, r * 0.55, Math.PI - 0.1 - k * 0.08, Math.PI + 0.5 - k * 0.08, 10), { color: palette.inkSoft, width: 1.6 * u, wobble: 0.3, seed: 880 + k, taper: true, alpha });
  }
}

function vaneNotes(page: FieldPage, w: Writer, reading: string, settled: boolean, fade: number) {
  const { notesX, notesY, notesWidth } = page.layout;
  const { palette } = page;
  const u = w.u;
  runningHead(w, page, "The Hurkle Hunt");
  let y = write(w, "One quick hurkle", notesX, notesY + 96 * u, { font: page.fonts.plate, size: 58 });
  y = write(w, "Plant the vane. It points the way.", notesX, y + 2 * u, { font: page.fonts.hand, size: 31, colour: palette.inkSoft });

  y = notesY + 200 * u;
  write(w, "Readings", notesX, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft });
  write(w, "Try 2 of 5", notesX + notesWidth, y, { font: page.fonts.caps, size: 22, colour: palette.inkSoft, align: "right" });
  y += 46 * u;
  write(w, "1.  Square (4, 5)", notesX, y, { font: page.fonts.hand, size: 33 });
  write(w, "south-east", notesX + notesWidth, y, { font: page.fonts.hand, size: 33, colour: palette.accent, align: "right" });
  rule(w, notesX, y + 16 * u, notesWidth, 840, 0.25);
  y += 52 * u;
  write(w, "2.  Square (7, 3)", notesX, y, { font: page.fonts.hand, size: 33 });
  write(w, reading, notesX + notesWidth, y, { font: page.fonts.hand, size: 33, colour: settled ? palette.accent : palette.inkSoft, align: "right" });
  rule(w, notesX, y + 16 * u, notesWidth, 841, 0.25);
  y += 64 * u;

  // A thumbnail of the ground still in play.
  const thumb = { x: notesX, y, side: 150 * u };
  const cell = thumb.side / 10;
  const readings = [FIRST_VANE, SECOND_VANE].map((at) => ({ at, points: compassTowards(at, HURKLE_AT) }));
  const keep = vaneCandidates(10, fade > 0.15 ? readings : readings.slice(0, 1));
  for (let gy = 0; gy < 10; gy++) {
    for (let gx = 0; gx < 10; gx++) {
      const live = keep.some((c) => c.x === gx && c.y === gy);
      w.ctx.fillStyle = live ? rgba(palette.accent, palette.night ? 0.7 : 0.55) : rgba(palette.inkSoft, 0.12);
      w.ctx.fillRect(thumb.x + gx * cell + 1, thumb.y + (9 - gy) * cell + 1, cell - 2, cell - 2);
    }
  }
  inkLine(w.ctx, [{ x: thumb.x, y: thumb.y }, { x: thumb.x + thumb.side, y: thumb.y }, { x: thumb.x + thumb.side, y: thumb.y + thumb.side }, { x: thumb.x, y: thumb.y + thumb.side }, { x: thumb.x, y: thumb.y }], {
    color: palette.ink,
    width: 1.4 * u,
    wobble: 0.5 * u,
    seed: 850,
  });
  write(w, `${keep.length} squares left`, thumb.x + thumb.side + 24 * u, thumb.y + 46 * u, { font: page.fonts.plate, size: 40 });
  write(w, "Three tries to go, and a careful hunter never needs more than four in all.", thumb.x + thumb.side + 24 * u, thumb.y + 86 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, width: notesWidth - thumb.side - 24 * u });

  // The quarry, sketched in the margin.
  const sketchY = thumb.y + thumb.side + 150 * u;
  drawCreature(w.ctx, HURKLE, hurkleColours(palette), palette, { x: notesX + notesWidth * 0.52, y: sketchY, scale: 1.05 * u });
  write(w, "the hurkle: striped tail, never still", notesX + notesWidth * 0.5, sketchY + 42 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, align: "center" });
  keyHints(w, page, "Click a square to plant  ·  arrows, Enter  ·  Esc pauses");
}

/* ---------- (c) The find, sketched into the journal ---------- */

const FOUND: Cell = { x: 7, y: 7 };
const INK_TIME = 3.6;

export const journalShot: HeroShot = {
  still: 2.75,
  loop: 7,
  paint(page, t) {
    const ctx = page.begin();
    const { layout, palette } = page;
    const u = layout.unit;
    // On the map beneath, the mugwump that was just found, still peeking out.
    const at = cellCentre(layout, FOUND.x, FOUND.y);
    drawCreature(ctx, MUGWUMP, mugwumpColours(palette), palette, { x: at.x, y: at.y + layout.cell * 0.22, scale: layout.cell * 0.0062, peeking: inPond(FOUND.x + 0.5, FOUND.y + 0.5), halo: 0.8 });
    page.dim(palette.night ? 0.45 : 0.3);

    const width = layout.width * 0.8;
    const height = layout.height * 0.84;
    const spread = { x: (layout.width - width) / 2, y: (layout.height - height) / 2 + 10 * u, width, height, tilt: -0.012 };
    drawJournal(ctx, spread, palette, u, (pages) => {
      const w: Writer = { ctx, palette, u };
      journalText(page, w, pages.left);
      const sketch = pages.right;
      const centre = { x: sketch.x + sketch.w * 0.5, y: sketch.y + sketch.h * 0.64 };
      const scale = sketch.w * 0.0039;
      const ink = clamp01(t / INK_TIME);
      const bloom = clamp01((t - 1.5) / 3);
      // The colour blooms out from the middle, only where there is already ink to hold it.
      const lctx = scratchLayer("hero-bloom", ctx);
      drawCreature(lctx, MUGWUMP, mugwumpColours(palette), palette, { x: centre.x, y: centre.y, scale, ink: 0, washes: 1 });
      lctx.globalCompositeOperation = "destination-in";
      lctx.filter = `blur(${Math.round(10 * u)}px)`;
      tracePath(lctx, bloomShape({ x: centre.x, y: centre.y - 40 * scale }, 170 * scale * bloom, 931));
      lctx.fill();
      stamp(ctx, lctx);
      // Water lines round it, drawn first by the pen.
      const water = clamp01(ink * 6);
      inkLine(ctx, arc(centre.x, centre.y + 8 * scale, 95 * scale * water, 12 * scale, Math.PI * 0.05, Math.PI * 0.95, 30), { color: palette.inkSoft, width: 1.6 * scale, wobble: 0.6, seed: 940, taper: true });
      inkLine(ctx, arc(centre.x, centre.y + 12 * scale, 122 * scale * water, 20 * scale, Math.PI * 0.12, Math.PI * 0.88, 30), { color: palette.inkSoft, width: 1.2 * scale, wobble: 0.6, seed: 941, taper: true, alpha: 0.7 });
      const tip = drawCreature(ctx, MUGWUMP, mugwumpColours(palette), palette, { x: centre.x, y: centre.y, scale, ink, washes: 0 });
      if (tip) drawPen(ctx, tip, palette, u);
      write(w, "Fig. 1", sketch.x + 90 * u, sketch.y + 82 * u, { font: page.fonts.plate, size: 40 });
      write(w, "No. 3, as first seen: peeking from the pond at square (7, 7), ears up.", sketch.x + 90 * u, sketch.y + 122 * u, {
        font: page.fonts.hand,
        size: 30,
        colour: palette.inkSoft,
        width: sketch.w - 330 * u,
      });
      const caption = sketch.y + sketch.h - 52 * u;
      write(w, "drawn from life, morning, pebble six", sketch.x + sketch.w / 2, caption, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, align: "center" });
    });
  },
};

function journalText(page: FieldPage, w: Writer, area: { x: number; y: number; w: number; h: number }) {
  const { palette } = page;
  const u = w.u;
  const x = area.x + 64 * u;
  const width = area.w - 120 * u;
  write(w, "Field Journal  ·  Plate I", x, area.y + 70 * u, { font: page.fonts.caps, size: 24, colour: palette.inkSoft });
  let y = write(w, "The Mugwump", x, area.y + 146 * u, { font: page.fonts.plate, size: 76 });
  y = write(w, "Auricula palustris, the marsh-ear", x, y - 6 * u, { font: page.fonts.plate, italic: true, size: 30, colour: palette.inkSoft });
  rule(w, x, y + 6 * u, width, 950);
  y = write(
    w,
    "Round, mossy and mostly ears. Lives in the pond and in old holes in the meadow, and comes up whenever something goes plop nearby, to see what it was.",
    x,
    y + 58 * u,
    { font: page.fonts.hand, size: 33, width },
  );
  y = write(w, "Shy, but never far from the others: they keep in fours. Two will sometimes share one hole and nobody minds.", x, y + 16 * u, { font: page.fonts.hand, size: 33, width });
  y += 30 * u;
  const stats: [string, string][] = [
    ["Found", "4 of 4"],
    ["Fewest pebbles", "6"],
    ["Quickest", "1 min 42 s"],
  ];
  stats.forEach(([label, value], i) => {
    const row = y + i * 48 * u;
    write(w, label, x, row, { font: page.fonts.caps, size: 24, colour: palette.inkSoft });
    write(w, value, x + width, row, { font: page.fonts.hand, size: 34, align: "right" });
    rule(w, x, row + 14 * u, width, 960 + i, 0.3);
  });
  // Four little heads, one per mugwump found, each ticked off.
  const row = Math.min(area.y + area.h - 90 * u, y + 3 * 48 * u + 80 * u);
  for (let i = 0; i < 4; i++) {
    const cx = x + width * (0.12 + i * 0.25);
    glow(w.ctx, cx, row - 18 * u, 46 * u, palette.night ? "#7dffb0" : "#fff2c2", 0.5);
    drawCreature(w.ctx, MUGWUMP, mugwumpColours(palette), palette, { x: cx, y: row, scale: 0.42 * u, peeking: true });
    tick(w, { x: cx + 40 * u, y: row - 4 * u }, 970 + i, palette.rings[i]);
  }
}

export const HERO_SHOTS: Record<string, HeroShot> = { ripple: rippleShot, vane: vaneShot, journal: journalShot };
