import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createRng } from "@/lib/kit/rng";
import type { Hue, Pane, Tint } from "@/lib/pane-and-simple/table";

/* The things that stand on the table: stained-glass panes, the marble, and the glass flowers it lights. */

export const PANE = { half: 0.62, straight: 0.82, arch: 0.4 };
export const PANE_HEIGHT = PANE.straight + PANE.arch;

/* ---------- The glass itself ---------- */

/** Warm glass leans one way, cool glass the other, so the table can be read at a glance. */
const WARM = [
  ["#ff5a36", "#ff9a3d", "#ffd45c", "#e2224b"],
  ["#ff3f6e", "#ff8aa0", "#ffc27a", "#c4164f"],
  ["#ffb52e", "#ffe08a", "#ff7a2b", "#f04a24"],
  ["#f0325a", "#ff7a59", "#ffcf6b", "#a81245"],
  ["#ff8433", "#ffc24f", "#ff5647", "#ffe9a8"],
  ["#ff4d8d", "#ffa3b5", "#ff7d4d", "#d61f69"],
];
const COOL = [
  ["#1f6bff", "#4fb0ff", "#9be1ff", "#2336c9"],
  ["#00a99a", "#4fd8bf", "#b4f2d9", "#00708f"],
  ["#6a4bff", "#9d86ff", "#5cc3ff", "#3a22c4"],
  ["#0d8ee0", "#4ad0e8", "#c2f5f0", "#1450b8"],
  ["#12a36b", "#6fdc9a", "#d2f59f", "#0a7382"],
  ["#4456ff", "#7fa2ff", "#b9a6ff", "#1f8fd6"],
];
/** The puzzles' glass: two windows of each colour. */
const STAINED: { [tint in Tint]: string[][] } = {
  red: [
    ["#e5263c", "#ff5a5f", "#c0142f", "#ff8f8a"],
    ["#d81f36", "#ff6d62", "#f03a49", "#a80f28"],
  ],
  yellow: [
    ["#ffc21a", "#ffe07a", "#f5a800", "#fff0b0"],
    ["#ffb700", "#ffd75c", "#ffe9a0", "#eb9a00"],
  ],
  blue: [
    ["#2467ff", "#6fa4ff", "#1740c9", "#a9ccff"],
    ["#1b55e8", "#4d8dff", "#8fbcff", "#122fa6"],
  ],
};
const TINTS = Object.keys(STAINED) as Tint[];

/** What a flower or the marble shows for each colour. */
export const HUES: { [hue in Hue]: string } = { red: "#e5263c", yellow: "#ffc21a", blue: "#2467ff", orange: "#ff7a1a", green: "#1fae5a", purple: "#8a3ffc" };
/** Duel: the left player's flowers, and the right player's. */
export const SIDES = ["#ff4d86", "#3f97ff"] as const;

const PALETTES = [...WARM, ...COOL, ...TINTS.flatMap((tint) => STAINED[tint])];
const SHEET_COLS = 3;
export const SHEET_ROWS = PALETTES.length / SHEET_COLS;

type Look = Pick<Pane, "lean" | "look" | "tint" | "owner">;

/** Which window on the sheet a pane has: its colour's in a stained puzzle, its owner's in a duel, else by the way it leans. */
export function windowOf({ lean, look, tint, owner }: Look) {
  if (tint) return 12 + TINTS.indexOf(tint) * 2 + (look % 2);
  return look + ((owner === undefined ? lean === "\\" : owner === 1) ? 6 : 0);
}
export const colourOf = (pane: Look) => PALETTES[windowOf(pane)][0];

const CELL = 256;
const LEAD = "#0b0a10";

