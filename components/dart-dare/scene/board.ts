import { BOARD_RINGS } from "@/lib/dart-dare/landing";
import { FONT_STACKS } from "../fonts";
import type { BoardLight, BoardSkin } from "../venues/venue";
import { planeTransform, vec, type Camera, type Vec3 } from "./camera";
import { BOARD_RADIUS } from "./layout";

/*
 * Our target: four painted bands on a lacquered disc, brass wire between
 * them, the numbers lettered on the paint. No segments, no doubles, nothing
 * from a pub: it is a fairground target that happens to score 10 to 40.
 * Drawn in the board's own plane, one unit to the outer edge of the 10 ring.
 */

export type BoardState = {
  centre: Vec3;
  /** Small rotation of the whole board when a dart hits it, radians. */
  rock: number;
  /** Seconds since each bullseye, for the light that ripples out of the gold. */
  ripples: readonly number[];
  /** A colour washing the paint, briefly, when someone wins. */
  flood: { colour: string; strength: number } | null;
};

const NUMBER_LABELS = ["40", "30", "20", "10"];

export function paintBoard(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  dpr: number,
  skin: BoardSkin,
  light: BoardLight,
  state: BoardState,
) {
  const c = Math.cos(state.rock);
  const s = Math.sin(state.rock);
  ctx.save();
  planeTransform(ctx, camera, state.centre, vec(BOARD_RADIUS * c, BOARD_RADIUS * s, 0), vec(-BOARD_RADIUS * s, BOARD_RADIUS * c, 0), dpr);

  paintBacking(ctx, skin, light);
  paintBands(ctx, skin);
  paintNumbers(ctx, skin);
  paintWires(ctx, skin);
  paintLight(ctx, light);
  if (state.flood) paintFlood(ctx, state.flood);
  // Under a spotlight the paint is already bright; the ripple has to hold back or it burns out.
  for (const age of state.ripples) paintRipple(ctx, age, light.spot > 0 ? 0.55 : 1);
  ctx.restore();
}

function paintBacking(ctx: CanvasRenderingContext2D, skin: BoardSkin, light: BoardLight) {
  // A soft shadow thrown on the wall behind, offset away from the light.
  ctx.fillStyle = `rgba(0,0,0,${0.22 + 0.2 * light.spot})`;
  ctx.beginPath();
  ctx.ellipse(0.05, 0.1, 1.27, 1.27, 0, 0, Math.PI * 2);
  ctx.fill();

  const rim = ctx.createRadialGradient(-0.3, -0.4, 0.2, 0, 0, 1.24);
  rim.addColorStop(0, skin.rim);
  rim.addColorStop(0.85, skin.rim);
  rim.addColorStop(1, skin.rimEdge);
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // A carved groove and studs around the rim.
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  ctx.arc(0, 0, 1.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,240,210,0.18)";
  ctx.lineWidth = 0.008;
  ctx.beginPath();
  ctx.arc(0, 0, 1.135, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = Math.cos(a) * 1.16;
    const y = Math.sin(a) * 1.16;
    const stud = ctx.createRadialGradient(x - 0.008, y - 0.008, 0.002, x, y, 0.022);
    stud.addColorStop(0, "#fff3c4");
    stud.addColorStop(0.5, "#c99a3c");
    stud.addColorStop(1, "#5e4212");
    ctx.fillStyle = stud;
    ctx.beginPath();
    ctx.arc(x, y, 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBands(ctx: CanvasRenderingContext2D, skin: BoardSkin) {
  for (let ring = 3; ring >= 0; ring--) {
    const outer = BOARD_RINGS[ring];
    const inner = ring === 0 ? 0 : BOARD_RINGS[ring - 1];
    const paint = ctx.createRadialGradient(0, 0, inner, 0, 0, outer);
    paint.addColorStop(0, skin.rings[ring]);
    paint.addColorStop(1, skin.rings[ring]);
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.arc(0, 0, outer, 0, Math.PI * 2);
    ctx.fill();
    // Brush marks: fine concentric lines in the paint, for something hand-made.
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 0.004;
    for (let r = inner + 0.03; r < outer - 0.015; r += 0.035) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // The gold: a sunburst cut into it.
  const gold = BOARD_RINGS[0];
  ctx.fillStyle = "rgba(120,60,0,0.22)";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, gold * 0.96, a, a + Math.PI / 32);
    ctx.closePath();
    ctx.fill();
  }
  const shine = ctx.createRadialGradient(-gold * 0.3, -gold * 0.35, 0, 0, 0, gold);
  shine.addColorStop(0, "rgba(255,255,240,0.55)");
  shine.addColorStop(1, "rgba(255,255,240,0)");
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.arc(0, 0, gold, 0, Math.PI * 2);
  ctx.fill();
  // A band of small painted diamonds runs round the middle of the outer ring.
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  const mid = (BOARD_RINGS[2] + BOARD_RINGS[3]) / 2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + Math.PI / 36;
    if (Math.abs(Math.sin(a)) > 0.96) continue;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(mid, 0);
    ctx.beginPath();
    ctx.moveTo(-0.02, 0);
    ctx.lineTo(0, 0.03);
    ctx.lineTo(0.02, 0);
    ctx.lineTo(0, -0.03);
    ctx.fill();
    ctx.restore();
  }
}

function paintNumbers(ctx: CanvasRenderingContext2D, skin: BoardSkin) {
  // Fonts misbehave at sub-pixel sizes, so letter at a hundred times and scale down.
  ctx.save();
  ctx.scale(0.01, 0.01);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let ring = 1; ring < 4; ring++) {
    const inner = BOARD_RINGS[ring - 1];
    const outer = BOARD_RINGS[ring];
    const r = ((inner + outer) / 2) * 100;
    const size = Math.min(15, (outer - inner) * 62);
    ctx.font = `600 ${size}px ${FONT_STACKS.round}`;
    ctx.fillStyle = skin.numbers[ring];
    ctx.fillText(NUMBER_LABELS[ring], 0, -r);
    ctx.fillText(NUMBER_LABELS[ring], 0, r);
  }
  ctx.restore();
}

