import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, enamel, landscape, puff, rgb, scatter, solid, tint, type Diorama } from "../sculpt";

/* Outta Here: a small red asterisk running for the door, with two letters close behind. */

const CELL = 0.093;
/** The room, nine squares by nine: `#` a block, `.` the way round. */
const ROOM = ["#########", "#.......#", "#.###.#.#", "#.#...#.#", "#.#.#.#.#", "#.#.#...#", "#.#.###.#", "#.......#", "#########"];
/** The lap it runs, corner by corner, as column and row. */
const LAP = [
  [1, 1],
  [7, 1],
  [7, 5],
  [5, 5],
  [5, 3],
  [3, 3],
  [3, 7],
  [1, 7],
];

const placeOf = (col: number, row: number) => ({ x: (col - 4) * CELL, z: (row - 4) * CELL });

function lapPath() {
  const corners = LAP.map(([c, r]) => placeOf(c, r));
  const lengths = corners.map((p, i) => {
    const q = corners[(i + 1) % corners.length];
    return Math.abs(q.x - p.x) + Math.abs(q.z - p.z);
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  return {
    total,
    at(distance: number) {
      let d = ((distance % total) + total) % total;
      let i = 0;
      while (d > lengths[i]) d -= lengths[i++];
      const p = corners[i];
      const q = corners[(i + 1) % corners.length];
      const t = d / lengths[i];
      return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, heading: Math.atan2(-(q.z - p.z), q.x - p.x) };
    },
  };
}

function letterDisc(letter: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff";
  g.font = '800 92px "Bricolage Grotesque", sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(letter, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const group = new THREE.Group();
  const paint = enamel(color, { roughness: 0.25, clearcoat: 1 });
  group.add(solid(new THREE.CylinderGeometry(0.034, 0.037, 0.03, 40), paint, 0, 0.015, 0));
  group.add(solid(new THREE.TorusGeometry(0.0335, 0.004, 10, 40).rotateX(Math.PI / 2), paint, 0, 0.03, 0));
  const face = solid(new THREE.CircleGeometry(0.031, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.3, clearcoat: 1 }), 0, 0.0308, 0);
  group.add(face);
  // Two eyes on stalks, watching where it is going.
  const white = enamel("#ffffff", { roughness: 0.15 });
  const black = enamel("#14101c", { roughness: 0.1 });
  for (const s of [-1, 1]) {
    group.add(solid(new THREE.SphereGeometry(0.0095, 16, 12), white, 0.025, 0.04, s * 0.012));
    group.add(solid(new THREE.SphereGeometry(0.005, 12, 10), black, 0.0325, 0.041, s * 0.012));
  }
  return group;
}

