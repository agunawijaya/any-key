import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BLOCK, enamel, live, roundedOutline, scatter, smooth, solid, type Diorama, v2 } from "../sculpt";

/* Bop Box: a grand piano on a lit stage, playing itself, its notes drifting up. */

const NEON = ["#ff4f9a", "#13c2e3", "#c9f73a", "#ff6b1a", "#8a6bff"];

function grandOutline() {
  const s = new THREE.Shape();
  s.moveTo(-0.24, 0.12);
  s.lineTo(0.24, 0.12);
  s.lineTo(0.24, -0.02);
  s.bezierCurveTo(0.24, -0.13, 0.12, -0.12, 0.085, -0.2);
  s.bezierCurveTo(0.06, -0.29, -0.04, -0.33, -0.13, -0.32);
  s.bezierCurveTo(-0.21, -0.31, -0.24, -0.27, -0.24, -0.2);
  s.closePath();
  return s;
}

const slab = (shape: THREE.Shape, depth: number, bevel: number) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 28 }).rotateX(Math.PI / 2);

function noteGeometry(double: boolean) {
  const parts: THREE.Shape[] = [];
  const oval = (x: number, y: number) => {
    const shape = new THREE.Shape();
    shape.absellipse(x, y, 0.021, 0.0155, 0, Math.PI * 2, false, 0.4);
    return shape;
  };
  const stem = (x: number) => new THREE.Shape([new THREE.Vector2(x + 0.0135, 0.003), new THREE.Vector2(x + 0.0195, 0.003), new THREE.Vector2(x + 0.0195, 0.082), new THREE.Vector2(x + 0.0135, 0.082)]);
  parts.push(oval(0, 0), stem(0));
  if (double) {
    parts.push(oval(0.056, 0.006), stem(0.056));
    parts.push(new THREE.Shape([new THREE.Vector2(0.0135, 0.07), new THREE.Vector2(0.0755, 0.076), new THREE.Vector2(0.0755, 0.092), new THREE.Vector2(0.0135, 0.086)]));
  } else {
    const flag = new THREE.Shape();
    flag.moveTo(0.0165, 0.084);
    flag.bezierCurveTo(0.022, 0.06, 0.052, 0.06, 0.042, 0.028);
    flag.bezierCurveTo(0.043, 0.05, 0.026, 0.052, 0.0165, 0.056);
    parts.push(flag);
  }
  return new THREE.ExtrudeGeometry(parts, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 3, curveSegments: 18 });
}

