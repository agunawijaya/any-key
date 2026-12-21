import type { TargetKind } from "@/lib/over-short/engagement";
import { mix, type Rgb } from "../../scene/color";
import { blast, burning, dumpGoesUp, earthFountain, explosion, muzzleSmoke } from "../../scene/effects";
import type { Particles } from "../../scene/particles";
import type { At } from "../types";

/*
 * The 1970s' effects. A high-explosive shell on dry ground is mostly
 * dust: a hard flash, a grey-black burst, then a tan cloud many times its
 * size that rolls out along the plain and hangs. The howitzer's own blast
 * lifts the dust off the ground under its muzzle. What burns is fuel:
 * orange fire under black smoke.
 */

const between = (r: () => number, a: number, b: number) => a + (b - a) * r();

const DUST: readonly Rgb[] = [
  [196, 170, 126],
  [170, 144, 104],
  [214, 194, 156],
];

/** Tan dust thrown up from the plain around `at`, `reach` metres out along the ground, rolling and slow to settle. */
function dustCloud(fx: Particles, at: At, count: number, reach: number, lift: number, size: number) {
  fx.anchorAt(at.x);
  const r = fx.random;
  for (let i = 0; i < count; i++) {
    const side = r() < 0.5 ? -1 : 1;
    fx.add({
      kind: "dust",
      x: at.x + between(r, -2, 2),
      y: between(r, 0.3, 2),
      z: at.z + between(r, -2, 2),
      vx: side * between(r, 0.2, 1) * reach,
      vy: between(r, 0.3, 1) * lift,
      vz: between(r, -3, 3),
      life: between(r, 4, 8),
      size: between(r, 0.7, 1.4) * size,
      grow: between(r, 1.2, 2.6) * size * 0.4,
      angle: r() * Math.PI * 2,
      spin: between(r, -0.3, 0.3),
      color: mix(DUST[i % DUST.length], DUST[(i + 1) % DUST.length], r()),
      alpha: 0.72,
      billow: "above",
      pale: true,
    });
  }
}

/** A shell on the open plain, as the observer sees it close up. */
export function dustBurst(fx: Particles, at: At, power = 1) {
  earthFountain(fx, at, power);
  dustCloud(fx, at, Math.round(26 * power), 9, 9 * Math.sqrt(power), 2.4 * power);
}

/** The same burst as the side view sees it from kilometres off: the fireball, then a long skirt of dust. */
export function burstFromAfar(fx: Particles, at: At, power = 1) {
  explosion(fx, at, power);
  dustCloud(fx, at, Math.round(22 * power), 14, 7 * Math.sqrt(power), 3 * power);
}

/** The howitzer firing: flash and grey smoke from the brake, and the dust its blast lifts off the ground below. */
export function muzzleBlast(fx: Particles, at: At & { y?: number }, direction: number, power = 1) {
  muzzleSmoke(fx, at, direction, power);
  // The brake throws part of the blast out sideways and back, so the dust starts under and behind the muzzle.
  dustCloud(fx, { x: at.x - 6, z: at.z }, Math.round(18 * power), 7, 2.5, 2.2 * power);
}

/** Sparks and torn metal thrown off steel that has been hit. */
function shrapnel(fx: Particles, at: At & { y?: number }, power: number) {
  fx.anchorAt(at.x);
  const r = fx.random;
  for (let i = 0; i < 34 * power; i++) {
    const a = between(r, 0.3, Math.PI - 0.3);
    const speed = between(r, 10, 34);
    fx.add({
      kind: i % 3 ? "spark" : "debris",
      x: at.x + between(r, -2, 2),
      y: (at.y ?? 2) + between(r, 0, 4),
      z: at.z + between(r, -2, 2),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      vz: between(r, -3, 3),
      life: between(r, 0.8, 2.6),
      size: between(r, 0.15, 0.6),
      spin: between(r, -10, 10),
      angle: r() * Math.PI,
      color: i % 3 ? [255, 214, 150] : [70, 72, 70],
    });
  }
}

/** A round on a target: what it does depends on what it struck. */
export function seventiesHit(fx: Particles, kind: TargetKind, at: At, destroyed: boolean, power: number) {
  dustBurst(fx, at, power * 0.7);
  if (kind === "dump") {
    if (destroyed) dumpGoesUp(fx, at, 16);
    return;
  }
  shrapnel(fx, { ...at, y: kind === "mast" ? 12 : kind === "bridge" ? 5 : 2 }, power * (destroyed ? 1.4 : 0.8));
  if (!destroyed) return;
  blast(fx, { ...at, y: 2 }, kind === "battery" ? 0.7 : 0.45);
  if (kind === "battery") fx.after(0.45, () => blast(fx, { x: at.x - 5, z: at.z, y: 2 }, 0.4));
  // The generator's fuel, the launcher's rockets, the shunter's diesel: each burns for a while.
  burning(fx, { x: at.x + (kind === "mast" ? -18 : 0), z: at.z }, 18, kind === "railyard" ? 0.7 : 0.4);
}