function paintWires(ctx: CanvasRenderingContext2D, skin: BoardSkin) {
  for (const r of BOARD_RINGS) {
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 0.016;
    ctx.beginPath();
    ctx.arc(0.004, 0.006, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = skin.wire;
    ctx.lineWidth = 0.011;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintLight(ctx: CanvasRenderingContext2D, light: BoardLight) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
  ctx.clip();
  if (light.ambient < 1) {
    // Falloff: darker towards the rim, as if the light comes from in front and above.
    const shadow = ctx.createRadialGradient(0, -0.25, 0.1, 0, 0, 1.35);
    shadow.addColorStop(0, `rgba(10,6,20,${(1 - light.ambient) * 0.55})`);
    shadow.addColorStop(1, `rgba(10,6,20,${(1 - light.ambient) * 0.95})`);
    ctx.fillStyle = shadow;
    ctx.fillRect(-1.3, -1.3, 2.6, 2.6);
  }
  ctx.globalCompositeOperation = "lighter";
  if (light.spot > 0) {
    const spot = ctx.createRadialGradient(0, -0.35, 0.05, 0, -0.1, 1.15);
    spot.addColorStop(0, withAlpha(light.tint, 0.32 * light.spot));
    spot.addColorStop(0.6, withAlpha(light.tint, 0.12 * light.spot));
    spot.addColorStop(1, withAlpha(light.tint, 0));
    ctx.fillStyle = spot;
    ctx.fillRect(-1.3, -1.3, 2.6, 2.6);
  }
  if (light.sun > 0) {
    const sun = ctx.createLinearGradient(-1.2, -1.2, 1.2, 1.2);
    sun.addColorStop(0, withAlpha(light.tint, 0.3 * light.sun));
    sun.addColorStop(0.45, withAlpha(light.tint, 0.08 * light.sun));
    sun.addColorStop(1, withAlpha(light.tint, 0));
    ctx.fillStyle = sun;
    ctx.fillRect(-1.3, -1.3, 2.6, 2.6);
    // The lacquer's glint, a soft streak where the sun catches it.
    ctx.globalAlpha = 0.5 * light.sun;
    const glint = ctx.createLinearGradient(-0.9, -0.2, -0.5, 0.2);
    glint.addColorStop(0, "rgba(255,255,255,0)");
    glint.addColorStop(0.5, "rgba(255,255,245,0.4)");
    glint.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.ellipse(-0.55, -0.62, 0.55, 0.14, -0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintFlood(ctx: CanvasRenderingContext2D, flood: { colour: string; strength: number }) {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = flood.strength * 0.35;
  ctx.fillStyle = flood.colour;
  ctx.beginPath();
  ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Light rings racing out of the gold and off the board, three echoes each. */
function paintRipple(ctx: CanvasRenderingContext2D, age: number, strength: number) {
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.globalCompositeOperation = "lighter";
  for (let echo = 0; echo < 3; echo++) {
    const t = age - echo * 0.12;
    if (t <= 0) continue;
    const r = BOARD_RINGS[0] + t * 2.6;
    const fade = Math.max(0, 1 - t / 1.1);
    if (fade <= 0) continue;
    const glow = ctx.createRadialGradient(0, 0, Math.max(0, r - 0.09), 0, 0, r + 0.03);
    glow.addColorStop(0, "rgba(255,210,90,0)");
    glow.addColorStop(0.6, `rgba(255,200,90,${0.3 * fade})`);
    glow.addColorStop(0.9, `rgba(255,248,220,${0.75 * fade})`);
    glow.addColorStop(1, "rgba(255,250,225,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r + 0.03, 0, Math.PI * 2);
    ctx.fill();
  }
  // The gold itself flares.
  const flare = Math.max(0, 1 - age / 0.7);
  if (flare > 0) {
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.3);
    core.addColorStop(0, `rgba(255,255,235,${0.85 * flare})`);
    core.addColorStop(0.45, `rgba(255,215,120,${0.4 * flare})`);
    core.addColorStop(1, "rgba(255,200,80,0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** `#rrggbb` with an alpha, as rgba(). */
export function withAlpha(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, alpha))})`;
}

/** A point on the board, from board units (y up) to the world. */
export function boardPoint(centre: Vec3, x: number, y: number, rock = 0): Vec3 {
  const c = Math.cos(rock);
  const s = Math.sin(rock);
  return vec(centre.x + (x * c - y * s) * BOARD_RADIUS, centre.y + (x * s + y * c) * BOARD_RADIUS, centre.z);
}
