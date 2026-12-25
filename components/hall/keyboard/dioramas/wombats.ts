import * as THREE from "three";
import { BLOCK, blend, clay, egg, enamel, grass, landscape, limb, live, noise, rgb, scatter, sculpt, seeded, smooth, solid, tint, v2, type Diorama } from "../sculpt";

/* Wombats & Other Problems: wombats going round and round their own blackboard, which cannot stop doing sums. */

type Coat = { fur: string; belly: string };
const COATS: Coat[] = [
  { fur: "#8f6b4d", belly: "#c49c74" },
  { fur: "#6f5543", belly: "#a68468" },
  { fur: "#a98560", belly: "#dcbd94" },
];

function wombatBody({ fur, belly }: Coat) {
  return sculpt(
    [
      egg([0, 0.098, 0], [0.128, 0.08, 0.079], fur, 0.03),
      egg([-0.068, 0.102, 0], [0.074, 0.077, 0.076], fur, 0.04),
      egg([0.112, 0.112, 0], [0.066, 0.058, 0.06], fur, 0.035),
      egg([0.162, 0.094, 0], [0.036, 0.032, 0.037], fur, 0.02),
      egg([0.13, 0.082, 0.028], [0.034, 0.028, 0.026], fur, 0.02),
      egg([0.13, 0.082, -0.028], [0.034, 0.028, 0.026], fur, 0.02),
      egg([0.193, 0.104, 0], [0.013, 0.015, 0.021], "#2c211c", 0.004),
      limb([0.098, 0.155, 0.036], [0.09, 0.186, 0.047], 0.015, 0.0085, fur, 0.012),
      limb([0.098, 0.155, -0.036], [0.09, 0.186, -0.047], 0.015, 0.0085, fur, 0.012),
    ],
    {
      min: [-0.16, -0.002, -0.1],
      max: [0.22, 0.21, 0.1],
      cell: 0.0064,
      paint(x, y, z, color, normal) {
        const bristle = 0.84 + 0.3 * noise(x * 55, y * 160 + z * 70);
        const under = smooth(-0.1, -0.8, normal[1]) * 0.7;
        const innerEar = y > 0.158 && normal[0] > 0.45 ? 0.6 : 0;
        return tint(blend(blend(color, rgb(belly), under), rgb("#d99a86"), innerEar), bristle);
      },
    },
  );
}

function snail() {
  const group = new THREE.Group();
  const skin = clay();
  group.add(
    solid(
      sculpt([limb([-0.045, 0.008, 0], [0.03, 0.01, 0], 0.007, 0.012, "#c9b26a", 0.01), limb([0.03, 0.012, 0], [0.046, 0.034, 0], 0.011, 0.009, "#c9b26a", 0.012), limb([0.048, 0.038, 0.004], [0.058, 0.06, 0.012], 0.0028, 0.0024, "#c9b26a", 0.004), limb([0.048, 0.038, -0.004], [0.058, 0.06, -0.012], 0.0028, 0.0024, "#c9b26a", 0.004)], {
        min: [-0.06, -0.004, -0.02],
        max: [0.068, 0.07, 0.02],
        cell: 0.0024,
      }),
      skin,
    ),
  );
  const coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const a = t * Math.PI * 4.6;
    const r = 0.021 * (1 - t) ** 0.9;
    coil.push(new THREE.Vector3(-0.004 + Math.cos(a) * r, 0.037 + Math.sin(a) * r, (t - 0.2) * 0.006));
  }
  const shell = enamel("#c27a35", { roughness: 0.3 });
  const spiral = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 80, 0.0105, 12);
  // The tube narrows towards the middle of the coil.
  const p = spiral.attributes.position;
  const row = 13;
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / row) / 80;
    const c = coil[Math.min(60, Math.round(t * 60))];
    const s = 1.15 - 0.75 * t;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * s, c.y + (p.getY(i) - c.y) * s, c.z + (p.getZ(i) - c.z) * s * 1.35);
  }
  spiral.computeVertexNormals();
  group.add(solid(spiral, shell));
  return group;
}

/** The sums the board works through, all of them about wombats. */
const SUMS = ["5 + 1 = 6", "3 × 4 = 12", "½ of 18 = 9", "7 − 2 = 5", "x² = 81"];

