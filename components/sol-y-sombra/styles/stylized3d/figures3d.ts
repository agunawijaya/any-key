/*
 * The people, the bull, the cape and the dust as carved, painted pieces on
 * the shared rig, like the figures of a fine wooden diorama: each limb a
 * tapered piece set between two joints every frame, the matador's suit
 * catching the light in sequins, the bull's body a smooth hide stretched
 * along its spine and glossy black, the cape a double-sided cloth with soft
 * folds that the Verlet simulation moves.
 */

import * as THREE from "three";
import type { Thrown } from "@/lib/sol-y-sombra/crowd";
import type { BullPose } from "@/lib/sol-y-sombra/rig/bull";
import type { Cloth } from "@/lib/sol-y-sombra/rig/cloth";
import type { Dust } from "@/lib/sol-y-sombra/rig/dust";
import type { Skeleton } from "@/lib/sol-y-sombra/rig/human";
import type { Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import { type MatadorColours, matadorLimbs } from "../../render/matadorFigure";
import type { PosterPalette } from "../poster/palette";
import type { Figure } from "../style";

const Y = new THREE.Vector3(0, 1, 0);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const v3 = (p: Vec3, out = new THREE.Vector3()) => out.set(p.x, p.y, p.z);

/** Sets a unit-height piece (its y axis from 0 to 1, or -0.5 to 0.5 when centred) between two points. */
function between(mesh: THREE.Object3D, a: Vec3, b: Vec3) {
  v3(a, tmpA);
  v3(b, tmpB);
  const dir = tmpB.clone().sub(tmpA);
  const length = Math.max(1e-4, dir.length());
  mesh.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y, dir.divideScalar(length));
  mesh.scale.set(1, length, 1);
}

/** A tiny tile of sequins and embroidery, painted in code: the suit's surface. */
function sequinTexture(base: string, gold: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = gold;
  for (let y = 4; y < size; y += 8) {
    for (let x = (y / 8) % 2 ? 4 : 0; x < size; x += 8) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.bezierCurveTo(size / 3, size / 4, (size * 2) / 3, (size * 3) / 4, size, size / 2);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ---------- A person ---------- */

export class Person3D {
  readonly group = new THREE.Group();
  private limbs: THREE.Mesh[] = [];
  private joints: THREE.Mesh[] = [];
  private head: THREE.Mesh;
  private hat: THREE.Group;
  private hands: THREE.Mesh[];
  private strands: THREE.LineSegments;
  private hatOn = true;

  constructor(colors: MatadorColours, dress: Partial<MatadorColours> = {}) {
    const c = { ...colors, ...dress };
    const suitTexture = sequinTexture(c.jacket ?? c.suit, c.gold);
    const materials: Record<string, THREE.Material> = {
      suit: new THREE.MeshStandardMaterial({ color: c.suit, roughness: 0.5, metalness: 0.25, map: sequinTexture(c.suit, c.gold) }),
      jacket: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.45, metalness: 0.3, map: suitTexture }),
      gold: new THREE.MeshStandardMaterial({ color: c.gold, roughness: 0.28, metalness: 0.85, flatShading: true }),
      skin: new THREE.MeshStandardMaterial({ color: c.skin, roughness: 0.7 }),
      hand: new THREE.MeshStandardMaterial({ color: c.skin, roughness: 0.7 }),
      stocking: new THREE.MeshStandardMaterial({ color: c.stocking, roughness: 0.6 }),
      slipper: new THREE.MeshStandardMaterial({ color: c.slipper, roughness: 0.4, metalness: 0.1 }),
    };
    // One piece per limb, shaped once with the limb's radii; posed every frame.
    const sample = matadorLimbs(blankSkeleton());
    // A little caricatured, like a carved figure: the body and limbs a touch fuller than the poster's line.
    for (const [, , ra, rb, key] of sample) {
      const full = key === "jacket" || key === "suit" ? 1.28 : key === "gold" ? 1.2 : 1.12;
      const geometry = new THREE.CylinderGeometry(rb * full, ra * full, 1, 12, 1);
      const mesh = new THREE.Mesh(geometry, materials[key]);
      mesh.castShadow = true;
      this.limbs.push(mesh);
      this.group.add(mesh);
    }
    // Rounded joints so the pieces meet: knees, hips, elbows, shoulders, the waist.
    for (const [r, key] of [
      [0.055, "suit"],
      [0.055, "suit"],
      [0.07, "suit"],
      [0.07, "suit"],
      [0.05, "jacket"],
      [0.05, "jacket"],
      [0.065, "gold"],
      [0.065, "gold"],
    ] as const) {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), materials[key]);
      mesh.castShadow = true;
      this.joints.push(mesh);
      this.group.add(mesh);
    }
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), materials.skin);
    this.head.scale.set(0.92, 1.08, 0.92);
    this.head.castShadow = true;
    // Dark hair over the back and crown, leaving the face (the head's +x) bare.
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.109, 14, 12), new THREE.MeshStandardMaterial({ color: "#2a1d16", roughness: 0.75 }));
    hair.position.set(-0.03, 0.018, 0);
    this.head.add(hair);
    this.group.add(this.head);
    // The two-lobed hat, black, with its little bulges over the ears.
    this.hat = new THREE.Group();
    const felt = new THREE.MeshStandardMaterial({ color: c.hat, roughness: 0.55 });
    for (const side of [-1, 1]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), felt);
      lobe.scale.set(1.15, 0.75, 0.9);
      lobe.position.set(0, 0.08, side * 0.075);
      this.hat.add(lobe);
    }
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.05, 14), felt);
    band.position.y = 0.04;
    this.hat.add(band);
    this.hat.children.forEach((m) => (m.castShadow = true));
    this.group.add(this.hat);
    this.hands = [0, 1].map(() => {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), materials.hand);
      this.group.add(mesh);
      return mesh;
    });
    this.strands = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c.gold }));
    this.group.add(this.strands);
  }

  update(figure: Figure) {
    const s = figure.skeleton;
    const limbs = matadorLimbs(s);
    limbs.forEach(([a, b], i) => between(this.limbs[i], a, b));
    const jointAt = [s.kneeL, s.kneeR, s.hipL, s.hipR, s.elbowL, s.elbowR, s.shoulderL, s.shoulderR];
    jointAt.forEach((p, i) => v3(p, this.joints[i].position));
    v3(s.head, this.head.position);
    this.head.quaternion.set(s.headQ.x, s.headQ.y, s.headQ.z, s.headQ.w);
    this.hatOn = figure.hat !== false;
    this.hat.visible = this.hatOn;
    this.hat.position.copy(this.head.position);
    this.hat.quaternion.copy(this.head.quaternion);
    v3(s.gripL, this.hands[0].position);
    v3(s.gripR, this.hands[1].position);
    // Tassels and fringes, as short gold threads.
    const points: number[] = [];
    for (const strand of figure.strands) for (let i = 1; i < strand.length; i++) points.push(strand[i - 1].x, strand[i - 1].y, strand[i - 1].z, strand[i].x, strand[i].y, strand[i].z);
    this.strands.geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  }
}

