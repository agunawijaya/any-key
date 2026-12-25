import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * Tools for modelling miniatures in code. Living things are sculpted: soft
 * volumes that melt into each other like clay, then turned into one smooth
 * mesh with the paint already in its vertices. The ground of each diorama is
 * a rounded block cut out of a landscape, its layers showing at the sides.
 */

export type Vec3 = [number, number, number];
/** One soft volume: its distance field, its paint, and how widely it melts into the others. */
export type Part = { k: number; color: Vec3; at: (x: number, y: number, z: number) => number };
type Spot = { x: number; y: number; z: number; rx?: number; ry?: number; rz?: number; s?: number; sx?: number; sy?: number; sz?: number; color?: string };
type Paint = (x: number, y: number, z: number, color: Vec3, normal: Vec3) => Vec3;

/**
 * What every diorama hands to the keyboard. `glow` lists the materials that
 * shine by themselves, to be turned up at night; `lamp` is the colour of the
 * light that falls on it when it is picked after dark.
 */
export type Diorama = {
  group: THREE.Group;
  lamp: string;
  glow?: THREE.MeshStandardMaterial[];
  /** The moment to hold when motion is reduced, if the first one would not do. */
  still?: number;
  step: (dt: number, time: number) => void;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(0, 1, x - xi);
  const v = smooth(0, 1, y - yi);
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}

export const rgb = (hex: string): Vec3 => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
/** The same colour, lighter or darker. */
export const tint = (c: Vec3, by: number): Vec3 => [c[0] * by, c[1] * by, c[2] * by];
export const v2 = ([x, y]: number[]) => new THREE.Vector2(x, y);
export const blend = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/* ---------- Clay ---------- */

/** An egg: centre, radii, and how softly it melts into what is already there. */
export const egg = (c: Vec3, r: Vec3, color: string, k = 0.03): Part => ({
  k,
  color: rgb(color),
  at(x, y, z) {
    const px = (x - c[0]) / r[0];
    const py = (y - c[1]) / r[1];
    const pz = (z - c[2]) / r[2];
    const k0 = Math.hypot(px, py, pz);
    const k1 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
    return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  },
});

/** A limb from a to b, thick at one end and thin at the other. */
export const limb = (a: Vec3, b: Vec3, ra: number, rb: number, color: string, k = 0.03): Part => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return {
    k,
    color: rgb(color),
    at(x, y, z) {
      const px = x - a[0];
      const py = y - a[1];
      const pz = z - a[2];
      const t = clamp((px * d[0] + py * d[1] + pz * d[2]) / len2);
      return Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - mix(ra, rb, t);
    },
  };
};

function fieldOf(parts: Part[]) {
  return (x: number, y: number, z: number, out?: Vec3) => {
    let d = 1e9;
    let r = 0;
    let g = 0;
    let b = 0;
    for (const part of parts) {
      const di = part.at(x, y, z);
      const h = clamp(0.5 + (0.5 * (d - di)) / part.k);
      d = mix(d, di, h) - part.k * h * (1 - h);
      if (out) {
        // The paint changes over a much shorter distance than the clay does, so markings stay crisp.
        const p = clamp(0.5 + (h - 0.5) * 3);
        r = mix(r, part.color[0], p);
        g = mix(g, part.color[1], p);
        b = mix(b, part.color[2], p);
      }
    }
    if (out) {
      out[0] = r;
      out[1] = g;
      out[2] = b;
    }
    return d;
  };
}

/**
 * Turns clay into a mesh (surface nets on a grid of `cell`-sized cubes).
 * `paint(x, y, z, color)` may change the colour of any point afterwards.
 */
