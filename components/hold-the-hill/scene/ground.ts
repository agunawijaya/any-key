import { createRng } from "@/lib/kit/rng";
import { css, jitter, mix, shade, type Rgb } from "@/components/over-short/scene/color";
import { clamp, fbm1, fbm2, hash2, smoothstep } from "@/components/over-short/scene/noise";
import { applyGrain, dab, type Ctx } from "@/components/over-short/scene/paint";
import type { Palette } from "./palette";
import { COLUMNS, surfaceAt, type HillView } from "./view";

/*
 * The hill as a museum diorama shows it: a block of ground seen a little
 * from above, its grassy top running back from the cut, and cut away at the
 * front, so its layers show under the grass. The battle is fought along the
 * front edge of the cut; the men, the tents and the trees stand on the top
 * behind it. Turf, dark topsoil threaded with roots, red
 * clay in bands, broken rock, and the bedrock under it all, each layer
 * following the shape the hill had before the battle. A shell that digs a
 * crater takes the turf and cuts down into the layers; its floor is
 * scorched black, and the grass round its lip is spattered with soil.
 * Grass, scrub and trees grow along the top; a tree standing where the
 * ground has been dug is left a splintered stump.
 *
 * Every grass blade, root and stone is placed from a hash of where it is,
 * not drawn in sequence, so a crater can repaint just its own strip of the
 * hill and the rest stays exactly as it was.
 */

export type GroundField = {
  heights: ArrayLike<number>;
  original: ArrayLike<number>;
  bases: readonly [number, number];
  shelves: readonly [number, number];
};

/** Depths below the original surface where each layer starts: topsoil, clay, broken rock, bedrock. */
const LAYERS = [1.5, 6.5, 17, 30];

/** How far the hill's top runs back from the cut, in units of height as the picture draws them. */
export const TOP_DEPTH = 11;
/** How far back from the cut a crater's bowl reaches; the guns and camps stand behind it. */
export const CRATER_REACH = 2.6;

/** The height of the ground at a column, `depth` units back from the cut: a crater's bowl only reaches a little way back. */
export function groundAt(field: Pick<GroundField, "heights" | "original">, column: number, depth: number) {
  const surface = surfaceAt(field.heights, column);
  return surface + Math.max(0, surfaceAt(field.original, column) - surface) * smoothstep(0, CRATER_REACH, depth);
}

/** Where on screen the ground is at a column and a depth back from the cut. */
export const groundY = (view: HillView, field: Pick<GroundField, "heights" | "original">, column: number, depth: number) => view.y(groundAt(field, column, depth) + depth);

/** A tree on the slopes, placed from the field's seed. */
export type Tree = { column: number; depth: number; kind: "oak" | "pine" | "scrub"; size: number; seed: number };

/** Trees and scrub on the hill between the two shelves, which are the companies' ground. */
export function plantTrees(field: GroundField, seed: string): Tree[] {
  const random = createRng(`${seed}/trees`).float;
  const trees: Tree[] = [];
  const [leftShelf, rightShelf] = field.shelves;
  const clear = (c: number) => c > leftShelf + 2 && c < rightShelf - 2;
  for (let tries = 0; trees.length < 14 && tries < 160; tries++) {
    const column = 4 + random() * (COLUMNS - 8);
    if (!clear(column) || trees.some((t) => Math.abs(t.column - column) < 6)) continue;
    const slope = Math.abs(surfaceAt(field.original, column + 2) - surfaceAt(field.original, column - 2)) / 4;
    // Big trees on the gentler ground, scrub where it is steep.
    const kind = slope > 1.1 ? "scrub" : random() < 0.4 ? "pine" : random() < 0.45 ? "scrub" : "oak";
    trees.push({ column, depth: 2.5 + random() * (TOP_DEPTH - 3.5), kind, size: kind === "scrub" ? 0.7 + random() * 0.5 : 0.85 + random() * 0.45, seed: random() * 1e6 });
  }
  return trees;
}

/** How far the ground at a column has been dug below where it was. */
export const dugAt = (field: Pick<GroundField, "heights" | "original">, column: number) => Math.max(0, surfaceAt(field.original, column) - surfaceAt(field.heights, column));