/** One leaded design in a 256-square; the arch cuts the top corners off later. */
type Pen = CanvasRenderingContext2D;
type Shade = (n: number) => string;
const DESIGNS: ((g: Pen, colour: Shade) => void)[] = [
  // A sun coming up behind the sill.
  (g, colour) => {
    for (let ring = 0; ring < 4; ring++) {
      const rays = 9;
      for (let i = 0; i < rays; i++) {
        const from = -Math.PI + (i / rays) * Math.PI;
        piece(g, colour(ring + i), () => {
          g.arc(128, 262, 330 - ring * 78, from, from + Math.PI / rays);
          g.lineTo(128, 262);
        });
      }
    }
    piece(g, colour(2), () => g.arc(128, 262, 58, 0, 7));
  },
  // Fish scales.
  (g, colour) => {
    for (let y = -1; y < 7; y++) for (let x = -1; x < 6; x++) piece(g, colour(x * 2 + y * 3), () => g.arc(x * 58 + (y % 2 ? 29 : 0), y * 42 + 10, 40, 0, 7));
  },
  // Lozenges with a jewel in the middle.
  (g, colour) => {
    for (let y = -1; y < 6; y++)
      for (let x = -1; x < 5; x++) {
        const cx = x * 72 + (y % 2 ? 36 : 0) + 20;
        const cy = y * 52 + 24;
        piece(g, colour(x + y * 2), () => diamond(g, cx, cy, 36, 52));
      }
    piece(g, colour(1), () => g.arc(128, 128, 40, 0, 7));
    piece(g, colour(3), () => g.arc(128, 128, 20, 0, 7));
  },
  // A tulip between two leaves.
  (g, colour) => {
    g.fillStyle = colour(1);
    g.fillRect(0, 0, CELL, CELL);
    for (const x of [0, 86, 170]) piece(g, colour(x ? 1 : 2), () => g.rect(x, 0, 86, CELL));
    for (const s of [-1, 1]) {
      piece(g, colour(3), () => {
        g.moveTo(128, 256);
        g.quadraticCurveTo(128 + s * 118, 220, 128 + s * 96, 116);
        g.quadraticCurveTo(128 + s * 26, 160, 128, 256);
      });
      piece(g, colour(0), () => {
        g.moveTo(128, 152);
        g.quadraticCurveTo(128 + s * 74, 130, 128 + s * 54, 38);
        g.quadraticCurveTo(128 + s * 20, 60, 128, 152);
      });
    }
    piece(g, colour(2), () => {
      g.moveTo(128, 152);
      g.quadraticCurveTo(84, 90, 128, 30);
      g.quadraticCurveTo(172, 90, 128, 152);
    });
  },
  // Waves.
  (g, colour) => {
    for (let i = 0; i < 7; i++)
      piece(g, colour(i), () => {
        const y = i * 40 - 20;
        g.moveTo(-10, y);
        g.bezierCurveTo(60, y - 50, 90, y + 60, 150, y + 8);
        g.bezierCurveTo(200, y - 40, 230, y + 30, 270, y);
        g.lineTo(270, 270);
        g.lineTo(-10, 270);
      });
    piece(g, colour(5), () => g.arc(182, 62, 26, 0, 7));
  },
  // A rose window.
  (g, colour) => {
    piece(g, colour(3), () => g.rect(0, 0, CELL, CELL));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      piece(g, colour(i % 2), () => g.ellipse(128 + Math.cos(a) * 68, 132 + Math.sin(a) * 68, 54, 28, a, 0, 7));
    }
    piece(g, colour(2), () => g.arc(128, 132, 32, 0, 7));
  },
];

function piece(g: Pen, fill: string, path: () => void) {
  g.beginPath();
  path();
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.stroke();
}

function diamond(g: Pen, x: number, y: number, w: number, h: number) {
  g.moveTo(x, y - h);
  g.lineTo(x + w, y);
  g.lineTo(x, y + h);
  g.lineTo(x - w, y);
}

