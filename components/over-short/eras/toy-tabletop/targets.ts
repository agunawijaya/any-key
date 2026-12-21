import type { TargetKind } from "@/lib/over-short/engagement";
import { css, shade, type Rgb } from "../../scene/color";
import type { FrontProp } from "../../scene/front";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance, Lighting } from "../../scene/side";
import type { TargetLook } from "../types";
import { block, drawBuild, tumble, tumbleClock, varied, type Build, type Piece } from "./blocks";
import { lit, PAINT, toyLight, type ToyLight } from "./palette";

/*
 * The Toy Tabletop's targets, all of them things built on the table: a
 * block fort, a stack of biscuit tins, a block bridge, a wooden train set,
 * a flag tower, and a convoy of wind-up trucks. A hit knocks them over and
 * nothing more: the pieces tumble, bounce and lie where they stop, ready
 * to be built again.
 */

export const NAMES: Record<TargetKind, string> = {
  battery: "block fort",
  dump: "biscuit-tin depot",
  bridge: "block bridge",
  railyard: "train set",
  mast: "flag tower",
  convoy: "wind-up convoy",
};

const { red, blue, yellow, green, orange, purple, cream, plain, black, pink } = PAINT;

/** A storybook big enough to build on, in one of a few cloth covers. */
const book = (half: number, cover: Rgb) => ({ half, height: 2.2, cover });

/** A row of blocks side by side, centred on `x`, their colours taken in turn. */
function course(x: number, y: number, count: number, w: number, h: number, colors: readonly Rgb[], start = 0): Piece[] {
  return Array.from({ length: count }, (_, k) => block(x + (k - (count - 1) / 2) * w, y + h / 2, w * 0.98, h, varied(colors[(k + start) % colors.length], ((k * 7 + start) % 3) * 0.05 - 0.05)));
}

/** A tower: blocks stacked one on another from `y` up. */
function stack(x: number, y: number, count: number, w: number, h: number, colors: readonly Rgb[], marks: (Piece["mark"] | undefined)[] = []): Piece[] {
  return Array.from({ length: count }, (_, k) => block(x, y + h * (k + 0.5), w, h * 0.98, colors[k % colors.length], { mark: marks[k], trim: cream }));
}

/** The fort: a curtain wall with battlements between two towers, a gate arch, a toy cannon on the wall and a flag. */
function fort(): Build {
  const wall = [red, plain, blue, plain, yellow, plain];
  const pieces: Piece[] = [
    ...course(-4.3, 0, 2, 2.1, 1.5, wall, 0),
    ...course(4.3, 0, 2, 2.1, 1.5, wall, 3),
    { shape: "arch", x: 0, y: 1.5, w: 4.4, h: 3, color: orange },
    ...course(-4.3, 1.5, 2, 2.1, 1.5, wall, 1),
    ...course(4.3, 1.5, 2, 2.1, 1.5, wall, 4),
    ...course(0, 3, 5, 2.56, 1.1, [plain, green, plain, blue, plain], 0),
    ...[-5.4, -3.2, -1.1, 1.1, 3.2, 5.4].map((x, k) => block(x, 4.55, 0.95, 0.9, k % 2 ? red : yellow)),
    ...stack(-7.6, 0, 3, 2.3, 1.9, [blue, cream, blue], [undefined, "window", undefined]),
    ...stack(7.6, 0, 3, 2.3, 1.9, [green, cream, green], [undefined, "window", undefined]),
    { shape: "roof", x: -7.6, y: 6.7, w: 2.9, h: 2, color: red },
    { shape: "roof", x: 7.6, y: 6.7, w: 2.9, h: 2, color: red },
    block(2.2, 4.45, 1.3, 0.7, black),
    { shape: "barrel", x: 2.7, y: 5.2, w: 2.6, h: 0.75, color: yellow, angle: -0.28 },
    { shape: "flag", x: -7.6, y: 9.6, w: 2.2, h: 3.8, color: plain, trim: yellow },
  ];
  return { pieces, stand: book(9.9, [62, 132, 138]) };
}