/** The deepest dig within a few columns: the lip of a crater, where the thrown soil lies. */
const lipAt = (field: GroundField, column: number) => Math.max(dugAt(field, column - 4), dugAt(field, column - 2), dugAt(field, column + 2), dugAt(field, column + 4));

/**
 * Paints the hill into `ctx`, a canvas of the view's size in device pixels.
 * With `columns` only that strip is cleared and painted again.
 */
export function paintGround(ctx: Ctx, view: HillView, ratio: number, palette: Palette, field: GroundField, trees: Tree[], seed: string, columns?: [number, number]) {
  const w = Math.round(view.width * ratio);
  const h = Math.round(view.height * ratio);
  const from = columns ? Math.max(0, Math.floor(view.x(columns[0]) * ratio) - 2) : 0;
  const to = columns ? Math.min(w, Math.ceil(view.x(columns[1]) * ratio) + 2) : w;
  if (to <= from) return;
  const n = seedNumber(seed);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(from, 0, to - from, h);
  paintFace(ctx, view, ratio, palette, field, n, from, to, h);

  // Everything drawn over the face keeps to the strip being painted.
  ctx.beginPath();
  ctx.rect(from, 0, to - from, h);
  ctx.clip();
  ctx.scale(ratio, ratio);
  const strip: [number, number] = [view.columnAt(from / ratio) - 1, view.columnAt(to / ratio) + 1];
  ctx.save();
  clipToGround(ctx, view, field);
  threadRoots(ctx, view, palette, field, n, strip);
  scatterStones(ctx, view, palette, field, n, strip);
  ctx.restore();
  edgeTheTurf(ctx, view, palette, field, strip);
  growGrass(ctx, view, palette, field, n, strip);
  for (const tree of trees) if (tree.column > strip[0] - 8 && tree.column < strip[1] + 8) drawTree(ctx, view, palette, field, tree);
  ctx.restore();
  applyGrain(ctx, from, 0, to - from, h, palette.night ? 0.3 : 0.38, 3, ratio);
}

