import type { TargetKind } from "@/lib/over-short/engagement";
import { mix, type Rgb } from "../../scene/color";
import type { Particles } from "../../scene/particles";
import type { At } from "../types";
import { PAINT } from "./palette";

/*
 * The Toy Tabletop's effects, none of them fire. A marshmallow lands with
 * a puff of icing sugar and bounces on; a hit sends up paper confetti and
 * a little glitter; the spring cannon goes off with a "poof" of the same
 * sugar. Every colour is pale or bright, nothing burns and nothing is
 * left scorched.
 */

const between = (r: () => number, a: number, b: number) => a + (b - a) * r();
const pick = <T>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];

const SUGAR: Rgb = [255, 250, 244];
const SUGAR_PINK: Rgb = [250, 226, 230];
const CONFETTI: readonly Rgb[] = [PAINT.red, PAINT.yellow, PAINT.blue, PAINT.green, PAINT.orange, PAINT.pink, PAINT.cream];

/** A cloud of icing sugar: soft, pale, slow to rise, soon gone. */
function sugarCloud(fx: Particles, at: At, count: number, power: number, lift = 1) {
  const r = fx.random;
  for (let i = 0; i < count; i++) {
    const a = between(r, 0.2, Math.PI - 0.2);
    const speed = between(r, 2, 11) * Math.sqrt(power);
    fx.add({
      kind: "dust",
      x: at.x + between(r, -1.5, 1.5),
      y: between(r, 0.3, 1.6),
      z: at.z + between(r, -1.5, 1.5),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed * 0.7 * lift,
      vz: between(r, -2, 2),
      life: between(r, 1.6, 3.2),
      size: between(r, 1.2, 2.8) * power,
      grow: between(r, 1.2, 2.4),
      angle: r() * Math.PI * 2,
      spin: between(r, -0.4, 0.4),
      color: mix(SUGAR, SUGAR_PINK, r()),
      alpha: 0.75,
      pale: true,
    });
  }
}

/** Sprinkles and crumbs thrown up and out, to patter back down on the mat. */
function sprinkles(fx: Particles, at: At, count: number, power: number, colors: readonly Rgb[] = CONFETTI) {
  const r = fx.random;
  for (let i = 0; i < count; i++) {
    const a = between(r, 0.3, Math.PI - 0.3);
    const speed = between(r, 6, 22) * Math.sqrt(power);
    fx.add({
      kind: i % 4 === 0 ? "spray" : "debris",
      x: at.x + between(r, -1, 1),
      y: between(r, 0.4, 2),
      z: at.z + between(r, -1.5, 1.5),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      vz: between(r, -4, 4),
      life: between(r, 1.6, 3.6),
      size: between(r, 0.18, 0.5),
      spin: between(r, -9, 9),
      angle: r() * Math.PI,
      color: pick(r, colors),
      alpha: 0.95,
    });
  }
}

/** A marshmallow landing on the mat: a ring in the felt, a puff of sugar, and the marshmallow hopping on. */
export function marshmallowLands(fx: Particles, at: At, power = 1) {
  fx.anchorAt(at.x);
  fx.add({ kind: "ring", x: at.x, y: 0.2, z: at.z, life: 0.5, size: 2, grow: 34 * power, color: SUGAR, alpha: 0.5 });
  sugarCloud(fx, at, Math.round(16 * power), power);
  sprinkles(fx, at, Math.round(10 * power), power * 0.5, [SUGAR, SUGAR_PINK, PAINT.pink]);
  // The marshmallow itself, bouncing twice before it stops.
  fx.add({ kind: "clod", x: at.x, y: 0.5, z: at.z, vx: 9, vy: 11, life: 1.5, size: 0.5 * Math.max(1, power), spin: 6, color: SUGAR });
  fx.after(1.5, () => fx.add({ kind: "clod", x: at.x + 13.5, y: 0.3, z: at.z, vx: 5, vy: 6, life: 3, size: 0.5 * Math.max(1, power), spin: 4, color: SUGAR }));
}

