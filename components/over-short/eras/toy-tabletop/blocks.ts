import { prefersReducedMotion } from "@/lib/kit/appearance";
import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "../../scene/color";
import { dab, type Ctx } from "../../scene/paint";
import { lit, PAINT, type ToyLight } from "./palette";

/*
 * Everything on the table is built of wooden pieces: blocks, arches, roofs,
 * tins, wheels, flags. A build is a list of pieces in block units, standing
 * on the mat or on a stand with edges (a big storybook). Knocked over, the
 * pieces tumble: a small simulation flies each one from where it stood,
 * bounces it on the stand, lets it drop off the stand's edge and bounce
 * again on the mat, and brings it to rest lying flat. Nothing breaks.
 *
 * The tumble is a pure function of the time since the knock, so the side
 * view and the lookout's view show the same fall, and a paused game holds
 * it in the air.
 */

export type Shape = "block" | "arch" | "roof" | "tin" | "plank" | "wheel" | "flag" | "barrel" | "tree";

export type Piece = {
  shape: Shape;
  /** Centre, in block units: x across, y up from where the build stands. */
  x: number;
  y: number;
  w: number;
  h: number;
  color: Rgb;
  /** A second colour: a tin's label, a flag's pennant, a block's painted mark. */
  trim?: Rgb;
  mark?: "window" | "star" | "dot" | "stripes";
  angle?: number;
  /** Stays where it is when the build goes over: track, a base plate. */
  fixed?: boolean;
};

/** What a build stands on: its half-width and height in block units. Pieces that leave its top fall to the mat. */
export type Stand = { half: number; height: number; cover: Rgb };

export type Build = { pieces: Piece[]; stand?: Stand };

type Body = { x: number; y: number; angle: number; vx: number; vy: number; spin: number; wait: number };

const GRAVITY = 13;
const STEP = 1 / 60;
const BOUNCE = 0.42;

/** How far a piece reaches below its centre, turned as it is. */
const reach = (p: Piece, angle: number) => (Math.abs(Math.cos(angle)) * p.h + Math.abs(Math.sin(angle)) * p.w) / 2;

/**
 * The knock plays slowly: for the first six seconds the fall runs at a
 * third of its speed, so the fort is still in the air while the lookout
 * watches, then time catches up and the pieces settle.
 */
export function tumbleClock(since: number) {
  // With less motion asked for, the fall is over in a moment rather than lingered on.
  if (prefersReducedMotion()) return since * 3;
  const slow = Math.min(since, 6) * 0.32;
  return slow + Math.max(0, since - 6) * 1.6;
}

/**
 * Where every piece is `clock` seconds into the tumble. The knock comes in
 * low and from the left; pieces higher up are thrown further and start a
 * moment later, so the build comes apart from the bottom up.
 */
export function tumble(build: Build, clock: number, seed: string, only?: (piece: Piece, index: number) => boolean): Body[] {
  const r = createRng(`toy-tabletop/tumble/${seed}`).float;
  const stand = build.stand;
  const bodies: Body[] = build.pieces.map((p) => {
    const push = 0.55 + r() * 0.9;
    // Tall builds lean over the way the shot was going, so their tops land well clear of their feet.
    const out = p.x * 0.62 + p.y * 0.22 + (r() - 0.42) * 3.6;
    return {
      x: p.x,
      y: p.y,
      angle: p.angle ?? 0,
      vx: out * push + 1.2,
      vy: (3.4 + p.y * 0.55 + r() * 3.6) * push,
      spin: (r() - 0.5) * 7 + out * 0.5,
      wait: Math.min(0.5, p.y * 0.035 + r() * 0.08),
    };
  });
  const steps = Math.min(600, Math.floor(clock / STEP));
  build.pieces.forEach((piece, i) => {
    if (piece.fixed || (only && !only(piece, i))) return;
    const b = bodies[i];
    for (let n = 0; n < steps; n++) {
      if (n * STEP < b.wait) continue;
      const floor = stand && Math.abs(b.x) < stand.half ? 0 : -(stand?.height ?? 0);
      const foot = reach(piece, b.angle);
      const resting = b.y - foot <= floor + 0.002 && Math.abs(b.vy) < 0.01;
      if (resting) {
        // Lying still: it slides to a stop and settles onto its nearest flat side.
        b.vx *= 0.86;
        b.x += b.vx * STEP;
        const flat = Math.round(b.angle / (Math.PI / 2)) * (Math.PI / 2);
        b.angle += (flat - b.angle) * 0.25;
        b.y = floor + reach(piece, b.angle);
        if (stand && Math.abs(b.x) >= stand.half) b.vy = -0.02;
        continue;
      }
      b.vy -= GRAVITY * STEP;
      b.x += b.vx * STEP;
      b.y += b.vy * STEP;
      b.angle += b.spin * STEP;
      if (b.y - foot <= floor && b.vy < 0) {
        b.y = floor + foot;
        if (b.vy > -1.7) {
          b.vy = 0;
          b.spin = 0;
        } else {
          b.vy = -b.vy * BOUNCE;
          b.vx *= 0.72;
          b.spin = b.spin * 0.45 - b.vx * 0.5;
        }
      }
    }
  });
  return bodies;
}

