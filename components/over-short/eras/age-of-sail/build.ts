import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "../../scene/color";
import { context, dab, makeCanvas, type Ctx } from "../../scene/paint";

/*
 * How the era's buildings are painted so they read as stone, tile and
 * timber rather than cut card. Each face is filled flat in its own colour,
 * then overlaid with a texture of light and dark only (the courses of
 * ashlar, the rows of pantiles, the seams of boards), so one texture serves
 * day, night and the light ball alike. Light comes from the upper left:
 * fronts are lit, sides and gables fall into shade, eaves throw a shadow on
 * the wall below, and every building sits in its own soft shadow.
 *
 * Buildings are drawn in a gentle oblique: the front square on, the right
 * side and the roof running back and up, as the signaller sees them from
 * the tower. Lengths are in units of `s` pixels.
 */

export type Surface = "ashlar" | "rubble" | "tiles" | "boards";

/** How a target is lit: a brightness for the whole thing, whether it is night, and the colours of sky and lamplight. */
export type Light = { k: number; night: boolean; sky: Rgb; glow: Rgb };

/** Texture pixels to one unit, and the texture's size (eight units square). */
const TEXEL = 24;
const SIZE = TEXEL * 8;

/** Where the depth of a building goes on screen: right and up, per unit of depth. */
export const DEPTH_X = 0.5;
export const DEPTH_Y = -0.3;

/** Stone is coursed finer than the unit buildings are measured in. */
export const STONE = 0.6;

const textures = new Map<Surface, HTMLCanvasElement>();

function texture(kind: Surface) {
  const known = textures.get(kind);
  if (known) return known;
  const canvas = makeCanvas(SIZE, SIZE);
  const ctx = context(canvas);
  const r = createRng(`age-of-sail/texture/${kind}`).float;
  if (kind === "ashlar" || kind === "rubble") masonry(ctx, r, kind === "rubble");
  else if (kind === "tiles") pantiles(ctx, r);
  else boards(ctx, r);
  speckle(ctx, r, kind === "boards" ? 600 : 1400);
  textures.set(kind, canvas);
  return canvas;
}

/** Something drawn at x, and again one tile over if it crosses the edge, so the texture repeats without a seam. */
function wrapped(x: number, width: number, draw: (x: number) => void) {
  draw(x);
  if (x + width > SIZE) draw(x - SIZE);
  if (x < 0) draw(x + SIZE);
}

/** Courses of dressed stone (or rough rubble): dark mortar, each block its own tone, lit on its upper edge. */
function masonry(ctx: Ctx, r: () => number, rough: boolean) {
  ctx.fillStyle = "rgb(0 0 0 / 0.2)";
  ctx.fillRect(0, 0, SIZE, SIZE);
  const rows = rough ? 20 : 16;
  const course = SIZE / rows;
  for (let row = 0; row < rows; row++) {
    const y = row * course;
    let x = -r() * course * 3;
    while (x < SIZE) {
      const length = course * (rough ? 1.1 + r() * 1.4 : 1.8 + r() * 1.8);
      const tone = (r() - 0.5) * (rough ? 0.24 : 0.13);
      const inset = rough ? 1 + r() * 1.5 : 1;
      wrapped(x, length, (bx) => {
        const w = length - inset * 2;
        const h = course - inset * 2;
        ctx.clearRect(bx + inset, y + inset, w, h);
        ctx.fillStyle = tone > 0 ? `rgb(255 250 240 / ${tone})` : `rgb(0 0 0 / ${-tone})`;
        if (rough) {
          ctx.beginPath();
          ctx.roundRect(bx + inset, y + inset, w, h, course * 0.35);
          ctx.fill();
        } else ctx.fillRect(bx + inset, y + inset, w, h);
        // Each block catches the light along its top and is shadowed along its foot.
        ctx.fillStyle = "rgb(255 250 240 / 0.1)";
        ctx.fillRect(bx + inset, y + inset, w, 1.5);
        ctx.fillStyle = "rgb(0 0 0 / 0.1)";
        ctx.fillRect(bx + inset, y + course - inset - 2, w, 2);
      });
      x += length;
    }
  }
  // Weathering: soft darker patches where the rain runs.
  for (let k = 0; k < 10; k++) {
    const x = r() * SIZE;
    const g = ctx.createLinearGradient(0, 0, 0, SIZE);
    g.addColorStop(0, "rgb(0 0 0 / 0)");
    g.addColorStop(r(), "rgb(0 0 0 / 0.1)");
    g.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.fillStyle = g;
    wrapped(x, 12, (bx) => ctx.fillRect(bx, 0, 4 + r() * 8, SIZE));
  }
}

