/*
 * The bull in the Stylized 3D style: the sculpted, skinned hide moved by the
 * rig's pose. Every frame the pose aims the thirty-seven bones (bullRig.ts);
 * the GPU bends the meshes. Breath swells the barrel, and sweat and dust
 * build up with the work the bull does.
 */

import * as THREE from "three";
import type { BullPose } from "@/lib/sol-y-sombra/rig/bull";
import type { PosterPalette } from "../../poster/palette";
import type { SkinnedMeshData } from "../people/personMeshes";
import { sculpt } from "../sculptPool";
import { BULL_PARTS, type BullPartName } from "./bullMeshes";
import { bullRig } from "./bullRig";
import { bullEyeMaterial, hideMaterial, newHideState, type BullPart } from "./hideMaterial";

type Geometries = Record<BullPartName, THREE.BufferGeometry>;
let geometries: Promise<Geometries> | null = null;

function toGeometry(m: SkinnedMeshData): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(m.positions, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(m.normals, 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(m.joints, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(m.weights, 4));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  return g;
}

/** The bull's meshes, sculpted once per visit. */
export function bullGeometries(): Promise<Geometries> {
  if (!geometries)
    geometries = Promise.all(BULL_PARTS.map((p) => sculpt("bull", p))).then((meshes) => {
      const out = {} as Geometries;
      BULL_PARTS.forEach((p, i) => (out[p] = toGeometry(meshes[i])));
      return out;
    });
  return geometries;
}

const SURFACE: Record<BullPartName, BullPart | "eyes"> = { hide: "hide", forelegs: "hide", hindlegs: "hide", head: "head", horns: "horns", lyreHorns: "horns", tail: "hide", hooves: "hooves", eyes: "eyes" };

/** How quickly sweat and dust come on with the bull's work, per metre run. */
const SWEAT_PER_METRE = 0.004;
const DUST_PER_METRE = 0.006;

export class Bull3D {
  readonly group = new THREE.Group();
  private readonly bones: THREE.Bone[];
  private readonly skeleton: THREE.Skeleton;
  private readonly state = newHideState();
  private readonly materials: THREE.Material[] = [];
  /** The corrida's horns and the Camargue lyre: one shows, by the bull's breed. */
  private readonly horns: { brave: THREE.Object3D; camargue: THREE.Object3D };
  private last: THREE.Vector3 | null = null;

  constructor(geometry: Geometries, palette: PosterPalette, evening = false) {
    const { aimer } = bullRig();
    this.bones = aimer.recipes.map((r) => Object.assign(new THREE.Bone(), { name: r.name }));
    const inverses = aimer.rest.map((b) => new THREE.Matrix4().compose(new THREE.Vector3(b.p.x, b.p.y, b.p.z), new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w), new THREE.Vector3(1, 1, 1)).invert());
    this.skeleton = new THREE.Skeleton(this.bones, inverses);
    this.group.add(...this.bones);
    const made = new Map<BullPart | "eyes", THREE.Material>();
    const meshes = new Map<BullPartName, THREE.SkinnedMesh>();
    for (const name of BULL_PARTS) {
      const surface = SURFACE[name];
      let material = made.get(surface);
      if (!material) {
        material = surface === "eyes" ? bullEyeMaterial(evening) : hideMaterial(surface, palette.bull, this.state, palette.sand.sun);
        made.set(surface, material);
        this.materials.push(material);
      }
      const mesh = new THREE.SkinnedMesh(geometry[name], material);
      mesh.bind(this.skeleton, new THREE.Matrix4());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      meshes.set(name, mesh);
    }
    this.horns = { brave: meshes.get("horns")!, camargue: meshes.get("lyreHorns")! };
  }

  update(pose: BullPose) {
    this.horns.brave.visible = pose.breed === "brave";
    this.horns.camargue.visible = pose.breed === "camargue";
    const bones = bullRig().aimer.pose(pose);
    bones.forEach((b, i) => {
      const bone = this.bones[i];
      bone.position.set(b.p.x, b.p.y, b.p.z);
      bone.quaternion.set(b.q.x, b.q.y, b.q.z, b.q.w);
      bone.scale.set(1, b.stretch, 1);
    });
    this.state.breath.value = pose.breath;
    // The work done so far, measured as ground covered.
    const here = new THREE.Vector3(pose.front.x, 0, pose.front.z);
    if (this.last) {
      const run = Math.min(1, here.distanceTo(this.last));
      this.state.sweat.value = Math.min(0.85, this.state.sweat.value + run * SWEAT_PER_METRE);
      this.state.dust.value = Math.min(1, this.state.dust.value + run * DUST_PER_METRE);
    }
    this.last = here;
  }

  /** A fresh bull: no sweat, no dust. */
  reset() {
    this.state.sweat.value = 0;
    this.state.dust.value = 0;
    this.last = null;
  }

  dispose() {
    for (const m of this.materials) m.dispose();
    this.skeleton.dispose();
  }
}
