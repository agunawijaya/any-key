/*
 * What the people carry and what flies about them in the Stylized 3D style:
 * the cape (a double-sided cloth with its gold braid, moved by the Verlet
 * simulation), the dust the hooves kick up, and the roses and hats the
 * crowd throws. The people and the bull are sculpted (people/, bull/).
 */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Thrown } from "@/lib/sol-y-sombra/crowd";
import type { Cloth } from "@/lib/sol-y-sombra/rig/cloth";
import type { Dust } from "@/lib/sol-y-sombra/rig/dust";
import type { PosterPalette } from "../poster/palette";

/* ---------- The cape ---------- */

/** The cape's cloth: its colour, with the braid along the free edges (left, right and the hem). */
function capeTexture(face: string, braid: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = face;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = braid;
  const line = 5;
  ctx.fillRect(0, 0, line, size);
  ctx.fillRect(size - line, 0, line, size);
  // The texture's top row is v = 1, the hem.
  ctx.fillRect(0, 0, size, line);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export class Cape3D {
  readonly group = new THREE.Group();
  private geometry = new THREE.BufferGeometry();

  constructor(
    private readonly cloth: Cloth,
    palette: PosterPalette,
  ) {
    const g = this.geometry;
    g.setIndex(Array.from(cloth.triangles));
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cloth.count * 3), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(Float32Array.from(cloth.uv), 2));
    // The braid is a thin gold line round the edges, too fine for the cloth's grid: it is painted on, not coloured per point.
    const front = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: capeTexture(palette.cape.front, palette.cape.braid), roughness: 0.8, side: THREE.FrontSide }));
    const back = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: capeTexture(palette.cape.back, palette.cape.braid), roughness: 0.85, side: THREE.BackSide }));
    front.castShadow = back.castShadow = true;
    this.group.add(front, back);
  }

  update() {
    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    const src = this.cloth.pos;
    for (let i = 0; i < src.length; i++) (pos.array as Float32Array)[i] = src[i];
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
  }
}

/* ---------- Dust and what the crowd throws ---------- */

function puff() {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export class Dust3D {
  readonly points: THREE.Points;
  private geometry = new THREE.BufferGeometry();

  constructor(color: string) {
    this.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * 4096), 3));
    // Each grain a soft round puff, not a square.
    this.points = new THREE.Points(this.geometry, new THREE.PointsMaterial({ color, size: 0.11, map: puff(), transparent: true, opacity: 0.4, depthWrite: false }));
    this.points.frustumCulled = false;
  }

  update(dust: Dust | null) {
    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    const n = dust ? Math.min(dust.count, 4096) : 0;
    for (let i = 0; i < n; i++) pos.setXYZ(i, dust!.x[i], dust!.y[i], dust!.z[i]);
    this.geometry.setDrawRange(0, n);
    pos.needsUpdate = true;
  }
}

/** A rose: a cup of petals round a bud, made once. */
function roseHead(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const bud = new THREE.SphereGeometry(0.018, 8, 6);
  bud.scale(1, 1.3, 1);
  bud.translate(0, 0.02, 0);
  parts.push(bud.toNonIndexed());
  for (let ring = 0; ring < 2; ring++)
    for (let k = 0; k < 5; k++) {
      const petal = new THREE.SphereGeometry(0.022 + ring * 0.006, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      petal.scale(1, 0.55, 0.35);
      petal.rotateX(-0.5 - ring * 0.35);
      petal.translate(0, 0.012, 0.012 + ring * 0.008);
      petal.rotateY((k / 5) * Math.PI * 2 + ring * 0.6);
      parts.push(petal.toNonIndexed());
    }
  // A touch larger than life, so a rose on the sand still reads as one from the stands' distance.
  return mergeGeometries(parts)!.scale(1.6, 1.6, 1.6);
}

/** The stem with a leaf, lying along the flower's local x. */
function stem(): THREE.BufferGeometry {
  const shaft = new THREE.CylinderGeometry(0.004, 0.005, 0.24, 5).toNonIndexed();
  shaft.rotateZ(Math.PI / 2);
  shaft.translate(-0.12, 0, 0);
  const leaf = new THREE.SphereGeometry(0.022, 6, 4).toNonIndexed();
  leaf.scale(1.4, 0.15, 0.6);
  leaf.translate(-0.1, 0.004, 0.018);
  return mergeGeometries([shaft, leaf])!;
}

/** A hat thrown down: a crown and a brim. */
function thrownHat(): THREE.BufferGeometry {
  const brim = new THREE.CylinderGeometry(0.2, 0.2, 0.012, 20).toNonIndexed();
  const crown = new THREE.CylinderGeometry(0.095, 0.105, 0.09, 16).toNonIndexed();
  crown.translate(0, 0.05, 0);
  return mergeGeometries([brim, crown])!;
}

const MAX_THROWN = 400;

/**
 * What the crowd throws: roses (a cup of petals on a stem with a leaf) and
 * the odd hat, each an instance tumbling as it flies and lying where it lands.
 */
export class Thrown3D {
  readonly group = new THREE.Group();
  private readonly heads: THREE.InstancedMesh;
  private readonly stems: THREE.InstancedMesh;
  private readonly hats: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly at = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);

  constructor(palette: PosterPalette) {
    this.heads = new THREE.InstancedMesh(roseHead(), new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAX_THROWN);
    this.stems = new THREE.InstancedMesh(stem(), new THREE.MeshStandardMaterial({ color: "#3f6a32", roughness: 0.7 }), MAX_THROWN);
    this.hats = new THREE.InstancedMesh(thrownHat(), new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAX_THROWN);
    const c = new THREE.Color();
    const hatColours = ["#ecd28c", "#2c2724", "#f6efdf", "#8a6a48"];
    for (let i = 0; i < MAX_THROWN; i++) {
      this.heads.setColorAt(i, c.set(palette.flowers[i % palette.flowers.length]));
      this.hats.setColorAt(i, c.set(hatColours[i % hatColours.length]));
    }
    for (const mesh of [this.heads, this.stems, this.hats]) {
      mesh.count = 0;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  update(thrown: Thrown[]) {
    let flowers = 0;
    let hats = 0;
    for (let i = 0; i < Math.min(MAX_THROWN, thrown.length); i++) {
      const t = thrown[i];
      // Landed, a rose lies on its side; in the air it tumbles end over end.
      this.e.set(t.landed ? Math.PI / 2 : t.angle, t.spin * 0.3 + i, t.landed ? 0 : t.angle * 0.7);
      this.q.setFromEuler(this.e);
      this.at.set(t.pos.x, t.pos.y + (t.kind === "hat" ? 0.01 : 0.02), t.pos.z);
      this.m.compose(this.at, this.q, this.one);
      if (t.kind === "hat") {
        if (t.landed) this.m.compose(this.at, this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t.angle), this.one);
        this.hats.setMatrixAt(hats++, this.m);
      } else {
        this.heads.setMatrixAt(flowers, this.m);
        this.stems.setMatrixAt(flowers++, this.m);
      }
    }
    this.heads.count = this.stems.count = flowers;
    this.hats.count = hats;
    for (const mesh of [this.heads, this.stems, this.hats]) mesh.instanceMatrix.needsUpdate = true;
  }
}
