import { arc, bezier, blob, glow, inkLine, rgba, scratchLayer, stamp, wash, type Pt } from "./ink";
import { noise1, scatter } from "./noise";
import type { FieldPalette } from "./palette";

/*
 * The snark's lantern: the lantern itself, the ring of light it throws and
 * how that light falls. Inside, outside and on each look different: the lit
 * side washes in warm while the other side sinks into shadow, and an "on"
 * makes the whole ring sparkle. Moths come to the squares still possible.
 */

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

export type LanternAnswer = "inside" | "outside" | "on";

export type Rect = { x: number; y: number; w: number; h: number };

/** The lantern's own colours on each page: brass, glass, flame and the light it throws. */
export function lanternInks(palette: FieldPalette) {
  return palette.night
    ? { brass: "#d9a441", glass: "#fff1c7", flame: "#ffcf5a", core: "#fffbe8", light: "#ffc85a", ring: "#ffd77a", shadow: "#01030c" }
    : { brass: "#a8741f", glass: "#fff6da", flame: "#f2a516", core: "#fff4c4", light: "#ffbf47", ring: "#b97a0e", shadow: "#2b2547" };
}

/** A hurricane lantern standing on `base`, about a square and a half tall; `flicker` is the time, for the flame. */
export function drawLantern(ctx: CanvasRenderingContext2D, base: Pt, cell: number, palette: FieldPalette, u: number, flicker: number, lit = 1) {
  const ink = lanternInks(palette);
  const h = cell * 1.25;
  const w = cell * 0.42;
  const globeBottom = base.y - h * 0.14;
  const globeTop = base.y - h * 0.7;
  const mid = (globeBottom + globeTop) / 2;
  ctx.save();
  glow(ctx, base.x, mid, cell * (1.3 + 0.05 * noise1(flicker * 3, 7)), ink.light, (palette.night ? 0.75 : 0.5) * lit);
  // Its foot, and the glass globe bulging between the two brass bands.
  const foot = blob(base.x, base.y - h * 0.06, w * 0.62, h * 0.07, 501, 0.04, 20);
  wash(ctx, foot, ink.brass, { alpha: 0.95, bleed: 0.4 * u, seed: 502, coats: 1, rim: 0.4 });
  const globe = [...bezier({ x: base.x - w * 0.36, y: globeBottom }, { x: base.x - w * 0.62, y: mid + h * 0.12 }, { x: base.x - w * 0.6, y: mid - h * 0.16 }, { x: base.x - w * 0.3, y: globeTop }, 16), ...bezier({ x: base.x + w * 0.3, y: globeTop }, { x: base.x + w * 0.6, y: mid - h * 0.16 }, { x: base.x + w * 0.62, y: mid + h * 0.12 }, { x: base.x + w * 0.36, y: globeBottom }, 16)];
  wash(ctx, globe, ink.glass, { alpha: 0.55 + 0.35 * lit, bleed: 0.6 * u, seed: 503, coats: 2, rim: 0.3 });
  // The flame, breathing.
  const sway = noise1(flicker * 2.3, 11) * w * 0.05;
  const tall = h * (0.2 + 0.025 * noise1(flicker * 4.1, 13)) * lit;
  if (lit > 0) {
    glow(ctx, base.x, mid + h * 0.05, w * 0.9, ink.flame, 0.9 * lit);
    const flame = [...bezier({ x: base.x, y: mid + h * 0.14 }, { x: base.x - w * 0.2, y: mid + h * 0.08 }, { x: base.x - w * 0.12 + sway, y: mid - tall * 0.4 }, { x: base.x + sway * 2, y: mid + h * 0.14 - tall }, 10), ...bezier({ x: base.x + sway * 2, y: mid + h * 0.14 - tall }, { x: base.x + w * 0.12 + sway, y: mid - tall * 0.4 }, { x: base.x + w * 0.2, y: mid + h * 0.08 }, { x: base.x, y: mid + h * 0.14 }, 10)];
    wash(ctx, flame, ink.flame, { alpha: 0.95, bleed: 0.4 * u, seed: 504, coats: 2, rim: 0 });
    wash(ctx, flame.map((p) => ({ x: base.x + (p.x - base.x) * 0.5, y: mid + h * 0.14 + (p.y - mid - h * 0.14) * 0.55 })), ink.core, { alpha: 1, bleed: 0.3 * u, seed: 505, coats: 1, rim: 0 });
  }
  if (palette.inkGlow) {
    ctx.shadowColor = rgba(palette.inkGlow, 0.6);
    ctx.shadowBlur = 5 * u;
  }
  const pen = { color: palette.ink, wobble: 0.3 };
  inkLine(ctx, globe.slice(0, 17), { ...pen, width: 1.6 * u, seed: 506 });
  inkLine(ctx, globe.slice(17), { ...pen, width: 1.6 * u, seed: 507 });
  inkLine(ctx, foot, { ...pen, width: 1.6 * u, seed: 508 });
  // Wire guards over the glass.
  for (const k of [-0.5, 0, 0.5]) {
    inkLine(ctx, bezier({ x: base.x + k * w * 0.62, y: globeBottom }, { x: base.x + k * w * 1.35, y: mid + h * 0.08 }, { x: base.x + k * w * 1.3, y: mid - h * 0.14 }, { x: base.x + k * w * 0.55, y: globeTop }, 12), { color: palette.inkSoft, width: 1 * u, wobble: 0.2, seed: 509 + k * 4 });
  }
  // The cap, its chimney and the bail handle.
  const cap = [{ x: base.x - w * 0.42, y: globeTop }, { x: base.x - w * 0.14, y: globeTop - h * 0.14 }, { x: base.x + w * 0.14, y: globeTop - h * 0.14 }, { x: base.x + w * 0.42, y: globeTop }];
  wash(ctx, cap, ink.brass, { alpha: 0.95, bleed: 0.4 * u, seed: 512, coats: 1, rim: 0.4 });
  inkLine(ctx, [...cap, cap[0]], { ...pen, width: 1.5 * u, seed: 513 });
  inkLine(ctx, [{ x: base.x - w * 0.46, y: globeBottom }, { x: base.x + w * 0.46, y: globeBottom }], { ...pen, width: 2 * u, seed: 514 });
  inkLine(ctx, arc(base.x, globeTop - h * 0.1, w * 0.48, h * 0.2, Math.PI * 1.05, Math.PI * 1.95, 16), { ...pen, width: 1.5 * u, seed: 515 });
  ctx.restore();
}

