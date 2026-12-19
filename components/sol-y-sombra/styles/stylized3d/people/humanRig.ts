/*
 * The skin's skeleton for a person: the rig's joints turned into nineteen
 * bones, and the rest pose the body is sculpted in.
 *
 * The rest pose is the rig's own standing pose with the arms held out a
 * little from the sides and the feet apart, so no limb touches another while
 * the body is sculpted (a hand resting on a thigh would weld to it).
 */

import { flatFoot, solveBody, type Skeleton } from "@/lib/sol-y-sombra/rig/human";
import { slerp } from "@/lib/sol-y-sombra/rig/vec";
import { BoneAimer, type BoneRecipe } from "../sculpt/bones";

export const HB = {
  pelvis: 0,
  lumbar: 1,
  chest: 2,
  neck: 3,
  head: 4,
  clavicleL: 5,
  clavicleR: 6,
  upperArmL: 7,
  upperArmR: 8,
  forearmL: 9,
  forearmR: 10,
  handL: 11,
  handR: 12,
  thighL: 13,
  thighR: 14,
  shinL: 15,
  shinR: 16,
  footL: 17,
  footR: 18,
} as const;

export const HUMAN_BONES: BoneRecipe<Skeleton>[] = [
  { name: "pelvis", from: (s) => s.pelvis, to: (s) => s.spine1, frame: (s) => s.pelvisQ },
  { name: "lumbar", from: (s) => s.spine1, to: (s) => s.spine2, frame: (s) => slerp(s.pelvisQ, s.chestQ, 0.65) },
  { name: "chest", from: (s) => s.spine2, to: (s) => s.neckBase, frame: (s) => s.chestQ },
  { name: "neck", from: (s) => s.neckBase, to: (s) => s.neckTop, frame: (s) => slerp(s.chestQ, s.headQ, 0.45) },
  { name: "head", from: (s) => s.neckTop, to: (s) => s.head, frame: (s) => s.headQ },
  { name: "clavicleL", from: (s) => s.neckBase, to: (s) => s.shoulderL, frame: HB.chest },
  { name: "clavicleR", from: (s) => s.neckBase, to: (s) => s.shoulderR, frame: HB.chest },
  { name: "upperArmL", from: (s) => s.shoulderL, to: (s) => s.elbowL, frame: HB.chest, bend: { mid: (s) => s.elbowL, end: (s) => s.wristL, facing: -1 } },
  { name: "upperArmR", from: (s) => s.shoulderR, to: (s) => s.elbowR, frame: HB.chest, bend: { mid: (s) => s.elbowR, end: (s) => s.wristR, facing: -1 } },
  { name: "forearmL", from: (s) => s.elbowL, to: (s) => s.wristL, frame: HB.upperArmL },
  { name: "forearmR", from: (s) => s.elbowR, to: (s) => s.wristR, frame: HB.upperArmR },
  { name: "handL", from: (s) => s.wristL, to: (s) => s.handTipL, frame: HB.forearmL },
  { name: "handR", from: (s) => s.wristR, to: (s) => s.handTipR, frame: HB.forearmR },
  { name: "thighL", from: (s) => s.hipL, to: (s) => s.kneeL, frame: HB.pelvis, bend: { mid: (s) => s.kneeL, end: (s) => s.footL.ankle, facing: 1 } },
  { name: "thighR", from: (s) => s.hipR, to: (s) => s.kneeR, frame: HB.pelvis, bend: { mid: (s) => s.kneeR, end: (s) => s.footR.ankle, facing: 1 } },
  { name: "shinL", from: (s) => s.kneeL, to: (s) => s.footL.ankle, frame: HB.thighL },
  { name: "shinR", from: (s) => s.kneeR, to: (s) => s.footR.ankle, frame: HB.thighR },
  { name: "footL", from: (s) => s.footL.ankle, to: (s) => s.footL.toe, frame: (s) => s.footL.q },
  { name: "footR", from: (s) => s.footR.ankle, to: (s) => s.footR.toe, frame: (s) => s.footR.q },
];

/** The pose the body is sculpted in: standing tall, arms a little out, feet apart, eyes on the horizon. */
export function restSkeleton(): Skeleton {
  return solveBody(
    {
      heading: 0,
      weight: 0,
      crouch: 0,
      hipsForward: 0,
      pelvisLean: 0,
      pelvisTilt: 0,
      chestTurn: 0,
      chestLean: 0,
      chestTilt: 0,
      arch: 0.3,
      look: { x: 10, y: 1.6, z: 0 },
      handL: { x: 0.06, y: 1.02, z: -0.5 },
      handR: { x: 0.06, y: 1.02, z: 0.5 },
      elbowL: null,
      elbowR: null,
      armSwing: 0,
    },
    flatFoot({ at: { x: 0, y: 0, z: -0.12 }, heading: 0 }),
    flatFoot({ at: { x: 0, y: 0, z: 0.12 }, heading: 0 }),
  );
}

let shared: { rest: Skeleton; aimer: BoneAimer<Skeleton> } | null = null;

/** The rest pose and the bone aimer built from it, made once and shared by every person. */
export function humanRig() {
  if (!shared) {
    const rest = restSkeleton();
    shared = { rest, aimer: new BoneAimer(HUMAN_BONES, rest) };
  }
  return shared;
}
