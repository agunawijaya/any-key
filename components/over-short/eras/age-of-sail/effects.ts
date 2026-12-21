import type { TargetKind } from "@/lib/over-short/engagement";
import { mix, type Rgb } from "../../scene/color";
import { blast, burning, dumpGoesUp, waterSpout } from "../../scene/effects";
import type { Particles } from "../../scene/particles";
import type { At } from "../types";

/*
 * The Age of Sail's effects. A round shot does not burst: it strikes the
 * turf, throws up earth and grass, and skips on. Black powder fills the
 * air with thick white smoke that hangs. What goes up in flame is what was
 * hit: the powder magazine, a ship's timbers, the warehouses on the quay.
 */

const between = (r: () => number, a: number, b: number) => a + (b - a) * r();
const pick = <T>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];

const TURF: Rgb[] = [
  [86, 104, 52],
  [70, 58, 40],
  [104, 88, 60],
  [58, 72, 36],
];

/** A ball striking the turf: a spurt of earth and grass, a low brown cloud, the ball itself skipping on and rolling. */
export function turfStrike(fx: Particles, at: At, power = 1) {
  fx.anchorAt(at.x);
  const r = fx.random;
  fx.add({ kind: "ring", x: at.x, y: 0.2, z: at.z, life: 0.35, size: 2, grow: 50 * power, color: [255, 255, 255], alpha: 0.35 });
  for (let i = 0; i < 60 * power; i++) {
    // Thrown forward, the way the ball was going.
    const a = between(r, 0.35, 1.25);
    const speed = between(r, 8, 30) * Math.sqrt(power);
    fx.add({
      kind: i % 3 ? "clod" : "spray",
      x: at.x + between(r, -1, 1),
      y: 0.4,
      z: at.z + between(r, -1, 1),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      vz: between(r, -4, 4),
      life: between(r, 1.2, 3),
      size: between(r, 0.1, 0.32),
      spin: between(r, -8, 8),
      color: pick(r, TURF),
      alpha: 0.9,
    });
  }
  for (let i = 0; i < 22 * power; i++) {
    const k = i / (22 * power);
    fx.add({
      kind: "dust",
      x: at.x + between(r, -1, 2) + k * 3,
      y: between(r, 0.3, 1.5),
      z: at.z + between(r, -1, 1),
      vx: between(r, 1, 6),
      vy: between(r, 3, 14) * Math.sqrt(power) * (1 - k * 0.5),
      life: between(r, 2, 3.6),
      size: (0.8 + k * 1.8) * power,
      grow: between(r, 1, 2.2),
      angle: r() * Math.PI * 2,
      spin: between(r, -0.4, 0.4),
      color: mix([120, 104, 78], [160, 146, 118], r()),
      alpha: 0.85,
      billow: "above",
    });
  }
  // The ball, bouncing on along the ground and rolling to a stop.
  fx.add({ kind: "clod", x: at.x + 1, y: 0.4, z: at.z, vx: 22, vy: 9, life: 2.2, size: 0.22 * Math.max(1, power), color: [28, 28, 30] });
  fx.after(0.5, () => fx.add({ kind: "dust", x: at.x + 15, y: 0.4, z: at.z, vx: 3, vy: 3, life: 1.8, size: 0.9 * power, grow: 1.2, color: [150, 136, 110], alpha: 0.6, billow: "above" }));
}

/** The same strike as the far view sees it: larger, with the earth thrown higher, so it carries a kilometre. */
export function strikeFromAfar(fx: Particles, at: At, power = 1) {
  turfStrike(fx, at, power * 1.5);
  fx.anchorAt(at.x);
  const r = fx.random;
  for (let i = 0; i < 18 * power; i++) {
    fx.add({
      kind: "dust",
      x: at.x + between(r, -2, 4),
      y: between(r, 0.5, 3),
      z: at.z,
      vx: between(r, -2, 5),
      vy: between(r, 8, 24) * Math.sqrt(power),
      life: between(r, 2.6, 4.4),
      size: between(r, 1.6, 3.2) * power,
      grow: between(r, 1.4, 2.6),
      angle: r() * Math.PI * 2,
      spin: between(r, -0.3, 0.3),
      color: mix([108, 92, 68], [150, 134, 104], r()),
      alpha: 0.9,
      billow: "above",
    });
  }
}

/**
 * Black powder at the muzzle: a tongue of flame, then a great bank of
 * white smoke rolled out along the barrel's line that hangs over the gun
 * and only slowly thins. It takes the night's darkness like any smoke, so
 * after dark it is a grey bank, not a lamp.
 */
