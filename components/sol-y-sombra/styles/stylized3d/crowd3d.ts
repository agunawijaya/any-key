/*
 * The crowd in 3D: every spectator of lib/sol-y-sombra/crowd.ts as one
 * instance of a little carved figure (a body, a head, a hat for some), and
 * a second instance for their raised arms. Rising lifts them off their
 * seats, arms swing up and sway, and the wave runs round as people rise in
 * turn. Colours come from the poster's looks, so the stands read as the
 * same crowd in either style.
 */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Crowd } from "@/lib/sol-y-sombra/crowd";
import type { PosterPalette } from "../poster/palette";

export class Crowd3D {
  readonly group = new THREE.Group();
  private bodies: THREE.InstancedMesh;
  private arms: THREE.InstancedMesh;
  private readonly matrix = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly pos = new THREE.Vector3();
  private readonly size = new THREE.Vector3();

  constructor(
    private readonly crowd: Crowd,
    palette: PosterPalette,
  ) {
    // A seated figure: a body narrowing to the shoulders, a head; about 1.15 m from the seat.
    // Merged pieces must agree on indexing: the cylinder is unrolled to match the icosahedron.
    const body = new THREE.CylinderGeometry(0.15, 0.22, 0.62, 6).toNonIndexed();
    body.translate(0, 0.31, 0);
    const head = new THREE.IcosahedronGeometry(0.12, 0);
    head.translate(0, 0.76, 0);
    const person = mergeGeometries([body, head])!;
    const raised = new THREE.CylinderGeometry(0.04, 0.05, 0.55, 5).toNonIndexed();
    raised.translate(0, 0.27, 0);
    const pair = mergeGeometries([raised.clone().translate(-0.17, 0, 0), raised.clone().translate(0.17, 0, 0)])!;
    pair.translate(0, 0.55, 0);

    const material = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
    this.bodies = new THREE.InstancedMesh(person, material, crowd.count);
    this.arms = new THREE.InstancedMesh(pair, material, crowd.count);
    this.bodies.castShadow = false;
    this.bodies.receiveShadow = true;
    this.arms.receiveShadow = true;
    const color = new THREE.Color();
    for (let i = 0; i < crowd.count; i++) {
      color.set(palette.crowd[crowd.look[i] % palette.crowd.length]);
      this.bodies.setColorAt(i, color);
      this.arms.setColorAt(i, color.multiplyScalar(0.9));
    }
    this.group.add(this.bodies, this.arms);
    this.update();
  }

  /** Places everyone for this moment: risen or seated, arms up or down, swaying. */
  update() {
    const c = this.crowd;
    for (let i = 0; i < c.count; i++) {
      const a = c.azimuth[i];
      const rise = c.rise[i];
      this.pos.set(Math.cos(a) * c.radius[i], c.seat[i] + rise * 0.42, Math.sin(a) * c.radius[i]);
      // Facing the middle of the ring.
      this.q.setFromAxisAngle(this.up, -a - Math.PI / 2);
      this.size.set(1, 1 + rise * 0.25, 1);
      this.matrix.compose(this.pos, this.q, this.size);
      this.bodies.setMatrixAt(i, this.matrix);
      const arms = c.arms[i];
      this.size.set(1, Math.max(0.001, arms), 1);
      this.pos.y += c.sway(i) * 0.04;
      this.matrix.compose(this.pos, this.q, this.size);
      this.arms.setMatrixAt(i, this.matrix);
    }
    this.bodies.instanceMatrix.needsUpdate = true;
    this.arms.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.bodies.geometry.dispose();
    this.arms.geometry.dispose();
    (this.bodies.material as THREE.Material).dispose();
  }
}
