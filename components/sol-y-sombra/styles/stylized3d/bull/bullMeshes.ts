/*
 * Every mesh of the bull, sculpted and skinned in the rest pose, as plain
 * arrays for the sculpting workers (see personMeshes.ts).
 */

import { rotate } from "@/lib/sol-y-sombra/rig/vec";
import type { Shape } from "../sculpt/field";
import { skinWeights } from "../sculpt/skin";
import { surfaceNet } from "../sculpt/surfaceNets";
import type { SkinnedMeshData } from "../people/personMeshes";
import { BB, bullRig } from "./bullRig";
import { BULL_EYE, bullHeadShape, facePoint, hideShape, hoofShape, hornShape, legsShape, tailShape } from "./bullSculpt";

export const BULL_PARTS = ["hide", "forelegs", "hindlegs", "head", "horns", "lyreHorns", "tail", "hooves", "eyes"] as const;
export type BullPartName = (typeof BULL_PARTS)[number];

const STEPS: Record<Exclude<BullPartName, "eyes">, number> = { hide: 0.016, forelegs: 0.013, hindlegs: 0.013, head: 0.0085, horns: 0.0075, lyreHorns: 0.0072, tail: 0.0075, hooves: 0.006 };

function sculpted(shape: Shape, step: number): SkinnedMeshData {
  const mesh = surfaceNet(shape, step);
  return { ...mesh, ...skinWeights(shape, mesh.positions) };
}

export function sculptBullPart(part: BullPartName): SkinnedMeshData {
  switch (part) {
    case "hide":
      return sculpted(hideShape(), STEPS.hide);
    case "forelegs":
      return sculpted(legsShape(true), STEPS.forelegs);
    case "hindlegs":
      return sculpted(legsShape(false), STEPS.hindlegs);
    case "head":
      return sculpted(bullHeadShape(), STEPS.head);
    case "horns":
      return sculpted(hornShape("brave"), STEPS.horns);
    case "lyreHorns":
      return sculpted(hornShape("camargue"), STEPS.lyreHorns);
    case "tail":
      return sculpted(tailShape(), STEPS.tail);
    case "hooves":
      return sculpted(hoofShape(), STEPS.hooves);
    case "eyes":
      return bullEyes();
  }
}

/** The two eyes, dark spheres bound to the head. */
function bullEyes(): SkinnedMeshData {
  const q = bullRig().rest.headQ;
  const rings = 10;
  const around = 14;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (const side of [-1, 1]) {
    const centre = facePoint(BULL_EYE.along, BULL_EYE.out, BULL_EYE.across * side);
    const base = positions.length / 3;
    for (let i = 0; i <= rings; i++) {
      const polar = (i / rings) * Math.PI;
      for (let j = 0; j <= around; j++) {
        const az = (j / around) * Math.PI * 2;
        const n = rotate(q, { x: Math.sin(polar) * Math.cos(az), y: Math.cos(polar), z: Math.sin(polar) * Math.sin(az) });
        positions.push(centre.x + n.x * BULL_EYE.radius, centre.y + n.y * BULL_EYE.radius, centre.z + n.z * BULL_EYE.radius);
        normals.push(n.x, n.y, n.z);
      }
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < around; j++) {
        const a = base + i * (around + 1) + j;
        const b = a + around + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
  }
  const count = positions.length / 3;
  const joints = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    joints[k * 4] = BB.head;
    weights[k * 4] = 1;
  }
  return { positions: Float32Array.from(positions), normals: Float32Array.from(normals), indices: Uint32Array.from(indices), joints, weights };
}
