import * as THREE from "three";
import { blend, clay, egg, enamel, grass, landscape, limb, live, noise, rgb, sculpt, seeded, smooth, solid, tint, type Diorama, type Vec3 } from "../sculpt";
import { person } from "../people";

/* Ten Turns in the Pit: a boy, a pit, and a very large white rabbit with an opinion about him. */

const FUR = "#f6f1ea";
const PINK = "#eda3a6";

function rabbit() {
  const group = new THREE.Group();
  const fur = clay();
  fur.roughness = 0.85;
  const fluffy = (x: number, y: number, z: number, c: Vec3) => tint(c, 0.93 + 0.12 * noise(x * 150 + z * 60, y * 120));
  const body = sculpt(
    [
      egg([-0.02, 0.1, 0], [0.105, 0.098, 0.092], FUR, 0.03),
      egg([0.045, 0.12, 0], [0.07, 0.085, 0.07], FUR, 0.04),
      egg([-0.04, 0.065, 0.075], [0.07, 0.06, 0.034], FUR, 0.02),
      egg([-0.04, 0.065, -0.075], [0.07, 0.06, 0.034], FUR, 0.02),
      egg([0.0, 0.016, 0.085], [0.066, 0.017, 0.024], FUR, 0.012),
      egg([0.0, 0.016, -0.085], [0.066, 0.017, 0.024], FUR, 0.012),
      limb([0.07, 0.1, 0.035], [0.098, 0.018, 0.034], 0.026, 0.019, FUR, 0.02),
      limb([0.07, 0.1, -0.035], [0.098, 0.018, -0.034], 0.026, 0.019, FUR, 0.02),
      egg([-0.128, 0.085, 0], [0.036, 0.036, 0.036], "#ffffff", 0.008),
    ],
    { min: [-0.18, -0.01, -0.13], max: [0.14, 0.23, 0.13], cell: 0.0062, paint: fluffy },
  );
  group.add(solid(body, fur));

  const head = new THREE.Group();
  head.position.set(0.075, 0.215, 0);
  head.add(
    solid(
      sculpt(
        [
          egg([0, 0, 0], [0.068, 0.062, 0.062], FUR, 0.02),
          egg([0.05, -0.018, 0.018], [0.025, 0.021, 0.022], "#ffffff", 0.014),
          egg([0.05, -0.018, -0.018], [0.025, 0.021, 0.022], "#ffffff", 0.014),
          egg([0.022, -0.022, 0.044], [0.03, 0.028, 0.022], FUR, 0.02),
          egg([0.022, -0.022, -0.044], [0.03, 0.028, 0.022], FUR, 0.02),
          egg([0.071, -0.003, 0], [0.01, 0.0075, 0.011], "#e2787f", 0.003),
          egg([0.052, -0.043, 0], [0.016, 0.011, 0.014], FUR, 0.006),
        ],
        { min: [-0.09, -0.08, -0.09], max: [0.1, 0.08, 0.09], cell: 0.0048, paint: fluffy },
      ),
      fur,
    ),
  );
  const shiny = enamel("#1c1214", { roughness: 0.08, clearcoat: 1 });
  const brow = enamel("#7d6a60");
  for (const s of [-1, 1]) {
    head.add(solid(new THREE.SphereGeometry(0.0125, 20, 16), shiny, 0.047, 0.014, s * 0.034));
    head.add(solid(new THREE.SphereGeometry(0.0034, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 0.0575, 0.0195, s * 0.0335));
    const frown = solid(new THREE.CapsuleGeometry(0.0034, 0.024, 4, 8), brow, 0.052, 0.033, s * 0.03);
    frown.rotation.set(s * 1.08, 0, 0);
    head.add(frown);
    const tooth = solid(new THREE.BoxGeometry(0.004, 0.014, 0.0085), enamel("#ffffff"), 0.067, -0.032, s * 0.0047);
    head.add(tooth);
  }
  const earShape = sculpt([limb([0, 0, 0], [-0.03, 0.16, 0], 0.017, 0.021, FUR, 0.01), egg([-0.034, 0.175, 0], [0.012, 0.026, 0.016], FUR, 0.015)], {
    min: [-0.07, -0.03, -0.035],
    max: [0.03, 0.22, 0.035],
    cell: 0.0048,
    paint: (x, y, z, c, n) => blend(c, rgb(PINK), smooth(0.45, 0.8, n[0]) * smooth(0.0, 0.035, y) * smooth(0.19, 0.16, y)),
  });
  const ears = [-1, 1].map((s) => {
    const ear = live(solid(earShape, fur, -0.012, 0.045, s * 0.026));
    ear.scale.set(0.72, 1, 1.05);
    head.add(ear);
    return ear;
  });
  group.add(head);
  return { group, head, ears };
}

/** A butterfly: two painted wings that open and shut. */
function butterfly(color: string) {
  const group = new THREE.Group();
  const outline = new THREE.Shape();
  outline.moveTo(0, 0);
  outline.bezierCurveTo(0.01, 0.03, 0.045, 0.04, 0.04, 0.012);
  outline.bezierCurveTo(0.036, 0, 0.022, -0.002, 0.012, -0.002);
  outline.bezierCurveTo(0.03, -0.008, 0.03, -0.028, 0.014, -0.026);
  outline.bezierCurveTo(0.006, -0.022, 0.002, -0.01, 0, 0);
  const wing = new THREE.ShapeGeometry(outline, 10).rotateX(-Math.PI / 2);
  const paint = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.6, emissive: color, emissiveIntensity: 0.15 });
  const wings = [1, -1].map((s) => {
    const mesh = live(solid(wing, paint));
    mesh.scale.x = s;
    group.add(mesh);
    return mesh;
  });
  group.add(solid(new THREE.CapsuleGeometry(0.0028, 0.026, 3, 8).rotateX(Math.PI / 2), enamel("#2b2024")));
  return { group, wings };
}

