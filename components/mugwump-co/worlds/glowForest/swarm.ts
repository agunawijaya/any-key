import type { Cell } from "@/lib/mugwump-co/grid";
import type { LanternAnswer } from "@/lib/mugwump-co/creatures/snark";
import { glow, type Pt } from "../fieldGuide/ink";
import type { PageLayout } from "../fieldGuide/layout";
import { noise1 } from "../fieldGuide/noise";
import type { ProbeMark, Scene } from "../world";
import { drawFirefly } from "./lights";
import { forestTag, liftFloor, mapRect, rectPoints, shadeFloor, squareOf, type ForestStage } from "./shade";

/*
 * The forest's lantern is a swarm of fireflies. Set down on a square, they
 * gather in a bright knot there, then stream out along spirals and settle
 * into a ring as wide as the player asked, circling slowly. The side of the
 * ring the snark cannot be on sinks into shade, deep by night; the other
 * side stays clear and faintly lit. On "on the ring", the
 * squares the ring passes through flare. Earlier swarms leave a ring of a
 * few resting fireflies.
 */

export const LANTERN_SETTLE = 2.2;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

export type SwarmStage = ForestStage;

export const cellCentre = (layout: PageLayout, cell: Cell): Pt => {
  const c = layout.mapSide / layout.size;
  return { x: layout.mapX + (cell.x + 0.5) * c, y: layout.mapY + (layout.size - cell.y - 0.5) * c };
};

/** The square under a point on the floor, or null off the hunting ground. */
export function cellUnderFloor(layout: PageLayout, x: number, y: number): Cell | null {
  const c = layout.mapSide / layout.size;
  const gx = Math.floor((x - layout.mapX) / c);
  const gy = layout.size - 1 - Math.floor((y - layout.mapY) / c);
  if (gx < 0 || gy < 0 || gx >= layout.size || gy >= layout.size) return null;
  return { x: gx, y: gy };
}

/** The snark's answer to a reading (the one the lantern speaks for). */
export function lanternMark(probe: ProbeMark, scene: Scene) {
  return probe.marks.find((m) => (scene.members ? scene.members[m.individual] === "snark" : true) && m.kind !== "silent");
}

/** How many fireflies make a ring: enough to read as a line, more for a wider ring. */
const swarmSize = (radius: number, u: number) => Math.max(18, Math.min(140, Math.round(radius / (9 * u))));

/** Where firefly `i` of `n` is, `age` seconds after the swarm was set down. */
function fireflyAt(centre: Pt, radius: number, i: number, n: number, age: number, seed: number, u: number): { at: Pt; landed: number } {
  const delay = (i / n) * 0.35 + 0.12 * noise1(i * 1.7, seed);
  const flight = clamp01((age - 0.25 - delay) / 0.85);
  const out = easeOut(flight);
  const home = (i / n) * Math.PI * 2;
  // A spiral out from the knot, then a slow circling on the ring.
  const angle = home + (1 - out) * 2.4 + age * 0.12;
  const wobble = noise1(age * 1.4 + i, seed + 3) * 5 * u;
  const knot = (1 - out) * (10 + 8 * noise1(age * 3 + i, seed + 5)) * u;
  const r = radius * out + knot + wobble * out;
  return { at: { x: centre.x + Math.cos(angle) * r, y: centre.y + Math.sin(angle) * r }, landed: flight };
}

/** The swarm, live: the knot at its square, the fireflies flowing out to the ring and circling. */
export function drawSwarm(stage: SwarmStage, centre: Pt, radius: number, age: number, now: number, seed: number, answer: LanternAnswer | null, reduced: boolean) {
  const { ctx, pal, u, dpr } = stage;
  const n = swarmSize(radius, u);
  const colour = pal.firefly;
  const flare = answer === "on" ? 1 : 0;
  // The knot: a buzzing cluster that is the lantern itself.
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  glow(ctx, centre.x, centre.y, 58 * u, colour, pal.night ? 0.5 : 0.55);
  ctx.restore();
  for (let k = 0; k < 22; k++) {
    const a = now * (1.6 + (k % 4) * 0.5) + k * 1.9;
    const r = (5 + (k % 5) * 4.5) * u;
    drawFirefly(ctx, { x: centre.x + Math.cos(a) * r, y: centre.y + Math.sin(a * 1.3 + k) * r * 0.8 }, 15 * u, colour, pal.fireflyCore, 0.6 + 0.4 * Math.sin(now * 5 + k), dpr);
  }
  if (radius <= 0) return;
  for (let i = 0; i < n; i++) {
    const { at, landed } = reduced ? { at: { x: centre.x + Math.cos((i / n) * Math.PI * 2) * radius, y: centre.y + Math.sin((i / n) * Math.PI * 2) * radius }, landed: 1 } : fireflyAt(centre, radius, i, n, age, seed, u);
    const blink = reduced ? 0.85 : 0.65 + 0.35 * Math.sin(now * 3 + i * 0.7);
    drawFirefly(ctx, at, (28 + flare * 10) * u, colour, pal.fireflyCore, (0.5 + 0.5 * landed) * blink, dpr);
  }
}