/** The depot: biscuit tins in a pyramid, crates beside them, a star on the top tin. */
function depot(): Build {
  const tins = [red, blue, green, orange, purple, pink];
  const pieces: Piece[] = [];
  let n = 0;
  for (let row = 0; row < 4; row++) {
    const count = 4 - row;
    for (let k = 0; k < count; k++) pieces.push({ shape: "tin", x: (k - (count - 1) / 2) * 2.3 - 1.5, y: row * 2.3 + 1.15, w: 2.1, h: 2.3, color: tins[n++ % tins.length], trim: cream });
  }
  pieces.push(block(5.2, 0.8, 2.6, 1.6, plain, { mark: "stripes", trim: varied(plain, -0.3) }), block(7.2, 0.8, 1.6, 1.6, yellow, { mark: "star", trim: red }), block(5.6, 2.3, 2, 1.4, plain, { mark: "stripes", trim: varied(plain, -0.3) }));
  pieces.push({ shape: "flag", x: -6.8, y: 2.2, w: 1.8, h: 4.4, color: plain, trim: red });
  return { pieces, stand: book(9.6, [176, 84, 92]) };
}

/** The bridge: two piers of blocks, an arch between them, a plank deck with ramps, on the mat itself. */
function bridge(): Build {
  const pieces: Piece[] = [
    ...stack(-4.6, 0, 2, 2.2, 1.7, [blue, yellow]),
    ...stack(4.6, 0, 2, 2.2, 1.7, [blue, yellow]),
    { shape: "arch", x: 0, y: 2.1, w: 7, h: 2.6, color: red },
    { shape: "plank", x: -3.2, y: 3.7, w: 6.2, h: 0.6, color: plain },
    { shape: "plank", x: 3.2, y: 3.7, w: 6.2, h: 0.6, color: varied(plain, 0.08) },
    { shape: "roof", x: -8.2, y: 1.9, w: 5, h: 3.8, color: green },
    { shape: "roof", x: 8.2, y: 1.9, w: 5, h: 3.8, color: green },
    ...[-5.6, -1.9, 1.9, 5.6].map((x) => block(x, 4.45, 0.6, 0.9, orange)),
  ];
  return { pieces };
}

/** The train set: an engine and two wagons on a length of track, a station with a clock, a signal. */
function trainSet(): Build {
  const sleepers: Piece[] = Array.from({ length: 12 }, (_, k) => ({ shape: "plank" as const, x: -9.9 + k * 1.8, y: 0.12, w: 0.6, h: 0.24, color: varied(plain, -0.25), fixed: true }));
  const pieces: Piece[] = [
    ...sleepers,
    { shape: "plank", x: 0, y: 0.34, w: 21.6, h: 0.22, color: black, fixed: true },
    // The engine: boiler, cab, funnel, wheels.
    block(-4.4, 1.4, 3.2, 1.3, red),
    { shape: "tin", x: -3.4, y: 2.6, w: 2.4, h: 1.2, color: black, trim: yellow },
    block(-5.6, 2.9, 1.6, 1.8, blue, { mark: "window", trim: cream }),
    block(-2.9, 3.6, 0.7, 1.1, yellow),
    ...[-5.5, -4.3, -3.2].map((x) => ({ shape: "wheel" as const, x, y: 0.85, w: 1, h: 1, color: yellow, trim: black })),
    // Two wagons with their loads.
    block(-0.2, 1.25, 3, 1, green),
    block(-0.2, 2.2, 1.6, 0.9, plain, { mark: "stripes", trim: varied(plain, -0.3) }),
    ...[-1.1, 0.7].map((x) => ({ shape: "wheel" as const, x, y: 0.8, w: 0.9, h: 0.9, color: red, trim: black })),
    block(3.4, 1.25, 3, 1, blue),
    { shape: "tin", x: 3.4, y: 2.3, w: 1.6, h: 1.1, color: orange, trim: cream },
    ...[2.5, 4.3].map((x) => ({ shape: "wheel" as const, x, y: 0.8, w: 0.9, h: 0.9, color: red, trim: black })),
    // The station.
    block(8.6, 1.5, 3.4, 2.4, cream, { mark: "window", trim: blue }),
    { shape: "roof", x: 8.6, y: 3.7, w: 4.2, h: 2, color: red },
    block(-9, 2.3, 0.4, 4, plain),
    block(-8.5, 4, 1.4, 0.5, red),
  ];
  return { pieces };
}

