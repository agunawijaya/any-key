/*
 * The skin's skeleton for the bull: the rig's top line, neck, head, legs,
 * tail and dewlap turned into thirty-seven bones, and the rest pose the bull
 * is sculpted in (the rig's own, standing square).
 */

import { Bull, LEGS, type BullPose, type LegName } from "@/lib/sol-y-sombra/rig/bull";
import { BoneAimer, type BoneRecipe } from "../sculpt/bones";

export const SPINE_BONES = 6;
export const BB = {
  spine: (i: number) => i,
  neck: 6,
  head: 7,
  /** A leg's four bones, from the body down: upper, forearm (or gaskin), cannon, pastern. */
  leg: (leg: LegName, k: number) => 8 + LEGS.indexOf(leg) * 4 + k,
  tail: (i: number) => 24 + i,
  dewlap: (i: number) => 33 + i,
};

const TAIL_LINKS = 9;
const DEWLAP_LINKS = 4;

function recipes(): BoneRecipe<BullPose>[] {
  const out: BoneRecipe<BullPose>[] = [];
  for (let i = 0; i < SPINE_BONES; i++) out.push({ name: `spine${i}`, from: (p) => p.spine[i], to: (p) => p.spine[i + 1], frame: (p) => p.q });
  out.push({ name: "neck", from: (p) => p.neckBase, to: (p) => p.poll, frame: BB.spine(SPINE_BONES - 1) });
  out.push({ name: "head", from: (p) => p.poll, to: (p) => p.muzzle, frame: (p) => p.headQ });
  for (const leg of LEGS) {
    const fore = leg.endsWith("F");
    const parent = fore ? BB.spine(SPINE_BONES - 1) : BB.spine(0);
    const j = (p: BullPose) => p.legs[leg];
    out.push({ name: `${leg}upper`, from: (p) => j(p).root, to: (p) => j(p).mid, frame: parent, bend: { mid: (p) => j(p).mid, end: (p) => j(p).knee, facing: 1 } });
    out.push({ name: `${leg}lower`, from: (p) => j(p).mid, to: (p) => j(p).knee, frame: BB.leg(leg, 0), bend: { mid: (p) => j(p).knee, end: (p) => j(p).fetlock, facing: 1 } });
    out.push({ name: `${leg}cannon`, from: (p) => j(p).knee, to: (p) => j(p).fetlock, frame: BB.leg(leg, 1) });
    out.push({ name: `${leg}pastern`, from: (p) => j(p).fetlock, to: (p) => j(p).hoof, frame: BB.leg(leg, 2) });
  }
  for (let i = 0; i < TAIL_LINKS; i++) out.push({ name: `tail${i}`, from: (p) => p.tail[i], to: (p) => p.tail[i + 1], frame: i === 0 ? BB.spine(0) : BB.tail(i - 1) });
  for (let i = 0; i < DEWLAP_LINKS; i++) out.push({ name: `dewlap${i}`, from: (p) => p.dewlap[i], to: (p) => p.dewlap[i + 1], frame: i === 0 ? BB.head : BB.dewlap(i - 1) });
  return out;
}

let shared: { rest: BullPose; aimer: BoneAimer<BullPose> } | null = null;

/** The bull standing square at the middle of the sand, facing +x, and the aimer built from it. */
export function bullRig() {
  if (!shared) {
    const rest = new Bull({ x: 0, y: 0, z: 0 }, 0).current;
    // The rig's tail starts hanging straight down; the sculpt wants it the same, so nothing to change.
    shared = { rest, aimer: new BoneAimer(recipes(), rest) };
  }
  return shared;
}
