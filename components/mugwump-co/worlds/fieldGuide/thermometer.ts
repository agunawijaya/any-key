import { arc, blob, glow, inkLine, rgba, scratchLayer, stamp, tracePath, wash, type Pt } from "./ink";
import { scatter } from "./noise";
import type { FieldPalette } from "./palette";

/*
 * The muffle's thermometer: the glass itself, the line of equal warmth
 * halfway between where you stood and where you stand, the warm breath that
 * washes over the side the muffle is on and the frost that creeps over the
 * other. Also the camp the first reading is compared with, and the
 * footprints from one stop to the next.
 */

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

export type Warmth = "warmer" | "colder" | "same";

export type Rect = { x: number; y: number; w: number; h: number };

export function thermoInks(palette: FieldPalette) {
  return palette.night
    ? { glass: "#eaf4ff", liquid: "#ff6a55", brass: "#d9a441", warm: "#ff8a62", warmCore: "#ffc27a", frost: "#a9d8ff", frostInk: "#dff3ff", line: "#e3b6ff", canvas: "#cfc6a8" }
    : { glass: "#fbfdff", liquid: "#cf3324", brass: "#a8741f", warm: "#ff9a52", warmCore: "#ffc78a", frost: "#cfe7f6", frostInk: "#4d86b3", line: "#8a3fa0", canvas: "#efe2bf" };
}

/** A glass thermometer pushed into the ground at `base`; `level` (0 to 1) is how high the red runs up the tube. */
export function drawThermometer(ctx: CanvasRenderingContext2D, base: Pt, cell: number, palette: FieldPalette, u: number, level: number) {
  const ink = thermoInks(palette);
  const bulbR = cell * 0.19;
  const bulb = { x: base.x, y: base.y - bulbR * 0.9 };
  const half = cell * 0.075;
  const bottom = bulb.y - bulbR * 0.7;
  const top = base.y - cell * 1.75;
  ctx.save();
  // Its shadow, and the earth heaped round its foot.
  wash(ctx, blob(base.x + cell * 0.5, base.y + cell * 0.05, cell * 0.55, cell * 0.07, 541, 0.2, 24), palette.night ? "#02040f" : "#4b5a3a", { alpha: 0.3, bleed: 2 * u, seed: 542, coats: 2, rim: 0 });
  const mound = arc(base.x, base.y + 2 * u, cell * 0.3, cell * 0.1, Math.PI, Math.PI * 2, 16);
  wash(ctx, [...mound, { x: base.x + cell * 0.3, y: base.y + 3 * u }], palette.meadowDry, { alpha: 0.9, bleed: 1 * u, seed: 543, coats: 2, rim: 0.4 });
  inkLine(ctx, mound, { color: palette.ink, width: 1.5 * u, wobble: 0.4, seed: 544, taper: true });
  // The glass: a tube with a round top, and the bulb.
  const tube = [...arc(base.x, top + half, half, half, Math.PI, Math.PI * 2, 10), { x: base.x + half, y: bottom }, { x: base.x - half, y: bottom }];
  wash(ctx, tube, ink.glass, { alpha: palette.night ? 0.35 : 0.85, bleed: 0.4 * u, seed: 545, coats: 1, rim: 0.2 });
  // The red: always in the bulb, up the tube as far as `level`.
  const runTo = bottom - (bottom - top - half * 2) * clamp01(level);
  const column = [{ x: base.x - half * 0.45, y: bottom + 2 * u }, { x: base.x - half * 0.45, y: runTo }, { x: base.x + half * 0.45, y: runTo }, { x: base.x + half * 0.45, y: bottom + 2 * u }];
  if (palette.night) glow(ctx, base.x, (runTo + bottom) / 2, cell * 0.35, ink.liquid, 0.35);
  wash(ctx, column, ink.liquid, { alpha: 0.95, bleed: 0.3 * u, seed: 546, coats: 1, rim: 0 });
  const bulbShape = blob(bulb.x, bulb.y, bulbR, bulbR, 547, 0.03, 24);
  wash(ctx, bulbShape, ink.liquid, { alpha: 0.95, bleed: 0.4 * u, seed: 548, coats: 2, rim: 0.4 });
  if (palette.inkGlow) {
    ctx.shadowColor = rgba(palette.inkGlow, 0.6);
    ctx.shadowBlur = 5 * u;
  }
  inkLine(ctx, [...arc(base.x, top + half, half, half, Math.PI, Math.PI * 2, 10), { x: base.x + half, y: bottom }], { color: palette.ink, width: 1.5 * u, wobble: 0.3, seed: 549 });
  inkLine(ctx, [{ x: base.x - half, y: top + half }, { x: base.x - half, y: bottom }], { color: palette.ink, width: 1.5 * u, wobble: 0.3, seed: 550 });
  inkLine(ctx, bulbShape, { color: palette.ink, width: 1.6 * u, wobble: 0.3, seed: 551 });
  ctx.shadowBlur = 0;
  // A glint down the glass, and the scale along its side.
  inkLine(ctx, [{ x: base.x - half * 0.55, y: top + half * 2.5 }, { x: base.x - half * 0.55, y: bottom - half }], { color: "#ffffff", width: 1.3 * u, wobble: 0.1, seed: 552, alpha: 0.8 });
  const marks = 12;
  for (let k = 0; k <= marks; k++) {
    const y = bottom - ((bottom - top - half * 3) * k) / marks;
    const long = k % 4 === 0;
    inkLine(ctx, [{ x: base.x + half * 1.3, y }, { x: base.x + half * (long ? 2.6 : 1.9), y }], { color: palette.inkSoft, width: (long ? 1.3 : 0.9) * u, wobble: 0.1, seed: 560 + k });
  }
  // A brass ring and a loop at the top, for hanging it on a hook at camp.
  const ring = blob(base.x, top + half * 0.4, half * 1.35, half * 0.55, 575, 0.04, 16);
  wash(ctx, ring, ink.brass, { alpha: 0.95, bleed: 0.3 * u, seed: 576, coats: 1, rim: 0.4 });
  inkLine(ctx, ring, { color: palette.ink, width: 1.2 * u, wobble: 0.2, seed: 577 });
  inkLine(ctx, arc(base.x, top - half * 0.9, half * 0.8, half * 1.1, Math.PI * 0.9, Math.PI * 2.1, 12), { color: palette.ink, width: 1.3 * u, wobble: 0.2, seed: 578 });
  ctx.restore();
}