export function powderSmoke(fx: Particles, at: At & { y?: number }, direction: number, power = 1) {
  fx.anchorAt(at.x);
  const r = fx.random;
  const y0 = at.y ?? 2;
  fx.add({ kind: "flash", x: at.x, y: y0, z: at.z, life: 0.16, size: 16 * power, color: [255, 236, 200] });
  fx.light({ x: at.x, y: y0, z: at.z, radius: 260 * power, color: [255, 200, 130], intensity: 1.1 }, 0.4, (age) => Math.exp(-age * 12));
  for (let i = 0; i < 46 * power; i++) {
    const speed = between(r, 3, 46) * power;
    const a = direction + between(r, -0.3, 0.3);
    fx.add({
      kind: "smoke",
      x: at.x + between(r, -2, 2),
      y: y0 + between(r, 0, 2),
      z: at.z + between(r, -2, 2),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed * 0.55 + between(r, 0, 2),
      vz: between(r, -3, 3),
      life: between(r, 5, 9),
      size: between(r, 2.6, 5.4) * power,
      grow: between(r, 0.7, 1.5) * power,
      angle: r() * Math.PI * 2,
      spin: between(r, -0.15, 0.15),
      color: mix([250, 250, 246], [214, 214, 210], r()),
      alpha: 0.74,
    });
  }
}

/** Timbers flying: planks and splinters thrown up from a ship or a wooden building. */
function splinters(fx: Particles, at: At, power: number) {
  fx.anchorAt(at.x);
  const r = fx.random;
  for (let i = 0; i < 40 * power; i++) {
    const a = between(r, 0.4, Math.PI - 0.4);
    const speed = between(r, 8, 28);
    fx.add({
      kind: "debris",
      x: at.x + between(r, -3, 3),
      y: between(r, 2, 6),
      z: at.z + between(r, -2, 2),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      vz: between(r, -3, 3),
      life: between(r, 1.6, 3.4),
      size: between(r, 0.2, 0.9),
      spin: between(r, -10, 10),
      angle: r() * Math.PI,
      color: mix([96, 70, 44], [150, 116, 76], r()),
    });
  }
}

/** A ball on stonework: blocks and chips knocked out and a pale cloud of powdered stone. Iron on stone makes no flash. */
function stoneStrike(fx: Particles, at: At & { y: number }, power: number) {
  fx.anchorAt(at.x);
  const r = fx.random;
  for (let i = 0; i < 40 * power; i++) {
    const a = between(r, 0.2, Math.PI - 0.2);
    const speed = between(r, 10, 36) * Math.sqrt(power);
    fx.add({
      kind: "debris",
      x: at.x + between(r, -3, 3),
      y: at.y,
      z: at.z + between(r, -2, 2),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      vz: between(r, -6, 6),
      life: between(r, 2, 3.5),
      size: between(r, 0.3, 1.1),
      spin: between(r, -10, 10),
      color: mix([150, 140, 120], [206, 196, 172], r()),
    });
  }
  for (let i = 0; i < 26 * power; i++) {
    fx.add({
      kind: "dust",
      x: at.x + between(r, -8, 8),
      y: at.y + between(r, -2, 4),
      z: at.z + between(r, -3, 3),
      vx: between(r, -4, 4),
      vy: between(r, 2, 12),
      life: between(r, 4, 7),
      size: between(r, 3, 7) * power,
      grow: between(r, 1.5, 3),
      angle: r() * Math.PI * 2,
      spin: between(r, -0.3, 0.3),
      color: mix([170, 162, 146], [214, 206, 188], r()),
      alpha: 0.85,
      billow: "above",
      pale: true,
    });
  }
}

/** A round on a target: what it does depends on what it struck. */
export function sailHit(fx: Particles, kind: TargetKind, at: At, destroyed: boolean, power: number) {
  if (kind === "mast") {
    // She lies on the water: the earth the far view has just thrown up for a ball in the open does not belong here.
    fx.items = fx.items.filter((p) => !(p.age === 0 && p.ax === at.x && (p.kind === "dust" || p.kind === "clod")));
    waterSpout(fx, { x: at.x - 8, z: at.z + 2 }, 1.3 * power);
    splinters(fx, { x: at.x, z: at.z }, power * (destroyed ? 1.6 : 0.8));
    return;
  }
  turfStrike(fx, at, power * 0.6);
  if (kind === "battery" || kind === "bridge") {
    stoneStrike(fx, { ...at, y: kind === "bridge" ? 5 : 2 }, power * (destroyed ? 1.5 : 0.9));
    return;
  }
  if (kind === "dump") {
    if (destroyed) dumpGoesUp(fx, at, 16);
    return;
  }
  splinters(fx, at, power * (destroyed ? 1 : 0.5));
  if (!destroyed) return;
  blast(fx, { ...at, y: 2 }, 0.4);
  burning(fx, at, 18, kind === "railyard" ? 0.7 : 0.35);
}
