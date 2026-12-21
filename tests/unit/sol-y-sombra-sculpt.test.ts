import { describe, expect, it } from "vitest";
import { BULL_PARTS, sculptBullPart } from "@/components/sol-y-sombra/styles/stylized3d/bull/bullMeshes";
import { bullRig } from "@/components/sol-y-sombra/styles/stylized3d/bull/bullRig";
import { bullHeadShape, hideShape, hoofShape, hornShape, legsShape, tailShape } from "@/components/sol-y-sombra/styles/stylized3d/bull/bullSculpt";
import { humanRig } from "@/components/sol-y-sombra/styles/stylized3d/people/humanRig";
import { PERSON_PARTS, sculptPersonPart } from "@/components/sol-y-sombra/styles/stylized3d/people/personMeshes";
import { bodyShape, hairShape, handShape, hatShape, headShape, jacketShape } from "@/components/sol-y-sombra/styles/stylized3d/people/humanSculpt";
import { tipOf } from "@/components/sol-y-sombra/styles/stylized3d/sculpt/bones";
import type { Shape } from "@/components/sol-y-sombra/styles/stylized3d/sculpt/field";
import { flippedShare, isWatertight, type MeshData } from "@/components/sol-y-sombra/styles/stylized3d/sculpt/surfaceNets";
import { Ring, type BeatRequest } from "@/lib/sol-y-sombra/rig/ring";
import { distance } from "@/lib/sol-y-sombra/rig/vec";

/*
 * The Stylized 3D style's sculpted people and bull: every lofted mesh is
 * closed and faces outward, and every bone the rig aims lands its tip on
 * the joint it points at, through a whole programme of passes.
 */

/** The share of vertices whose normal points into the shape rather than out of it. */
function inwardShare(mesh: MeshData, shape: Shape) {
  const { positions: p, normals: n } = mesh;
  // Half a millimetre either side: wider, the test would reach across into the next finger.
  const h = 0.0005;
  let inward = 0;
  for (let v = 0; v < p.length; v += 3) {
    const out = shape.at(p[v] + n[v] * h, p[v + 1] + n[v + 1] * h, p[v + 2] + n[v + 2] * h);
    const back = shape.at(p[v] - n[v] * h, p[v + 1] - n[v + 1] * h, p[v + 2] - n[v + 2] * h);
    if (out < back) inward++;
  }
  return inward / (p.length / 3);
}

const PERSON_SHAPES: Record<string, () => Shape> = {
  body: bodyShape,
  jacket: jacketShape,
  head: headShape,
  hair: hairShape,
  hat: hatShape,
  handL: () => handShape(-1),
  handR: () => handShape(1),
};

const BULL_SHAPES: Record<string, () => Shape> = {
  hide: hideShape,
  forelegs: () => legsShape(true),
  hindlegs: () => legsShape(false),
  head: bullHeadShape,
  horns: () => hornShape("brave"),
  lyreHorns: () => hornShape("camargue"),
  tail: tailShape,
  hooves: hoofShape,
};

describe("Sol y Sombra's sculpted meshes", () => {
  for (const [kind, parts, shapes, sculpt] of [
    ["person", PERSON_PARTS, PERSON_SHAPES, sculptPersonPart],
    ["bull", BULL_PARTS, BULL_SHAPES, sculptBullPart],
  ] as const) {
    for (const part of parts) {
      if (part === "eyes") continue;
      it(`the ${kind}'s ${part} is closed, faces outward, and every vertex is fully skinned`, { timeout: 60_000 }, () => {
        const mesh = (sculpt as (p: string) => ReturnType<typeof sculptPersonPart>)(part);
        expect(mesh.indices.length).toBeGreaterThan(300);
        expect(isWatertight(mesh)).toBe(true);
        // Normals out of the shape everywhere; triangles disagreeing with them only as slivers in the tightest creases.
        expect(inwardShare(mesh, (shapes as Record<string, () => Shape>)[part]())).toBeLessThan(0.001);
        expect(flippedShare(mesh)).toBeLessThan(0.002);
        for (let v = 0; v < mesh.weights.length; v += 4) {
          const sum = mesh.weights[v] + mesh.weights[v + 1] + mesh.weights[v + 2] + mesh.weights[v + 3];
          expect(Math.abs(sum - 1)).toBeLessThan(1e-4);
        }
      });
    }
  }
});

const PROGRAM: BeatRequest[] = [
  { kind: "pass", pass: "veronica", side: 1, paw: true },
  { kind: "pass", pass: "outside", side: -1 },
  { kind: "pass", pass: "swirl", side: 1 },
  { kind: "walk-off", distance: 5 },
  { kind: "down", seconds: 1.5 },
  { kind: "rise" },
];

describe("Sol y Sombra's bone aiming", () => {
  // Twenty-two seconds of the ring with its cloth take longer than vitest's default five on a busy machine.
  it("lands every bone's tip on its joint within a millimetre, for the matador and the bull, through a programme", () => {
    const ring = new Ring({ program: PROGRAM, loop: false });
    const human = humanRig().aimer;
    const bull = bullRig().aimer;
    let worst = 0;
    for (let t = 0; t < 22 * 240; t++) {
      ring.step();
      if (t % 24) continue;
      for (const [aimer, joints] of [
        [human, ring.skeleton],
        [bull, ring.bullPose],
      ] as const) {
        const bones = (aimer as typeof human).pose(joints as typeof ring.skeleton);
        bones.forEach((b, i) => {
          const recipe = (aimer as typeof human).recipes[i];
          worst = Math.max(worst, distance(tipOf(b, (aimer as typeof human).restLength[i]), recipe.to(joints as typeof ring.skeleton)));
        });
      }
    }
    expect(worst).toBeLessThan(0.001);
  }, 30_000);
});

describe("The Arena's late goring", () => {
  const passing = () => {
    const ring = new Ring({ program: [{ kind: "pass", pass: "veronica", side: -1, paw: true, outcome: "clean" }], loop: false });
    // The ring opens with a breath before its first beat.
    while (!ring.passing) ring.step();
    return ring;
  };

  it("turns a clean pass into a goring while the horns are still coming, and throws the matador", () => {
    const ring = passing();
    const act = ring.passing!;
    const contact = act.startTick + act.pass.contactTick;
    while (ring.tick < contact - Math.round(0.3 * 240)) ring.step();
    expect(ring.amendPass("gored")).toBe(true);
    expect(act.pass.outcome).toBe("gored");
    while (ring.tick < contact + Math.round(1.4 * 240)) ring.step();
    // Thrown and sitting on the sand.
    expect(ring.skeleton.pelvis.y).toBeLessThan(0.45);
  });

  it("refuses once the horns have reached him", () => {
    const ring = passing();
    const act = ring.passing!;
    while (ring.tick < act.startTick + act.pass.contactTick) ring.step();
    expect(ring.amendPass("gored")).toBe(false);
    expect(act.pass.outcome).toBe("clean");
  });
});