export function tenTurns(): Diorama {
  const group = new THREE.Group();
  const RIM = 0.31;
  const edge = (x: number, z: number) => Math.hypot(x, z) - RIM - 0.018 * (noise(Math.atan2(z, x) * 2.2 + 8, 1) - 0.5) * 2;
  const height = (x: number, z: number) => {
    const d = edge(x, z);
    const floor = 0.012 + 0.008 * noise(x * 14, z * 14);
    const lawn = 0.165 + 0.012 * noise(x * 7 + 3, z * 7);
    return floor + (lawn - floor) * smooth(-0.045, 0.012, d);
  };
  const turf = rgb("#7fa548");
  const earth = rgb("#8a5a36");
  const deep = rgb("#5e3a24");
  const floor = rgb("#c79a66");
  const surface = landscape({
    height,
    rings: 46,
    depth: 0.07,
    color(x, z, y) {
      const d = edge(x, z);
      const speck = 0.9 + 0.2 * noise(x * 90, z * 90);
      const wall = blend(deep, earth, smooth(0.02, 0.13, y));
      const band = noise(y * 130, 2 + Math.atan2(z, x)) > 0.55 ? 0.86 : 1.05;
      if (d > -0.004) return tint(blend(turf, rgb("#5f8335"), noise(x * 12, z * 12)), speck);
      if (d > -0.05) return tint(wall, band * speck);
      return tint(blend(floor, earth, 0.45 * noise(x * 8, z * 8) + 0.35 * smooth(-0.12, -0.05, d)), speck);
    },
    strata: ["#7fa548", "#8a5a36", "#74482b", "#5e3a24", "#472a1b"],
  });
  group.add(surface.group);
  group.add(grass({ count: 900, seed: 21, height, where: (x, z) => edge(x, z) > 0.012 }));

  // Toadstools, daisies and stones on the lawn and the pit floor.
  const next = seeded(8);
  const cap = new THREE.SphereGeometry(0.02, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const stalk = new THREE.CylinderGeometry(0.0055, 0.008, 0.024, 10);
  const red = enamel("#c9352b");
  const cream = enamel("#f5ead6");
  [
    [0.33, 0.33, 1.1],
    [0.36, 0.28, 0.75],
    [-0.35, -0.3, 0.9],
  ].forEach(([x, z, s]) => {
    const toadstool = new THREE.Group();
    toadstool.add(solid(stalk, cream, 0, 0.012, 0), solid(cap, red, 0, 0.021, 0));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1;
      const up = i ? 0.75 : 1.4;
      toadstool.add(solid(new THREE.SphereGeometry(0.0028, 8, 6), cream, Math.cos(a) * Math.cos(up) * 0.0198, 0.021 + Math.sin(up) * 0.0198, Math.sin(a) * Math.cos(up) * 0.0198));
    }
    toadstool.position.set(x, height(x, z), z);
    toadstool.scale.setScalar(s * 1.5);
    group.add(toadstool);
  });
  for (let i = 0; i < 9; i++) {
    const a = next() * 6.3;
    const r = 0.06 + next() * 0.17;
    const pebble = solid(new THREE.DodecahedronGeometry(0.008 + next() * 0.009, 1), enamel("#9d8e7c", { clearcoat: 0, roughness: 0.9 }), Math.cos(a) * r, 0, Math.sin(a) * r);
    pebble.position.y = height(pebble.position.x, pebble.position.z) + 0.002;
    pebble.scale.y = 0.65;
    group.add(pebble);
  }

  const beast = rabbit();
  beast.group.scale.setScalar(1.02);
  group.add(beast.group);
  const boy = person({ head: "bobble", hat: "#1f8f8a", coat: "#e8862e", trousers: "#5b4a3f", scarf: "#c5283d" });
  boy.scale.setScalar(0.62);
  group.add(boy);
  const flutter = [butterfly("#ffb02e"), butterfly("#7ec8ff")];
  flutter.forEach((b) => group.add(b.group));

  const HOPS = 9;
  return {
    group,
    lamp: "#ffe2a8",
    step(dt: number, time: number) {
      // The rabbit goes round the pit in hops, and the boy keeps to the far side of it.
      const beat = time / 1.15;
      const hop = beat % 1;
      const leap = smooth(0.32, 0.86, hop);
      const at = ((Math.floor(beat) + leap) / HOPS) * Math.PI * 2;
      const r = 0.135;
      const air = Math.sin(Math.min(1, Math.max(0, (hop - 0.32) / 0.54)) * Math.PI);
      const x = Math.cos(at) * r;
      const z = Math.sin(at) * r;
      beast.group.position.set(x, 0.017 + air * 0.1, z);
      beast.group.rotation.y = -at - Math.PI / 2 - 0.35;
      const crouch = smooth(0.12, 0.3, hop) * (1 - smooth(0.32, 0.4, hop)) + smooth(0.84, 0.9, hop) * (1 - smooth(0.9, 1, hop));
      beast.group.scale.set(1.02 + crouch * 0.05, 1.02 - crouch * 0.12 + air * 0.05, 1.02 + crouch * 0.05);
      beast.group.rotation.z = air * 0.16 - leap * air * 0.2;
      beast.head.rotation.y = 0.25 * Math.sin(time * 0.9);
      beast.ears.forEach((ear, i) => {
        ear.rotation.x = (i ? 1 : -1) * 0.13;
        ear.rotation.z = 0.12 + air * 0.55 + Math.max(0, Math.sin(time * 2.3 + i * 2)) ** 8 * 0.25;
      });
      const away = at + Math.PI + 0.25 * Math.sin(time);
      boy.position.set(Math.cos(away) * 0.2, 0.018 + Math.abs(Math.sin(time * 9)) * 0.007, Math.sin(away) * 0.2);
      boy.rotation.y = -Math.atan2(z - boy.position.z, x - boy.position.x);
      boy.rotation.z = Math.sin(time * 9) * 0.05;
      flutter.forEach((b, i) => {
        const a = time * (0.5 + i * 0.13) + i * 2.4;
        b.group.position.set(Math.cos(a) * 0.3, 0.3 + 0.05 * Math.sin(time * 2.1 + i), Math.sin(a * 1.3) * 0.28);
        b.group.rotation.y = -a;
        b.wings.forEach((w, k) => (w.rotation.z = (k ? -1 : 1) * (0.35 + 0.75 * Math.abs(Math.sin(time * 11 + i)))));
      });
    },
  };
}