/** The reading in a quick hand beside the thermometer, with an arrow the way the red went. */
export function drawReadingWord(ctx: CanvasRenderingContext2D, at: Pt, answer: Warmth, written: number, palette: FieldPalette, u: number, hand: string) {
  if (written <= 0) return;
  const ink = thermoInks(palette);
  const word = answer === "same" ? "just as warm" : `${answer}!`;
  const colour = answer === "warmer" ? (palette.night ? ink.warmCore : ink.liquid) : answer === "colder" ? ink.frostInk : ink.line;
  ctx.save();
  ctx.font = `${Math.round(40 * u)}px ${hand}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const shown = word.slice(0, Math.ceil(word.length * clamp01(written)));
  ctx.strokeStyle = rgba(palette.paper, 0.9);
  ctx.lineWidth = 7 * u;
  ctx.strokeText(shown, at.x + 30 * u, at.y);
  if (palette.night) {
    ctx.shadowColor = rgba(colour, 0.8);
    ctx.shadowBlur = 8 * u;
  }
  ctx.fillStyle = colour;
  ctx.fillText(shown, at.x + 30 * u, at.y);
  ctx.restore();
  if (answer === "same") return;
  const up = answer === "warmer" ? -1 : 1;
  const grow = easeOut(written * 1.5);
  const tail = { x: at.x + 12 * u, y: at.y - up * 18 * u };
  const tip = { x: at.x + 12 * u, y: at.y - up * 18 * u + up * 38 * u * grow };
  inkLine(ctx, [tail, tip], { color: colour, width: 3 * u, wobble: 0.3, seed: 640, taper: true });
  if (grow > 0.8) inkLine(ctx, [{ x: tip.x - 8 * u, y: tip.y - up * 9 * u }, tip, { x: tip.x + 8 * u, y: tip.y - up * 9 * u }], { color: colour, width: 2.8 * u, wobble: 0.2, seed: 641 });
}

/** The line where it is just as warm as at the last stop: halfway between the two places, square across. */
export type WarmthLine = { mid: Pt; normal: Pt };

export function warmthLine(here: Pt, before: Pt): WarmthLine {
  const dx = here.x - before.x;
  const dy = here.y - before.y;
  const n = Math.hypot(dx, dy) || 1;
  return { mid: { x: (here.x + before.x) / 2, y: (here.y + before.y) / 2 }, normal: { x: dx / n, y: dy / n } };
}

/** The part of `map` on one side of the line: +1 is the side `here` is on. */
export function sideOf(map: Rect, line: WarmthLine, side: 1 | -1): Pt[] {
  const corners = [
    { x: map.x, y: map.y },
    { x: map.x + map.w, y: map.y },
    { x: map.x + map.w, y: map.y + map.h },
    { x: map.x, y: map.y + map.h },
  ];
  const along = (p: Pt) => side * ((p.x - line.mid.x) * line.normal.x + (p.y - line.mid.y) * line.normal.y);
  const out: Pt[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4];
    const da = along(a);
    const db = along(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  });
  return out;
}

/** Where the line crosses the map: its two ends. */
export function lineAcross(map: Rect, line: WarmthLine): [Pt, Pt] | null {
  const ends = sideOf(map, line, 1).filter((p) => Math.abs((p.x - line.mid.x) * line.normal.x + (p.y - line.mid.y) * line.normal.y) < 0.5);
  return ends.length >= 2 ? [ends[0], ends[ends.length - 1]] : null;
}

export type WarmthReading = {
  here: Pt;
  before: Pt;
  answer: Warmth;
  /** Seconds since the reading; a few seconds in, it has settled. */
  age: number;
  /** An earlier reading: its cold side stays frosted, quietly. */
  faded: boolean;
  seed: number;
  /** Outlines of open water: the warmth only lightens it, so the pond never goes muddy. */
  water?: Pt[][];
  /** No frost: on a safari's shared map it would seem to rule out every creature. */
  frostless?: boolean;
};

/**
 * The reading as weather on the page. The muffle's side warms, breathing out
 * from whichever stop is nearer to it; frost grows over the other side
 * from the line outwards. A "same" frosts both sides and lights the line.
 */
export function drawWarmth(ctx: CanvasRenderingContext2D, reading: WarmthReading, map: Rect, palette: FieldPalette, u: number) {
  const ink = thermoInks(palette);
  const line = warmthLine(reading.here, reading.before);
  const warmSide: 1 | -1 | 0 = reading.answer === "warmer" ? 1 : reading.answer === "colder" ? -1 : 0;
  const t = reading.faded ? 99 : reading.age;
  const breath = easeOut((t - 0.5) / 1.4);
  const freeze = easeOut((t - 0.5) / 1.4);
  const reach = Math.hypot(map.w, map.h);

  // Frost on whatever side the muffle is not.
  for (const side of [1, -1] as const) {
    if (side === warmSide || reading.frostless) continue;
    const layer = scratchLayer("frost", ctx);
    const area = sideOf(map, line, side);
    if (area.length < 3) continue;
    layer.save();
    tracePath(layer, area);
    layer.clip();
    const depth = Math.max(1, reach * 0.8 * freeze);
    const far = { x: line.mid.x + line.normal.x * side * depth, y: line.mid.y + line.normal.y * side * depth };
    const g = layer.createLinearGradient(line.mid.x, line.mid.y, far.x, far.y);
    const a = palette.night ? 0.2 : 0.42;
    g.addColorStop(0, rgba(ink.frost, a * 1.3));
    g.addColorStop(0.12, rgba(ink.frost, a));
    g.addColorStop(0.85, rgba(ink.frost, a * 0.8));
    g.addColorStop(1, rgba(ink.frost, 0));
    layer.fillStyle = g;
    layer.fillRect(map.x, map.y, map.w, map.h);
    drawFrostFerns(layer, line, side, map, freeze, reading.faded, palette, u, reading.seed);
    layer.restore();
    ctx.save();
    ctx.globalCompositeOperation = palette.night ? "screen" : "source-over";
    stamp(ctx, layer, reading.faded ? 0.8 : 1);
    ctx.restore();
  }
  if (warmSide === 0 || reading.faded) return;
  // The warm breath: a wave of warm colour rolling out from the nearer stop
  // across the muffle's side, then a glow that stays round the thermometer.
  const origin = warmSide === 1 ? reading.here : reading.before;
  const area = sideOf(map, line, warmSide);
  if (area.length < 3) return;
  const layer = scratchLayer("warm", ctx);
  layer.save();
  tracePath(layer, area);
  layer.clip();
  const wave = Math.max(0, t - 0.4);
  const front = reach * 0.26 * wave;
  const width = reach * 0.16;
  const fading = clamp01(1 - front / (reach * 1.1));
  if (fading > 0 && front > 0) {
    const g = layer.createRadialGradient(origin.x, origin.y, Math.max(0, front - width), origin.x, origin.y, front + width * 0.35);
    g.addColorStop(0, rgba(ink.warm, 0));
    g.addColorStop(0.7, rgba(ink.warmCore, 0.85 * fading));
    g.addColorStop(1, rgba(ink.warm, 0));
    layer.fillStyle = g;
    layer.fillRect(map.x, map.y, map.w, map.h);
  }
  const stay = map.w * 0.3;
  const glowFill = layer.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, stay);
  glowFill.addColorStop(0, rgba(ink.warmCore, 0.9 * breath));
  glowFill.addColorStop(0.5, rgba(ink.warm, 0.35 * breath));
  glowFill.addColorStop(1, rgba(ink.warm, 0));
  layer.fillStyle = glowFill;
  layer.fillRect(map.x, map.y, map.w, map.h);
  layer.restore();
  if (palette.night) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    stamp(ctx, layer, 0.75);
    ctx.restore();
  } else {
    // On paper the warmth is a wash laid over the land; over water it only lightens, so the pond stays clear.
    const water = reading.water ?? [];
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    stamp(ctx, layer, 0.7);
    ctx.restore();
    if (water.length) {
      layer.save();
      layer.setTransform(ctx.getTransform());
      layer.globalCompositeOperation = "destination-out";
      water.forEach((shape) => {
        tracePath(layer, shape);
        layer.fill();
      });
      layer.restore();
    }
    stamp(ctx, layer, 0.32);
  }
  drawShimmer(ctx, origin, map, line, warmSide, t, breath, palette, u);
}

/** Feathers of frost growing off the line into the cold side, a rime along the line, and loose crystals further out. */
function drawFrostFerns(ctx: CanvasRenderingContext2D, line: WarmthLine, side: 1 | -1, map: Rect, grown: number, faded: boolean, palette: FieldPalette, u: number, seed: number) {
  if (grown <= 0) return;
  const ink = thermoInks(palette);
  const ends = lineAcross(map, line);
  if (!ends) return;
  const [a, b] = ends;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const along = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
  const into = { x: line.normal.x * side, y: line.normal.y * side };
  const rand = scatter(seed + 300);
  const fade = faded ? 0.55 : 1;
  const pen = { color: ink.frostInk, wobble: 0.25, taper: true } as const;
  // Rime: tiny crystals packed along the line itself.
  for (let s = 0; s < length * Math.min(1, grown * 1.6); s += 7 * u) {
    const depth = rand() * 12 * u;
    const p = { x: a.x + along.x * s + into.x * (4 * u + depth), y: a.y + along.y * s + into.y * (4 * u + depth) };
    const r = (1.5 + rand() * 2.5) * u;
    const ang = rand() * Math.PI;
    inkLine(ctx, [{ x: p.x - Math.cos(ang) * r, y: p.y - Math.sin(ang) * r }, { x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r }], { ...pen, width: 0.8 * u, seed: seed + s, alpha: 0.6 * fade });
  }
  // Feathers: a curling stem with short barbs, each its own length and lean.
  for (let s = 20 * u; s < length; s += (40 + rand() * 50) * u) {
    const root = { x: a.x + along.x * s, y: a.y + along.y * s };
    const lean = (rand() - 0.5) * 1.3;
    const curl = (rand() - 0.5) * 0.9;
    const full = (28 + rand() * 62) * u;
    const len = full * grown;
    if (len < 4 * u) continue;
    const dirAt = (f: number) => {
      const turn = lean + curl * f;
      return { x: into.x * Math.cos(turn) - into.y * Math.sin(turn), y: into.x * Math.sin(turn) + into.y * Math.cos(turn) };
    };
    const stem: Pt[] = [root];
    for (let k = 1; k <= 10; k++) {
      const d = dirAt(k / 10);
      const prev = stem[k - 1];
      stem.push({ x: prev.x + (d.x * len) / 10, y: prev.y + (d.y * len) / 10 });
    }
    inkLine(ctx, stem, { ...pen, width: 1.1 * u, seed: seed + s, alpha: 0.75 * fade });
    for (let k = 2; k < 10; k += 1) {
      const at = stem[k];
      const d = dirAt(k / 10);
      const size = (1 - k / 10) * 10 * u * Math.min(1, full / (50 * u));
      if (size < 1.5 * u) continue;
      for (const turn of [-1.05, 1.05]) {
        const barb = { x: d.x * Math.cos(turn) - d.y * Math.sin(turn), y: d.x * Math.sin(turn) + d.y * Math.cos(turn) };
        inkLine(ctx, [at, { x: at.x + barb.x * size, y: at.y + barb.y * size }], { ...pen, width: 0.7 * u, seed: seed + s + k * 3 + turn, alpha: 0.6 * fade });
      }
    }
  }
  // At night the frost catches the light here and there.
  if (palette.night) {
    for (let i = 0; i < 18; i++) {
      const p = { x: a.x + along.x * rand() * length + into.x * rand() * 260 * u * grown, y: a.y + along.y * rand() * length + into.y * rand() * 260 * u * grown };
      glow(ctx, p.x, p.y, 7 * u, "#ffffff", (0.4 + 0.4 * rand()) * fade * grown);
    }
  }
  // Loose six-pointed crystals over the frosted ground.
  for (let i = 0; i < 22; i++) {
    const p = { x: map.x + rand() * map.w, y: map.y + rand() * map.h };
    const depth = (p.x - line.mid.x) * into.x + (p.y - line.mid.y) * into.y;
    if (depth < 30 * u || depth > 420 * u * grown) continue;
    const r = (3 + rand() * 4) * u;
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI) / 3 + i;
      inkLine(ctx, [{ x: p.x - Math.cos(ang) * r, y: p.y - Math.sin(ang) * r }, { x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r }], { color: ink.frostInk, width: 0.8 * u, wobble: 0.1, seed: seed + i * 7 + k, alpha: 0.55 * fade });
    }
  }
}

/** Heat rising: wavy lines that drift up from the warm ground near the origin. */
function drawShimmer(ctx: CanvasRenderingContext2D, origin: Pt, map: Rect, line: WarmthLine, side: 1 | -1, t: number, breath: number, palette: FieldPalette, u: number) {
  const ink = thermoInks(palette);
  const rand = scatter(590);
  for (let i = 0; i < 14; i++) {
    const p = { x: origin.x + (rand() - 0.5) * 420 * u, y: origin.y + (rand() - 0.5) * 380 * u };
    if (p.x < map.x || p.x > map.x + map.w || p.y < map.y + 40 * u || p.y > map.y + map.h) continue;
    if (side * ((p.x - line.mid.x) * line.normal.x + (p.y - line.mid.y) * line.normal.y) < 18 * u) continue;
    const phase = (t * 0.45 + rand()) % 1;
    const rise = phase * 34 * u;
    const h = 30 * u;
    const sway = 5 * u;
    const pts: Pt[] = [];
    for (let k = 0; k <= 12; k++) {
      const f = k / 12;
      pts.push({ x: p.x + Math.sin(f * Math.PI * 2 + t * 3 + i) * sway, y: p.y - rise - f * h });
    }
    inkLine(ctx, pts, { color: palette.night ? ink.warmCore : ink.warm, width: 1.4 * u, wobble: 0.2, seed: 600 + i, taper: true, alpha: breath * Math.sin(Math.PI * phase) * 0.8 });
  }
}

/** The line of equal warmth, dashed across the map, with its name written along it. */
export function drawWarmthLine(ctx: CanvasRenderingContext2D, line: WarmthLine, map: Rect, drawn: number, palette: FieldPalette, u: number, hand: string, label = "just as warm") {
  const ends = lineAcross(map, line);
  if (!ends || drawn <= 0) return;
  const ink = thermoInks(palette);
  const [a, b] = ends;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const dir = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
  // Drawn out from the middle both ways.
  const midS = (line.mid.x - a.x) * dir.x + (line.mid.y - a.y) * dir.y;
  const from = midS - length * drawn;
  const to = midS + length * drawn;
  ctx.save();
  if (palette.night) {
    ctx.shadowColor = rgba(ink.line, 0.9);
    ctx.shadowBlur = 8 * u;
  }
  const dash = 14 * u;
  for (let s = Math.max(0, from); s < Math.min(length, to); s += dash * 1.8) {
    const e = Math.min(length, to, s + dash);
    inkLine(ctx, [{ x: a.x + dir.x * s, y: a.y + dir.y * s }, { x: a.x + dir.x * e, y: a.y + dir.y * e }], { color: ink.line, width: 2.6 * u, wobble: 0.3, seed: 620 + s, taper: true });
  }
  ctx.restore();
  if (drawn < 0.6) return;
  // The label rides along the line, readable left to right.
  const angle = Math.atan2(dir.y, dir.x);
  const upright = angle > Math.PI / 2 || angle < -Math.PI / 2 ? angle + Math.PI : angle;
  const at = { x: line.mid.x + dir.x * length * 0.18, y: line.mid.y + dir.y * length * 0.18 };
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(upright);
  ctx.font = `${Math.round(28 * u)}px ${hand}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.globalAlpha = easeOut((drawn - 0.6) / 0.4);
  ctx.lineJoin = "round";
  ctx.strokeStyle = rgba(palette.paper, 0.85);
  ctx.lineWidth = 6 * u;
  ctx.strokeText(label, 0, -8 * u);
  ctx.fillStyle = ink.line;
  ctx.fillText(label, 0, -8 * u);
  ctx.restore();
}