/** One lantern reading as the page shows it. */
export type LanternLight = {
  centre: Pt;
  /** The ring's radius in pixels, once fully open. */
  radius: number;
  answer: LanternAnswer;
  /** Seconds since the ring was let go; anything past a few seconds is settled. */
  age: number;
  /** An earlier reading: drawn as a quiet line with its ruled-out side shaded. */
  faded: boolean;
  /** Light the snark's side only, without shading the rest: on a shared map the shade would speak for every creature. */
  unshaded?: boolean;
  /** Points exactly on the ring that are squares: they glitter on an "on". */
  onPoints: Pt[];
  seed: number;
};

/** How far open the ring is: it blooms past its mark and settles back. */
export function ringOpen(age: number): number {
  if (age <= 0) return 0;
  const t = clamp01(age / 0.7);
  const back = 1.70158;
  return 1 + (back + 1) * Math.pow(t - 1, 3) + back * Math.pow(t - 1, 2);
}

/** How far the light has washed in, after the ring has opened. */
const washIn = (age: number) => easeOut((age - 0.45) / 1.1);

/**
 * The light and shadow of one reading, clipped to the map: the side the
 * snark can be on glows, the other side sinks into shadow (or, for an
 * older reading, is simply shaded out).
 */
export function drawLanternLight(ctx: CanvasRenderingContext2D, light: LanternLight, map: Rect, palette: FieldPalette, u: number) {
  const ink = lanternInks(palette);
  const open = ringOpen(light.age);
  const r = Math.max(0.01, light.radius * open);
  const lit = light.faded ? 1 : washIn(light.age);
  const { centre } = light;
  const layer = scratchLayer("lantern-light", ctx);
  const disc = () => {
    layer.beginPath();
    layer.arc(centre.x, centre.y, r, 0, Math.PI * 2);
  };
  const outside = () => {
    layer.beginPath();
    layer.rect(map.x, map.y, map.w, map.h);
    layer.arc(centre.x, centre.y, r, 0, Math.PI * 2, true);
  };
  // The side the snark cannot be on: a little shadow, and pencil hatching at an angle of its own.
  const shade = light.faded ? 1 : lit;
  const shadeSide = () => {
    if (light.answer === "inside") outside();
    else if (light.answer === "outside") disc();
    else {
      layer.beginPath();
      layer.rect(map.x, map.y, map.w, map.h);
    }
  };
  const partly = light.unshaded ? 0 : light.answer === "on" ? 0.5 : 1;
  layer.fillStyle = rgba(ink.shadow, 1);
  layer.globalAlpha = (palette.night ? 0.34 : 0.07) * shade * partly;
  shadeSide();
  layer.fill("evenodd");
  layer.fillStyle = hatching(layer, palette, u, light.seed);
  layer.globalAlpha = (palette.night ? 0.55 : 0.5) * shade * partly;
  shadeSide();
  layer.fill("evenodd");
  if (!light.faded && lit > 0) {
    layer.globalAlpha = 1;
    if (light.answer === "inside") {
      // A pool of light, brightest round the lantern, that washes out to the ring.
      const reach = r * (0.35 + 0.65 * lit);
      const g = layer.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, reach);
      g.addColorStop(0, rgba(ink.light, (palette.night ? 0.62 : 0.5) * lit));
      g.addColorStop(0.5, rgba(ink.light, (palette.night ? 0.3 : 0.24) * lit));
      g.addColorStop(0.9, rgba(ink.light, (palette.night ? 0.2 : 0.14) * lit));
      g.addColorStop(1, rgba(ink.light, (palette.night ? 0.34 : 0.26) * lit));
      layer.fillStyle = g;
      layer.beginPath();
      layer.arc(centre.x, centre.y, Math.min(r, reach), 0, Math.PI * 2);
      layer.fill();
    } else if (light.answer === "outside") {
      // The light spills out over the ring and runs off across the page.
      const far = Math.hypot(map.w, map.h);
      const reach = r + far * 0.6 * lit;
      const g = layer.createRadialGradient(centre.x, centre.y, r, centre.x, centre.y, reach);
      g.addColorStop(0, rgba(ink.light, (palette.night ? 0.42 : 0.34) * lit));
      g.addColorStop(0.3, rgba(ink.light, (palette.night ? 0.2 : 0.16) * lit));
      g.addColorStop(1, rgba(ink.light, 0));
      layer.fillStyle = g;
      outside();
      layer.fill("evenodd");
    }
  }
  // Keep everything on the map.
  layer.globalCompositeOperation = "destination-in";
  layer.globalAlpha = 1;
  layer.fillStyle = "#000";
  layer.fillRect(map.x, map.y, map.w, map.h);
  stamp(ctx, layer);
}