export function sculpt(parts: Part[], { min, max, cell, paint }: { min: Vec3; max: Vec3; cell: number; paint?: Paint }) {
  const field = fieldOf(parts);
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1;
  const ny = Math.ceil((max[1] - min[1]) / cell) + 1;
  const nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const value = new Float32Array(nx * ny * nz).fill(1);

  // Measure in blocks first and skip those too far from the surface to matter.
  const B = 6;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const half = (B * cell) / 2;
        const middle = field(min[0] + i * cell + half, min[1] + j * cell + half, min[2] + k * cell + half);
        const far = Math.abs(middle) > half * 3.2;
        for (let c = k; c < Math.min(nz, k + B); c++)
          for (let b = j; b < Math.min(ny, j + B); b++)
            for (let a = i; a < Math.min(nx, i + B); a++) value[at(a, b, c)] = far ? middle : field(min[0] + a * cell, min[1] + b * cell, min[2] + c * cell);
      }

  const index = new Int32Array(nx * ny * nz).fill(-1);
  const position: number[] = [];
  const corners: Vec3[] = [];
  for (let c = 0; c < 8; c++) corners.push([c & 1, (c >> 1) & 1, (c >> 2) & 1]);
  const edges: [number, number][] = [];
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if ([1, 2, 4].includes(a ^ b)) edges.push([a, b]);

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const v = corners.map(([a, b, c]) => value[at(i + a, j + b, k + c)]);
        const inside = v.filter((n) => n < 0).length;
        if (inside === 0 || inside === 8) continue;
        let x = 0;
        let y = 0;
        let z = 0;
        let n = 0;
        for (const [a, b] of edges) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          x += mix(corners[a][0], corners[b][0], t);
          y += mix(corners[a][1], corners[b][1], t);
          z += mix(corners[a][2], corners[b][2], t);
          n++;
        }
        index[at(i, j, k)] = position.length / 3;
        position.push(min[0] + (i + x / n) * cell, min[1] + (j + y / n) * cell, min[2] + (k + z / n) * cell);
      }

  const faces: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (flip) faces.push(a, c, b, a, d, c);
    else faces.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = value[at(i, j, k)] < 0;
        if (here !== value[at(i + 1, j, k)] < 0) quad(index[at(i, j - 1, k - 1)], index[at(i, j, k - 1)], index[at(i, j, k)], index[at(i, j - 1, k)], !here);
        if (here !== value[at(i, j + 1, k)] < 0) quad(index[at(i - 1, j, k - 1)], index[at(i - 1, j, k)], index[at(i, j, k)], index[at(i, j, k - 1)], !here);
        if (here !== value[at(i, j, k + 1)] < 0) quad(index[at(i - 1, j - 1, k)], index[at(i, j - 1, k)], index[at(i, j, k)], index[at(i - 1, j, k)], !here);
      }

  const normal: number[] = [];
  const color: number[] = [];
  const e = cell * 0.6;
  const out: Vec3 = [0, 0, 0];
  for (let p = 0; p < position.length; p += 3) {
    const [x, y, z] = [position[p], position[p + 1], position[p + 2]];
    const gx = field(x + e, y, z) - field(x - e, y, z);
    const gy = field(x, y + e, z) - field(x, y - e, z);
    const gz = field(x, y, z + e) - field(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    normal.push(gx / l, gy / l, gz / l);
    field(x, y, z, out);
    const painted = paint ? paint(x, y, z, [...out], [gx / l, gy / l, gz / l]) : out;
    color.push(painted[0], painted[1], painted[2]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(faces);
  return geometry;
}

/* ---------- A block of landscape ---------- */

/** The corners and edges of a rounded rectangle, as points walked once round it. */
export function roundedOutline(w: number, d: number, r: number, perCorner = 7) {
  const points: [number, number][] = [];
  const cx = w / 2 - r;
  const cz = d / 2 - r;
  [
    [cx, cz, 0],
    [-cx, cz, 1],
    [-cx, -cz, 2],
    [cx, -cz, 3],
  ].forEach(([x, z, q]) => {
    for (let i = 0; i <= perCorner; i++) {
      const a = (q + i / perCorner) * (Math.PI / 2);
      points.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
  });
  return points;
}

/** The same outline with extra points along the straight sides, for a landscape that needs them. */
function denseOutline(w: number, d: number, r: number) {
  const base = roundedOutline(w, d, r, 6);
  const out: [number, number][] = [];
  base.forEach((p, i) => {
    const q = base[(i + 1) % base.length];
    const steps = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.03));
    for (let s = 0; s < steps; s++) out.push([mix(p[0], q[0], s / steps), mix(p[1], q[1], s / steps)]);
  });
  return out;
}

export const BLOCK = 0.84;

/**
 * A rounded block of ground. `height(x, z)` and `color(x, z, y)` describe its
 * surface, `strata` the layers seen at the cut sides, from the top down.
 */
export function landscape({
  height,
  color,
  strata,
  depth = 0.09,
  rings = 30,
  plan = [BLOCK, BLOCK, 0.12],
  roughness = 0.92,
}: {
  height: (x: number, z: number) => number;
  color: (x: number, z: number, y: number) => Vec3;
  strata: string[];
  depth?: number;
  rings?: number;
  /** Width, depth and corner radius of the block. */
  plan?: Vec3;
  roughness?: number;
}) {
  const outline = denseOutline(...plan);
  const m = outline.length;
  const position: number[] = [];
  const colors: number[] = [];
  const faces: number[] = [];
  const spots: [number, number][] = [[0, 0]];
  for (let i = 1; i <= rings; i++) for (const [x, z] of outline) spots.push([(x * i) / rings, (z * i) / rings]);
  spots.forEach(([x, z]) => {
    const y = height(x, z);
    position.push(x, y, z);
    colors.push(...color(x, z, y));
  });
  for (let j = 0; j < m; j++) faces.push(0, 1 + ((j + 1) % m), 1 + j);
  for (let i = 1; i < rings; i++)
    for (let j = 0; j < m; j++) {
      const a = 1 + (i - 1) * m + j;
      const b = 1 + (i - 1) * m + ((j + 1) % m);
      faces.push(a, b, a + m, b, b + m, a + m);
    }

  const top = new THREE.BufferGeometry();
  top.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  top.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  top.setIndex(faces);
  top.computeVertexNormals();

  // The cut sides: the layers wander a little, as earth does.
  const levels = 12;
  const sidePosition: number[] = [];
  const sideColor: number[] = [];
  const sideFaces: number[] = [];
  const layers = strata.map(rgb);
  for (let l = 0; l <= levels; l++)
    outline.forEach(([x, z], j) => {
      const y = mix(height(x, z), -depth, l / levels);
      sidePosition.push(x, y, z);
      const wander = (noise(j * 0.17, 3.1) - 0.5) * 0.9;
      const layer = clamp((l / levels) * layers.length + wander * (l > 1 ? 1 : 0), 0, layers.length - 0.01);
      const grit = 0.88 + noise(j * 0.9, l * 1.7) * 0.24;
      sideColor.push(...layers[Math.floor(layer)].map((c) => c * grit));
    });
  for (let l = 0; l < levels; l++)
    for (let j = 0; j < m; j++) {
      const a = l * m + j;
      const b = l * m + ((j + 1) % m);
      sideFaces.push(a, b, a + m, b, b + m, a + m);
    }
  const side = new THREE.BufferGeometry();
  side.setAttribute("position", new THREE.Float32BufferAttribute(sidePosition, 3));
  side.setAttribute("color", new THREE.Float32BufferAttribute(sideColor, 3));
  side.setIndex(sideFaces);
  side.computeVertexNormals();

  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const surface = live(new THREE.Mesh(top, paint));
  const cut = live(new THREE.Mesh(side, paint));
  surface.receiveShadow = cut.receiveShadow = true;
  surface.castShadow = true;
  group.add(surface, cut);

  /** Re-reads the height and colour functions, for ground that moves. */
  const refresh = () => {
    const p = top.attributes.position;
    const c = top.attributes.color;
    spots.forEach(([x, z], i) => {
      const y = height(x, z);
      p.setY(i, y);
      c.setXYZ(i, ...color(x, z, y));
    });
    p.needsUpdate = c.needsUpdate = true;
    top.computeVertexNormals();
    const s = side.attributes.position;
    for (let l = 0; l <= levels; l++) outline.forEach(([x, z], j) => s.setY(l * m + j, mix(height(x, z), -depth, l / levels)));
    s.needsUpdate = true;
  };
  return { group, refresh };
}

/* ---------- Small things ---------- */

const enamels = new Map<string, THREE.MeshPhysicalMaterial>();

/** Glossy model paint. The same pot of paint is shared by everything that asks for it. */
export function enamel(color: string, options: THREE.MeshPhysicalMaterialParameters = {}) {
  const make = () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, ...options });
  // Anything see-through fades by itself, so it gets its own.
  if (options.transparent) return make();
  const pot = JSON.stringify([color, options]);
  let paint = enamels.get(pot);
  if (!paint) enamels.set(pot, (paint = make()));
  return paint;
}
export const clay = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, clearcoat: 0.2, clearcoatRoughness: 0.5 });

