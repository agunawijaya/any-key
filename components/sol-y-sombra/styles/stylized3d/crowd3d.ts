/*
 * The crowd in 3D: every spectator of lib/sol-y-sombra/crowd.ts as a little
 * seated person: a head, a torso with shoulders, two arms, thighs on the
 * seat. People come in builds (broad and slight shoulders, a belly or none,
 * in shirts and jackets, or in dresses, some with polka dots), some in a
 * straw hat or a flat black one, women near the sand in the mantilla or
 * with a flower in their hair, some fanning themselves in summer with a
 * two-coloured fan, coloured per seat from the crowd model's looks. Nobody
 * sits quite square to the ring: they turn to their neighbours, lean, rest
 * their arms their own way.
 *
 * Nothing is moved on the CPU but two numbers a person: how far they have
 * risen and how high their arms are. The vertex shader does the rest:
 * standing straightens the thighs and lifts the body, raised arms swing up
 * from the shoulders and sway, a fan flutters. The near rows have rounder
 * bodies; the far rows, which are a few pixels tall, a cheaper cut.
 */

import * as THREE from "three";
import type { Crowd } from "@/lib/sol-y-sombra/crowd";
import type { PosterPalette } from "../poster/palette";

/** Rows nearer than this get the finer build. */
const NEAR_ROWS = 6;

/** Parts of a person, written into each vertex so the shader knows how it moves. */
const PART = { body: 0, armL: 1, armR: 2, thigh: 3, head: 4, fan: 5 } as const;

const SKIN = ["#e6b08a", "#d29a72", "#b97c56", "#8f5a3c", "#f0c4a0", "#a56b48"];
const HAIR = ["#2a1d16", "#3b2a1e", "#18120e", "#5a4030", "#8a8078"];

type Builder = { positions: number[]; normals: number[]; parts: number[]; tones: number[]; index: number[] };

const builder = (): Builder => ({ positions: [], normals: [], parts: [], tones: [], index: [] });

/**
 * A ring-lofted tube: a cross-section (an ellipse) at each station along y,
 * capped at both ends. `tone` says which colour of the person it takes:
 * 0 clothes, 1 skin, 2 hair, 3 the second garment (trousers or the skirt).
 */
function tube(b: Builder, stations: { at: [number, number, number]; rx: number; rz: number }[], sides: number, part: number, tone: number, axis: "y" | "z" = "y") {
  const start = b.positions.length / 3;
  for (const s of stations)
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const cx = Math.cos(a);
      const cs = Math.sin(a);
      if (axis === "y") {
        b.positions.push(s.at[0] + cx * s.rx, s.at[1], s.at[2] + cs * s.rz);
        b.normals.push(cx * s.rz, 0, cs * s.rx);
      } else {
        b.positions.push(s.at[0] + cx * s.rx, s.at[1] + cs * s.rz, s.at[2]);
        b.normals.push(cx * s.rz, cs * s.rx, 0);
      }
      b.parts.push(part);
      b.tones.push(tone);
    }
  for (let i = 0; i < stations.length - 1; i++)
    for (let k = 0; k < sides; k++) {
      const a = start + i * sides + k;
      const c = start + i * sides + ((k + 1) % sides);
      if (axis === "y") b.index.push(a, a + sides, c, c, a + sides, c + sides);
      else b.index.push(a, c, a + sides, c, c + sides, a + sides);
    }
  // Caps: a fan to a middle point at each end.
  for (const [i, sign] of [
    [0, -1],
    [stations.length - 1, 1],
  ] as const) {
    const s = stations[i];
    const centre = b.positions.length / 3;
    b.positions.push(...s.at);
    b.normals.push(axis === "y" ? 0 : 0, axis === "y" ? sign : 0, axis === "z" ? sign : 0);
    b.parts.push(part);
    b.tones.push(tone);
    for (let k = 0; k < sides; k++) {
      const a = start + i * sides + k;
      const c = start + i * sides + ((k + 1) % sides);
      if ((sign > 0) === (axis === "y")) b.index.push(centre, c, a);
      else b.index.push(centre, a, c);
    }
  }
}

