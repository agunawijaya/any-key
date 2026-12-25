import * as THREE from "three";
import { blend, clay, egg, enamel, grass, landscape, limb, live, noise, puff, rgb, scatter, sculpt, seeded, smooth, solid, tint, type Diorama } from "../sculpt";

/* Mugwump & Co.: a still pond, and something round and mossy that comes up to see what the noise was. */

const MOSS = "#7f9a4a";

function mugwump() {
  const group = new THREE.Group();
  const skin = clay();
  skin.roughness = 0.5;
  group.add(
    solid(
      sculpt(
        [
          egg([0, 0, 0], [0.098, 0.082, 0.1], MOSS, 0.03),
          egg([0.028, -0.028, 0], [0.08, 0.05, 0.088], "#c9c67e", 0.03),
          // Mostly ears.
          egg([-0.022, 0.093, 0.083], [0.03, 0.052, 0.05], MOSS, 0.022),
          egg([-0.022, 0.093, -0.083], [0.03, 0.052, 0.05], MOSS, 0.022),
          egg([0.098, -0.002, 0], [0.015, 0.012, 0.018], "#3c3a2a", 0.006),
          egg([0.072, -0.02, 0.026], [0.028, 0.02, 0.026], "#d6d08c", 0.014),
          egg([0.072, -0.02, -0.026], [0.028, 0.02, 0.026], "#d6d08c", 0.014),
          // A sprig growing out of the top.
          limb([-0.01, 0.07, 0], [-0.016, 0.122, 0.004], 0.0045, 0.003, "#5d7a35", 0.012),
          egg([-0.004, 0.132, 0.014], [0.012, 0.0055, 0.016], "#a3c95a", 0.004),
          egg([-0.026, 0.138, -0.008], [0.012, 0.0055, 0.016], "#a3c95a", 0.004),
        ],
        {
          min: [-0.115, -0.1, -0.15],
          max: [0.125, 0.165, 0.15],
          cell: 0.0056,
          paint(x, y, z, color, normal) {
            const tufts = 0.82 + 0.34 * noise(x * 70 + y * 20, z * 70);
            const ear = smooth(0.35, 0.8, normal[0]) * smooth(0.052, 0.07, y) * smooth(0.05, 0.065, Math.abs(z));
            const spots = noise(x * 34 + 5, z * 34 + y * 20) > 0.68 && x < 0.03 ? 0.4 : 0;
            return tint(blend(blend(color, rgb("#4f6b2c"), spots), rgb("#e8a88f"), ear * 0.85), tufts);
          },
        },
      ),
      skin,
    ),
  );
  const black = enamel("#161310", { roughness: 0.05, clearcoat: 1 });
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    group.add(solid(new THREE.SphereGeometry(0.0215, 24, 18), enamel("#fffbe8", { roughness: 0.1, clearcoat: 1 }), 0.066, 0.026, s * 0.041));
    group.add(solid(new THREE.SphereGeometry(0.0135, 20, 14), black, 0.077, 0.028, s * 0.042));
    group.add(solid(new THREE.SphereGeometry(0.0038, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 0.0885, 0.034, s * 0.044));
    const lid = live(solid(new THREE.SphereGeometry(0.0228, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), enamel("#6d883e"), 0.066, 0.026, s * 0.041));
    lids.push(lid);
    group.add(lid);
  }
  return { group, lids };
}

/** A lily pad: a round leaf with its notch, dished at the rim. */
function lilyPad(r: number) {
  const pad = new THREE.CircleGeometry(r, 40, 0.22, Math.PI * 2 - 0.44).rotateX(-Math.PI / 2);
  const p = pad.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getZ(i)) / r;
    p.setY(i, 0.006 * d ** 3 + 0.002 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 9) * d);
  }
  pad.computeVertexNormals();
  return pad;
}

