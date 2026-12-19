/*
 * Every mesh of a person, sculpted and skinned in the rest pose: plain
 * arrays, no three.js, so the work can run in a worker (sculptWorker.ts)
 * and its results be handed over without copying.
 */

import { rotate, type Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import type { Shape } from "../sculpt/field";
import { skinWeights } from "../sculpt/skin";
import { surfaceNet, type MeshData } from "../sculpt/surfaceNets";
import { HB, humanRig } from "./humanRig";
import { bodyShape, EYE, hairShape, handShape, hatShape, headPoint, headShape, jacketShape } from "./humanSculpt";

export type SkinnedMeshData = MeshData & { joints: Uint16Array; weights: Float32Array; uvs?: Float32Array };

export type PersonMeshes = {
  body: SkinnedMeshData;
  jacket: SkinnedMeshData;
  head: SkinnedMeshData;
  hair: SkinnedMeshData;
  hat: SkinnedMeshData;
  handL: SkinnedMeshData;
  handR: SkinnedMeshData;
  eyes: SkinnedMeshData;
};

/** Grid steps: a centimetre for the body, finer where the eye looks closely. */
const STEPS = { body: 0.012, jacket: 0.0105, head: 0.0048, hair: 0.0055, hat: 0.0055, hand: 0.0042 };

function sculpted(shape: Shape, step: number): SkinnedMeshData {
  const mesh = surfaceNet(shape, step);
  return { ...mesh, ...skinWeights(shape, mesh.positions) };
}

export const PERSON_PARTS = ["body", "jacket", "head", "hair", "hat", "handL", "handR", "eyes"] as const;
export type PersonPartName = (typeof PERSON_PARTS)[number];

/** Sculpts one part; the worker sculpts them in parallel, one call each. */
export function sculptPersonPart(part: PersonPartName): SkinnedMeshData {
  switch (part) {
    case "body":
      return sculpted(bodyShape(), STEPS.body);
    case "jacket":
      return sculpted(jacketShape(), STEPS.jacket);
    case "head":
      return sculpted(headShape(), STEPS.head);
    case "hair":
      return sculpted(hairShape(), STEPS.hair);
    case "hat":
      return sculpted(hatShape(), STEPS.hat);
    case "handL":
      return sculpted(handShape(-1), STEPS.hand);
    case "handR":
      return sculpted(handShape(1), STEPS.hand);
    case "eyes":
      return eyeballs();
  }
}

/**
 * Two eyeballs, each a sphere whose pole looks straight out of the face
 * (the eye texture puts the iris there), bound to the head.
 */
function eyeballs(): SkinnedMeshData {
  const rest = humanRig().rest;
  const rings = 14;
  const around = 20;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const side of [-1, 1]) {
    const centre = headPoint(EYE.forward, EYE.up, EYE.apart * side);
    const base = positions.length / 3;
    for (let i = 0; i <= rings; i++) {
      const polar = (i / rings) * Math.PI;
      for (let j = 0; j <= around; j++) {
        const az = (j / around) * Math.PI * 2;
        // In the head's frame: the pole forward (x), the ring round it in y and z.
        const n: Vec3 = { x: Math.cos(polar), y: Math.sin(polar) * Math.cos(az), z: Math.sin(polar) * Math.sin(az) };
        const w = rotate(rest.headQ, n);
        positions.push(centre.x + w.x * EYE.radius, centre.y + w.y * EYE.radius, centre.z + w.z * EYE.radius);
        normals.push(w.x, w.y, w.z);
        // The texture's top row (v = 1) is the iris, at the pole that looks out.
        uvs.push(j / around, 1 - i / rings);
      }
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < around; j++) {
        const a = base + i * (around + 1) + j;
        const b = a + around + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
  }
  const count = positions.length / 3;
  const joints = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  for (let v = 0; v < count; v++) {
    joints[v * 4] = HB.head;
    weights[v * 4] = 1;
  }
  return { positions: Float32Array.from(positions), normals: Float32Array.from(normals), indices: Uint32Array.from(indices), joints, weights, uvs: Float32Array.from(uvs) };
}
