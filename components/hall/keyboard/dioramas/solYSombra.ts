import * as THREE from "three";
import { blend, clay, egg, enamel, landscape, limb, live, noise, puff, rgb, scatter, sculpt, seeded, smooth, solid, tint, type Diorama } from "../sculpt";
import { person } from "../people";

/* Sol y Sombra: half the ring in sun, half in shade, and a bull that goes round and round one man. */

const HIDE = "#231c1c";

function bullBody() {
  return sculpt(
    [
      egg([0, 0.225, 0], [0.17, 0.082, 0.08], HIDE, 0.04),
      egg([0.1, 0.255, 0], [0.1, 0.092, 0.08], HIDE, 0.05),
      egg([-0.13, 0.232, 0], [0.08, 0.082, 0.072], HIDE, 0.04),
      limb([0.14, 0.27, 0], [0.235, 0.232, 0], 0.074, 0.055, HIDE, 0.05),
      limb([0.235, 0.228, 0], [0.318, 0.168, 0], 0.05, 0.03, HIDE, 0.03),
      egg([0.325, 0.16, 0], [0.026, 0.023, 0.032], "#4a3a36", 0.014),
      egg([0.238, 0.262, 0], [0.034, 0.024, 0.045], HIDE, 0.02),
      limb([0.222, 0.25, 0.04], [0.2, 0.246, 0.085], 0.014, 0.009, HIDE, 0.012),
      limb([0.222, 0.25, -0.04], [0.2, 0.246, -0.085], 0.014, 0.009, HIDE, 0.012),
    ],
    {
      min: [-0.23, 0.11, -0.11],
      max: [0.37, 0.37, 0.11],
      cell: 0.0078,
      paint: (x, y, z, color, normal) => blend(tint(color, 0.85 + 0.35 * noise(x * 60, z * 60 + y * 40)), rgb("#6b5a58"), smooth(0.6, 1, normal[1]) * 0.35),
    },
  );
}

function horn(side: number) {
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.24, 0.266, side * 0.03), new THREE.Vector3(0.246, 0.28, side * 0.074), new THREE.Vector3(0.285, 0.3, side * 0.09), new THREE.Vector3(0.325, 0.322, side * 0.074)]);
  const tube = new THREE.TubeGeometry(curve, 24, 0.0125, 12);
  const p = tube.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 13) / 24;
    const c = curve.getPoint(t);
    const s = 1 - 0.92 * t ** 1.3;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * s, c.y + (p.getY(i) - c.y) * s, c.z + (p.getZ(i) - c.z) * s);
    colors.push(...blend(rgb("#efe2c4"), rgb("#2b2320"), smooth(0.62, 0.95, t)));
  }
  tube.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  tube.computeVertexNormals();
  return tube;
}