/** The cut face, pixel by pixel: which layer each point is in, its banding, the seams between layers, scorch in the craters. */
function paintFace(ctx: Ctx, view: HillView, ratio: number, palette: Palette, field: GroundField, n: number, from: number, to: number, h: number) {
  const width = to - from;
  const image = ctx.createImageData(width, h);
  const data = image.data;
  const strata = palette.strata;
  const lipSoil = mix(strata[1], strata[2], 0.25);
  const lawn = mix(strata[0], palette.grass[0], 0.35);
  const haze = palette.sky[3];
  // The rock's mottling is soft, so it is worked out once for each block of three by three pixels, not for every pixel.
  const BLOCK = 3;
  const mottle = new Float32Array(h);
  const rockNoise = (c: number, py: number, height: number) => {
    const row = py - (py % BLOCK);
    if (Number.isNaN(mottle[row])) mottle[row] = fbm2(c * 0.2, height * 0.35, n + 3, 3);
    return mottle[row];
  };
  for (let px = from; px < to; px++) {
    if (px % BLOCK === 0 || px === from) mottle.fill(Number.NaN);
    const c = px / ratio / view.sx;
    const surface = surfaceAt(field.heights, c);
    const original = surfaceAt(field.original, c);
    const dug = Math.max(0, original - surface);
    const lip = dug > 0.2 ? 0 : clamp(lipAt(field, c) / 3);
    const slope = (surfaceAt(field.heights, c + 0.7) - surfaceAt(field.heights, c - 0.7)) / 1.4;
    const facing = clamp(-palette.lightFrom * slope * 0.9, -1, 1);
    const wobble = fbm1(c * 0.07, n, 4);
    const sway = fbm1(c * 0.023, n + 9, 3);
    const bounds = [LAYERS[0] + wobble * 0.3, LAYERS[1] + wobble * 1.6 + sway, LAYERS[2] + sway * 3 + wobble, LAYERS[3] + wobble * 4 + sway * 2];
    // The face is lit a little more on the side the light comes from.
    const across = 1 + 0.07 * (palette.lightFrom < 0 ? 0.5 - c / COLUMNS : c / COLUMNS - 0.5);
    const top = Math.max(0, Math.floor(view.y(surface) * ratio));
    // The top of the hill, from its back edge to the cut, back to front so the nearer ground covers the farther.
    const step = 0.2;
    for (let d = TOP_DEPTH; d > 0; d -= step) {
      const near = Math.max(0, d - step);
      const rise = dug * smoothstep(0, CRATER_REACH, d);
      const y0 = Math.max(0, Math.round(view.y(surface + rise + d) * ratio));
      const y1 = Math.min(h, Math.round(view.y(surface + dug * smoothstep(0, CRATER_REACH, near) + near) * ratio));
      let color: Rgb;
      if (dug > 0.2 && d < CRATER_REACH) {
        // Inside the crater's bowl, seen from above: scorched at the bottom, raw soil up its sides.
        color = mix(lipSoil, palette.scorch, (1 - d / CRATER_REACH) * clamp(dug / 2) * 0.85);
      } else {
        color = mix(lawn, haze, (d / TOP_DEPTH) * 0.22);
        color = mix(color, palette.lit, smoothstep(1.2, 0, d) * 0.25 * (1 - palette.night * 0.5));
        color = mix(color, lipSoil, lip * smoothstep(CRATER_REACH + 3, 0, d) * 0.7);
      }
      const patch = 0.9 + 0.2 * fbm2(c * 0.3, d * 0.9, n + 11, 3);
      for (let py = y0; py < y1; py++) {
        const k = patch * (1 + (hash2(px, py, n + 13) - 0.5) * 0.12);
        const i = (py * width + (px - from)) * 4;
        data[i] = Math.min(255, color[0] * k);
        data[i + 1] = Math.min(255, color[1] * k);
        data[i + 2] = Math.min(255, color[2] * k);
        data[i + 3] = 255;
      }
    }
    for (let py = top; py < h; py++) {
      const height = view.heightAt(py / ratio);
      const depth = original - height;
      const below = surface - height;
      let layer = 0;
      while (layer < 4 && depth >= bounds[layer]) layer++;
      let color: Rgb = strata[layer];
      let k = 1;
      if (layer === 0) {
        // The sod: brightest at the top, where the low sun rakes across the slopes facing it.
        color = mix(color, palette.lit, Math.max(0, facing) * 0.4 * smoothstep(1.2, 0, depth) * (1 - palette.night * 0.6));
        color = mix(color, palette.shadow, Math.max(0, -facing) * 0.3);
        color = mix(color, lipSoil, lip * 0.75);
      } else if (layer === 1) {
        k *= 1 - (depth - bounds[0]) * 0.025;
      } else if (layer === 2) {
        k *= 1 + 0.06 * Math.sin(depth * 1.25 + wobble * 3 + sway * 2);
      } else if (layer === 3) {
        k *= 0.92 + 0.16 * rockNoise(c, py, height);
      } else {
        // Bedrock: long, faintly tilted beds, mottled, darkening into the heart of the hill.
        k *= 1 + 0.05 * Math.sin(height * 0.7 + c * 0.05 + sway * 4) + 0.1 * (rockNoise(c, py, height) - 0.5) - smoothstep(30, 120, depth) * 0.1;
      }
      // A dark seam where one layer gives way to the next, and a thin line of light just under it.
      for (const b of bounds) {
        const d = depth - b;
        if (d > -0.22 && d < 0.22) k *= 0.72;
        else if (d >= 0.22 && d < 0.55) k *= 1.07;
      }
      // Soot on the floor of a dig.
      if (dug > 0.2 && below < 1.1) color = mix(color, palette.scorch, clamp(dug / 2.2) * (1 - below / 1.1) * 0.85);
      // The face darkens away from the lit surface and towards its foot, so the eye stays on the battlefield along the top.
      k *= (1 - 0.3 * smoothstep(4, 70, below)) * (0.82 + 0.18 * smoothstep(-3, 35, height)) * across;
      k *= 1 + (hash2(px, py, n) - 0.5) * 0.1;
      const i = (py * width + (px - from)) * 4;
      data[i] = Math.min(255, color[0] * k);
      data[i + 1] = Math.min(255, color[1] * k);
      data[i + 2] = Math.min(255, color[2] * k);
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, from, 0);
}

function seedNumber(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h) % 100000;
}