/* ---------- Drawing ---------- */

/** The path of a block with softly rounded corners, centred on the origin. */
function rounded(ctx: Ctx, w: number, h: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(radius, w / 2, h / 2));
}

/**
 * One piece, centred at the origin and already turned. Light comes from the
 * upper left: a pale band along the top, shade down the right side, and a
 * darker line round the edge so pieces of one colour stay apart.
 */
function drawShape(ctx: Ctx, p: Piece, s: number, light: ToyLight) {
  const w = p.w * s;
  const h = p.h * s;
  const paint = lit(p.color, light);
  const edge = css(shade(paint, 0.62));
  ctx.lineWidth = Math.max(0.6, s * 0.07);
  ctx.strokeStyle = edge;
  switch (p.shape) {
    case "block":
    case "plank": {
      rounded(ctx, w, h, s * 0.14);
      ctx.fillStyle = css(paint);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = css(shade(paint, 1.22), 0.85);
      ctx.fillRect(-w / 2, -h / 2, w, Math.min(h * 0.2, s * 0.3));
      ctx.fillStyle = css(shade(paint, 0.78), 0.8);
      ctx.fillRect(w / 2 - Math.min(w * 0.16, s * 0.28), -h / 2, w, h);
      ctx.fillStyle = css(shade(paint, 0.7), 0.5);
      ctx.fillRect(-w / 2, h / 2 - Math.min(h * 0.12, s * 0.16), w, h);
      if (p.mark) drawMark(ctx, p, w, h, s, light);
      ctx.restore();
      rounded(ctx, w, h, s * 0.14);
      ctx.stroke();
      break;
    }
    case "arch": {
      // A block with a half-round doorway cut up into it.
      const door = Math.min(w * 0.3, h * 0.7);
      ctx.beginPath();
      ctx.moveTo(-w / 2, h / 2);
      ctx.lineTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(door, h / 2);
      ctx.arc(0, h / 2, door, 0, Math.PI, true);
      ctx.closePath();
      ctx.fillStyle = css(paint);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = css(shade(paint, 1.22), 0.85);
      ctx.fillRect(-w / 2, -h / 2, w, h * 0.16);
      ctx.fillStyle = css(shade(paint, 0.78), 0.8);
      ctx.fillRect(w / 2 - w * 0.08, -h / 2, w, h);
      ctx.restore();
      ctx.stroke();
      break;
    }
    case "roof": {
      ctx.beginPath();
      ctx.moveTo(-w / 2, h / 2);
      ctx.lineTo(0, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.closePath();
      ctx.fillStyle = css(paint);
      ctx.fill();
      ctx.fillStyle = css(shade(paint, 0.76), 0.85);
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(w * 0.12, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-w / 2, h / 2);
      ctx.lineTo(0, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "tin": {
      // A biscuit tin standing up: round, so it shades off to both sides, with a lid and a paper label.
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, css(shade(paint, 0.86)));
      g.addColorStop(0.3, css(shade(paint, 1.2)));
      g.addColorStop(1, css(shade(paint, 0.6)));
      rounded(ctx, w, h, s * 0.2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = css(lit(p.trim ?? PAINT.cream, light), 0.92);
      ctx.fillRect(-w / 2, -h * 0.14, w, h * 0.42);
      ctx.fillStyle = css(shade(paint, 0.55), 0.55);
      ctx.fillRect(-w / 2, -h / 2 + h * 0.16, w, Math.max(1, s * 0.06));
      ctx.fillStyle = css(shade(paint, 0.5), 0.35);
      ctx.fillRect(w * 0.22, -h / 2, w, h);
      ctx.restore();
      rounded(ctx, w, h, s * 0.2);
      ctx.stroke();
      break;
    }
    case "wheel": {
      const radius = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = css(paint);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = css(shade(paint, 1.25), 0.8);
      ctx.beginPath();
      ctx.arc(-radius * 0.2, -radius * 0.25, radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(lit(p.trim ?? PAINT.black, light));
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "flag": {
      // A dowel with a paper pennant at its top; `w` is the pennant's length.
      const pole = Math.max(1, s * 0.16);
      ctx.fillStyle = css(lit(PAINT.plain, light, 0.9));
      ctx.fillRect(-pole / 2, -h / 2, pole, h);
      ctx.fillStyle = css(lit(p.trim ?? p.color, light));
      ctx.beginPath();
      ctx.moveTo(pole / 2, -h / 2);
      ctx.lineTo(pole / 2 + w, -h / 2 + h * 0.13);
      ctx.lineTo(pole / 2, -h / 2 + h * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = css(lit(PAINT.yellow, light));
      ctx.beginPath();
      ctx.arc(0, -h / 2, pole * 0.9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "barrel": {
      // A toy cannon's barrel: a tube with a flared mouth and a knob behind.
      const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, css(shade(paint, 1.3)));
      g.addColorStop(1, css(shade(paint, 0.6)));
      ctx.fillStyle = g;
      rounded(ctx, w, h, h * 0.4);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(w / 2 - h * 0.3, -h * 0.65, h * 0.3, h * 1.3);
      ctx.fillStyle = css(lit(p.trim ?? PAINT.black, light));
      ctx.beginPath();
      ctx.arc(-w / 2, 0, h * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "tree": {
      // A wooden tree: a painted cone on a stub of dowel.
      ctx.fillStyle = css(lit(PAINT.plain, light, 0.85));
      ctx.fillRect(-w * 0.09, h * 0.2, w * 0.18, h * 0.3);
      ctx.beginPath();
      ctx.moveTo(-w / 2, h * 0.24);
      ctx.quadraticCurveTo(-w * 0.1, -h * 0.2, 0, -h / 2);
      ctx.quadraticCurveTo(w * 0.1, -h * 0.2, w / 2, h * 0.24);
      ctx.closePath();
      ctx.fillStyle = css(paint);
      ctx.fill();
      ctx.fillStyle = css(shade(paint, 0.74), 0.8);
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.quadraticCurveTo(w * 0.1, -h * 0.2, w / 2, h * 0.24);
      ctx.lineTo(w * 0.1, h * 0.24);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
}

/** What is painted on a block's face. */
function drawMark(ctx: Ctx, p: Piece, w: number, h: number, s: number, light: ToyLight) {
  const ink = css(lit(p.trim ?? PAINT.cream, light), 0.92);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  const unit = Math.min(w, h);
  if (p.mark === "window") {
    ctx.beginPath();
    ctx.roundRect(-unit * 0.2, -unit * 0.26, unit * 0.4, unit * 0.52, [unit * 0.2, unit * 0.2, 0, 0]);
    ctx.fill();
  } else if (p.mark === "dot") {
    ctx.beginPath();
    ctx.arc(0, 0, unit * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.mark === "stripes") {
    for (let k = -1; k <= 1; k++) ctx.fillRect(-w / 2, k * h * 0.28 - Math.max(0.5, s * 0.05), w, Math.max(1, s * 0.1));
  } else if (p.mark === "star") {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const radius = unit * (k % 2 ? 0.13 : 0.3);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    }
    ctx.closePath();
    ctx.fill();
  }
}

/** The storybook a build stands on: a cloth cover, the pages' edge, a ribbon marker hanging out. */
function drawStand(ctx: Ctx, stand: Stand, s: number, light: ToyLight) {
  const w = stand.half * 2 * s;
  const h = stand.height * s;
  const cover = lit(stand.cover, light);
  dab(ctx, s * 1.2, h * 0.1, w * 0.62, [30, 20, 40], light.night ? 0.5 : 0.3, 0.14);
  ctx.fillStyle = css(cover);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h, w, h, s * 0.2);
  ctx.fill();
  // The pages show along the long side, set back a little from the boards.
  ctx.fillStyle = css(lit(PAINT.cream, light, 0.96));
  ctx.fillRect(-w / 2 + s * 0.5, -h * 0.8, w - s * 0.7, h * 0.6);
  ctx.strokeStyle = css(lit(PAINT.cream, light, 0.74), 0.9);
  ctx.lineWidth = Math.max(0.5, s * 0.04);
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + s * 0.5, -h * 0.8 + (h * 0.6 * k) / 4);
    ctx.lineTo(w / 2 - s * 0.2, -h * 0.8 + (h * 0.6 * k) / 4);
    ctx.stroke();
  }
  ctx.fillStyle = css(shade(cover, 1.2));
  ctx.fillRect(-w / 2 + s * 0.2, -h, w - s * 0.4, Math.max(1, h * 0.1));
  ctx.fillStyle = css(shade(cover, 0.7));
  ctx.fillRect(-w / 2, -h * 0.12, w, h * 0.12);
  ctx.fillStyle = css(lit(PAINT.red, light));
  ctx.fillRect(w * 0.28, -h * 0.2, s * 0.28, h * 0.2 + s * 0.7);
}

/**
 * Draws a build standing at (x, y), `s` pixels to a block unit. `bodies`
 * places the pieces that have been knocked about; without them the build
 * stands as it was made. Every piece throws a soft shadow straight down on
 * whatever is under it, fainter the higher it flies.
 */
export function drawBuild(ctx: Ctx, build: Build, x: number, y: number, s: number, light: ToyLight, bodies?: Body[]) {
  const stand = build.stand;
  const lift = (stand?.height ?? 0) * s;
  ctx.save();
  ctx.translate(x, y);
  if (stand) drawStand(ctx, stand, s, light);
  build.pieces.forEach((piece, i) => {
    const b = bodies?.[i];
    const px = (b?.x ?? piece.x) * s;
    const up = b?.y ?? piece.y;
    const onStand = stand && Math.abs(px) < stand.half * s;
    const floor = onStand || !stand ? -lift : 0;
    const height = Math.max(0, up - piece.h / 2 + (onStand || !stand ? 0 : stand.height));
    if (bodies && !piece.fixed) dab(ctx, px + s * 0.3, floor, piece.w * s * 0.7, [30, 20, 40], (light.night ? 0.42 : 0.28) / (1 + height * 0.35), 0.22);
  });
  build.pieces.forEach((piece, i) => {
    const b = bodies?.[i];
    ctx.save();
    ctx.translate((b?.x ?? piece.x) * s, -lift - (b?.y ?? piece.y) * s);
    ctx.rotate(b?.angle ?? piece.angle ?? 0);
    drawShape(ctx, piece, s, light);
    ctx.restore();
  });
  ctx.restore();
}

/** One loose piece standing at (x, y) on its base: scenery uses it for a lone block, tin or tree. */
export function drawPiece(ctx: Ctx, piece: Omit<Piece, "x" | "y">, x: number, y: number, s: number, light: ToyLight) {
  ctx.save();
  ctx.translate(x, y - (piece.h * s) / 2);
  ctx.rotate(piece.angle ?? 0);
  drawShape(ctx, { ...piece, x: 0, y: 0 }, s, light);
  ctx.restore();
}

/** A soft shadow lying to the right of something `w` pixels wide standing at (x, y): long by day, short under the lamp. */
export function castShadow(ctx: Ctx, x: number, y: number, w: number, light: ToyLight, length = 1) {
  const reachX = w * (light.night ? 0.5 : 1.5) * length;
  dab(ctx, x + reachX * 0.55, y, Math.max(w * 0.6, reachX * 0.75), [40, 26, 52], light.night ? 0.42 : 0.34, Math.min(0.3, (w * 0.22) / Math.max(1, reachX)));
}

export const block = (x: number, y: number, w: number, h: number, color: Rgb, extra: Partial<Piece> = {}): Piece => ({ shape: "block", x, y, w, h, color, ...extra });

/** A paint a shade off the given one, so a wall of one colour still shows its blocks. */
export const varied = (c: Rgb, k: number): Rgb => mix(c, k > 0 ? [255, 255, 255] : [0, 0, 0], Math.abs(k));