/** The flag tower: a tall thin stack with a lookout room, buttresses, and a big flag on top. */
function flagTower(): Build {
  const pieces: Piece[] = [
    block(-2.6, 0.8, 1.8, 1.6, green),
    block(2.6, 0.8, 1.8, 1.6, green),
    { shape: "roof", x: -2.6, y: 2.3, w: 1.8, h: 1.4, color: yellow },
    { shape: "roof", x: 2.6, y: 2.3, w: 1.8, h: 1.4, color: yellow },
    ...stack(0, 0, 5, 2.4, 1.8, [blue, plain, red, plain, blue], [undefined, "dot", undefined, "dot", undefined]),
    block(0, 9.7, 3.4, 1.4, cream, { mark: "window", trim: blue }),
    { shape: "roof", x: 0, y: 11.5, w: 4, h: 2.2, color: red },
    { shape: "flag", x: 0, y: 15.2, w: 3.4, h: 5.4, color: plain, trim: orange },
  ];
  return { pieces, stand: book(6.4, [110, 96, 168]) };
}

const BUILDS: Record<Exclude<TargetKind, "convoy">, Build> = { battery: fort(), dump: depot(), bridge: bridge(), railyard: trainSet(), mast: flagTower() };

/** Only what stood highest comes off at the first knock of a build that takes two. */
const isTopOf = (build: Build) => {
  const top = Math.max(...build.pieces.map((p) => p.y));
  return (piece: Piece) => piece.y > top * 0.62;
};

/** A target at (x, y), `s` pixels to a block unit: standing, with its top knocked off, or tumbling and then lying where it fell. */
function drawTarget(ctx: Ctx, look: TargetLook, x: number, y: number, s: number, light: ToyLight) {
  if (look.kind === "convoy") return;
  const build = BUILDS[look.kind];
  if (look.state === "intact") return drawBuild(ctx, build, x, y, s, light);
  const clock = tumbleClock(look.since);
  const bodies = look.state === "damaged" ? tumble(build, clock, look.kind, isTopOf(build)) : tumble(build, clock, look.kind);
  drawBuild(ctx, build, x, y, s, light, bodies);
}

/* ---------- In the lookout's view ---------- */

export function targetProp(look: () => TargetLook, across: number, away: number): FrontProp {
  return {
    across,
    away,
    draw: (ctx, x, y, scale, appearance, lighting) => {
      const l = look();
      const s = scale * (l.kind === "mast" ? 1.7 : l.kind === "railyard" ? 2.5 : 2.1);
      const light = toyLight(appearance, lighting, appearance === "night" && lighting === "ambient" ? 1.25 : 1);
      // The lamp's pool (or the afternoon sun) on the mat round the target, so it stands in light.
      if (appearance === "night" && lighting === "ambient") dab(ctx, x, y, s * 26, [255, 214, 150], 0.16, 0.3);
      dab(ctx, x + s * 3, y + s * 0.3, s * 16, [36, 24, 48], appearance === "night" ? 0.36 : 0.22, 0.1);
      drawTarget(ctx, l, x, y, s, light);
    },
  };
}

export const TRUCK_SPACING = 20;