/** A skeleton with every joint at the origin, for shaping the limb pieces before the first pose arrives. */
function blankSkeleton(): Skeleton {
  const o = { x: 0, y: 0, z: 0 };
  const q = { x: 0, y: 0, z: 0, w: 1 };
  const foot = { ankle: o, toe: o, heel: o, q, contact: 1 };
  return { pelvis: o, pelvisQ: q, hipL: o, hipR: o, kneeL: o, kneeR: o, footL: foot, footR: foot, spine1: o, spine2: o, neckBase: o, chestQ: q, neckTop: o, head: o, headQ: q, shoulderL: o, shoulderR: o, elbowL: o, elbowR: o, wristL: o, wristR: o, gripL: o, gripR: o, handTipL: o, handTipR: o };
}

/* ---------- The bull ---------- */

const BODY_RING = 16;

export class Bull3D {
  readonly group = new THREE.Group();
  private hide: THREE.Mesh;
  private hideGeometry = new THREE.BufferGeometry();
  private neck: THREE.Mesh[] = [];
  private head: THREE.Mesh;
  private masses: THREE.Mesh[] = [];
  /** Rounded joints where the leg pieces meet, so the legs bend instead of breaking. */
  private knuckles: THREE.Mesh[] = [];
  private muzzle: THREE.Mesh;
  private horns: THREE.Mesh[][] = [[], []];
  private legs: THREE.Mesh[] = [];
  private hooves: THREE.Mesh[] = [];
  private tail: THREE.Mesh[] = [];
  private eyes: THREE.Mesh[] = [];
  private ears: THREE.Mesh[] = [];
  private spineCount = 0;