const hatches = new Map<string, CanvasPattern>();

/** Fine diagonal pencil lines, as a naturalist shades ground already searched; each reading leans its own way. */
function hatching(ctx: CanvasRenderingContext2D, palette: FieldPalette, u: number, seed: number): CanvasPattern {
  const lean = seed % 2 ? 1 : -1;
  const key = `${palette.night}:${u.toFixed(3)}:${lean}`;
  const known = hatches.get(key);
  if (known) return known;
  const dpr = ctx.getTransform().a || 1;
  const step = Math.max(4, Math.round(9 * u * dpr));
  // Eight strokes to a tile, each pressed a little harder or softer, so the shading looks drawn rather than printed.
  const lines = 8;
  const side = step * lines;
  const tile = document.createElement("canvas");
  tile.width = side;
  tile.height = side;
  const t = tile.getContext("2d")!;
  t.strokeStyle = palette.night ? "#8fa6e8" : "#5a4a6e";
  t.lineCap = "round";
  const rand = scatter(seed * 7 + 3);
  for (let k = -lines; k < lines * 2; k++) {
    const shift = k * step;
    t.globalAlpha = 0.55 + rand() * 0.45;
    t.lineWidth = Math.max(0.8, (0.8 + rand() * 0.6) * u * dpr);
    t.beginPath();
    if (lean > 0) {
      t.moveTo(shift, side);
      t.lineTo(shift + side, 0);
    } else {
      t.moveTo(shift, 0);
      t.lineTo(shift + side, side);
    }
    t.stroke();
  }
  const pattern = ctx.createPattern(tile, "repeat")!;
  pattern.setTransform(new DOMMatrix().scale(1 / dpr));
  hatches.set(key, pattern);
  return pattern;
}