/** Every window on one sheet, three to a row from the bottom up. */
function paintSheet() {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * SHEET_COLS;
  canvas.height = CELL * SHEET_ROWS;
  const g = canvas.getContext("2d")!;
  const random = createRng("pane-and-simple/sheet").float;
  PALETTES.forEach((shades, i) => {
    g.save();
    g.beginPath();
    g.rect((i % 3) * CELL, canvas.height - (Math.floor(i / 3) + 1) * CELL, CELL, CELL);
    g.clip();
    g.translate((i % 3) * CELL, canvas.height - (Math.floor(i / 3) + 1) * CELL);
    g.strokeStyle = LEAD;
    g.lineWidth = 8;
    DESIGNS[i % 6](g, (n) => tone(shades[((n % 4) + 4) % 4], (random() - 0.5) * 0.16));
    // Hand-blown glass is never even: seeds and streaks.
    for (let k = 0; k < 40; k++) {
      g.fillStyle = `rgb(255 255 255 / ${random() * 0.14})`;
      g.beginPath();
      g.ellipse(random() * CELL, random() * CELL, 2 + random() * 22, 1 + random() * 3, -0.5, 0, 7);
      g.fill();
    }
    g.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const tone = (hex: string, by: number) => "#" + new THREE.Color(hex).offsetHSL(by * 0.12, 0, by).getHexString();

let painted: THREE.CanvasTexture | null = null;
/** Painted once, the first time a pane is built. */
export const sheet = () => (painted ??= paintSheet());
/** The outline of a pane: straight sides under a flattened arch. */
function outline(inset = 0) {
  const w = PANE.half - inset;
  const shape = new THREE.Shape();
  shape.moveTo(-w, inset);
  shape.lineTo(w, inset);
  shape.lineTo(w, PANE.straight);
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    shape.lineTo(Math.cos(a) * w, PANE.straight + Math.sin(a) * (PANE.arch - inset));
  }
  return shape;
}

function glassGeometry(index: number) {
  const geometry = new THREE.ExtrudeGeometry(outline(0.02), { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 4 });
  geometry.translate(0, 0, -0.025);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = THREE.MathUtils.clamp(position.getX(i) / PANE.half / 2 + 0.5, 0.004, 0.996);
    const v = THREE.MathUtils.clamp(position.getY(i) / PANE_HEIGHT, 0.004, 0.996);
    uv.setXY(i, ((index % 3) + u) / 3, (Math.floor(index / 3) + v) / SHEET_ROWS);
  }
  return geometry;
}

function frameGeometry() {
  const points = outline(0).getPoints().map((p) => new THREE.Vector3(p.x, p.y + 0.02, 0));
  const parts: THREE.BufferGeometry[] = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true, "catmullrom", 0), 110, 0.032, 8, true)];
  for (const s of [-1, 1]) {
    parts.push(new THREE.CylinderGeometry(0.05, 0.085, 0.09, 14).translate(s * PANE.half, 0.045, 0));
    parts.push(new THREE.SphereGeometry(0.058, 14, 10).translate(s * PANE.half, PANE.straight + 0.03, 0));
  }
  parts.push(new THREE.SphereGeometry(0.05, 14, 10).translate(0, PANE_HEIGHT + 0.06, 0));
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}

const windows = Array.from({ length: PALETTES.length }, (_, i) => glassGeometry(i));
const frame = frameGeometry();
const lead = new THREE.MeshStandardMaterial({ color: "#8a6a35", metalness: 1, roughness: 0.34 });
const givenLead = new THREE.MeshStandardMaterial({ color: "#c9ccd6", metalness: 1, roughness: 0.28 });

/** A standing pane and its reflection in the tabletop. */
export function buildPane(pane: Pane) {
  const glass = new THREE.MeshPhysicalMaterial({ map: sheet(), emissiveMap: sheet(), emissive: "#ffffff", emissiveIntensity: 0.3, transparent: true, opacity: 0.86, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const stand = () => {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(windows[windowOf(pane)], glass), new THREE.Mesh(frame, pane.fixed ? givenLead : lead));
    group.rotation.order = "YXZ";
    group.rotation.y = pane.lean === "/" ? Math.PI / 4 : -Math.PI / 4;
    return group;
  };
  return { ...twin(stand), glass };
}

/** The same thing twice: once standing, once hanging upside down in the polish. */
export function twin<T extends THREE.Object3D>(make: () => T) {
  const above = make();
  const below = make();
  below.traverse((o) => (o.renderOrder = -2));
  return { above, below };
}

/** White fractures across a pane that has been struck; the second knock adds more. */
export function crack(above: THREE.Object3D, knocks: number) {
  const random = createRng(`${knocks}/${above.position.x}/${above.position.z}`).float;
  const points: number[] = [];
  const from = [(random() - 0.5) * 0.4, 0.3 + random() * 0.35];
  for (let i = 0; i < 4 + knocks * 3; i++) {
    let [x, y] = from;
    let a = random() * 7;
    for (let k = 0; k < 4; k++) {
      const next = [x + Math.cos(a) * 0.13, y + Math.sin(a) * 0.13];
      if (Math.abs(next[0]) > 0.55 || next[1] < 0.05 || next[1] > 0.78) break;
      for (const z of [0.045, -0.045]) points.push(x, y, z, next[0], next[1], z);
      [x, y] = next;
      a += (random() - 0.5) * 1.5;
    }
  }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3)), new THREE.LineBasicMaterial({ color: "#ffffff" }));
  above.add(lines);
}