function blackboard() {
  const group = new THREE.Group();
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 256;
  const g = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const write = (sum: string) => {
    g.fillStyle = "#24493f";
    g.fillRect(0, 0, 384, 256);
    const next = seeded(sum.length * 7);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(255,255,255,${next() * 0.05})`;
      g.fillRect(next() * 384, next() * 256, 60 + next() * 120, 3);
    }
    g.fillStyle = "#fbf7e9";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '700 74px "Bricolage Grotesque", sans-serif';
    g.fillText(sum, 192, 128, 340);
    texture.needsUpdate = true;
  };
  const timber = enamel("#b98046", { roughness: 0.6 });
  const face = solid(new THREE.PlaneGeometry(0.27, 0.18), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }), 0, 0.2, 0.0065);
  group.add(face, solid(new THREE.BoxGeometry(0.29, 0.2, 0.01), timber, 0, 0.2, 0));
  for (const [w, h, x, y] of [
    [0.3, 0.014, 0, 0.298],
    [0.3, 0.018, 0, 0.102],
    [0.014, 0.2, -0.143, 0.2],
    [0.014, 0.2, 0.143, 0.2],
  ])
    group.add(solid(new THREE.BoxGeometry(w, h, 0.02), timber, x, y, 0.002));
  for (const s of [-1, 1]) {
    const leg = solid(new THREE.CylinderGeometry(0.0065, 0.0075, 0.3, 10), timber, s * 0.12, 0.09, -0.004);
    leg.rotation.z = s * 0.1;
    group.add(leg);
  }
  group.add(scatter(new THREE.CapsuleGeometry(0.0035, 0.018, 3, 8).rotateZ(Math.PI / 2), enamel("#ffffff"), [{ x: -0.05, y: 0.1145, z: 0.009 }, { x: 0.02, y: 0.1145, z: 0.009, ry: 0.3 }]));
  group.rotation.x = -0.12;
  return { group, write };
}

export function wombats(): Diorama {
  const group = new THREE.Group();
  const height = (x: number, z: number) => 0.035 + 0.075 * smooth(0.24, 0.08, Math.hypot(x, z + 0.02)) + 0.012 * noise(x * 6 + 4, z * 6);
  const path = (x: number, z: number) => smooth(0.075, 0.035, Math.abs(Math.hypot(x, z) - 0.3));
  group.add(
    landscape({
      height,
      color(x, z) {
        const speck = 0.9 + 0.2 * noise(x * 100, z * 100);
        const turf = blend(rgb("#87a14b"), rgb("#6a873c"), noise(x * 10, z * 10));
        return tint(blend(turf, rgb("#c08f5a"), path(x, z) * 0.9), speck);
      },
      strata: ["#7f9a47", "#a8713f", "#8b5a32", "#6e4527"],
    }).group,
    grass({ count: 620, seed: 41, height, where: (x, z) => path(x, z) < 0.25 && Math.max(Math.abs(x), Math.abs(z)) < BLOCK / 2 - 0.02 }),
  );

  const board = blackboard();
  board.group.position.set(0, height(0, 0) - 0.012, -0.03);
  group.add(board.group);

  // Everlasting daisies on the mound's flanks.
  const next = seeded(15);
  const petals = new THREE.LatheGeometry([[0, 0.004], [0.006, 0.003], [0.011, 0.006], [0.006, 0.0015], [0, 0]].map(v2), 9);
  group.add(
    scatter(petals, enamel("#ffd84d", { side: THREE.DoubleSide }), Array.from({ length: 22 }, () => {
      const a = next() * 6.28;
      const r = 0.12 + next() * 0.09;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      return { x, y: height(x, z) + 0.022, z, rx: (next() - 0.5) * 0.8, rz: (next() - 0.5) * 0.8, s: 0.8 + next() * 0.6 };
    })),
  );

  const fur = clay();
  fur.roughness = 0.9;
  fur.clearcoat = 0;
  const bodies = COATS.map(wombatBody);
  const legs = COATS.map(({ fur: c }) => sculpt([limb([0, 0.02, 0], [0.004, -0.035, 0], 0.031, 0.022, c, 0.01), egg([0.012, -0.046, 0], [0.028, 0.012, 0.022], "#3a2c24", 0.008)], { min: [-0.05, -0.062, -0.04], max: [0.055, 0.055, 0.04], cell: 0.0068 }));
  const eye = enamel("#120c0a", { roughness: 0.08, clearcoat: 1 });
  const walkers = [1, 0.86, 1.04, 0.62, 0.92].map((size, i) => {
    const wombat = new THREE.Group();
    const trunk = new THREE.Group();
    trunk.add(solid(bodies[i % 3], fur));
    for (const s of [-1, 1]) trunk.add(solid(new THREE.SphereGeometry(0.0078, 12, 10), eye, 0.153, 0.124, s * 0.041));
    wombat.add(trunk);
    const feet = [
      [0.062, 0.044, 0],
      [-0.075, 0.044, 0.5],
      [0.062, -0.044, 0.5],
      [-0.075, -0.044, 0],
    ].map(([x, z, phase]) => {
      const leg = live(solid(legs[i % 3], fur, x, 0.056, z));
      wombat.add(leg);
      return { leg, phase };
    });
    wombat.scale.setScalar(size);
    group.add(wombat);
    return { wombat, trunk, feet, at: i / 5, size };
  });
  const slow = snail();
  group.add(slow);

  let written = -1;
  return {
    group,
    lamp: "#ffdca0",
    step(_dt, time) {
      walkers.forEach(({ wombat, trunk, feet, at, size }, i) => {
        const a = time * 0.19 + at * Math.PI * 2;
        const x = Math.cos(a) * 0.3;
        const z = Math.sin(a) * 0.3;
        wombat.position.set(x, height(x, z) - 0.004, z);
        wombat.rotation.y = -a - Math.PI / 2;
        const pace = time * (1.9 / size) + i;
        trunk.rotation.x = Math.sin(pace * Math.PI) * 0.055;
        trunk.position.y = Math.abs(Math.sin(pace * Math.PI)) * 0.004;
        for (const { leg, phase } of feet) leg.rotation.z = Math.sin((pace + phase * 2) * Math.PI) * 0.42;
      });
      const crawl = 0.36 - ((time * 0.006) % 0.72);
      slow.position.set(crawl, height(crawl, 0.385), 0.385);
      slow.rotation.y = Math.PI;
      slow.scale.x = 1 + Math.sin(time * 2.4) * 0.05;
      const sum = Math.floor(time / 4) % SUMS.length;
      if (sum !== written) board.write(SUMS[(written = sum)]);
    },
  };
}