/** Limits drawing to the ground: everything under the current surface line. */
function clipToGround(ctx: Ctx, view: HillView, field: GroundField) {
  ctx.beginPath();
  ctx.moveTo(0, view.height);
  for (let px = 0; px <= view.width; px += 1) ctx.lineTo(px, view.y(surfaceAt(field.heights, view.columnAt(px))));
  ctx.lineTo(view.width, view.height);
  ctx.closePath();
  ctx.clip();
}

/** Whole steps across the strip, each with a position to hash for whatever is placed there. */
function* stepsAcross(strip: [number, number], step: number) {
  for (let i = Math.max(1, Math.floor(strip[0] / step)); i * step <= Math.min(COLUMNS, strip[1]); i++) yield i;
}

/** Roots hanging from the turf into the topsoil, gone where a crater has taken the turf away. */
function threadRoots(ctx: Ctx, view: HillView, palette: Palette, field: GroundField, n: number, strip: [number, number]) {
  ctx.lineCap = "round";
  ctx.strokeStyle = css(mix(palette.strata[1], palette.lit, 0.25), 0.5);
  for (const i of stepsAcross(strip, 0.75)) {
    const c = i * 0.75;
    if (hash2(i, 1, n) > 0.55 || dugAt(field, c) > 1) continue;
    const top = surfaceAt(field.original, c) - LAYERS[0] * 0.7;
    const length = 1 + hash2(i, 2, n) * 3.5;
    const x = view.x(c);
    ctx.lineWidth = 0.4 + hash2(i, 3, n) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, view.y(top));
    ctx.quadraticCurveTo(x + (hash2(i, 4, n) - 0.5) * view.sx * 2, view.y(top - length * 0.5), x + (hash2(i, 5, n) - 0.5) * view.sx * 3, view.y(top - length));
    ctx.stroke();
  }
}

/** Stones: pebbles in the clay, angular blocks in the broken rock, a few big slabs in the bedrock. */
function scatterStones(ctx: Ctx, view: HillView, palette: Palette, field: GroundField, n: number, strip: [number, number]) {
  const stone = mix(palette.strata[3], palette.lit, 0.2 * (1 - palette.night));
  for (const i of stepsAcross(strip, 1.6)) {
    const c = i * 1.6;
    const original = surfaceAt(field.original, c);
    for (let row = 0; row * 1.8 < original; row++) {
      const depth = row * 1.8 + hash2(i, row + 500, n) * 1.8;
      const layer = depth < LAYERS[1] ? 1 : depth < LAYERS[2] ? 2 : depth < LAYERS[3] ? 3 : 4;
      if (hash2(i, row, n) > [0, 0.03, 0.12, 0.5, 0.08][layer]) continue;
      const size = [0, 0.25, 0.35, 0.75, 1.6][layer] * (0.6 + hash2(i, row + 900, n) * 0.8);
      const x = view.x(c + (hash2(i, row + 300, n) - 0.5) * 1.4);
      const y = view.y(original - depth);
      const color = layer === 4 ? shade(stone, 0.8) : jitter(stone, 0.12, () => hash2(i, row, n + 1));
      drawStone(ctx, x, y, size * view.sx, color, palette, hash2(i, row, n + 2));
    }
  }
}