/** Clay pantiles in rows, each overlapping the row below: a dark lip in the shadow above, a light roll down one side. */
function pantiles(ctx: Ctx, r: () => number) {
  const rowHeight = TEXEL * 0.5;
  const width = TEXEL * 0.62;
  for (let row = 0; row < SIZE / rowHeight; row++) {
    const y = row * rowHeight;
    const offset = row % 2 ? width / 2 : 0;
    for (let x = -width + offset; x < SIZE; x += width) {
      const tone = (r() - 0.5) * 0.22;
      wrapped(x, width, (bx) => {
        const roll = ctx.createLinearGradient(bx, 0, bx + width, 0);
        roll.addColorStop(0, "rgb(255 245 230 / 0.2)");
        roll.addColorStop(0.45, "rgb(255 245 230 / 0)");
        roll.addColorStop(0.75, "rgb(0 0 0 / 0.2)");
        roll.addColorStop(1, "rgb(0 0 0 / 0.38)");
        ctx.fillStyle = roll;
        ctx.fillRect(bx, y, width, rowHeight);
        ctx.fillStyle = tone > 0 ? `rgb(255 240 220 / ${tone})` : `rgb(0 0 0 / ${-tone})`;
        ctx.fillRect(bx, y, width, rowHeight);
      });
    }
    // The shadow under the lip of the row above.
    const lip = ctx.createLinearGradient(0, y, 0, y + rowHeight * 0.45);
    lip.addColorStop(0, "rgb(0 0 0 / 0.45)");
    lip.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.fillStyle = lip;
    ctx.fillRect(0, y, SIZE, rowHeight * 0.45);
  }
  // Lichen and soot, here and there.
  for (let k = 0; k < 40; k++) {
    ctx.fillStyle = r() < 0.5 ? "rgb(200 190 120 / 0.12)" : "rgb(0 0 0 / 0.1)";
    ctx.beginPath();
    ctx.arc(r() * SIZE, r() * SIZE, 2 + r() * 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Weatherboarding or planking: long boards lapped one on another, butt joints, a little grain. */
function boards(ctx: Ctx, r: () => number) {
  const board = TEXEL * 0.36;
  for (let row = 0; row < SIZE / board; row++) {
    const y = row * board;
    const tone = (r() - 0.5) * 0.16;
    ctx.fillStyle = tone > 0 ? `rgb(255 240 220 / ${tone})` : `rgb(0 0 0 / ${-tone})`;
    ctx.fillRect(0, y, SIZE, board);
    ctx.fillStyle = "rgb(0 0 0 / 0.38)";
    ctx.fillRect(0, y + board - 1.5, SIZE, 1.5);
    ctx.fillStyle = "rgb(255 245 230 / 0.12)";
    ctx.fillRect(0, y, SIZE, 1);
    for (let x = r() * 60; x < SIZE; x += 50 + r() * 90) {
      ctx.fillStyle = "rgb(0 0 0 / 0.35)";
      ctx.fillRect(x, y, 1.2, board);
    }
    ctx.strokeStyle = "rgb(0 0 0 / 0.06)";
    ctx.lineWidth = 1;
    for (let g = 0; g < 2; g++) {
      const gy = y + 2 + r() * (board - 4);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(SIZE * 0.3, gy + (r() - 0.5) * 3, SIZE * 0.6, gy + (r() - 0.5) * 3, SIZE, gy);
      ctx.stroke();
    }
  }
}

function speckle(ctx: Ctx, r: () => number, count: number) {
  for (let k = 0; k < count; k++) {
    ctx.fillStyle = r() < 0.5 ? "rgb(255 250 240 / 0.09)" : "rgb(0 0 0 / 0.1)";
    ctx.fillRect(r() * SIZE, r() * SIZE, 1 + r() * 1.5, 1 + r() * 1.5);
  }
}

/* ---------- Painting faces ---------- */

/** Fills a face flat in its colour and lays the surface's texture over it, anchored at (ox, oy), `s` pixels to the texture's unit. */
export function surface(ctx: Ctx, path: Path2D, kind: Surface, color: Rgb, s: number, ox: number, oy: number) {
  ctx.fillStyle = css(color);
  ctx.fill(path);
  // Below a pixel and a half a unit the texture only shimmers.
  if (s < 1.5) return;
  const pattern = ctx.createPattern(texture(kind), "repeat");
  if (!pattern) return;
  pattern.setTransform(new DOMMatrix([s / TEXEL, 0, 0, s / TEXEL, ox, oy]));
  ctx.fillStyle = pattern;
  ctx.fill(path);
}

/**
 * The light across a face: brighter at the top where the sky reaches it,
 * darker and grimed at its foot, and dimmed by `shadow` (0 lit, 1 black)
 * when it turns away from the sun.
 */
export function weather(ctx: Ctx, path: Path2D, top: number, bottom: number, shadow = 0) {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, "rgb(255 248 230 / 0.12)");
  g.addColorStop(0.3, "rgb(255 248 230 / 0)");
  g.addColorStop(0.78, "rgb(20 16 12 / 0.06)");
  g.addColorStop(1, "rgb(20 16 12 / 0.38)");
  ctx.fillStyle = g;
  ctx.fill(path);
  if (shadow > 0) {
    ctx.fillStyle = `rgb(10 12 20 / ${shadow})`;
    ctx.fill(path);
  }
}

/** The soft shadow a thing `width` wide casts on the ground at its foot, thrown off to the right. */
export function groundShadow(ctx: Ctx, x: number, y: number, width: number, s: number, strength = 1) {
  dab(ctx, x + width * 0.55, y + s * 0.2, width * 0.68, [10, 12, 8], 0.42 * strength, 0.1);
  dab(ctx, x + width * 0.5, y, width * 0.55, [10, 12, 8], 0.3 * strength, 0.05);
}

const quad = (points: readonly (readonly [number, number])[]) => {
  const path = new Path2D();
  points.forEach(([px, py], k) => (k ? path.lineTo(px, py) : path.moveTo(px, py)));
  path.closePath();
  return path;
};

/**
 * A window set in a wall, top left at (x, y): a pale stone surround and
 * sill, the reveal in shadow, white-painted glazing bars, and glass that
 * holds the sky by day and, if `lit`, lamplight by night. `skew` slants it
 * for a wall that runs back from the eye.
 */
export function windowIn(ctx: Ctx, x: number, y: number, w: number, h: number, wall: Rgb, light: Light, lit: boolean, skew = 0) {
  const at = (u: number, v: number): [number, number] => [x + u, y + v + u * skew];
  const surround = mix(wall, [255, 250, 236], light.night ? 0.06 : 0.28);
  const pad = w * 0.16;
  ctx.fillStyle = css(surround);
  ctx.fill(quad([at(-pad, -pad), at(w + pad, -pad), at(w + pad, h + pad * 1.4), at(-pad, h + pad * 1.4)]));
  const glass = quad([at(0, 0), at(w, 0), at(w, h), at(0, h)]);
  if (lit) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, css(shade(light.glow, 1.05)));
    g.addColorStop(1, css(shade(light.glow, 0.7)));
    ctx.fillStyle = g;
  } else {
    const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    g.addColorStop(0, css(mix(light.sky, [20, 24, 30], light.night ? 0.6 : 0.25)));
    g.addColorStop(0.5, css(shade(mix(light.sky, [16, 18, 22], 0.75), light.k)));
    g.addColorStop(1, css(shade([14, 16, 20], light.k)));
    ctx.fillStyle = g;
  }
  ctx.fill(glass);
  // The reveal: the wall's thickness shadows the glass along the top and left.
  ctx.fillStyle = `rgb(0 0 0 / ${lit ? 0.25 : 0.45})`;
  ctx.fill(quad([at(0, 0), at(w, 0), at(w, h * 0.12), at(w * 0.14, h * 0.12), at(w * 0.14, h), at(0, h)]));
  if (w > 3) {
    ctx.strokeStyle = css(shade(light.night ? [120, 120, 116] : [236, 232, 222], light.k), 0.9);
    ctx.lineWidth = Math.max(0.5, w * 0.08);
    ctx.beginPath();
    ctx.moveTo(...at(w / 2, 0));
    ctx.lineTo(...at(w / 2, h));
    for (const v of [h / 3, (h * 2) / 3]) {
      ctx.moveTo(...at(0, v));
      ctx.lineTo(...at(w, v));
    }
    ctx.stroke();
  }
  // The sill's shadow on the wall beneath.
  ctx.fillStyle = "rgb(0 0 0 / 0.22)";
  ctx.fill(quad([at(-pad, h + pad * 1.4), at(w + pad, h + pad * 1.4), at(w + pad, h + pad * 2.4), at(-pad, h + pad * 2.4)]));
  if (lit) dab(ctx, x + w / 2, y + h / 2 + (w / 2) * skew, w * 2.6, light.glow, 0.22);
}

