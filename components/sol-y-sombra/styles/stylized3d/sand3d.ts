/*
 * The sand: raked in long shallow furrows with wind ripples over them, damp
 * and darker in the band along the barrier where the hoses reach, and marked
 * by the fight. Every hoof the bull sets down and every step the people take
 * leaves a print that stays for the rest of the fight (the oldest give way
 * once the pool is full).
 */

import * as THREE from "three";
import type { BullPose } from "@/lib/sol-y-sombra/rig/bull";
import type { Skeleton } from "@/lib/sol-y-sombra/rig/human";
import { PLAZA } from "@/lib/sol-y-sombra/plaza";
import { AO_LAYER } from "./post";
import { sandTexture } from "./textures";

const PRINTS = 700;
/** A foot leaves a new print only once it has moved this far from its last. */
const STRIDE = 0.18;

function printTexture(kind: "hoof" | "shoe") {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  if (kind === "hoof") {
    // The two halves of a cloven hoof.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(32 + side * 9, 34, 8, 20, side * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(32, 30, 11, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  return t;
}

export class Sand {
  readonly group = new THREE.Group();
  private readonly prints: Record<"hoof" | "shoe", THREE.InstancedMesh>;
  private readonly next = { hoof: 0, shoe: 0 };
  private readonly lastAt = new Map<string, THREE.Vector3>();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly up = new THREE.Vector3(0, 1, 0);

  constructor(color: string, damp: string, painted: string) {
    const relief = sandTexture();
    // The sand reflects little of the ring: what light the shade gets comes from the sky, so the shade stays deep.
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.97, bumpMap: relief, bumpScale: 0.7, envMapIntensity: 0.35 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uDamp = { value: new THREE.Color(damp) };
      shader.uniforms.uPainted = { value: new THREE.Color(painted) };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = position.xy;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec2 vGround;\nuniform vec3 uDamp;\nuniform vec3 uPainted;\nconst float RING = ${PLAZA.ring.toFixed(2)};\nconst vec2 CIRCLES = vec2(${(PLAZA.ring - PLAZA.rings[0]).toFixed(2)}, ${(PLAZA.ring - PLAZA.rings[1]).toFixed(2)});`)
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float r = length(vGround);
          // Damp along the barrier, drying patchily towards the middle.
          float damp = smoothstep(RING - 2.2, RING - 0.3, r + sin(atan(vGround.y, vGround.x) * 23.0) * 0.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, uDamp, damp * 0.75);
          // The two painted circles, a little worn.
          float line = max(smoothstep(0.1, 0.07, abs(r - CIRCLES.x)), smoothstep(0.1, 0.07, abs(r - CIRCLES.y)));
          diffuseColor.rgb = mix(diffuseColor.rgb, uPainted, line * 0.85);`,
        )
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.72, smoothstep(RING - 2.0, RING - 0.3, length(vGround)) * 0.6);");
    };
    relief.repeat.set(36, 36);
    const sand = new THREE.Mesh(new THREE.CircleGeometry(PLAZA.ring + 0.05, 128), material);
    sand.rotation.x = -Math.PI / 2;
    sand.receiveShadow = true;
    sand.layers.enable(AO_LAYER);
    this.group.add(sand);

    const printMaterial = (kind: "hoof" | "shoe") =>
      new THREE.MeshStandardMaterial({ color: damp, alphaMap: printTexture(kind), transparent: true, opacity: 0.5, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
    const quad = (w: number, l: number) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2);
    this.prints = {
      hoof: new THREE.InstancedMesh(quad(0.16, 0.16), printMaterial("hoof"), PRINTS),
      shoe: new THREE.InstancedMesh(quad(0.1, 0.27), printMaterial("shoe"), PRINTS),
    };
    for (const mesh of Object.values(this.prints)) {
      mesh.count = 0;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  /** New prints where hooves and feet have come down since the last frame. */
  mark(bull: BullPose | null, people: Skeleton[]) {
    if (bull)
      for (const [name, leg] of Object.entries(bull.legs)) if (leg.planted && leg.hoof.y < 0.02) this.press("hoof", `bull/${name}`, leg.hoof.x, leg.hoof.z, bull.heading);
    people.forEach((s, i) => {
      for (const [side, foot] of [
        ["L", s.footL],
        ["R", s.footR],
      ] as const)
        if (foot.contact > 0.8) {
          const heading = Math.atan2(-(foot.toe.z - foot.heel.z), foot.toe.x - foot.heel.x);
          this.press("shoe", `p${i}/${side}`, (foot.toe.x + foot.heel.x) / 2, (foot.toe.z + foot.heel.z) / 2, heading);
        }
    });
  }

  private press(kind: "hoof" | "shoe", key: string, x: number, z: number, heading: number) {
    const at = new THREE.Vector3(x, 0.006, z);
    const last = this.lastAt.get(key);
    if (last && last.distanceTo(at) < STRIDE) return;
    this.lastAt.set(key, at);
    const mesh = this.prints[kind];
    const i = this.next[kind] % PRINTS;
    this.next[kind]++;
    // Prints point the way the foot did: the plane's length lies along its local z.
    this.q.setFromAxisAngle(this.up, heading - Math.PI / 2);
    this.m.compose(at, this.q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(i, this.m);
    mesh.count = Math.min(PRINTS, this.next[kind]);
    mesh.instanceMatrix.needsUpdate = true;
  }

  /** A fresh ring: the prints are raked away. */
  rake() {
    this.next.hoof = this.next.shoe = 0;
    this.prints.hoof.count = this.prints.shoe.count = 0;
    this.lastAt.clear();
  }
}