/** An earlier swarm, resting: a dotted ring of dimmer fireflies and the knot gone quiet. */
export function drawRestingSwarm(stage: SwarmStage, centre: Pt, radius: number, now: number, number: number) {
  const { ctx, pal, u, dpr } = stage;
  const n = Math.max(10, Math.round(swarmSize(radius, u) * 0.5));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + now * 0.03;
    const blink = 0.62 + 0.25 * Math.sin(now * 1.2 + i * 1.3);
    drawFirefly(ctx, { x: centre.x + Math.cos(a) * radius, y: centre.y + Math.sin(a) * radius }, 20 * u, pal.firefly, pal.fireflyCore, blink, dpr);
  }
  glow(ctx, centre.x, centre.y, 20 * u, pal.firefly, 0.5);
  forestTag(stage, String(number), { x: centre.x + 18 * u, y: centre.y + 20 * u }, pal.night ? pal.firefly : "#8a6a00", 18);
}

/**
 * The light of one reading on the hunting ground: the side the snark can't
 * be on veiled, the other side faintly lit. With "on", both sides are
 * veiled and the squares on the ring flare.
 */
export function drawSwarmLight(stage: SwarmStage, centre: Pt, radius: number, answer: LanternAnswer, amount: number, onRing: Pt[], unshaded: boolean) {
  const { ctx, layout, pal, u } = stage;
  if (amount <= 0) return;
  const map = rectPoints(mapRect(layout));
  const disc = circlePoints(centre, radius);
  if (!unshaded) {
    if (answer === "inside") {
      shadeFloor(stage, [map, disc], amount);
      liftFloor(stage, [disc], amount);
    } else if (answer === "outside") {
      shadeFloor(stage, [disc], amount);
      liftFloor(stage, [map, disc], amount);
    } else {
      // "On the ring": everything in shade but the ring's own band.
      const band = squareOf(layout) * 0.35;
      shadeFloor(stage, [map, circlePoints(centre, radius + band), circlePoints(centre, Math.max(0, radius - band))], amount);
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(layout.mapX, layout.mapY, layout.mapSide, layout.mapSide);
  ctx.clip();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  onRing.forEach((p) => {
    glow(ctx, p.x, p.y, 26 * u, pal.firefly, 0.85 * amount);
    glow(ctx, p.x, p.y, 8 * u, "#ffffff", 0.9 * amount);
  });
  ctx.restore();
}

const circlePoints = (c: Pt, r: number): Pt[] => Array.from({ length: 96 }, (_, i) => ({ x: c.x + Math.cos((i / 96) * Math.PI * 2) * r, y: c.y + Math.sin((i / 96) * Math.PI * 2) * r }));

/** A swarm being set down: the knot dim at its square, the ring dotted out with resting fireflies at the chosen reach, a knob to drag it by. */
export function drawSwarmPlan(stage: SwarmStage, at: Cell, reach: number, now: number, reduced: boolean) {
  const { ctx, layout, pal, u, dpr } = stage;
  const centre = cellCentre(layout, at);
  const radius = reach * squareOf(layout);
  const dim = pal.night ? pal.firefly : "#b08a00";
  if (radius > 0) {
    const n = Math.max(12, Math.round((Math.PI * 2 * radius) / (16 * u)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (reduced ? 0 : now * 0.2);
      drawFirefly(ctx, { x: centre.x + Math.cos(a) * radius, y: centre.y + Math.sin(a) * radius }, 14 * u, pal.firefly, pal.fireflyCore, 0.55, dpr);
    }
    // A ruler of whole squares out to the knob, up and to the right.
    const dir = { x: Math.cos(-Math.PI * 0.3), y: Math.sin(-Math.PI * 0.3) };
    for (let s = 1; s < reach; s++) glow(ctx, centre.x + dir.x * s * squareOf(layout), centre.y + dir.y * s * squareOf(layout), 6 * u, dim, 0.9);
    const knob = { x: centre.x + dir.x * radius, y: centre.y + dir.y * radius };
    glow(ctx, knob.x, knob.y, 24 * u, pal.firefly, 0.8);
    ctx.save();
    ctx.fillStyle = pal.night ? "#fff7c0" : "#6a5200";
    ctx.beginPath();
    ctx.arc(knob.x, knob.y, 8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    forestTag(stage, `ring ${reach}`, { x: knob.x + 46 * u, y: knob.y - 14 * u }, dim, 19);
  } else forestTag(stage, "ring 0: look right here", { x: centre.x + 96 * u, y: centre.y - 44 * u }, dim, 18);
  glow(ctx, centre.x, centre.y, 26 * u, pal.firefly, 0.45);
  for (let k = 0; k < 8; k++) {
    const a = (reduced ? 0 : now * 1.4) + k * 0.8;
    drawFirefly(ctx, { x: centre.x + Math.cos(a) * 9 * u, y: centre.y + Math.sin(a * 1.3) * 7 * u }, 13 * u, pal.firefly, pal.fireflyCore, 0.6, dpr);
  }
}

/** The squares a ring passes exactly through. */
export function squaresOnRing(layout: PageLayout, at: Cell, reach: number): Pt[] {
  const out: Pt[] = [];
  for (let y = 0; y < layout.size; y++) for (let x = 0; x < layout.size; x++) if ((x - at.x) ** 2 + (y - at.y) ** 2 === reach * reach) out.push(cellCentre(layout, { x, y }));
  return out;
}

/** The light comes on once the fireflies have mostly reached the ring. */
export const lightAmount = (age: number) => easeOut((age - 0.7) / 1.0);