/* ---------- A whole building ---------- */

export type Building = {
  /** The front's bottom left corner, on the ground. */
  x: number;
  y: number;
  /** Width of the front, height to the eaves, depth back, height of the roof's ridge above the eaves (0 for no roof); in units. */
  width: number;
  height: number;
  depth: number;
  ridge: number;
  wall: Rgb;
  walls?: Surface;
  roof: Rgb;
  /** Rows and columns of windows on the front, and how many down the side. */
  rows?: number;
  columns?: number;
  sideWindows?: number;
  /** The loft door and hoist beam of a warehouse, centred on the front. */
  hoist?: boolean;
  /** A plain door at the front's foot, `door` units from the left. */
  door?: number;
  chimney?: boolean;
  /** Burnt out: no roof, the wall tops broken, the windows black holes. */
  gutted?: boolean;
  /** Picks which windows are lit at night, the same each frame. */
  seed: string;
};

/** A building in oblique: its shaded side, its gable, its lit front and the tiled roof over them. */
export function building(ctx: Ctx, s: number, b: Building, light: Light) {
  const r = createRng(`age-of-sail/building/${b.seed}`).float;
  const { x, y } = b;
  const w = b.width * s;
  const h = b.height * s;
  const dx = b.depth * DEPTH_X * s;
  const dy = b.depth * DEPTH_Y * s;
  const rise = b.ridge * s;
  const wall = shade(b.wall, light.k);
  const roof = shade(b.roof, light.k);
  const stones = s * STONE;
  groundShadow(ctx, x, y, w + dx, s);

  // Broken wall tops for a gutted shell: the same jagged line along the front and back along the side.
  const ragged = (from: number, to: number, steps: number) => Array.from({ length: steps + 1 }, (_, k) => [from + ((to - from) * k) / steps, b.gutted ? (r() < 0.35 ? r() * 0.45 : r() * 0.15) : 0] as const);
  const frontTop = ragged(0, w, 7);
  const sideTop = ragged(0, 1, 4);

  // The side, running back from the front's right edge.
  const side = new Path2D();
  side.moveTo(x + w, y);
  side.lineTo(x + w + dx, y + dy);
  for (let k = sideTop.length - 1; k >= 0; k--) {
    const [t, drop] = sideTop[k];
    side.lineTo(x + w + dx * t, y + dy * t - h * (1 - drop));
  }
  side.closePath();
  surface(ctx, side, b.walls ?? "ashlar", wall, stones, x + w, y);
  weather(ctx, side, y - h, y, light.night ? 0.25 : 0.32);
  for (let k = 0; k < (b.sideWindows ?? 0); k++) {
    const t = (k + 0.7) / ((b.sideWindows ?? 0) + 0.4);
    const ww = s * 0.9 * DEPTH_X * 1.6;
    windowIn(ctx, x + w + dx * t, y + dy * t - h * 0.66, ww, s * 1.7, wall, { ...light, k: light.k * 0.75 }, !b.gutted && light.night && r() < 0.3, dy / dx);
  }

  // The gable on the side, under the roof's edge.
  if (b.ridge > 0 && !b.gutted) {
    const gable = quad([
      [x + w, y - h],
      [x + w + dx, y + dy - h],
      [x + w + dx / 2, y + dy / 2 - h - rise],
    ]);
    surface(ctx, gable, b.walls ?? "ashlar", wall, stones, x + w, y);
    weather(ctx, gable, y - h - rise, y - h, light.night ? 0.28 : 0.36);
  }

  // The front.
  const front = new Path2D();
  front.moveTo(x, y);
  front.lineTo(x + w, y);
  for (let k = frontTop.length - 1; k >= 0; k--) front.lineTo(x + frontTop[k][0], y - h * (1 - frontTop[k][1]));
  front.closePath();
  surface(ctx, front, b.walls ?? "ashlar", wall, stones, x, y);
  weather(ctx, front, y - h, y);
  // Quoins: the dressed corner stones, pale, alternating long and short.
  if (s > 2 && (b.walls ?? "ashlar") !== "boards") {
    ctx.fillStyle = css(mix(wall, [255, 250, 236], light.night ? 0.05 : 0.22));
    for (let k = 0; k < b.height / 0.9 - (b.gutted ? 2 : 0); k++) {
      const long = k % 2 ? 1.1 : 0.7;
      ctx.fillRect(x + w - long * s, y - (k + 1) * 0.9 * s + s * 0.08, long * s, s * 0.82);
    }
  }
  const columns = b.columns ?? 0;
  const rows = b.rows ?? 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const wx = x + (w * (col + 0.5)) / columns - s * 0.5;
      const wy = y - h + (h * (row + 0.25)) / rows;
      if (b.hoist && Math.abs(col + 0.5 - columns / 2) < 0.6) continue;
      if (b.gutted) {
        ctx.fillStyle = "rgb(8 6 6)";
        ctx.fillRect(wx, wy, s, s * 1.6);
        continue;
      }
      windowIn(ctx, wx, wy, s, s * 1.6, wall, light, light.night && r() < 0.35);
    }
  }
  if (b.door !== undefined) door(ctx, x + b.door * s, y, s, light);

  if (b.gutted) {
    if (b.hoist) hoist(ctx, x + w / 2, y - h, h, s, light, true);
    charredBeams(ctx, x, y - h, w, dx, dy, s, r);
    return;
  }
  if (b.ridge <= 0) return;
  // The roof's front slope: eave along the front, ridge halfway back.
  const eave = s * 0.35;
  const roofPath = quad([
    [x - eave, y - h + eave * 0.3],
    [x + w + eave, y - h + eave * 0.3],
    [x + w + dx / 2 + eave, y + dy / 2 - h - rise],
    [x + dx / 2 - eave, y + dy / 2 - h - rise],
  ]);
  // Under the eave, a band of shadow on the wall.
  const under = ctx.createLinearGradient(0, y - h, 0, y - h + s * 0.9);
  under.addColorStop(0, "rgb(0 0 0 / 0.4)");
  under.addColorStop(1, "rgb(0 0 0 / 0)");
  ctx.fillStyle = under;
  ctx.fillRect(x, y - h, w, s * 0.9);
  surface(ctx, roofPath, "tiles", roof, s, x, y - h);
  const sheen = ctx.createLinearGradient(x, y - h - rise, x + w, y - h);
  sheen.addColorStop(0, `rgb(255 240 220 / ${light.night ? 0.04 : 0.16})`);
  sheen.addColorStop(1, "rgb(0 0 0 / 0.18)");
  ctx.fillStyle = sheen;
  ctx.fill(roofPath);
  // The verge along the gable end and the ridge tiles, catching the light.
  ctx.strokeStyle = css(shade(roof, light.night ? 1.1 : 1.3));
  ctx.lineWidth = Math.max(0.6, s * 0.22);
  ctx.beginPath();
  ctx.moveTo(x + dx / 2 - eave, y + dy / 2 - h - rise);
  ctx.lineTo(x + w + dx / 2 + eave, y + dy / 2 - h - rise);
  ctx.stroke();
  ctx.strokeStyle = css(shade(roof, 0.6));
  ctx.lineWidth = Math.max(0.5, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(x + w + eave, y - h + eave * 0.3);
  ctx.lineTo(x + w + dx / 2 + eave, y + dy / 2 - h - rise);
  ctx.stroke();
  if (b.chimney) chimney(ctx, x + w * 0.22 + dx / 2, y + dy / 2 - h - rise, s, wall, light);
  if (b.hoist) hoist(ctx, x + w / 2, y - h, h, s, light, false);
}

