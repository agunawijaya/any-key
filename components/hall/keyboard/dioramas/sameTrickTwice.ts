import * as THREE from "three";
import { blend, enamel, landscape, live, noise, rgb, seeded, smooth, solid, tint, type Diorama } from "../sculpt";

/* Same Trick Twice: a carved board and a hand of glass pebbles, sown pit by pit. */

const PITS = Array.from({ length: 12 }, (_, i) => ({ x: (i < 6 ? i - 2.5 : 8.5 - i) * 0.0985, z: i < 6 ? 0.075 : -0.075 }));
const PIT = 0.043;
const GLASS = ["#3fa7d6", "#59cd90", "#f79d3c", "#ee6352", "#8a6bd1", "#f4e285"];

export function sameTrickTwice(): Diorama {
  const group = new THREE.Group();

  // A woven mat under the board.
  const weave = (x: number, z: number) => Math.sin(x * 210) * Math.sin(z * 210);
  group.add(
    landscape({
      height: (x, z) => 0.012 + 0.0018 * weave(x, z),
      rings: 60,
      color(x, z) {
        const stripe = Math.abs(x) > 0.3 && Math.abs(x) < 0.345 ? "#b3402e" : Math.abs(x) > 0.355 && Math.abs(x) < 0.37 ? "#e0a93e" : "#dcc7a0";
        return tint(rgb(stripe), 0.82 + 0.2 * (weave(x, z) * 0.5 + 0.5) + 0.06 * noise(x * 60, z * 60));
      },
      strata: ["#cbb48a", "#b89d70"],
      depth: 0.07,
    }).group,
  );

  // The board: one piece of dark wood, its pits scooped out and a store at each end.
  const store = (x: number, z: number) => Math.hypot((Math.abs(x) - 0.335) / 0.032, z / 0.115);
  const TOP = 0.075;
  const carve = (x: number, z: number) => {
    let y = TOP;
    for (const pit of PITS) {
      const r = Math.hypot(x - pit.x, z - pit.z) / PIT;
      if (r < 1.12) y = Math.min(y, TOP - 0.036 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.003 * smooth(0.12, 0, Math.abs(r - 1.05)));
    }
    const s = store(x, z);
    if (s < 1) y = TOP - 0.034 * Math.sqrt(1 - s * s);
    const rim = Math.max(Math.abs(x) / 0.4, Math.abs(z) / 0.17);
    return y - 0.014 * smooth(0.95, 1.0, rim);
  };
  const board = landscape({
    height: carve,
    rings: 92,
    plan: [0.8, 0.34, 0.09],
    roughness: 0.42,
    depth: 0,
    color(x, z, y) {
      const rings = Math.sin((z * 60 + Math.sin(x * 7) * 1.6 + noise(x * 5, z * 24) * 5) * 1.7);
      const grain = blend(rgb("#7a3f22"), rgb("#a9612f"), 0.5 + 0.5 * rings);
      return tint(grain, (0.55 + 0.45 * smooth(TOP - 0.036, TOP, y)) * (0.93 + 0.14 * noise(x * 220, z * 40)));
    },
    strata: ["#8a4a27", "#7a3f22", "#6d381e"],
  });
  board.group.position.y = 0.018;
  board.group.rotation.y = 0.12;
  group.add(board.group);

  // A band of carved triangles round the side.
  const notch = new THREE.ConeGeometry(0.012, 0.02, 3).rotateX(Math.PI / 2);
  const brass = enamel("#d9a441", { metalness: 0.7, roughness: 0.3 });
  for (let i = 0; i < 22; i++) board.group.add(solid(notch, brass, -0.315 + i * 0.03, 0.03, 0.1695));

  const next = seeded(9);
  const pebble = new THREE.SphereGeometry(0.0122, 20, 14);
  const glass = GLASS.map((color) => enamel(color, { roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }));
  const rest = (pit: number, n: number) => {
    const a = n * 2.4 + pit;
    const r = n ? 0.0155 : 0;
    const level = n > 5 ? 0.018 : 0;
    return new THREE.Vector3(PITS[pit].x + Math.cos(a) * r, TOP - 0.024 + (n ? 0.004 : 0) + level, PITS[pit].z + Math.sin(a) * r);
  };
  type Seed = { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; pit: number; leaves: number };
  const pits: Seed[][] = PITS.map(() => []);
  const seeds: Seed[] = [];
  for (let pit = 0; pit < 12; pit++)
    for (let n = 0; n < 4; n++) {
      const mesh = live(solid(pebble, glass[Math.floor(next() * glass.length)]));
      mesh.scale.set(1, 0.78, 0.92);
      mesh.rotation.y = next() * 6;
      const at = rest(pit, n);
      const seed = { mesh, from: at, to: at, pit, leaves: -1 };
      mesh.position.copy(at);
      board.group.add(mesh);
      seeds.push(seed);
      pits[pit].push(seed);
    }

  /** Picks up a pit and sends its pebbles out one by one, a pit each, the long way round. */
  const sow = (pit: number, now: number) => {
    const hand = pits[pit].splice(0);
    hand.forEach((seed, i) => {
      const to = (pit + 1 + i) % 12;
      seed.from = seed.mesh.position.clone();
      seed.to = rest(to, pits[to].length);
      seed.pit = to;
      seed.leaves = now + i * 0.32;
      pits[to].push(seed);
    });
    return hand.length;
  };

  const HOP = 0.55;
  let again = 0.8;
  let turn = 2;
  return {
    group,
    lamp: "#ffd9a8",
    step(_dt, time) {
      if (time > again) {
        // The fullest pit is always the prettiest move.
        turn = pits.reduce((best, pit, i) => (pit.length + ((i * 5 + turn) % 12) * 0.05 > pits[best].length + ((best * 5 + turn) % 12) * 0.05 ? i : best), 0);
        again = time + sow(turn, time) * 0.32 + 1.6;
      }
      for (const seed of seeds) {
        if (seed.leaves < 0) continue;
        const t = Math.min(1, Math.max(0, (time - seed.leaves) / HOP));
        seed.mesh.position.lerpVectors(seed.from, seed.to, t);
        seed.mesh.position.y += Math.sin(t * Math.PI) * 0.11;
        if (t === 1) seed.leaves = -1;
      }
    },
  };
}