/** The ring's ink line: a golden circle that blooms open; an "on" makes it glitter along its length. */
export function drawLanternRing(ctx: CanvasRenderingContext2D, light: LanternLight, palette: FieldPalette, u: number, now: number) {
  const ink = lanternInks(palette);
  const r = light.radius * ringOpen(light.age);
  if (r <= 1) return;
  const { centre } = light;
  ctx.save();
  if (palette.night) {
    ctx.shadowColor = rgba(ink.ring, light.faded ? 0.5 : 0.9);
    ctx.shadowBlur = (light.faded ? 5 : 10) * u;
  }
  const circle = arc(centre.x, centre.y, r, r, light.seed, light.seed + Math.PI * 2, Math.max(48, Math.round(r / 3)));
  inkLine(ctx, circle, { color: ink.ring, width: (light.faded ? 1.6 : 3) * u, wobble: 0.8 * u, seed: light.seed, alpha: light.faded ? 0.6 : 1 });
  if (!light.faded) {
    // A thin second line just inside, as if the pen went round twice.
    inkLine(ctx, arc(centre.x, centre.y, r - 3.5 * u, r - 3.5 * u, light.seed + 1, light.seed + 1 + Math.PI * 2, 60), { color: ink.ring, width: 1 * u, wobble: 0.6 * u, seed: light.seed + 5, alpha: 0.45 });
  }
  ctx.restore();
  if (light.answer === "on" && !light.faded) drawRingSparkle(ctx, light, r, palette, u, now);
}

function drawRingSparkle(ctx: CanvasRenderingContext2D, light: LanternLight, r: number, palette: FieldPalette, u: number, now: number) {
  const ink = lanternInks(palette);
  const shine = easeOut((light.age - 0.5) / 0.6);
  const count = Math.max(16, Math.round((Math.PI * 2 * r) / (26 * u)));
  const rand = scatter(light.seed + 40);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand() * 0.1;
    const twinkle = 0.5 + 0.5 * Math.sin(now * 5 + rand() * 6.28);
    const p = { x: light.centre.x + Math.cos(a) * r, y: light.centre.y + Math.sin(a) * r };
    drawStar(ctx, p, (4 + 4 * twinkle) * u, ink.core, shine * (0.4 + 0.6 * twinkle), palette);
  }
  for (const p of light.onPoints) {
    glow(ctx, p.x, p.y, 26 * u, ink.light, 0.8 * shine);
    drawStar(ctx, p, 11 * u, ink.core, shine, palette);
  }
}

/** A four-pointed glint. */
export function drawStar(ctx: CanvasRenderingContext2D, at: Pt, size: number, colour: string, alpha: number, palette: FieldPalette) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = colour;
  if (!palette.night) {
    ctx.strokeStyle = rgba("#8a5a00", 0.8);
    ctx.lineWidth = Math.max(0.6, size * 0.08);
  }
  const k = size * 0.18;
  ctx.beginPath();
  ctx.moveTo(at.x, at.y - size);
  ctx.quadraticCurveTo(at.x + k, at.y - k, at.x + size, at.y);
  ctx.quadraticCurveTo(at.x + k, at.y + k, at.x, at.y + size);
  ctx.quadraticCurveTo(at.x - k, at.y + k, at.x - size, at.y);
  ctx.quadraticCurveTo(at.x - k, at.y - k, at.x, at.y - size);
  ctx.fill();
  if (!palette.night) ctx.stroke();
  ctx.restore();
}