  constructor(palette: PosterPalette) {
    const b = palette.bull;
    // Lifted a little from the poster's near-black, so the light can model the muscles; the sheen does the rest.
    const hide = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(b.body).lerp(new THREE.Color("#4a4044"), 0.2), roughness: 0.42, metalness: 0, sheen: 0.6, sheenColor: new THREE.Color("#7a7088"), clearcoat: 0.35, clearcoatRoughness: 0.5 });
    const horn = new THREE.MeshStandardMaterial({ color: b.horn, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: b.hoof, roughness: 0.5 });
    this.hide = new THREE.Mesh(this.hideGeometry, hide);
    this.hide.castShadow = true;
    this.group.add(this.hide);
    for (const [ra, rb] of [
      [0.36, 0.3],
      [0.3, 0.2],
    ]) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, 1, 12), hide);
      mesh.castShadow = true;
      this.neck.push(mesh);
      this.group.add(mesh);
    }
    // The head: a long tapering block from the broad poll to the muzzle, then the wet dark nose.
    this.head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 1, 14), hide);
    this.head.castShadow = true;
    this.muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), new THREE.MeshStandardMaterial({ color: b.muzzle, roughness: 0.3, metalness: 0.1 }));
    this.group.add(this.head, this.muzzle);
    // The great hump of the neck and the base of the neck as rounded masses, so the neck pieces don't end in flat cuts.
    // The last is the rump, scaled to the hips each frame so the body ends round, not cut off.
    for (const r of [0.34, 0.3, 0.2, 1]) {
      const mass = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), hide);
      mass.castShadow = true;
      this.masses.push(mass);
      this.group.add(mass);
    }
    for (let side = 0; side < 2; side++) {
      for (let k = 0; k < 6; k++) {
        const r = 0.055 * (1 - k / 6) + 0.008;
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, 1, 8), k > 3 ? new THREE.MeshStandardMaterial({ color: b.hornTip, roughness: 0.4 }) : horn);
        mesh.castShadow = true;
        this.horns[side].push(mesh);
        this.group.add(mesh);
      }
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshStandardMaterial({ color: b.pupil, roughness: 0.15, metalness: 0.3 }));
      this.eyes.push(eye);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 6), hide);
      this.ears.push(ear);
      this.group.add(eye, ear);
    }
    // Four legs of four pieces each, thick at the shoulder and fine at the pastern.
    for (let leg = 0; leg < 4; leg++) {
      for (const [ra, rb] of [
        [0.15, 0.1],
        [0.1, 0.065],
        [0.065, 0.05],
        [0.05, 0.045],
      ]) {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, 1, 8), hide);
        mesh.castShadow = true;
        this.legs.push(mesh);
        this.group.add(mesh);
      }
      for (const r of [0.11, 0.07, 0.055]) {
        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), hide);
        knuckle.castShadow = true;
        this.knuckles.push(knuckle);
        this.group.add(knuckle);
      }
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.07, 8), dark);
      hoof.castShadow = true;
      this.hooves.push(hoof);
      this.group.add(hoof);
    }
    for (let k = 0; k < 10; k++) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1, 6), hide);
      this.tail.push(mesh);
      this.group.add(mesh);
    }
  }

  /** Stretches the hide along the spine: a ring of points round each spine point, deeper at the chest, narrower at the hips. */
  private hideAlong(pose: BullPose) {
    const spine = pose.spine;
    const n = spine.length;
    if (n !== this.spineCount) {
      this.spineCount = n;
      const index: number[] = [];
      for (let i = 0; i < n - 1; i++)
        for (let k = 0; k < BODY_RING; k++) {
          const a = i * BODY_RING + k;
          const b = i * BODY_RING + ((k + 1) % BODY_RING);
          index.push(a, a + BODY_RING, b, b, a + BODY_RING, b + BODY_RING);
        }
      // Caps: the rump and the chest.
      const rump = n * BODY_RING;
      const chest = rump + 1;
      for (let k = 0; k < BODY_RING; k++) {
        index.push(rump, (k + 1) % BODY_RING, k);
        const base = (n - 1) * BODY_RING;
        index.push(chest, base + k, base + ((k + 1) % BODY_RING));
      }
      this.hideGeometry.setIndex(index);
      this.hideGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array((n * BODY_RING + 2) * 3), 3));
    }
    const pos = this.hideGeometry.attributes.position as THREE.BufferAttribute;
    const depth = Math.max(0.5, pose.withers.y - pose.belly.y);
    const breath = 1 + pose.breath * 0.03;
    // The body's sideways axis from its overall line, not each spine segment's: where the rump drops
    // steeply to the tail, a per-segment axis would twist the ring over and raise a fin.
    const body = new THREE.Vector3(spine[n - 1].x - spine[0].x, 0, spine[n - 1].z - spine[0].z).normalize();
    const side = new THREE.Vector3().crossVectors(body, Y).normalize();
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const p = spine[i];
      const next = spine[Math.min(n - 1, i + 1)];
      const prev = spine[Math.max(0, i - 1)];
      const along = new THREE.Vector3(next.x - prev.x, next.y - prev.y, next.z - prev.z).normalize();
      const up = new THREE.Vector3().crossVectors(side, along).normalize();
      // Rounded hips, a broad barrel, and the deep chest and hump at the front.
      const width = (0.26 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 0.08 * t) * breath;
      const height = depth * (0.42 + 0.2 * t) * breath;
      const centre = new THREE.Vector3(p.x, p.y, p.z).addScaledVector(up, -height * 0.78);
      for (let k = 0; k < BODY_RING; k++) {
        const a = (k / BODY_RING) * Math.PI * 2;
        const v = centre.clone().addScaledVector(side, Math.cos(a) * width).addScaledVector(up, Math.sin(a) * height * (Math.sin(a) > 0 ? 0.85 : 1));
        pos.setXYZ(i * BODY_RING + k, v.x, v.y, v.z);
      }
      if (i === 0) {
        pos.setXYZ(n * BODY_RING, centre.x - along.x * width * 0.6, centre.y, centre.z - along.z * width * 0.6);
        const rump = this.masses[3];
        rump.position.copy(centre).addScaledVector(along, width * 0.25);
        rump.scale.set(width * 1.02, height * 0.95, width * 1.02);
      }
      if (i === n - 1) pos.setXYZ(n * BODY_RING + 1, centre.x + along.x * width * 0.7, centre.y, centre.z + along.z * width * 0.7);
    }
    pos.needsUpdate = true;
    this.hideGeometry.computeVertexNormals();
    this.hideGeometry.computeBoundingSphere();
  }

  update(pose: BullPose) {
    this.hideAlong(pose);
    between(this.neck[0], pose.neckBase, pose.crest);
    between(this.neck[1], pose.crest, pose.poll);
    v3(pose.neckBase, this.masses[0].position);
    v3(pose.crest, this.masses[1].position);
    v3(pose.poll, this.masses[2].position);
    between(this.head, pose.poll, pose.muzzle);
    v3(pose.muzzle, this.muzzle.position);
    this.muzzle.scale.set(1, 0.8, 1);
    pose.horns.forEach((horn, side) => {
      for (let k = 0; k < this.horns[side].length; k++) {
        const a = horn[Math.min(horn.length - 1, Math.floor((k / this.horns[side].length) * (horn.length - 1)))];
        const b = horn[Math.min(horn.length - 1, Math.floor(((k + 1) / this.horns[side].length) * (horn.length - 1)))];
        const mesh = this.horns[side][k];
        mesh.visible = a !== b;
        if (a !== b) between(mesh, a, b);
      }
    });
    pose.eyes.forEach((e, i) => v3(e, this.eyes[i].position));
    pose.ears.forEach((e, i) => {
      v3(e, this.ears[i].position);
      this.ears[i].lookAt(v3(pose.poll));
    });
    Object.values(pose.legs).forEach((leg, i) => {
      const joints = [leg.root, leg.mid, leg.knee, leg.fetlock, leg.hoof];
      for (let k = 0; k < 4; k++) between(this.legs[i * 4 + k], joints[k], joints[k + 1]);
      for (let k = 0; k < 3; k++) v3(joints[k + 1], this.knuckles[i * 3 + k].position);
      v3(leg.hoof, this.hooves[i].position);
      this.hooves[i].position.y = Math.max(0.035, this.hooves[i].position.y);
    });
    const tail = pose.tail;
    this.tail.forEach((mesh, k) => {
      const a = tail[Math.min(tail.length - 1, k)];
      const b = tail[Math.min(tail.length - 1, k + 1)];
      mesh.visible = k + 1 < tail.length;
      if (mesh.visible) between(mesh, a, b);
    });
  }
}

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

export class Dust3D {
  readonly points: THREE.Points;
  private geometry = new THREE.BufferGeometry();

  constructor(color: string) {
    this.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * 4096), 3));
    this.points = new THREE.Points(this.geometry, new THREE.PointsMaterial({ color, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false }));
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

export class Thrown3D {
  readonly mesh: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();

  constructor(palette: PosterPalette) {
    // A flower: a small flat rosette.
    const flower = new THREE.CylinderGeometry(0.055, 0.03, 0.035, 7);
    this.mesh = new THREE.InstancedMesh(flower, new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true }), 400);
    const c = new THREE.Color();
    for (let i = 0; i < 400; i++) this.mesh.setColorAt(i, c.set(palette.flowers[i % palette.flowers.length]));
    this.mesh.count = 0;
    this.mesh.castShadow = true;
  }

  update(thrown: Thrown[]) {
    const n = Math.min(400, thrown.length);
    for (let i = 0; i < n; i++) {
      const t = thrown[i];
      this.e.set(t.angle, t.angle * 0.7, 0);
      this.q.setFromEuler(this.e);
      this.m.compose(new THREE.Vector3(t.pos.x, t.pos.y + 0.03, t.pos.z), this.q, new THREE.Vector3(1, 1, 1));
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