export function bopBox(): Diorama {
  const group = new THREE.Group();

  // The stage: a dark lacquered floor with a light strip let into its edge.
  const plan = (size: number, r: number) => new THREE.Shape(roundedOutline(size, size, r, 10).map(([x, z]) => new THREE.Vector2(x, z)));
  const floor = enamel("#2a1f57", { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 });
  group.add(solid(slab(plan(BLOCK - 0.02, 0.12), 0.075, 0.008), floor, 0, 0.03, 0));
  const strip = enamel("#ff4f9a", { emissive: "#ff4f9a", emissiveIntensity: 1.1 });
  const ring = new THREE.CatmullRomCurve3(roundedOutline(BLOCK - 0.07, BLOCK - 0.07, 0.1, 10).map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "catmullrom", 0.1);
  group.add(solid(new THREE.TubeGeometry(ring, 160, 0.0055, 8, true), strip, 0, 0.038, 0));

  const lacquer = enamel("#5b34e6", { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const gold = enamel("#f0c15a", { metalness: 0.75, roughness: 0.28 });
  const piano = new THREE.Group();
  piano.position.set(-0.015, 0, 0.09);
  piano.scale.setScalar(1.12);
  const TOP = 0.255;
  const outline = grandOutline();
  const rim = grandOutline();
  // The case is a hollow rim, so the gold frame and the strings can be seen inside.
  const hole = new THREE.Path([
    [-0.222, 0.03],
    [0.222, 0.03],
    [0.222, -0.02],
    [0.19, -0.085],
    [0.12, -0.125],
    [0.07, -0.2],
    [0.035, -0.26],
    [-0.04, -0.3],
    [-0.13, -0.302],
    [-0.2, -0.285],
    [-0.222, -0.2],
  ].map(v2));
  rim.holes.push(hole);
  piano.add(solid(slab(rim, 0.075, 0.004), lacquer, 0, TOP, 0));
  piano.add(solid(slab(outline, 0.012, 0.003), lacquer, 0, TOP - 0.066, 0));
  const plate = new THREE.Shape(hole.getPoints());
  piano.add(solid(slab(plate, 0.004, 0.001), gold, 0, TOP - 0.03, 0));
  piano.add(scatter(new THREE.BoxGeometry(0.0013, 0.0013, 1), enamel("#fff3d6", { metalness: 0.9, roughness: 0.2 }), Array.from({ length: 30 }, (_, i) => {
    const x = -0.205 + i * 0.0138;
    const length = 0.3 - 0.245 * smooth(-0.12, 0.2, x);
    return { x, y: TOP - 0.021, z: 0.022 - length / 2, sz: length };
  })));

  // The lid, held open.
  const lid = new THREE.Group();
  lid.position.set(-0.243, TOP + 0.006, 0);
  const lidShape = grandOutline();
  const lidMesh = solid(slab(lidShape, 0.007, 0.003), lacquer, 0.243, 0.008, -0.03);
  lid.add(lidMesh);
  lid.rotation.z = 0.72;
  piano.add(lid);
  const prop = solid(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 8), gold, 0.125, TOP + 0.1, -0.085);
  prop.rotation.z = 0.1;
  piano.add(prop);

  // Keys, white and black, in their well at the front.
  const ivory = enamel("#fdfaf2", { roughness: 0.25 });
  const ebony = enamel("#15111d", { roughness: 0.2 });
  piano.add(solid(new RoundedBoxGeometry(0.48, 0.02, 0.085, 3, 0.006), lacquer, 0, TOP - 0.07, 0.155));
  const WHITES = 21;
  const step = 0.436 / WHITES;
  const keys: THREE.Mesh[] = [];
  const whiteShape = new RoundedBoxGeometry(step * 0.93, 0.012, 0.074, 2, 0.0022).translate(0, 0, 0.037);
  const blackShape = new RoundedBoxGeometry(step * 0.55, 0.012, 0.046, 2, 0.002).translate(0, 0, 0.023);
  for (let i = 0; i < WHITES; i++) {
    const x = -0.218 + (i + 0.5) * step;
    const key = live(solid(whiteShape, ivory, x, TOP - 0.052, 0.12));
    piano.add(key);
    keys.push(key);
    if ([0, 1, 3, 4, 5].includes(i % 7) && i < WHITES - 1) piano.add(solid(blackShape, ebony, x + step / 2, TOP - 0.043, 0.119));
  }
  for (const s of [-1, 1]) piano.add(solid(new RoundedBoxGeometry(0.02, 0.05, 0.088, 3, 0.006), lacquer, s * 0.23, TOP - 0.042, 0.154));
  piano.add(solid(new RoundedBoxGeometry(0.44, 0.045, 0.01, 2, 0.003), lacquer, 0, TOP - 0.026, 0.116));

  // Music stand with an open score.
  const score = solid(new THREE.BoxGeometry(0.16, 0.09, 0.003), enamel("#fffdf6", { roughness: 0.9, clearcoat: 0 }), 0, TOP + 0.052, 0.062);
  score.rotation.x = -0.25;
  piano.add(score);
  piano.add(scatter(new THREE.BoxGeometry(0.062, 0.0012, 0.0045), enamel("#3b3150"), Array.from({ length: 16 }, (_, i) => ({ x: i % 2 ? 0.039 : -0.039, y: TOP + 0.024 + Math.floor(i / 2) * 0.0078, z: 0.0695 - Math.floor(i / 2) * 0.002, rx: -0.25 }))));

  const leg = new THREE.LatheGeometry([
    [0.011, 0],
    [0.013, 0.02],
    [0.0095, 0.03],
    [0.0165, 0.12],
    [0.02, 0.15],
    [0.017, 0.16],
  ].map(v2), 20);
  [
    [-0.2, 0.09],
    [0.2, 0.09],
    [-0.1, -0.24],
  ].forEach(([x, z]) => {
    piano.add(solid(leg, lacquer, x, 0.034, z));
    piano.add(solid(new THREE.SphereGeometry(0.0115, 14, 10), gold, x, 0.036, z));
  });
  group.add(piano);

  // A rainbow of level bars behind it.
  const BARS = 13;
  const bars = Array.from({ length: BARS }, (_, i) => {
    const color = NEON[i % NEON.length];
    const bar = live(solid(new RoundedBoxGeometry(0.034, 1, 0.018, 3, 0.008), enamel(color, { emissive: color, emissiveIntensity: 0.5 })));
    const a = (i / (BARS - 1) - 0.5) * 1.5;
    bar.position.set(Math.sin(a) * 0.43, 0, 0.02 - Math.cos(a) * 0.36);
    bar.rotation.y = -a;
    group.add(bar);
    return bar;
  });

  const shapes = [noteGeometry(false), noteGeometry(true)];
  const notes = Array.from({ length: 7 }, (_, i) => {
    const color = NEON[(i * 2) % NEON.length];
    const material = enamel(color, { emissive: color, emissiveIntensity: 0.45, transparent: true });
    const mesh = live(solid(shapes[i % 2], material));
    group.add(mesh);
    return { mesh, material, offset: i / 7 };
  });

  const TUNE = [4, 6, 8, 11, 8, 6, 9, 13, 9, 7, 5, 8, 12, 15, 12, 10];
  return {
    group,
    lamp: "#b28cff",
    glow: [strip, ...bars.map((b) => b.material), ...notes.map((n) => n.material)],
    step(_dt, time) {
      const beat = time * 4.2;
      const i = Math.floor(beat);
      const pressed = [TUNE[i % 16], TUNE[(i + 5) % 16] + 6, i % 4 < 2 ? 1 : 3];
      const fall = Math.sin(Math.min(1, (beat % 1) * 1.4) * Math.PI);
      keys.forEach((key, k) => {
        const down = pressed.includes(k) ? fall : 0;
        key.rotation.x = down * 0.09;
        key.position.y = TOP - 0.052 - down * 0.002;
      });
      bars.forEach((bar, k) => {
        const level = 0.09 + 0.24 * Math.abs(Math.sin(time * (2.1 + (k % 4) * 0.55) + k * 1.3)) * (0.55 + 0.45 * Math.sin((k / (BARS - 1)) * Math.PI));
        bar.scale.y = level;
        bar.position.y = 0.04 + level / 2;
      });
      notes.forEach(({ mesh, material, offset }, k) => {
        const t = (time * 0.16 + offset) % 1;
        const side = (k % 3) - 1;
        mesh.position.set(0.02 + side * 0.13 + Math.sin(t * 7 + k) * 0.035, 0.32 + t * 0.5, -0.04 + ((k % 4) - 1.5) * 0.05);
        mesh.rotation.set(0, Math.sin(time * 0.8 + k) * 0.5, Math.sin(time * 1.4 + k) * 0.16);
        mesh.scale.setScalar(1.05 * smooth(0, 0.12, t));
        material.opacity = 1 - smooth(0.72, 1, t);
      });
    },
  };
}