/** The handle for dragging the ring: a brass knob on the ring with the radius written beside it, and the steps marked along the way. */
export function drawRingHandle(ctx: CanvasRenderingContext2D, centre: Pt, radius: number, angle: number, cell: number, reach: number, palette: FieldPalette, u: number, hand: string) {
  const ink = lanternInks(palette);
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const knob = { x: centre.x + dir.x * radius, y: centre.y + dir.y * radius };
  ctx.save();
  // A dotted radius with a tick at every whole square.
  for (let s = 14 * u; s < radius - 10 * u; s += 7 * u) {
    ctx.fillStyle = rgba(palette.ink, 0.55);
    ctx.beginPath();
    ctx.arc(centre.x + dir.x * s, centre.y + dir.y * s, 1.3 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  const n = { x: -dir.y, y: dir.x };
  for (let k = 1; k <= reach; k++) {
    const at = { x: centre.x + dir.x * k * cell, y: centre.y + dir.y * k * cell };
    if (k * cell > radius + 1) break;
    inkLine(ctx, [{ x: at.x - n.x * 6 * u, y: at.y - n.y * 6 * u }, { x: at.x + n.x * 6 * u, y: at.y + n.y * 6 * u }], { color: palette.ink, width: 1.4 * u, wobble: 0.2, seed: 520 + k });
  }
  glow(ctx, knob.x, knob.y, 22 * u, ink.light, palette.night ? 0.8 : 0.55);
  const knobShape = blob(knob.x, knob.y, 9 * u, 9 * u, 523, 0.05, 20);
  wash(ctx, knobShape, ink.brass, { alpha: 1, bleed: 0.4 * u, seed: 524, coats: 2, rim: 0.4 });
  inkLine(ctx, knobShape, { color: palette.ink, width: 1.6 * u, wobble: 0.2, seed: 525 });
  // Arrows on the knob: it moves in and out.
  for (const side of [-1, 1]) {
    const tip = { x: knob.x + dir.x * side * 20 * u, y: knob.y + dir.y * side * 20 * u };
    const back = { x: knob.x + dir.x * side * 13 * u, y: knob.y + dir.y * side * 13 * u };
    inkLine(ctx, [{ x: back.x + n.x * 5 * u, y: back.y + n.y * 5 * u }, tip, { x: back.x - n.x * 5 * u, y: back.y - n.y * 5 * u }], { color: palette.ink, width: 1.5 * u, wobble: 0.2, seed: 526 + side, alpha: 0.8 });
  }
  ctx.font = `${Math.round(40 * u)}px ${hand}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const label = { x: knob.x + n.x * 26 * u + dir.x * 6 * u, y: knob.y + n.y * 26 * u };
  ctx.lineJoin = "round";
  ctx.strokeStyle = rgba(palette.paper, 0.85);
  ctx.lineWidth = 7 * u;
  const text = String(Math.round(radius / cell));
  ctx.strokeText(text, label.x, label.y);
  ctx.fillStyle = palette.night ? ink.ring : palette.ink;
  ctx.fillText(text, label.x, label.y);
  ctx.restore();
}

/** Moths: a few round the lantern, and a pair over every square still possible. */
export function drawMoth(ctx: CanvasRenderingContext2D, at: Pt, size: number, flap: number, heading: number, palette: FieldPalette, alpha = 1) {
  const wingColour = palette.night ? "#f4ecff" : "#efe3c8";
  const open = 0.35 + 0.65 * Math.abs(Math.sin(flap));
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(heading);
  ctx.globalAlpha *= alpha;
  if (palette.night) glow(ctx, 0, 0, size * 2.6, "#fff3c4", 0.45);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side * open);
    ctx.fillStyle = wingColour;
    ctx.strokeStyle = palette.night ? rgba(palette.ink, 0.9) : palette.ink;
    ctx.lineWidth = Math.max(0.7, size * 0.09);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(size * 0.2, size * 1.25, size * 1.15, size * 1.1, size * 0.85, size * 0.2);
    ctx.bezierCurveTo(size * 0.6, size * 0.05, size * 0.3, size * 0.02, 0, 0);
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-size * 0.15, size * 0.95, -size * 0.85, size * 0.8, -size * 0.6, size * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = palette.night ? "#3a3266" : palette.ink;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.55, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Moths settling over a square: they arrive from the lantern and circle in small loops. */
export function drawMothsOver(ctx: CanvasRenderingContext2D, home: Pt, from: Pt, age: number, seed: number, cell: number, palette: FieldPalette, u: number) {
  if (age <= 0) return;
  const arrive = easeOut(age / 1.2);
  glow(ctx, home.x, home.y, cell * 0.4, lanternInks(palette).light, (palette.night ? 0.32 : 0.3) * arrive);
  const rand = scatter(seed);
  for (let i = 0; i < 2; i++) {
    const phase = rand() * Math.PI * 2;
    const speed = (1.4 + rand()) * (i ? -1 : 1);
    const loop = cell * (0.16 + rand() * 0.12);
    const a = phase + age * speed;
    const target = { x: home.x + Math.cos(a) * loop, y: home.y + Math.sin(a) * loop * 0.7 };
    const p = { x: from.x + (target.x - from.x) * arrive, y: from.y + (target.y - from.y) * arrive - Math.sin(Math.PI * arrive) * cell * 0.4 };
    drawMoth(ctx, p, 10 * u, age * 22 + phase, a + Math.PI / 2 * (speed > 0 ? 1 : -1), palette);
  }
}