/** An angular stone: a few-sided block with a lit upper edge and a shadowed outline. */
function drawStone(ctx: Ctx, x: number, y: number, r: number, color: Rgb, palette: Palette, seed: number) {
  const sides = 5 + Math.floor(seed * 3);
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + seed * 3;
    const d = r * (0.7 + 0.3 * Math.sin(seed * 40 + i * 2.3));
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7);
  }
  ctx.closePath();
  ctx.fillStyle = css(color, 0.9);
  ctx.fill();
  ctx.strokeStyle = css(palette.shadow, 0.45);
  ctx.lineWidth = Math.max(0.5, r * 0.18);
  ctx.stroke();
  ctx.fillStyle = css(mix(color, palette.lit, 0.35), 0.6);
  ctx.beginPath();
  ctx.ellipse(x - r * 0.15, y - r * 0.25, r * 0.45, r * 0.18, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

/** A bright edge along the top of the turf where it faces the light, and a dark one round the lip of each crater. */
function edgeTheTurf(ctx: Ctx, view: HillView, palette: Palette, field: GroundField, strip: [number, number]) {
  ctx.lineWidth = Math.max(1, view.sy * 0.28);
  ctx.lineCap = "round";
  let prev: { x: number; y: number } | null = null;
  for (let c = strip[0]; c <= strip[1]; c += 0.5) {
    const at = { x: view.x(c), y: view.y(surfaceAt(field.heights, c)) };
    if (prev) {
      const slope = (surfaceAt(field.heights, c) - surfaceAt(field.heights, c - 0.5)) * 2;
      const facing = clamp(-palette.lightFrom * slope);
      ctx.strokeStyle = dugAt(field, c) > 0.25 ? css(palette.scorch, 0.55) : css(palette.lit, (0.15 + facing * 0.45) * (1 - palette.night * 0.5));
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(at.x, at.y);
      ctx.stroke();
    }
    prev = at;
  }
}

/**
 * Grass: a fringe of blades along the back edge of the top, where it meets
 * the sky; tufts scattered over the top, none in a crater's bowl; short
 * blades hanging over the cut; clods of thrown soil round each crater.
 */
function growGrass(ctx: Ctx, view: HillView, palette: Palette, field: GroundField, n: number, strip: [number, number]) {
  ctx.lineCap = "round";
  const step = 1.4 / view.sx;
  for (const i of stepsAcross(strip, step)) {
    const c = i * step;
    const x = view.x(c);
    const lip = clamp(lipAt(field, c) / 3);
    const dug = dugAt(field, c);
    blades(ctx, view, palette, x, groundY(view, field, c, TOP_DEPTH), 1 + Math.floor(hash2(i, 1, n) * 3), 1, i, n);
    if (hash2(i, 2, n) < 0.45) {
      const depth = 0.8 + hash2(i, 3, n) * (TOP_DEPTH - 1.5);
      if (dug < 0.2 || depth > CRATER_REACH) blades(ctx, view, palette, x, groundY(view, field, c, depth), 1 + Math.floor(hash2(i, 4, n) * 2), 0.7 * (1 - lip * 0.5), i + 7919, n);
    }
    if (dug < 0.3) blades(ctx, view, palette, x, view.y(surfaceAt(field.heights, c)) + 0.5, 1, 0.45, i + 104729, n);
    if (lip > 0 && hash2(i, 7, n) < lip * 0.6) {
      const depth = hash2(i, 8, n) * (CRATER_REACH + 2);
      dab(ctx, x, groundY(view, field, c, depth), view.sx * (0.3 + hash2(i, 9, n) * 0.35), palette.strata[1], 0.9, 0.6);
    }
  }
}

/** A tuft of a few blades rooted at (x, y), leaning this way and that. */
function blades(ctx: Ctx, view: HillView, palette: Palette, x: number, y: number, count: number, scale: number, key: number, n: number) {
  for (let b = 0; b < count; b++) {
    const tall = (0.45 + hash2(key, 10 + b, n) * 1.2) * view.sy * scale;
    const lean = (hash2(key, 20 + b, n) - 0.5) * tall * 0.9;
    ctx.strokeStyle = css(palette.grass[Math.floor(hash2(key, 30 + b, n) * 3)], 0.92);
    ctx.lineWidth = 0.7 + hash2(key, 40 + b, n) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y + 0.8);
    ctx.quadraticCurveTo(x + lean * 0.3, y - tall * 0.6, x + lean, y - tall);
    ctx.stroke();
  }
}

