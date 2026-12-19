/*
 * Skin weights for a sculpted mesh: each vertex follows the bones of the
 * leaves whose surfaces it lies on. Where two leaves are welded (a thigh
 * into the seat, the forearm into the upper arm) a vertex lies near both, so
 * it takes a share of each, and the flesh bends round the joint instead of
 * folding at a hinge. Leaves bind their own length to bones too: a thigh's
 * top follows the pelvis a little, its bottom the shin a little.
 */

import type { Shape } from "./field";

export type SkinData = { joints: Uint16Array; weights: Float32Array };

/** How far past the nearest surface another leaf still pulls on a vertex, in metres. */
const REACH = 0.03;

export function skinWeights(shape: Shape, positions: Float32Array, reach = REACH): SkinData {
  const leaves = shape.leaves();
  const count = positions.length / 3;
  const joints = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  const found: { d: number; bones: [number, number][] }[] = [];
  const total = new Map<number, number>();
  for (let v = 0; v < count; v++) {
    const x = positions[v * 3];
    const y = positions[v * 3 + 1];
    const z = positions[v * 3 + 2];
    found.length = 0;
    let nearest = Infinity;
    for (const leaf of leaves) {
      const b = leaf.box;
      const out = Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.y - y, 0, y - b.max.y), Math.max(b.min.z - z, 0, z - b.max.z));
      if (out > nearest + reach) continue;
      const hit = leaf.bind(x, y, z);
      found.push(hit);
      nearest = Math.min(nearest, hit.d);
    }
    total.clear();
    for (const hit of found) {
      const u = 1 - (hit.d - nearest) / reach;
      if (u <= 0) continue;
      const pull = u * u * (3 - 2 * u);
      for (const [bone, w] of hit.bones) total.set(bone, (total.get(bone) ?? 0) + pull * w);
    }
    const top = [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((s, [, w]) => s + w, 0) || 1;
    top.forEach(([bone, w], i) => {
      joints[v * 4 + i] = bone;
      weights[v * 4 + i] = w / sum;
    });
    if (top.length === 0) weights[v * 4] = 1;
  }
  return { joints, weights };
}

/** A binding that hands a leaf over from one bone to the next across its length: `[s, bone]` stops, blended between. */
export function along(...stops: [number, number][]): (s: number) => [number, number][] {
  return (s) => {
    if (s <= stops[0][0]) return [[stops[0][1], 1]];
    for (let i = 0; i < stops.length - 1; i++) {
      const [s0, b0] = stops[i];
      const [s1, b1] = stops[i + 1];
      if (s <= s1) {
        const t = (s - s0) / (s1 - s0);
        const e = t * t * (3 - 2 * t);
        if (b0 === b1) return [[b0, 1]];
        return [
          [b0, 1 - e],
          [b1, e],
        ];
      }
    }
    return [[stops[stops.length - 1][1], 1]];
  };
}

/** A binding to one bone. */
export const only =
  (bone: number) =>
  (): [number, number][] => [[bone, 1]];