/** The same landing as the side view sees it from across the table: a taller puff, so it shows. */
export function landingFromAfar(fx: Particles, at: At, power = 1) {
  marshmallowLands(fx, at, power * 1.4);
  fx.anchorAt(at.x);
  fx.after(0.12, () => sugarCloud(fx, at, Math.round(12 * power), power * 1.6, 1.5));
}

/** A hit: sugar, a burst of confetti, and glitter for the one that knocks the target over. */
export function knock(fx: Particles, kind: TargetKind, at: At, destroyed: boolean, power: number) {
  marshmallowLands(fx, at, power * 0.7);
  fx.anchorAt(at.x);
  const high = { x: at.x, z: at.z };
  sprinkles(fx, high, Math.round((destroyed ? 70 : 30) * power), power * (destroyed ? 1.2 : 0.7));
  if (!destroyed) return;
  fx.after(0.25, () => sprinkles(fx, high, Math.round(40 * power), power * 1.5));
  const r = fx.random;
  for (let i = 0; i < (kind === "dump" ? 40 : 24); i++) {
    const a = between(r, 0.4, Math.PI - 0.4);
    const speed = between(r, 10, 26);
    fx.add({ kind: "spark", x: at.x + between(r, -3, 3), y: between(r, 2, 6), z: at.z, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, vz: between(r, -3, 3), life: between(r, 0.6, 1.4), size: 0.3, color: PAINT.yellow, alpha: 0.9 });
  }
}

/** The spring let go: a short "poof" of sugar out of the mouth of the cannon, and a few sprinkles with it. */
export function springPoof(fx: Particles, at: At & { y?: number }, direction: number, power = 1) {
  fx.anchorAt(at.x);
  const r = fx.random;
  const y0 = at.y ?? 2;
  for (let i = 0; i < 16 * power; i++) {
    const speed = between(r, 3, 24) * power;
    const a = direction + between(r, -0.35, 0.35);
    fx.add({
      kind: "dust",
      x: at.x + between(r, -1, 1),
      y: y0 + between(r, -0.5, 1),
      z: at.z + between(r, -1, 1),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed * 0.6,
      vz: between(r, -2, 2),
      life: between(r, 1.2, 2.6),
      size: between(r, 1.4, 3.2) * power,
      grow: between(r, 1.4, 2.6),
      angle: r() * Math.PI * 2,
      spin: between(r, -0.3, 0.3),
      color: mix(SUGAR, SUGAR_PINK, r()),
      alpha: 0.7,
      pale: true,
    });
  }
  for (let i = 0; i < 8; i++) {
    const a = direction + between(r, -0.4, 0.4);
    const speed = between(r, 14, 30);
    fx.add({ kind: "debris", x: at.x, y: y0, z: at.z, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, vz: between(r, -3, 3), life: between(r, 1, 2), size: between(r, 0.15, 0.32), spin: between(r, -9, 9), color: pick(r, CONFETTI), alpha: 0.9 });
  }
}

/** What hangs where a marshmallow landed: a little sugar still drifting, never smoke. */
export function sugarHaze(fx: Particles, at: At, seconds: number, power = 1) {
  fx.anchorAt(at.x);
  const puffs = Math.min(8, Math.ceil(seconds / 5));
  for (let k = 0; k < puffs; k++) fx.after(k * 0.6, () => sugarCloud(fx, at, 3, power * 0.8, 0.5));
}

/** What comes down on the soldiers when one lands beside the cannon: sprinkles. */
export function sprinkleRain(fx: Particles, at: At, spread: number, power = 1) {
  fx.anchorAt(at.x);
  const r = fx.random;
  for (let k = 0; k < 4; k++) fx.after(k * 0.15, () => sprinkles(fx, { x: at.x + between(r, -spread, spread), z: at.z }, Math.round(8 * power), power * 0.4));
}