/** A warehouse's loft doors one above another, and the timber hoist beam over them with its rope and a bale. */
function hoist(ctx: Ctx, cx: number, top: number, h: number, s: number, light: Light, gutted: boolean) {
  const wood = shade([96, 70, 46], light.k);
  for (let k = 0; k < Math.floor(h / (s * 3)); k++) {
    const dy = top + s * 0.8 + k * s * 3;
    const door = new Path2D();
    door.rect(cx - s * 0.9, dy, s * 1.8, s * 2.3);
    if (gutted) {
      ctx.fillStyle = "rgb(8 6 6)";
      ctx.fill(door);
      continue;
    }
    surface(ctx, door, "boards", wood, s * 0.7, cx, dy);
    ctx.fillStyle = "rgb(0 0 0 / 0.35)";
    ctx.fillRect(cx - s * 0.05, dy, s * 0.1, s * 2.3);
  }
  if (gutted) return;
  ctx.fillStyle = css(shade(wood, 0.9));
  ctx.fillRect(cx - s * 0.25, top - s * 0.6, s * 0.5, s * 1.1);
  ctx.fillRect(cx - s * 0.2, top - s * 0.45, s * 2.2, s * 0.4);
  ctx.strokeStyle = css(shade([60, 52, 40], light.k));
  ctx.lineWidth = Math.max(0.4, s * 0.07);
  ctx.beginPath();
  ctx.moveTo(cx + s * 1.8, top - s * 0.1);
  ctx.lineTo(cx + s * 1.8, top + s * 3.4);
  ctx.stroke();
  ctx.fillStyle = css(shade([170, 150, 112], light.k));
  ctx.beginPath();
  ctx.roundRect(cx + s * 1.3, top + s * 3.4, s, s * 0.8, s * 0.2);
  ctx.fill();
}