/** A tree or a bush standing on the ground at its column, or the stump left when a shell has dug under or beside it. */
function drawTree(ctx: Ctx, view: HillView, palette: Palette, field: GroundField, tree: Tree) {
  const random = createRng(`tree/${tree.seed}`).float;
  const x = view.x(tree.column);
  const y = groundY(view, field, tree.column, tree.depth) + 1;
  // Trees are drawn at the same diorama scale as the men, so a pine stands well over a man's height.
  const unit = view.sx * tree.size * 1.9 * (1 - tree.depth * 0.02);
  if ((tree.depth < CRATER_REACH + 1.5 && dugAt(field, tree.column) > 0.8) || lipAt(field, tree.column) > 3) {
    drawStump(ctx, x, y, unit, palette, random);
    return;
  }
  const light = palette.lightFrom;
  if (tree.kind === "scrub") {
    for (let i = 0; i < 9; i++) dab(ctx, x + (random() - 0.5) * unit * 4, y - random() * unit * 1.8, unit * (1 + random()), palette.foliage[0], 0.9, 0.75);
    for (let i = 0; i < 6; i++) dab(ctx, x + (light * -0.6 + (random() - 0.5)) * unit * 2.5, y - unit * (1 + random()), unit * 0.8, palette.foliage[2], 0.4, 0.7);
    return;
  }
  const height = unit * (tree.kind === "pine" ? 13 : 10);
  ctx.fillStyle = css(palette.bark);
  ctx.beginPath();
  ctx.moveTo(x - unit * 0.6, y);
  ctx.lineTo(x - unit * 0.25, y - height * 0.7);
  ctx.lineTo(x + unit * 0.25, y - height * 0.7);
  ctx.lineTo(x + unit * 0.6, y);
  ctx.fill();
  ctx.strokeStyle = css(mix(palette.bark, palette.lit, 0.4), 0.6);
  ctx.lineWidth = unit * 0.25;
  ctx.beginPath();
  ctx.moveTo(x + light * -unit * 0.35, y);
  ctx.lineTo(x + light * -unit * 0.15, y - height * 0.65);
  ctx.stroke();
  if (tree.kind === "pine") {
    // Tiers of needles, widest at the bottom.
    for (let tier = 0; tier < 6; tier++) {
      const ty = y - height * (0.25 + tier * 0.13);
      const span = unit * (4.2 - tier * 0.6);
      for (let i = 0; i < 7; i++) dab(ctx, x + (random() - 0.5) * span * 1.6, ty + (random() - 0.5) * unit, unit * (1.1 + random() * 0.6), palette.foliage[0], 0.85, 0.55);
      dab(ctx, x - light * span * 0.45, ty - unit * 0.3, unit * 0.9, palette.foliage[2], 0.35, 0.5);
    }
  } else {
    // A rounded crown of leaf masses: shadowed ones first, then the lit ones on the sun's side.
    const crown = { x, y: y - height * 0.78, r: unit * 4.2 };
    for (let i = 0; i < 16; i++) {
      const a = random() * Math.PI * 2;
      const d = random() * crown.r * 0.75;
      dab(ctx, crown.x + Math.cos(a) * d, crown.y + Math.sin(a) * d * 0.75, crown.r * (0.35 + random() * 0.25), palette.foliage[0], 0.9, 0.85);
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + light * -0.9 + (random() - 0.5) * 1.6;
      const d = crown.r * (0.3 + random() * 0.5);
      dab(ctx, crown.x + Math.cos(a) * d, crown.y + Math.sin(a) * d * 0.7 - unit, crown.r * (0.25 + random() * 0.2), palette.foliage[1], 0.75, 0.8);
      dab(ctx, crown.x + Math.cos(a) * d * 1.05, crown.y + Math.sin(a) * d * 0.7 - unit * 1.4, crown.r * 0.12, palette.foliage[2], 0.55, 0.8);
    }
  }
}

/** A trunk snapped off a little above the ground, its broken end jagged and pale. */
function drawStump(ctx: Ctx, x: number, y: number, unit: number, palette: Palette, random: () => number) {
  const height = unit * (1.2 + random() * 1.6);
  ctx.fillStyle = css(shade(palette.bark, 0.8));
  ctx.beginPath();
  ctx.moveTo(x - unit * 0.7, y);
  ctx.lineTo(x - unit * 0.55, y - height);
  for (let i = 0; i <= 4; i++) ctx.lineTo(x - unit * 0.55 + (i / 4) * unit * 1.1, y - height - (i % 2 ? unit * 0.7 : 0) * random());
  ctx.lineTo(x + unit * 0.7, y);
  ctx.fill();
  ctx.fillStyle = css(mix(palette.wood, palette.lit, 0.3), 0.8);
  ctx.fillRect(x - unit * 0.5, y - height - unit * 0.2, unit, unit * 0.25);
}