/** Footprints from the last stop to this one, a left and a right, laid down as far as `walked` (0 to 1). */
export function drawFootprints(ctx: CanvasRenderingContext2D, from: Pt, to: Pt, walked: number, cell: number, palette: FieldPalette, alpha = 1) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length < cell * 0.8) return;
  const dir = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const side = { x: -dir.y, y: dir.x };
  const angle = Math.atan2(dir.y, dir.x);
  const stride = cell * 0.36;
  const start = cell * 0.45;
  const end = length - cell * 0.45;
  let k = 0;
  for (let s = start; s <= end && s <= start + (end - start) * walked; s += stride, k++) {
    const offset = (k % 2 ? 1 : -1) * cell * 0.07;
    const at = { x: from.x + dir.x * s + side.x * offset, y: from.y + dir.y * s + side.y * offset };
    drawBootPrint(ctx, at, angle, cell * 0.12, palette, alpha * (0.45 + 0.35 * (s / length)));
  }
}

function drawBootPrint(ctx: CanvasRenderingContext2D, at: Pt, angle: number, size: number, palette: FieldPalette, alpha: number) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = palette.night ? rgba(palette.ink, 0.75) : rgba(palette.bark, 0.85);
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.35, size * 0.42, size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, size * 0.72, size * 0.34, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Camp: a little tent with a pennant on the home square, where the first reading is compared. */
export function drawCamp(ctx: CanvasRenderingContext2D, at: Pt, cell: number, palette: FieldPalette, u: number) {
  const ink = thermoInks(palette);
  const w = cell * 0.62;
  const h = cell * 0.5;
  const ground = at.y + cell * 0.26;
  const peak = { x: at.x, y: ground - h };
  const left = { x: at.x - w / 2, y: ground };
  const right = { x: at.x + w / 2, y: ground };
  wash(ctx, [peak, right, left], ink.canvas, { alpha: 0.95, bleed: 0.6 * u, seed: 630, coats: 2, rim: 0.4 });
  wash(ctx, [peak, { x: at.x + w * 0.1, y: ground }, { x: at.x - w * 0.1, y: ground }], palette.night ? "#2a2550" : "#7a5a3a", { alpha: 0.85, bleed: 0.4 * u, seed: 631, coats: 1, rim: 0 });
  const pen = { color: palette.ink, wobble: 0.3 };
  inkLine(ctx, [left, peak, right], { ...pen, width: 1.7 * u, seed: 632 });
  inkLine(ctx, [{ x: left.x - 6 * u, y: ground }, { x: right.x + 6 * u, y: ground }], { ...pen, width: 1.3 * u, seed: 633, taper: true });
  inkLine(ctx, [peak, { x: peak.x, y: peak.y - cell * 0.22 }], { ...pen, width: 1.3 * u, seed: 634 });
  const flag = [{ x: peak.x, y: peak.y - cell * 0.22 }, { x: peak.x + cell * 0.16, y: peak.y - cell * 0.17 }, { x: peak.x, y: peak.y - cell * 0.12 }];
  wash(ctx, flag, ink.liquid, { alpha: 0.95, bleed: 0.3 * u, seed: 635, coats: 1, rim: 0.3 });
}