/* ---------- The marble ---------- */

export const MARBLE = 0.29;

export function buildMarble() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff8ea";
  g.fillRect(0, 0, 512, 256);
  const swirls = ["#ff4d6d", "#ffb52e", "#1f8fff", "#20c5a0", "#7a5bff"];
  swirls.forEach((colour, i) => {
    g.strokeStyle = colour;
    g.lineWidth = 42;
    for (const shift of [-512, 0, 512]) {
      g.beginPath();
      for (let y = -10; y <= 266; y += 6) g.lineTo(i * 102 + 40 + shift + Math.sin(y / 40 + i) * 34 + y * 0.35, y);
      g.stroke();
    }
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const paint = new THREE.MeshPhysicalMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.4, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 });
  const ball = new THREE.SphereGeometry(MARBLE, 40, 28);
  return { ...twin(() => new THREE.Mesh(ball, paint)), paint };
}

/* ---------- The glass flowers ---------- */

/** One petal: a slim shell that curls outwards at its tip, hinged at the origin. */
function petalGeometry() {
  const geometry = new THREE.PlaneGeometry(1, 1, 8, 12);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i) * 2;
    const up = position.getY(i) + 0.5;
    const width = Math.sin(Math.PI * Math.min(1, up * 0.86 + 0.13)) ** 0.8 * 0.17;
    const belly = Math.sin(up * Math.PI) * 0.12;
    position.setXYZ(i, across * width, up * 0.52, belly - across * across * 0.055 * (1 - up * 0.4));
  }
  geometry.computeVertexNormals();
  return geometry;
}

const petal = petalGeometry();
const foot = new THREE.MeshPhysicalMaterial({ color: "#2fae7a", emissive: "#1d8a5c", emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide });

/** A stalk with three blades of leaf curling out from its foot. */
function stemGeometry() {
  const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.024, 0.036, 0.3, 10).translate(0, 0.15, 0), new THREE.SphereGeometry(0.06, 16, 10).scale(1, 0.7, 1).translate(0, 0.29, 0)];
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.PlaneGeometry(1, 1, 4, 10);
    const { position } = blade.attributes;
    for (let k = 0; k < position.count; k++) {
      const t = position.getY(k) + 0.5;
      const across = position.getX(k) * 2;
      position.setXYZ(k, across * 0.085 * Math.sin(Math.PI * (0.12 + t * 0.88)), 0.02 + Math.sin(t * 2.5) * 0.16 + Math.abs(across) * 0.02, 0.02 + t * 0.4);
    }
    blade.computeVertexNormals();
    parts.push(blade.rotateY((i / 3) * Math.PI * 2 + 0.5));
  }
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}
const stem = stemGeometry();
const PETAL_TINTS = ["#ffc021", "#ff5d8f"];

/** Opens from a bud (0) to full bloom (1). */
export function buildFlower(colour?: string) {
  const petals = (colour ? [colour, `#${new THREE.Color(colour).offsetHSL(0, 0, 0.12).getHexString()}`] : PETAL_TINTS).map((shade) => new THREE.MeshPhysicalMaterial({ color: shade, emissive: shade, emissiveIntensity: 0.3, transparent: true, opacity: 0.9, roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide }));
  const core = new THREE.MeshStandardMaterial({ color: "#fff6d8", emissive: colour ?? "#ffdf8a", emissiveIntensity: 1 });
  const make = () => {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(stem, foot));
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), core);
    heart.position.y = 0.4;
    group.add(heart);
    const hinges: THREE.Object3D[] = [];
    group.userData.hinges = hinges;
    for (let i = 0; i < 10; i++) {
      const hinge = new THREE.Group();
      hinge.position.y = 0.28;
      hinge.rotation.y = (i / 10) * Math.PI * 2;
      const leaf = new THREE.Mesh(petal, petals[i % 2]);
      if (i % 2) leaf.scale.setScalar(0.86);
      hinge.add(leaf);
      group.add(hinge);
      hinges.push(leaf);
    }
    return group;
  };
  const both = twin(make);
  return {
    ...both,
    core,
    petals,
    open(amount: number) {
      for (const group of [both.above, both.below]) (group.userData.hinges as THREE.Object3D[]).forEach((leaf, i) => (leaf.rotation.x = -0.1 + amount * (i % 2 ? 0.7 : 1.15)));
    },
  };
}