export function solYSombra(): Diorama {
  const group = new THREE.Group();
  const RING = 0.325;
  const shade = (x: number, z: number) => smooth(-0.012, 0.012, x - z * 0.55 + 0.012 * Math.sin(z * 30));
  const FLOOR = 0.03;
  group.add(
    landscape({
      height: (x, z) => FLOOR + 0.004 * noise(x * 26, z * 26),
      rings: 54,
      color(x, z) {
        const sun = rgb("#efc06a");
        const cool = rgb("#8f7fb0");
        const r = Math.hypot(x, z);
        const chalk = Math.abs(r - 0.265) < 0.004 || Math.abs(r - 0.225) < 0.004 ? 1.25 : 1;
        return tint(blend(sun, cool, shade(x, z) * 0.85), chalk * (0.9 + 0.2 * noise(x * 90, z * 90)));
      },
      strata: ["#d9a657", "#b98545", "#96683a"],
      depth: 0.075,
    }).group,
  );

  // The red barrier, plank by plank, with its white rail.
  const plank = new THREE.BoxGeometry(0.038, 0.074, 0.008);
  const PLANKS = 54;
  const round = Array.from({ length: PLANKS }, (_, i) => (i / PLANKS) * Math.PI * 2);
  group.add(scatter(plank, new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.3 }), round.map((a, i) => ({ x: Math.cos(a) * RING, y: FLOOR + 0.037, z: Math.sin(a) * RING, ry: -a + Math.PI / 2, color: i % 2 ? "#b8202a" : "#a51a24" }))));
  const cream = enamel("#fbf0d9");
  group.add(solid(new THREE.TorusGeometry(RING, 0.0065, 10, 90).rotateX(Math.PI / 2), cream, 0, FLOOR + 0.075, 0));
  group.add(solid(new THREE.TorusGeometry(RING - 0.006, 0.003, 8, 90).rotateX(Math.PI / 2), cream, 0, FLOOR + 0.028, 0));

  // Two tiers of stone behind the far side, full of people.
  const stone = enamel("#e3cfa6", { roughness: 0.85, clearcoat: 0 });
  const next = seeded(27);
  const crowd: Parameters<typeof scatter>[2] = [];
  const heads: Parameters<typeof scatter>[2] = [];
  const CLOTHES = ["#e5383b", "#f7f0dc", "#2f6690", "#f2b134", "#3a7d5c", "#d77fa1", "#5b4b8a"];
  [0, 1].forEach((tier) => {
    const inner = RING + 0.016 + tier * 0.043;
    const top = FLOOR + 0.075 + tier * 0.052;
    const step = new THREE.Shape();
    step.absarc(0, 0, inner + 0.043, Math.PI * 1.0, Math.PI * 2.0, false);
    step.absarc(0, 0, inner, Math.PI * 2.0, Math.PI * 1.0, true);
    const block = new THREE.ExtrudeGeometry(step, { depth: top + 0.02, bevelEnabled: false, curveSegments: 48 }).rotateX(Math.PI / 2);
    group.add(solid(block, stone, 0, top, 0));
    const seats = 30 + tier * 5;
    for (let i = 0; i < seats; i++) {
      if (next() < 0.08) continue;
      const a = Math.PI + ((i + 0.5) / seats) * Math.PI;
      const r = inner + 0.02;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const tall = 0.8 + next() * 0.4;
      crowd.push({ x, y: top + 0.015 * tall, z, sy: tall, color: CLOTHES[Math.floor(next() * 7)] });
      heads.push({ x, y: top + 0.04 * tall, z, color: next() < 0.3 ? "#f3e6c0" : ["#d9a27a", "#c08457", "#e8bd97"][Math.floor(next() * 3)] });
    }
  });
  group.add(scatter(new THREE.CapsuleGeometry(0.0095, 0.014, 4, 10), new THREE.MeshStandardMaterial({ roughness: 0.8 }), crowd));
  group.add(scatter(new THREE.SphereGeometry(0.0085, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.7 }), heads));

  // Flags along the top.
  const flags = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (1.08 + i * 0.14);
    const r = RING + 0.098;
    const cloth = new THREE.PlaneGeometry(0.05, 0.03, 8, 1).translate(0.025, 0, 0);
    const flag = live(solid(cloth, enamel(i % 2 ? "#f2b134" : "#c8202e", { side: THREE.DoubleSide, clearcoat: 0 }), Math.cos(a) * r, FLOOR + 0.27, Math.sin(a) * r));
    group.add(flag, solid(new THREE.CylinderGeometry(0.0018, 0.0022, 0.16, 6), enamel("#5b4632"), Math.cos(a) * r, FLOOR + 0.205, Math.sin(a) * r));
    return cloth;
  });

  const bull = new THREE.Group();
  const hide = clay();
  hide.roughness = 0.45;
  const trunk = new THREE.Group();
  trunk.add(solid(bullBody(), hide));
  for (const s of [-1, 1]) {
    trunk.add(solid(horn(s), hide));
    trunk.add(solid(new THREE.SphereGeometry(0.0072, 12, 10), enamel("#5e1712", { roughness: 0.1 }), 0.268, 0.236, s * 0.041));
  }
  bull.add(trunk);
  const upper = sculpt([limb([0, 0, 0], [0.004, -0.085, 0], 0.034, 0.018, HIDE, 0.01)], { min: [-0.045, -0.115, -0.045], max: [0.045, 0.045, 0.045], cell: 0.0068 });
  const lower = sculpt([limb([0, 0, 0], [0, -0.076, 0], 0.0165, 0.0115, HIDE, 0.01), egg([0.005, -0.09, 0], [0.017, 0.012, 0.0145], "#0f0c0c", 0.004)], { min: [-0.03, -0.108, -0.026], max: [0.03, 0.025, 0.026], cell: 0.0056 });
  const legs = [
    [0.11, 0.045, 0],
    [0.11, -0.045, 0.12],
    [-0.13, 0.045, 0.52],
    [-0.13, -0.045, 0.64],
  ].map(([x, z, phase]) => {
    const thigh = solid(upper, hide, x, 0.19, z);
    const shin = solid(lower, hide, 0.004, -0.085, 0);
    thigh.add(shin);
    bull.add(thigh);
    return { thigh, shin, phase };
  });
  const tail = live(solid(sculpt([limb([0, 0, 0], [-0.05, -0.075, 0], 0.0085, 0.006, HIDE, 0.01), egg([-0.056, -0.098, 0], [0.012, 0.026, 0.012], "#17110f", 0.008)], { min: [-0.075, -0.13, -0.02], max: [0.015, 0.015, 0.02], cell: 0.0048 }), hide, -0.2, 0.262, 0));
  trunk.add(tail);
  bull.scale.setScalar(0.72);
  group.add(bull);

  const matador = person({ head: "montera", hat: "#15110f", coat: "#2a4b8d", trousers: "#e0a93e", boots: "#1a1411", scarf: "#c8202e" });
  matador.scale.setScalar(0.66);
  matador.position.y = FLOOR + 0.003;
  group.add(matador);
  const cape = new THREE.PlaneGeometry(0.15, 0.13, 16, 12).translate(0.07, -0.062, 0);
  const rest = Float32Array.from(cape.attributes.position.array);
  const muleta = live(solid(cape, enamel("#c4162a", { side: THREE.DoubleSide, roughness: 0.7, clearcoat: 0.1 }), 0.05, 0.2, 0.09));
  muleta.rotation.y = -0.5;
  matador.add(muleta, live(solid(new THREE.CylinderGeometry(0.0028, 0.0028, 0.16, 8).rotateZ(Math.PI / 2).translate(0.07, 0, 0), enamel("#7a4a25"), 0.05, 0.2, 0.09)));
  matador.children[matador.children.length - 1].rotation.y = -0.5;

  const dust = Array.from({ length: 12 }, () => puff("#e6c68d", { size: 0.034, life: 0.9, rise: 0.035 }));
  dust.forEach((d) => group.add(d.mesh));
  let puffs = 0;
  let nextPuff = 0;
  const heel = new THREE.Vector3();

  return {
    group,
    lamp: "#ffd58a",
    step(dt, time) {
      // The bull's loop swings in close to the cape and out again to the boards.
      const a = time * 0.95;
      const r = 0.2 + 0.035 * Math.sin(a * 1.5);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const gallop = time * 2.1;
      const beat = Math.sin(gallop * Math.PI * 2);
      bull.position.set(x, FLOOR + 0.006 + Math.max(0, beat) * 0.014, z);
      bull.rotation.y = -a - Math.PI / 2;
      trunk.rotation.z = beat * 0.07;
      trunk.rotation.x = -0.13;
      for (const { thigh, shin, phase } of legs) {
        const p = (gallop + phase) * Math.PI * 2;
        thigh.rotation.z = Math.sin(p) * 0.72;
        shin.rotation.z = -Math.max(0, Math.cos(p)) * 1.15 - 0.08;
      }
      tail.rotation.z = -0.7 + Math.sin(time * 5) * 0.25;
      matador.rotation.y = -a - 0.25;
      matador.rotation.x = Math.sin(time * 1.9) * 0.05;
      const p = cape.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [px, py] = [rest[i * 3], rest[i * 3 + 1]];
        const loose = -py / 0.13;
        p.setXYZ(i, px + 0.02 * loose * Math.sin(time * 4), py, 0.026 * loose * Math.sin(px * 42 + time * 7) + 0.02 * loose);
      }
      p.needsUpdate = true;
      cape.computeVertexNormals();
      for (const cloth of flags) {
        const f = cloth.attributes.position;
        for (let i = 0; i < f.count; i++) f.setZ(i, Math.sin(f.getX(i) * 95 - time * 6) * 0.005 * Math.min(1, f.getX(i) * 40));
        f.needsUpdate = true;
      }
      if (time > nextPuff && dt > 0) {
        nextPuff = time + 0.09;
        dust[puffs++ % dust.length].play(heel.set(x - Math.sin(a) * -0.09, FLOOR + 0.012, z - Math.cos(a) * 0.09));
      }
      dust.forEach((d) => d.step(dt));
    },
  };
}