function door(ctx: Ctx, x: number, y: number, s: number, light: Light) {
  const path = new Path2D();
  path.rect(x, y - s * 2.2, s * 1.2, s * 2.2);
  surface(ctx, path, "boards", shade([84, 60, 40], light.k), s * 0.7, x, y);
  ctx.fillStyle = "rgb(0 0 0 / 0.4)";
  ctx.fillRect(x, y - s * 2.2, s * 1.2, s * 0.25);
}

function chimney(ctx: Ctx, x: number, y: number, s: number, wall: Rgb, light: Light) {
  const path = new Path2D();
  path.rect(x, y - s * 1.6, s * 0.9, s * 2);
  surface(ctx, path, "ashlar", mix(wall, [150, 110, 90], 0.4), s * 0.6, x, y);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fillRect(x + s * 0.55, y - s * 1.6, s * 0.35, s * 2);
  ctx.fillStyle = css(shade([40, 36, 34], light.k));
  ctx.fillRect(x - s * 0.1, y - s * 1.75, s * 1.1, s * 0.25);
  if (!light.night) dab(ctx, x + s * 1.2, y - s * 2.8, s * 1.4, [214, 214, 210], 0.35, 0.7);
}

/** What is left of a roof once it has burned: a few blackened rafters leaning across the shell. */
function charredBeams(ctx: Ctx, x: number, top: number, w: number, dx: number, dy: number, s: number, r: () => number) {
  ctx.strokeStyle = "rgb(22 16 12)";
  ctx.lineCap = "round";
  for (let k = 0; k < 4; k++) {
    const bx = x + w * (0.15 + r() * 0.7);
    ctx.lineWidth = Math.max(0.6, s * (0.25 + r() * 0.15));
    ctx.beginPath();
    ctx.moveTo(bx, top + s * (0.5 + r()));
    ctx.lineTo(bx + dx * 0.6 + (r() - 0.5) * s * 3, top + dy * 0.6 - s * (0.5 + r() * 2.5));
    ctx.stroke();
  }
  ctx.lineCap = "butt";
}