export function outtaHere(): Diorama {
  const group = new THREE.Group();
  const line = (v: number) => Math.abs(((((v / CELL) % 1) + 1.5) % 1) - 0.5) > 0.47;
  group.add(
    landscape({
      height: () => 0.03,
      rings: 60,
      color: (x, z) => tint(rgb(line(x + CELL / 2) || line(z + CELL / 2) ? "#b9d3c6" : "#f7f8f1"), 1),
      strata: ["#dfe7df", "#c4d3ca", "#a9bdb2"],
      depth: 0.07,
      roughness: 0.7,
    }).group,
  );

  // The blocks, each a pressed steel tile with a stud at every corner.
  const steel = enamel("#5d6b8c", { roughness: 0.38, metalness: 0.25, clearcoat: 0.6 });
  const pale = enamel("#8592b3", { roughness: 0.35, metalness: 0.25, clearcoat: 0.6 });
  const DOOR = { col: 8, row: 3 };
  const blocks: { x: number; z: number; y: number }[] = [];
  const studs: { x: number; z: number; y: number }[] = [];
  ROOM.forEach((cells, row) =>
    [...cells].forEach((cell, col) => {
      if (cell !== "#" || (col === DOOR.col && row === DOOR.row)) return;
      const edge = col === 0 || row === 0 || col === 8 || row === 8;
      const { x, z } = placeOf(col, row);
      const corner = (col === 0 || col === 8) && (row === 0 || row === 8);
      const y = 0.03 + (edge ? 0.028 : 0.034);
      if (corner) return;
      blocks.push({ x, y, z });
      for (const a of [-1, 1]) for (const b of [-1, 1]) studs.push({ x: x + a * 0.03, y: y + 0.0305, z: z + b * 0.03 });
    }),
  );
  const tile = new RoundedBoxGeometry(CELL * 0.95, 0.06, CELL * 0.95, 4, 0.01);
  group.add(scatter(tile, steel, blocks));
  group.add(scatter(new RoundedBoxGeometry(CELL * 0.52, 0.006, CELL * 0.52, 3, 0.0028), pale, blocks.map((b) => ({ ...b, y: b.y + 0.031 }))));
  group.add(scatter(new THREE.SphereGeometry(0.0062, 10, 8), pale, studs));

  // The way out: a green door ajar, its sign lit.
  const door = placeOf(DOOR.col, DOOR.row);
  const green = enamel("#16a56b", { emissive: "#25d98f", emissiveIntensity: 0.35 });
  const frame = new THREE.Group();
  frame.position.set(door.x + 0.012, 0.03, door.z);
  for (const s of [-1, 1]) frame.add(solid(new RoundedBoxGeometry(0.016, 0.15, 0.014, 2, 0.004), green, 0, 0.075, s * 0.042));
  frame.add(solid(new RoundedBoxGeometry(0.018, 0.034, 0.1, 3, 0.006), green, 0, 0.16, 0));
  const leaf = solid(new RoundedBoxGeometry(0.008, 0.136, 0.07, 2, 0.003).translate(0, 0.07, 0.035), enamel("#f7f8f1"), 0, 0, -0.036);
  leaf.rotation.y = 0.75;
  frame.add(leaf);
  // An arrow on the lintel, pointing out.
  const arrow = new THREE.Shape([[-0.024, -0.004], [0.004, -0.004], [0.004, -0.011], [0.022, 0], [0.004, 0.011], [0.004, 0.004], [-0.024, 0.004]].map(([x, y]) => new THREE.Vector2(x, y)));
  frame.add(solid(new THREE.ExtrudeGeometry(arrow, { depth: 0.002, bevelEnabled: false }).rotateY(-Math.PI / 2), enamel("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.4 }), -0.0095, 0.16, 0));
  group.add(frame);

  // The hero: six soft arms round a middle.
  const hero = new THREE.Group();
  const star = new THREE.Group();
  const red = enamel("#e5383b", { roughness: 0.22, clearcoat: 1, emissive: "#e5383b", emissiveIntensity: 0.15 });
  for (let i = 0; i < 3; i++) {
    const arm = solid(new THREE.CapsuleGeometry(0.0105, 0.05, 6, 16), red);
    arm.rotation.x = (i * Math.PI) / 3;
    star.add(arm);
  }
  star.position.y = 0.042;
  hero.add(star);
  group.add(hero);

  const hunters = [letterDisc("A", "#1b1726"), letterDisc("C", "#6a48ff")];
  hunters.forEach((h) => group.add(h));

  // A bomb left where the letters will be.
  const bomb = new THREE.Group();
  const iron = enamel("#23202b", { roughness: 0.2, clearcoat: 1 });
  bomb.add(solid(new THREE.SphereGeometry(0.03, 28, 20), iron, 0, 0.03, 0), solid(new THREE.CylinderGeometry(0.0105, 0.0105, 0.012, 16), iron, 0.012, 0.059, 0));
  const fuse = new THREE.CatmullRomCurve3([new THREE.Vector3(0.012, 0.064, 0), new THREE.Vector3(0.017, 0.082, 0.004), new THREE.Vector3(0.032, 0.086, 0)]);
  bomb.add(solid(new THREE.TubeGeometry(fuse, 16, 0.0026, 8), enamel("#d9c7a0")));
  const spark = solid(new THREE.IcosahedronGeometry(0.008, 1), new THREE.MeshBasicMaterial({ color: "#ffd24a" }), 0.034, 0.087, 0);
  spark.userData.live = true;
  bomb.add(spark);
  const spot = placeOf(3, 7);
  bomb.position.set(spot.x, 0.03, spot.z + 0.006);
  group.add(bomb);
  const blast = puff("#ffb52e", { size: 0.13, life: 0.3, rise: 0.02, glow: true });
  const soot = Array.from({ length: 7 }, (_, i) => puff("#8f8a99", { size: 0.05, life: 1, rise: 0.08, drift: [Math.cos(i) * 0.06, Math.sin(i) * 0.06] }));
  [blast, ...soot].forEach((p) => group.add(p.mesh));

  const lap = lapPath();
  const SPEED = 0.36;
  // Along the lap, where the bomb sits.
  const BOMB_AT = CELL * (6 + 4 + 2 + 2 + 2 + 4);
  let away = 0;
  let before = 0;
  return {
    group,
    lamp: "#c8ffe4",
    glow: [green, red],
    step(dt, time) {
      const run = time * SPEED;
      const at = lap.at(run);
      const hop = Math.abs(Math.sin(run / 0.034));
      hero.position.set(at.x, 0.033 + hop * 0.012, at.z);
      hero.rotation.y = at.heading;
      star.rotation.z = -run * 16;
      hunters.forEach((h, i) => {
        const gap = 0.17 + i * 0.12 + Math.sin(time * 0.8 + i * 2) * 0.03;
        const p = lap.at(run - gap);
        h.position.set(p.x, 0.031 + Math.abs(Math.sin(time * 9 + i)) * 0.005, p.z);
        // The letter stays upright to the reader; only the eyes follow the chase.
        h.rotation.y += Math.atan2(Math.sin(p.heading - h.rotation.y), Math.cos(p.heading - h.rotation.y)) * clamp(dt * 9);
      });
      const since = (((run - 0.12 - BOMB_AT) % lap.total) + lap.total) % lap.total;
      if (since < before && dt > 0) {
        away = 1.4;
        blast.play(bomb.position);
        soot.forEach((s) => s.play(bomb.position, 0.04));
      }
      before = since;
      away = Math.max(0, away - dt);
      const back = clamp(1 - away * 2.5);
      bomb.scale.setScalar(Math.max(0.001, back * (1 + 0.05 * Math.sin(time * 12))));
      spark.scale.setScalar(0.7 + 0.6 * Math.abs(Math.sin(time * 23)));
      spark.rotation.set(time * 9, time * 7, 0);
      [blast, ...soot].forEach((p) => p.step(dt));
    },
  };
}