export function mugwumpCo(): Diorama {
  const group = new THREE.Group();
  const WATER = 0.058;
  const shore = (x: number, z: number) => Math.hypot(x * 0.96, z * 1.04 - 0.02) - 0.325 - 0.035 * Math.sin(Math.atan2(z, x) * 3 + 0.6) * smooth(0.1, 0.3, Math.hypot(x, z));
  const height = (x: number, z: number) => {
    const d = shore(x, z);
    return 0.012 + 0.072 * smooth(-0.1, 0.03, d) + 0.02 * smooth(0.02, 0.14, d) + 0.006 * noise(x * 12, z * 12);
  };
  group.add(
    landscape({
      height,
      rings: 46,
      color(x, z) {
        const d = shore(x, z);
        const speck = 0.88 + 0.24 * noise(x * 100, z * 100);
        const bank = blend(rgb("#8a7a4a"), rgb("#6f9440"), smooth(-0.01, 0.03, d));
        return tint(blend(rgb("#2c4b45"), bank, smooth(-0.07, 0, d)), speck);
      },
      strata: ["#6f9440", "#7a5e3a", "#5f482e", "#4a3826"],
    }).group,
    grass({ count: 620, seed: 88, height, where: (x, z) => shore(x, z) > 0.022, colors: ["#4f8038", "#669a45", "#7fb055", "#3f6d33"] }),
  );
  const water = new THREE.MeshPhysicalMaterial({ color: "#3f8f8c", roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.78 });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(0.375, 64).rotateX(-Math.PI / 2), water);
  surface.position.y = WATER;
  surface.receiveShadow = true;
  group.add(live(surface));

  // Reeds and bulrushes in the shallows.
  const next = seeded(63);
  const stems: Parameters<typeof scatter>[2] = [];
  const rushes: Parameters<typeof scatter>[2] = [];
  const blades: Parameters<typeof scatter>[2] = [];
  for (let i = 0; i < 34; i++) {
    const a = Math.PI * (0.98 + next() * 0.75) + (i % 5 === 0 ? 2.6 : 0);
    const r = 0.3 + next() * 0.06;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r + 0.02];
    const tall = 0.13 + next() * 0.12;
    const lean = (next() - 0.5) * 0.25;
    if (i % 3 === 0) {
      stems.push({ x, y: 0.05 + tall / 2, z, rz: lean, sy: tall });
      rushes.push({ x: x - Math.sin(lean) * tall * 0.5, y: 0.05 + tall * 0.97, z, rz: lean });
    } else blades.push({ x, y: 0.045 + tall * 0.42, z, rz: lean * 1.8, rx: (next() - 0.5) * 0.3, sy: tall, color: ["#5f8f3e", "#76a54a", "#4c7a36"][i % 3] });
  }
  group.add(scatter(new THREE.CylinderGeometry(0.0022, 0.003, 1, 6), enamel("#6f8f45"), stems), scatter(new THREE.CapsuleGeometry(0.0085, 0.036, 6, 14), enamel("#6b4226", { roughness: 0.95, clearcoat: 0 }), rushes), scatter(new THREE.ConeGeometry(0.0065, 0.86, 4).scale(1, 1, 0.35), new THREE.MeshStandardMaterial({ roughness: 0.7 }), blades));

  const green = enamel("#4c8a3f", { side: THREE.DoubleSide, roughness: 0.35 });
  const pads = [
    [0.19, 0.17, 0.062, 0.4],
    [0.245, 0.055, 0.045, 2.2],
    [-0.22, 0.17, 0.055, 4],
    [-0.13, 0.245, 0.04, 1.2],
    [0.02, -0.21, 0.05, 5.2],
  ].map(([x, z, r, a], i) => {
    const pad = new THREE.Group();
    pad.add(solid(lilyPad(r), green));
    pad.position.set(x, WATER + 0.003, z);
    pad.rotation.y = a;
    if (i === 0 || i === 2) {
      // A water lily: three rings of petals.
      const petal = new THREE.SphereGeometry(0.012, 12, 8).scale(1, 0.28, 0.5).translate(0.012, 0, 0);
      const petals: Parameters<typeof scatter>[2] = [];
      for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 8 - ring; k++) petals.push({ x: 0, y: 0.008 + ring * 0.004, z: 0, ry: (k / (8 - ring)) * Math.PI * 2 + ring * 0.4, rz: 0.25 + ring * 0.38, s: 1.25 - ring * 0.22 });
      pad.add(scatter(petal, enamel(i ? "#ffd9ec" : "#fff4f8", { roughness: 0.4 }), petals), solid(new THREE.SphereGeometry(0.0065, 12, 10), enamel("#f7c23c"), 0, 0.017, 0));
    }
    group.add(pad);
    return pad;
  });

  // Rings on the water, wherever something breaks it.
  const rings = Array.from({ length: 6 }, () => {
    const paint = new THREE.MeshBasicMaterial({ color: "#e9fbf5", transparent: true, opacity: 0, depthWrite: false });
    const mesh = live(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56).rotateX(-Math.PI / 2), paint));
    mesh.position.y = WATER + 0.002;
    mesh.renderOrder = 2;
    group.add(mesh);
    return { mesh, paint, age: 9 };
  });
  let ringed = 0;
  const ring = (x: number, z: number) => {
    const r = rings[ringed++ % rings.length];
    r.age = 0;
    r.mesh.position.set(x, WATER + 0.002, z);
  };

  const beast = mugwump();
  group.add(beast.group);
  const stone = live(solid(new THREE.DodecahedronGeometry(0.011, 1), enamel("#8d8a86", { roughness: 0.9, clearcoat: 0 })));
  group.add(stone);
  const splash = Array.from({ length: 6 }, (_, i) => puff("#dff6f2", { size: 0.016, life: 0.5, rise: 0.055, drift: [Math.cos(i) * 0.035, Math.sin(i) * 0.035] }));
  splash.forEach((s) => group.add(s.mesh));

  const SPOTS = [
    [0.03, 0.1, 0.15],
    [-0.14, -0.02, 0.5],
    [0.12, -0.06, -0.35],
  ];
  const plop = new THREE.Vector3();
  const CYCLE = 6;
  let cast = -1;
  let rippled = 0;
  return {
    group,
    lamp: "#d8f5c0",
    still: 2.6,
    step(dt, time) {
      const round = Math.floor(time / CYCLE);
      const t = time % CYCLE;
      const [x, z, turn] = SPOTS[round % SPOTS.length];
      // A pebble goes plop; up it comes to look; a blink; and down.
      const fall = t / 0.55;
      plop.set(x + 0.13, WATER, z + 0.13);
      stone.visible = fall < 1;
      stone.position.set(plop.x + (1 - fall) * 0.2, WATER + (1 - fall * fall) * 0.42, plop.z + (1 - fall) * 0.1);
      stone.rotation.set(time * 7, time * 5, 0);
      if (fall >= 1 && cast !== round && dt > 0) {
        cast = round;
        ring(plop.x, plop.z);
        splash.forEach((s) => s.play(plop));
      }
      const up = smooth(1, 1.7, t) * (1 - smooth(5, 5.6, t));
      beast.group.position.set(x, WATER - 0.2 + up * 0.225 + Math.sin(time * 2.2) * 0.004 * up, z);
      beast.group.rotation.set(0, -Math.PI / 2 + 0.55 + turn + Math.sin(t * 1.5) * 0.45 * smooth(1.8, 2.4, t), Math.sin(time * 1.6) * 0.03);
      if (up > 0.15 && up < 0.98 && time - rippled > 0.28 && dt > 0) {
        rippled = time;
        ring(x, z);
      }
      if (rippled > time) rippled = 0;
      const blink = (t > 3 && t < 3.14) || (t > 4.3 && t < 4.42);
      for (const lid of beast.lids) lid.rotation.z = blink ? -0.75 : 0.62;
      for (const r of rings) {
        r.age += dt;
        const k = r.age / 1.9;
        r.mesh.visible = k < 1;
        r.mesh.scale.setScalar(0.03 + k * 0.17);
        r.paint.opacity = 0.55 * (1 - k);
      }
      pads.forEach((pad, i) => {
        pad.position.y = WATER + 0.003 + Math.sin(time * 1.3 + i) * 0.0022;
        pad.rotation.z = Math.sin(time * 1.1 + i * 2) * 0.03;
      });
      splash.forEach((s) => s.step(dt));
    },
  };
}