export function solid<G extends THREE.BufferGeometry, M extends THREE.Material>(geometry: G, material: M, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export const scatter = (geometry: THREE.BufferGeometry, material: THREE.Material, places: Spot[]) => {
  const mesh = new THREE.InstancedMesh(geometry, material, places.length);
  const dummy = new THREE.Object3D();
  places.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    dummy.scale.set(p.sx ?? p.s ?? 1, p.sy ?? p.s ?? 1, p.sz ?? p.s ?? 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (p.color) mesh.setColorAt(i, new THREE.Color(p.color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

/** Blades of grass over the places `where(x, z)` allows. */
export function grass({
  count,
  seed,
  height,
  where,
  colors = ["#5d8f3a", "#74a848", "#8dbf57", "#4c7a31"],
}: {
  count: number;
  seed: number;
  height: (x: number, z: number) => number;
  where: (x: number, z: number) => boolean;
  colors?: string[];
}) {
  const next = seeded(seed);
  const blade = new THREE.ConeGeometry(0.0055, 0.05, 3);
  blade.translate(0, 0.02, 0);
  const places: Spot[] = [];
  for (let tries = 0; places.length < count && tries < count * 6; tries++) {
    const x = (next() - 0.5) * (BLOCK - 0.05);
    const z = (next() - 0.5) * (BLOCK - 0.05);
    if (Math.hypot(Math.max(0, Math.abs(x) - 0.28), Math.max(0, Math.abs(z) - 0.28)) > 0.11 || !where(x, z)) continue;
    places.push({ x, y: height(x, z), z, rx: (next() - 0.5) * 0.7, ry: next() * 6, rz: (next() - 0.5) * 0.7, sx: 1, sz: 1, sy: 0.6 + next() * 0.8, color: colors[Math.floor(next() * colors.length)] });
  }
  return scatter(blade, new THREE.MeshStandardMaterial({ roughness: 0.8 }), places);
}

/** A leafy shrub, sculpted from many small tufts. */
export function shrubGeometry(seed: number, dark = "#38602a", light = "#7fae4a") {
  const next = seeded(seed);
  const parts = [egg([0, 0.05, 0], [0.075, 0.06, 0.075], dark, 0.01)];
  for (let i = 0; i < 26; i++) {
    const a = next() * Math.PI * 2;
    const up = next();
    const r = 0.078 * Math.sqrt(1 - up * up * 0.8);
    parts.push(egg([Math.cos(a) * r, 0.035 + up * 0.075, Math.sin(a) * r], [0.024, 0.021, 0.024], up > 0.55 ? light : "#5b8a39", 0.005));
  }
  return sculpt(parts, { min: [-0.13, -0.03, -0.13], max: [0.13, 0.16, 0.13], cell: 0.0062 });
}

/** A round puff of smoke or a flash that lives for a moment; `play()` starts it. */
export function puff(color: string, { size = 0.1, life = 0.9, rise = 0.12, drift = [0, 0], glow = false } = {}) {
  const material = glow
    ? new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    : new THREE.MeshStandardMaterial({ color, transparent: true, depthWrite: false, roughness: 1 });
  const mesh = live(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), material));
  mesh.visible = false;
  let age = Infinity;
  const from = new THREE.Vector3();
  return {
    mesh,
    play(at: THREE.Vector3, delay = 0) {
      from.copy(at);
      age = -delay;
    },
    step(dt: number) {
      age += dt;
      const t = age / life;
      mesh.visible = t > 0 && t < 1;
      if (!mesh.visible) return;
      const out = 1 - (1 - t) ** 3;
      mesh.scale.setScalar(size * (0.25 + 0.75 * out));
      mesh.position.set(from.x + drift[0] * out, from.y + rise * out, from.z + drift[1] * out);
      material.opacity = (1 - t) * (glow ? 1 : 0.75);
    },
  };
}

/* ---------- Putting it together ---------- */

/** Marks a mesh that moves by itself, so `settle` leaves it alone. */
export function live<T extends THREE.Object3D>(object: T): T {
  object.userData.live = true;
  return object;
}

/**
 * Glues together everything in a group that never moves against its
 * neighbours, one mesh per paint. A tank is a hundred parts to build and a
 * handful to draw. Groups inside are settled on their own, since they may turn.
 */
export function settle(group: THREE.Object3D) {
  const byPaint = new Map<THREE.Material, THREE.Mesh[]>();
  for (const child of [...group.children]) {
    if (child instanceof THREE.Mesh && !(child instanceof THREE.InstancedMesh) && !child.children.length && !child.userData.live && !Array.isArray(child.material)) {
      const same = byPaint.get(child.material) ?? [];
      same.push(child);
      byPaint.set(child.material, same);
    } else settle(child);
  }
  for (const [paint, meshes] of byPaint) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      mesh.updateMatrix();
      const part = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return part.applyMatrix4(mesh.matrix);
    });
    const shared = Object.keys(parts[0].attributes).filter((name) => parts.every((part) => part.attributes[name]));
    for (const part of parts) for (const name of Object.keys(part.attributes)) if (!shared.includes(name)) part.deleteAttribute(name);
    group.add(solid(mergeGeometries(parts), paint));
    group.remove(...meshes);
  }
}
