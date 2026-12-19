/*
 * A person in the Stylized 3D style: the sculpted, skinned body in its suit
 * of lights, moved by the rig. Every frame the rig's joints aim the nineteen
 * bones (humanRig.ts) and the GPU bends the meshes; nothing is rebuilt.
 * Everyone shares the same sculpted meshes; each person has their own
 * skeleton and their own colours.
 */

import * as THREE from "three";
import type { MatadorColours } from "../../../render/matadorFigure";
import type { Figure } from "../../style";
import { sculpt } from "../sculptPool";
import { eyeTexture } from "../textures";
import { humanRig } from "./humanRig";
import { PERSON_PARTS, type PersonPartName, type SkinnedMeshData } from "./personMeshes";
import { eyeMaterial, inShirtsleeves, personMaterial, type PersonPart } from "./suitMaterial";

type Geometries = Record<PersonPartName, THREE.BufferGeometry>;

let geometries: Promise<Geometries> | null = null;

function toGeometry(m: SkinnedMeshData): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(m.positions, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(m.normals, 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(m.joints, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(m.weights, 4));
  if (m.uvs) g.setAttribute("uv", new THREE.BufferAttribute(m.uvs, 2));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  g.computeBoundingSphere();
  return g;
}

/** The sculpted meshes every person shares, sculpted once (in workers) and turned into geometry once. */
export function personGeometries(): Promise<Geometries> {
  if (!geometries)
    geometries = Promise.all(PERSON_PARTS.map((p) => sculpt("person", p))).then((meshes) => {
      const out = {} as Geometries;
      PERSON_PARTS.forEach((p, i) => (out[p] = toGeometry(meshes[i])));
      return out;
    });
  return geometries;
}

const PART_OF: Record<PersonPartName, PersonPart | "eyes"> = { body: "body", jacket: "jacket", head: "head", hair: "hair", hat: "hat", handL: "hand", handR: "hand", eyes: "eyes" };

export class Person3D {
  readonly group = new THREE.Group();
  private readonly bones: THREE.Bone[];
  private readonly skeleton: THREE.Skeleton;
  private readonly meshes = new Map<PersonPartName, THREE.SkinnedMesh>();
  private strands: THREE.LineSegments;
  private readonly civilian: boolean;

  constructor(geometry: Geometries, colors: MatadorColours, dress: Partial<MatadorColours> = {}) {
    const c = { ...colors, ...dress } as MatadorColours & { jacket?: string };
    this.civilian = inShirtsleeves(c);
    const { aimer } = humanRig();
    this.bones = aimer.recipes.map((r) => {
      const bone = new THREE.Bone();
      bone.name = r.name;
      return bone;
    });
    const inverses = aimer.rest.map((b) => new THREE.Matrix4().compose(new THREE.Vector3(b.p.x, b.p.y, b.p.z), new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w), new THREE.Vector3(1, 1, 1)).invert());
    this.skeleton = new THREE.Skeleton(this.bones, inverses);
    this.group.add(...this.bones);
    const materials = new Map<PersonPart | "eyes", THREE.Material>();
    const materialFor = (part: PersonPart | "eyes") => {
      let m = materials.get(part);
      if (!m) {
        m = part === "eyes" ? eyeMaterial(eyeTexture("#4a2c1a")) : personMaterial(part, c);
        materials.set(part, m);
      }
      return m;
    };
    for (const name of PERSON_PARTS) {
      const mesh = new THREE.SkinnedMesh(geometry[name], materialFor(PART_OF[name]));
      mesh.bind(this.skeleton, new THREE.Matrix4());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // The bounds of a skinned mesh are its rest pose's; it is always somewhere in the ring, so never culled.
      mesh.frustumCulled = false;
      this.meshes.set(name, mesh);
      this.group.add(mesh);
    }
    this.meshes.get("jacket")!.visible = !this.civilian;
    // The tassels at the knees and the fringes of the epaulettes, as fine gold threads.
    this.strands = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c.gold }));
    this.strands.frustumCulled = false;
    this.group.add(this.strands);
  }

  update(figure: Figure) {
    const pose = humanRig().aimer.pose(figure.skeleton);
    pose.forEach((b, i) => {
      const bone = this.bones[i];
      bone.position.set(b.p.x, b.p.y, b.p.z);
      bone.quaternion.set(b.q.x, b.q.y, b.q.z, b.q.w);
      bone.scale.set(1, b.stretch, 1);
    });
    this.meshes.get("hat")!.visible = figure.hat !== false;
    const points: number[] = [];
    for (const strand of figure.strands) for (let i = 1; i < strand.length; i++) points.push(strand[i - 1].x, strand[i - 1].y, strand[i - 1].z, strand[i].x, strand[i].y, strand[i].z);
    this.strands.geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  }

  dispose() {
    for (const mesh of this.meshes.values()) (mesh.material as THREE.Material).dispose();
    this.skeleton.dispose();
  }
}