/** A head: a slightly long sphere, with hair over the crown and back. */
function head(b: Builder, y: number, rings: number, sides: number) {
  const start = b.positions.length / 3;
  for (let i = 0; i <= rings; i++) {
    const polar = (i / rings) * Math.PI;
    for (let k = 0; k <= sides; k++) {
      const az = (k / sides) * Math.PI * 2;
      const nx = Math.sin(polar) * Math.cos(az);
      const ny = Math.cos(polar);
      const nz = Math.sin(polar) * Math.sin(az);
      b.positions.push(nx * 0.088, y + ny * 0.11, nz * 0.094);
      b.normals.push(nx, ny, nz);
      b.parts.push(PART.head);
      // Hair over the top and the back; the face (towards +z) is skin.
      b.tones.push(ny > 0.35 || (nz < -0.2 && ny > -0.3) ? 2 : 1);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < sides; k++) {
      const a = start + i * (sides + 1) + k;
      const c = a + sides + 1;
      b.index.push(a, a + 1, c, a + 1, c + 1, c);
    }
}

/** A seated person facing +z, the seat at y = 0: `dress` gives a skirt over the thighs, `fine` the near rows' rounder cut. */
function person(dress: boolean, broad: boolean, fine: boolean): THREE.BufferGeometry {
  const b = builder();
  const sides = fine ? 9 : 5;
  const w = broad ? 1.12 : 0.94;
  // The torso, from the seat up to the shoulders, narrower at the waist.
  tube(
    b,
    [
      { at: [0, 0.02, -0.02], rx: 0.16 * w, rz: 0.12 },
      { at: [0, 0.2, -0.02], rx: 0.15 * w, rz: 0.11 },
      { at: [0, 0.4, -0.01], rx: 0.17 * w, rz: 0.11 },
      { at: [0, 0.54, -0.02], rx: 0.2 * w, rz: 0.1 },
      { at: [0, 0.6, -0.02], rx: 0.12 * w, rz: 0.07 },
    ],
    sides,
    PART.body,
    0,
  );
  // The neck.
  tube(
    b,
    [
      { at: [0, 0.58, -0.02], rx: 0.045, rz: 0.045 },
      { at: [0, 0.68, -0.01], rx: 0.042, rz: 0.042 },
    ],
    Math.max(5, sides - 4),
    PART.body,
    1,
  );
  head(b, 0.77, fine ? 6 : 3, fine ? 9 : 5);
  // Arms from the shoulders down to the lap.
  for (const side of [-1, 1]) {
    const x = side * 0.205 * w;
    tube(
      b,
      [
        { at: [x, 0.56, -0.02], rx: 0.05, rz: 0.05 },
        { at: [x * 1.06, 0.33, 0.02], rx: 0.045, rz: 0.045 },
        { at: [x * 0.9, 0.14, 0.14], rx: 0.04, rz: 0.04 },
        { at: [x * 0.7, 0.1, 0.24], rx: 0.03, rz: 0.03 },
      ],
      Math.max(5, sides - 3),
      side < 0 ? PART.armL : PART.armR,
      0,
    );
  }
  // Thighs forward along the seat (or a skirt over them).
  if (dress)
    tube(
      b,
      [
        { at: [0, 0.06, -0.05], rx: 0.2 * w, rz: 0.05 },
        { at: [0, 0.05, 0.42], rx: 0.22 * w, rz: 0.06 },
      ],
      sides,
      PART.thigh,
      3,
      "z",
    );
  else
    for (const side of [-1, 1])
      tube(
        b,
        [
          { at: [side * 0.085 * w, 0.06, -0.04], rx: 0.08, rz: 0.075 },
          { at: [side * 0.09 * w, 0.06, 0.42], rx: 0.06, rz: 0.055 },
        ],
        Math.max(5, sides - 3),
        PART.thigh,
        3,
        "z",
      );
  // The shirt front: what shows of the shirt when someone wears a jacket over it (tone 4).
  for (let v = 0; v < b.tones.length; v++) {
    const x = b.positions[v * 3];
    const y = b.positions[v * 3 + 1];
    const z = b.positions[v * 3 + 2];
    if (b.parts[v] === PART.body && b.tones[v] === 0 && z > 0.03 && Math.abs(x) < 0.03 + (y - 0.28) * 0.12 && y > 0.28 && y < 0.6) b.tones[v] = 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(b.positions, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(b.normals, 3));
  g.setAttribute("part", new THREE.Float32BufferAttribute(b.parts, 1));
  g.setAttribute("tone", new THREE.Float32BufferAttribute(b.tones, 1));
  g.setIndex(b.index);
  g.computeBoundingSphere();
  return g;
}

type Extra = "hat" | "flatHat" | "fan" | "mantilla" | "flower";

/**
 * A straw hat (a crown and brim), a flat-brimmed black hat, an open fan in
 * the right hand, a mantilla (the tall comb and the lace veil over it), or
 * a flower pinned over one ear.
 */
function accessory(kind: Extra): THREE.BufferGeometry {
  const b = builder();
  if (kind === "flower") {
    // A carnation: a full round bloom pinned above the left ear, a leaf beside it.
    tube(
      b,
      [
        { at: [-0.092, 0.818, -0.01], rx: 0.014, rz: 0.014 },
        { at: [-0.094, 0.835, -0.01], rx: 0.034, rz: 0.03 },
        { at: [-0.094, 0.852, -0.01], rx: 0.03, rz: 0.027 },
        { at: [-0.092, 0.862, -0.01], rx: 0.012, rz: 0.012 },
      ],
      8,
      PART.head,
      0,
    );
    tube(
      b,
      [
        { at: [-0.088, 0.81, 0.02], rx: 0.012, rz: 0.03 },
        { at: [-0.09, 0.81, 0.05], rx: 0.006, rz: 0.012 },
      ],
      5,
      PART.head,
      3,
      "z",
    );
  } else if (kind === "flatHat") {
    // The flat-brimmed black hat: a wide level brim, a low crown with a flat top.
    tube(
      b,
      [
        { at: [0, 0.855, 0], rx: 0.24, rz: 0.24 },
        { at: [0, 0.866, 0], rx: 0.235, rz: 0.235 },
      ],
      16,
      PART.head,
      0,
    );
    tube(
      b,
      [
        { at: [0, 0.86, 0], rx: 0.1, rz: 0.1 },
        { at: [0, 0.97, 0], rx: 0.1, rz: 0.1 },
      ],
      14,
      PART.head,
      3,
    );
  } else if (kind === "mantilla") {
    // The peineta standing up behind the crown, in tortoiseshell (the person's second colour).
    tube(
      b,
      [
        { at: [0, 0.92, -0.06], rx: 0.075, rz: 0.075 },
        { at: [0, 0.92, -0.045], rx: 0.075, rz: 0.075 },
      ],
      12,
      PART.head,
      3,
      "z",
    );
    // The veil, falling from the comb over the back of the head to the shoulders.
    tube(
      b,
      [
        { at: [0, 0.99, -0.07], rx: 0.07, rz: 0.03 },
        { at: [0, 0.84, -0.09], rx: 0.13, rz: 0.09 },
        { at: [0, 0.62, -0.1], rx: 0.2, rz: 0.12 },
      ],
      12,
      PART.head,
      0,
    );
  } else if (kind === "hat") {
    tube(
      b,
      [
        { at: [0, 0.84, 0], rx: 0.2, rz: 0.2 },
        { at: [0, 0.855, 0], rx: 0.19, rz: 0.19 },
      ],
      14,
      PART.head,
      0,
    );
    tube(
      b,
      [
        { at: [0, 0.85, 0], rx: 0.1, rz: 0.1 },
        { at: [0, 0.94, 0], rx: 0.095, rz: 0.095 },
      ],
      12,
      PART.head,
      0,
    );
  } else {
    // A fan: a half disc of pleats, held up by the right hand in front of the chest.
    const start = b.positions.length / 3;
    b.positions.push(0.12, 0.34, 0.24);
    b.normals.push(0, 0, 1);
    b.parts.push(PART.fan);
    b.tones.push(0);
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * (0.1 + (0.8 * k) / 10);
      b.positions.push(0.12 + Math.cos(a) * 0.16, 0.34 + Math.sin(a) * 0.16, 0.24 + (k % 2) * 0.012);
      b.normals.push(0, 0, 1);
      b.parts.push(PART.fan);
      // Painted pleats: every other fold in the fan's second colour.
      b.tones.push(k % 2 ? 3 : 0);
    }
    for (let k = 0; k < 10; k++) b.index.push(start, start + 1 + k, start + 2 + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(b.positions, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(b.normals, 3));
  g.setAttribute("part", new THREE.Float32BufferAttribute(b.parts, 1));
  g.setAttribute("tone", new THREE.Float32BufferAttribute(b.tones, 1));
  g.setIndex(b.index);
  return g;
}

/* The shader: standing, arms and fans, from a person's two numbers and their own clock. */
const MOVE = /* glsl */ `
attribute float part;
attribute float tone;
attribute vec4 motion; // rise, arms, phase, fan
attribute vec3 clothes;
attribute vec3 second;
attribute vec3 skin;
attribute vec3 hair;
// How each person sits: leaning forward, tipped aside, head turned, and what they wear (0 a shirt, 1 a jacket, 2 polka dots).
attribute vec4 pose;
// Their build: shoulders broad or slight, a belly, and how each arm rests when not raised.
attribute vec4 build;
uniform float uTime;
varying vec3 vTint;
varying vec3 vSpot;
varying float vDots;

vec3 turnX(vec3 p, vec3 pivot, float a) {
  vec3 q = p - pivot;
  float c = cos(a), s = sin(a);
  return pivot + vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c);
}

vec3 turnY(vec3 p, vec3 pivot, float a) {
  vec3 q = p - pivot;
  float c = cos(a), s = sin(a);
  return pivot + vec3(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);
}

vec3 turnZ(vec3 p, vec3 pivot, float a) {
  vec3 q = p - pivot;
  float c = cos(a), s = sin(a);
  return pivot + vec3(q.x * c - q.y * s, q.x * s + q.y * c, q.z);
}
`;

const MOVE_VERTEX = /* glsl */ `
float rise = motion.x;
float arms = motion.y;
float phase = motion.z;
// Build: broader or slighter across the shoulders (the arms go with them), and a belly over the lap.
if (part < 0.5) {
  moved.x *= mix(1.0, build.x, smoothstep(0.3, 0.56, moved.y));
  moved.z += build.y * 0.065 * smoothstep(0.04, 0.16, moved.y) * (1.0 - smoothstep(0.3, 0.44, moved.y)) * smoothstep(-0.06, 0.08, moved.z);
}
if (part > 0.5 && part < 2.5) moved.x += sign(moved.x) * (build.x - 1.0) * 0.2;
vSpot = moved;
vDots = pose.w > 1.5 && tone < 0.5 ? 1.0 : 0.0;
// Standing: the thighs swing down from the hips, the body lifts.
if (part > 2.5 && part < 3.5) {
  moved = turnX(moved, vec3(0.0, 0.06, 0.0), rise * 1.45);
  objectNormal = turnX(objectNormal, vec3(0.0), rise * 1.45);
}
// Arms swing up from the shoulders and sway overhead.
if (part > 0.5 && part < 2.5) {
  float side = part < 1.5 ? -1.0 : 1.0;
  float sway = sin(uTime * 6.0 + phase) * 0.35 * arms;
  // At rest each arm keeps its own way of lying: hands forward on the knees or clasped, or back beside the hips.
  float rest = (side < 0.0 ? build.z : build.w) * (1.0 - arms);
  float lift = -arms * 2.7 + sway * side + rest;
  moved = turnX(moved, vec3(0.0, 0.56, -0.02), lift);
  objectNormal = turnX(objectNormal, vec3(0.0), lift);
  moved.x += side * arms * 0.06 * (moved.y - 0.56);
}
// A fan flutters in the right hand.
if (part > 4.5) moved = turnX(moved, vec3(0.0, 0.3, 0.24), sin(uTime * 9.0 + phase) * 0.35 * motion.w);
// The head turns to look about; the body leans and tips from the seat (less once standing).
if (part > 3.5 && part < 4.5) { moved = turnY(moved, vec3(0.0, 0.68, -0.01), pose.z); objectNormal = turnY(objectNormal, vec3(0.0), pose.z); }
if (part < 2.5 || (part > 3.5)) {
  float lean = pose.x * (1.0 - 0.6 * rise);
  moved = turnX(moved, vec3(0.0, 0.04, 0.0), lean);
  moved = turnZ(moved, vec3(0.0, 0.04, 0.0), pose.y);
  objectNormal = turnX(objectNormal, vec3(0.0), lean);
}
moved.y += rise * 0.42 * step(part, 2.5) + rise * 0.42 * step(3.5, part);
vTint = tone < 0.5 ? clothes : tone < 1.5 ? skin : tone < 2.5 ? hair : tone < 3.5 ? second : (pose.w > 0.5 && pose.w < 1.5 ? vec3(0.93, 0.9, 0.84) : clothes);
`;

/* Polka dots on a dress, in the dress's second colour's pale cousin: a lattice of spots on the body's own surface. */
const DOTS_FRAGMENT = /* glsl */ `
if (vDots > 0.5) {
  vec2 cell = vec2(atan(vSpot.x, vSpot.z) * 3.2, vSpot.y * 18.0);
  cell.x += step(1.0, mod(floor(cell.y), 2.0)) * 0.5;
  float spot = 1.0 - smoothstep(0.2, 0.27, length(fract(cell) - 0.5));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.92, 0.86), spot * 0.8);
}
`;

type Variant = { mesh: THREE.InstancedMesh; people: number[] };

const MUTED = new THREE.Color("#b8a890");

/** Whether someone fans themselves: most women and some men, on a summer afternoon. */
const fanning = (i: number, dress: boolean, summer: boolean) => summer && (dress ? (i * 17) % 2 === 0 : (i * 17) % 6 === 0);

/** Whether the person in a seat wears a dress: a steady choice from the seat's look and place. */
const isDress = (crowd: Crowd, i: number) => (crowd.look[i] * 7 + i) % 5 < 2;

/** The colour of an accessory: straw, black or cream hats; the flat hat black or grey; fans from the crowd's colours; mantillas black or white; red, white or yellow flowers. */
function extraColour(extra: Extra | undefined, look: number, palette: PosterPalette, i: number) {
  switch (extra) {
    case "hat":
      return ["#ecd28c", "#2c2724", "#f6efdf"][look % 3];
    case "flatHat":
      return look % 4 === 0 ? "#5a5550" : "#1c1918";
    case "fan":
      return palette.crowd[(look + 5) % palette.crowd.length];
    case "mantilla":
      return look % 2 === 0 ? "#1c1a1e" : "#f3ece0";
    case "flower":
      return ["#c8202a", "#c8202a", "#f3ece0", "#e8b630"][i % 4];
    default:
      return palette.crowd[look % palette.crowd.length];
  }
}

/** A steady random number per person and purpose, so everyone keeps their build and pose. */
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export class Crowd3D {
  readonly group = new THREE.Group();
  private readonly variants: Variant[] = [];
  private readonly material: THREE.MeshStandardMaterial;
  private readonly time = { value: 0 };

  constructor(
    private readonly crowd: Crowd,
    palette: PosterPalette,
    private readonly summer = true,
  ) {
    this.material = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide });
    this.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      // The normal turns with the arms before it is used, so the motion runs with the normal chunk and the position follows.
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${MOVE}`)
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\nvec3 moved = vec3(position);\n${MOVE_VERTEX}`)
        .replace("#include <begin_vertex>", "vec3 transformed = moved;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTint;\nvarying vec3 vSpot;\nvarying float vDots;")
        .replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb *= vTint;\n${DOTS_FRAGMENT}`);
    };
    this.material.customProgramCacheKey = () => "crowd-person";

    // Who sits where, in which build: a stable choice from each seat's look and place.
    const groups = new Map<string, number[]>();
    const extras: Record<Extra, number[]> = { hat: [], flatHat: [], fan: [], mantilla: [], flower: [] };
    for (let i = 0; i < crowd.count; i++) {
      const fine = crowd.rowOf[i] < NEAR_ROWS;
      const dress = isDress(crowd, i);
      const broad = (i * 13) % 3 === 0;
      const key = `${dress}/${broad}/${fine}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(i);
      // Some women near the sand wear the mantilla, as for a great afternoon, others a flower over the ear; nobody wears either with a hat.
      if (fine && dress && rand(i, 9) < 0.35) extras.mantilla.push(i);
      else if (dress && rand(i, 10) < 0.3) extras.flower.push(i);
      else if ((i * 31 + crowd.look[i]) % 7 < 2) (!dress && rand(i, 11) < 0.4 ? extras.flatHat : extras.hat).push(i);
      if (fanning(i, dress, summer)) extras.fan.push(i);
    }
    for (const [key, people] of groups) {
      const [dress, broad, fine] = key.split("/").map((x) => x === "true");
      this.variants.push(this.instanced(person(dress, broad, fine), people, palette));
    }
    for (const extra of ["hat", "flatHat", "fan", "mantilla", "flower"] as const) this.variants.push(this.instanced(accessory(extra), extras[extra], palette, extra));
    for (const v of this.variants) this.group.add(v.mesh);
    this.update();
  }

  private instanced(geometry: THREE.BufferGeometry, people: number[], palette: PosterPalette, extra?: Extra): Variant {
    const c = this.crowd;
    const n = people.length;
    const mesh = new THREE.InstancedMesh(geometry, this.material, Math.max(1, n));
    mesh.count = n;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    const clothes = new Float32Array(n * 3);
    const second = new Float32Array(n * 3);
    const skin = new Float32Array(n * 3);
    const hair = new Float32Array(n * 3);
    const motion = new Float32Array(n * 4);
    const pose = new Float32Array(n * 4);
    const build = new Float32Array(n * 4);
    const colour = new THREE.Color();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    people.forEach((i, k) => {
      const near = c.rowOf[i] < NEAR_ROWS;
      // Facing the middle of the ring, more or less: near the sand people turn to their neighbours and sit a little off the line of seats.
      const turn = (rand(i, 12) - 0.5) * (near ? 0.75 : 0.3);
      const a = c.azimuth[i] + (rand(i, 13) - 0.5) * (near ? 0.004 : 0.002);
      q.setFromAxisAngle(up, Math.atan2(-Math.cos(a), -Math.sin(a)) + turn);
      // Builds vary: broader or slighter, taller or shorter.
      const wide = 0.86 + rand(i, 1) * 0.34;
      const tall = 0.88 + rand(i, 2) * 0.22;
      m.compose(new THREE.Vector3(Math.cos(a) * c.radius[i], c.seat[i], Math.sin(a) * c.radius[i]), q, new THREE.Vector3(wide, tall, 0.9 + rand(i, 3) * 0.2));
      pose[k * 4] = (rand(i, 4) - 0.35) * 0.38;
      pose[k * 4 + 1] = (rand(i, 5) - 0.5) * 0.18;
      // The head turned further than the body, the other way now and then: talking, watching the bull, looking for someone.
      pose[k * 4 + 2] = (rand(i, 6) - 0.5) * 1.1 - turn * 0.6;
      // About a third of the men wear a jacket over a pale shirt; some dresses near the sand have polka dots (further up they would only speckle).
      pose[k * 4 + 3] = isDress(c, i) ? (near && rand(i, 7) < 0.35 ? 2 : 0) : rand(i, 7) < 0.35 ? 1 : 0;
      build[k * 4] = 0.84 + rand(i, 14) * 0.36;
      build[k * 4 + 1] = rand(i, 15) < 0.3 ? 0.5 + rand(i, 16) * 0.5 : 0;
      // Arms: forward to the knees or clasped in the lap (negative), back beside the hips (positive), each its own way.
      build[k * 4 + 2] = (rand(i, 17) - 0.6) * 0.9;
      build[k * 4 + 3] = rand(i, 18) < 0.5 ? build[k * 4 + 2] : (rand(i, 19) - 0.6) * 0.9;
      // A fan is held up in front of the chest.
      if (fanning(i, isDress(c, i), this.summer)) build[k * 4 + 3] = -0.3;
      mesh.setMatrixAt(k, m);
      const look = c.look[i];
      colour.set(extraColour(extra, look, palette, i));
      // Softened towards a warm grey: thousands of saturated shirts would shout over the ring.
      colour.lerp(MUTED, extra === "flower" ? 0.08 : 0.28).toArray(clothes, k * 3);
      if (extra === "mantilla") colour.set("#6a3c22").toArray(second, k * 3);
      else if (extra === "fan") colour.set(palette.crowd[(look * 3 + 2) % palette.crowd.length]).lerp(new THREE.Color("#f4ecdc"), 0.35).toArray(second, k * 3);
      else if (extra === "flower") colour.set("#3f6a32").toArray(second, k * 3);
      else if (extra === "flatHat") colour.set("#1a1716").toArray(second, k * 3);
      else colour.set(palette.crowd[(look * 5 + 3) % palette.crowd.length]).lerp(new THREE.Color("#3a3640"), 0.45).toArray(second, k * 3);
      colour.set(SKIN[(i * 11) % SKIN.length]).toArray(skin, k * 3);
      colour.set(HAIR[(i * 3) % HAIR.length]).toArray(hair, k * 3);
      motion[k * 4 + 2] = c.phase[i];
      motion[k * 4 + 3] = extra === "fan" ? 1 : 0;
    });
    geometry.setAttribute("clothes", new THREE.InstancedBufferAttribute(clothes, 3));
    geometry.setAttribute("second", new THREE.InstancedBufferAttribute(second, 3));
    geometry.setAttribute("skin", new THREE.InstancedBufferAttribute(skin, 3));
    geometry.setAttribute("hair", new THREE.InstancedBufferAttribute(hair, 3));
    geometry.setAttribute("pose", new THREE.InstancedBufferAttribute(pose, 4));
    geometry.setAttribute("build", new THREE.InstancedBufferAttribute(build, 4));
    const motionAttr = new THREE.InstancedBufferAttribute(motion, 4);
    motionAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("motion", motionAttr);
    mesh.instanceMatrix.needsUpdate = true;
    // The instances span the whole plaza; the mesh's own bounds would cull them by mistake.
    mesh.frustumCulled = false;
    return { mesh, people };
  }

  /** Copies each person's rise and arms into the shader's inputs. */
  update(time = 0) {
    this.time.value = time;
    const c = this.crowd;
    for (const v of this.variants) {
      const attr = v.mesh.geometry.getAttribute("motion") as THREE.InstancedBufferAttribute;
      const a = attr.array as Float32Array;
      v.people.forEach((i, k) => {
        a[k * 4] = c.rise[i];
        a[k * 4 + 1] = c.arms[i];
      });
      attr.needsUpdate = true;
    }
  }

  dispose() {
    for (const v of this.variants) v.mesh.geometry.dispose();
    this.material.dispose();
  }
}