/** A wind-up truck seen from behind and above, at (x, y), `s` pixels a metre: a cab, a load bed, the key in its back. */
export function drawTruck(ctx: Ctx, x: number, y: number, s: number, appearance: Appearance, lighting: Lighting, wrecked: boolean) {
  const light = toyLight(appearance, lighting);
  const body = lit(red, light);
  ctx.save();
  ctx.translate(x, y);
  dab(ctx, s * 0.8, 0, s * 2.6, [36, 24, 48], light.night ? 0.4 : 0.26, 0.2);
  // Tipped on its side it shows its wheels and the key sticks up.
  if (wrecked) ctx.rotate(Math.PI / 2 - 0.12);
  if (wrecked) ctx.translate(-s * 1.3, -s * 0.2);
  ctx.fillStyle = css(lit(black, light));
  for (const side of [-1, 1]) ctx.fillRect(side * s * 1.15 - s * 0.24, -s * 0.9, s * 0.48, s * 0.9);
  ctx.fillStyle = css(shade(body, 0.8));
  ctx.beginPath();
  ctx.roundRect(-s * 1.25, -s * 2.2, s * 2.5, s * 1.6, s * 0.25);
  ctx.fill();
  ctx.fillStyle = css(lit(blue, light));
  ctx.beginPath();
  ctx.roundRect(-s * 1.1, -s * 3.2, s * 2.2, s * 1.3, s * 0.3);
  ctx.fill();
  ctx.fillStyle = css(lit(cream, light), 0.85);
  ctx.fillRect(-s * 0.7, -s * 3, s * 1.4, s * 0.5);
  ctx.fillStyle = css(shade(body, 1.2));
  ctx.fillRect(-s * 1.25, -s * 2.2, s * 2.5, s * 0.22);
  // The key.
  ctx.strokeStyle = css(lit(yellow, light));
  ctx.lineWidth = Math.max(1, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.5);
  ctx.lineTo(0, -s * 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.9, s * 0.5, s * 0.26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/* ---------- In the side view ---------- */

/** A target side-on at (x, y), `size` pixels tall: the same build as the lookout sees, small. */
export function drawTargetSide(ctx: Ctx, look: TargetLook, x: number, y: number, size: number, appearance: Appearance) {
  const light = toyLight(appearance, "ambient", appearance === "night" ? 1.2 : 1);
  if (look.kind === "convoy") {
    for (const dx of [-1.1, 0, 1.1]) drawTruckSide(ctx, x + dx * size * 0.75, y, size * 0.11, 1, light, look.state === "destroyed");
    return;
  }
  const s = size / (look.kind === "mast" ? 11 : 8);
  drawTarget(ctx, look, x, y + size * 0.04, s, light);
}

/** A wind-up truck side-on, facing left (−1) or right, `s` pixels a metre: cab, bed with a block for a load, wheels, key. */
export function drawTruckSide(ctx: Ctx, x: number, roadY: number, s: number, facing: 1 | -1, light: ToyLight, wrecked: boolean) {
  ctx.save();
  ctx.translate(x, roadY);
  ctx.scale(facing, 1);
  dab(ctx, s * 0.8, 0, s * 3.4, [36, 24, 48], light.night ? 0.4 : 0.24, 0.16);
  if (wrecked) {
    // Rolled onto its roof, wheels in the air.
    ctx.translate(0, -s * 2.9);
    ctx.scale(1, -1);
  }
  ctx.fillStyle = css(lit(red, light));
  ctx.beginPath();
  ctx.roundRect(-s * 2.5, -s * 1.7, s * 5, s * 0.9, s * 0.2);
  ctx.fill();
  ctx.fillStyle = css(lit(blue, light));
  ctx.beginPath();
  ctx.roundRect(s * 0.9, -s * 2.9, s * 1.6, s * 1.4, s * 0.3);
  ctx.fill();
  ctx.fillStyle = css(lit(cream, light), 0.9);
  ctx.fillRect(s * 1.5, -s * 2.6, s * 0.8, s * 0.6);
  ctx.fillStyle = css(lit(plain, light));
  ctx.fillRect(-s * 2.2, -s * 2.7, s * 2.6, s * 1);
  ctx.fillStyle = css(lit(yellow, light));
  ctx.fillRect(-s * 2.2, -s * 2.7, s * 2.6, s * 0.2);
  for (const wx of [-1.5, 1.6]) {
    ctx.fillStyle = css(lit(black, light));
    ctx.beginPath();
    ctx.arc(wx * s, -s * 0.65, s * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(lit(yellow, light));
    ctx.beginPath();
    ctx.arc(wx * s, -s * 0.65, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  // The key in its back.
  ctx.strokeStyle = css(lit(yellow, light));
  ctx.lineWidth = Math.max(1, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(-s * 2.5, -s * 1.3);
  ctx.lineTo(-s * 3.1, -s * 1.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-s * 3.3, -s * 1.3, s * 0.22, s * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