/* ---------- Small things in the round ---------- */

/** A barrel standing, `s` units tall: staves bulging, shaded like a cylinder, two iron hoops. */
export function barrel(ctx: Ctx, x: number, y: number, s: number, light: Light, burnt = false) {
  const wood = burnt ? [36, 30, 26] as Rgb : shade([124, 88, 54], light.k);
  const w = s * 0.62;
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, css(shade(wood, 1.15)));
  g.addColorStop(0.35, css(wood));
  g.addColorStop(1, css(shade(wood, 0.5)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.42, y);
  ctx.quadraticCurveTo(x - w * 0.56, y - s / 2, x - w * 0.42, y - s);
  ctx.lineTo(x + w * 0.42, y - s);
  ctx.quadraticCurveTo(x + w * 0.56, y - s / 2, x + w * 0.42, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(shade([34, 32, 30], light.k));
  ctx.lineWidth = Math.max(0.4, s * 0.07);
  for (const v of [0.2, 0.8]) {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y - s * v);
    ctx.lineTo(x + w * 0.5, y - s * v);
    ctx.stroke();
  }
  ctx.fillStyle = css(shade(wood, 0.75));
  ctx.beginPath();
  ctx.ellipse(x, y - s, w * 0.42, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A rounded thing seen side on (a gun's barrel, a spar): a band shaded light on top, dark beneath. */
export function rounded(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, color: Rgb) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  const g = ctx.createLinearGradient(x0 - nx * r0, y0 - ny * r0, x0 + nx * r0, y0 + ny * r0);
  g.addColorStop(0, css(shade(color, 1.5)));
  g.addColorStop(0.3, css(shade(color, 1.15)));
  g.addColorStop(0.65, css(color));
  g.addColorStop(1, css(shade(color, 0.45)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0 - nx * r0, y0 - ny * r0);
  ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
  ctx.lineTo(x1 + nx * r1, y1 + ny * r1);
  ctx.lineTo(x0 + nx * r0, y0 + ny * r0);
  ctx.closePath();
  ctx.fill();
}

export { quad };
