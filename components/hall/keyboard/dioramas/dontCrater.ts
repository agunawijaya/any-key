import * as THREE from "three";
import { blend, enamel, landscape, live, noise, puff, rgb, seeded, smooth, solid, tint, v2, type Diorama } from "../sculpt";
import { person } from "../people";

/* Don't Crater: one lander, one flat spot between the craters, and one astronaut watching very closely. */

const CRATERS = [
  [0.27, 0.24, 0.1],
  [-0.29, 0.27, 0.085],
  [0.3, -0.12, 0.07],
  [-0.12, 0.34, 0.045],
  [-0.33, -0.05, 0.05],
  [0.1, 0.36, 0.035],
  [-0.2, -0.34, 0.07],
];
const PAD = { x: 0.02, z: -0.04 };

function lander() {
  const group = new THREE.Group();
  const white = enamel("#f6f4ef", { roughness: 0.3, clearcoat: 0.8 });
  const orange = enamel("#ff6b1a", { roughness: 0.35 });
  const foil = enamel("#e0a63a", { metalness: 0.9, roughness: 0.32, flatShading: true });
  const steel = enamel("#8b909c", { metalness: 0.8, roughness: 0.3 });
  const dark = enamel("#22242e", { roughness: 0.4 });

  // The descent stage: a crumpled gold octagon.
  const stage = new THREE.CylinderGeometry(0.1, 0.108, 0.066, 8, 5);
  const p = stage.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    if (r < 0.05) continue;
    const crumple = 1 + (noise(p.getX(i) * 90 + 7, p.getY(i) * 90 + p.getZ(i) * 60) - 0.5) * 0.07;
    p.setX(i, p.getX(i) * crumple);
    p.setZ(i, p.getZ(i) * crumple);
  }
  group.add(solid(stage, foil, 0, 0.1, 0));
  group.add(solid(new THREE.CylinderGeometry(0.103, 0.103, 0.006, 8), steel, 0, 0.135, 0));

  // The cabin: a white egg with an orange belt and one big round window.
  const cabin = new THREE.LatheGeometry([[0.066, 0], [0.086, 0.012], [0.094, 0.04], [0.09, 0.075], [0.074, 0.108], [0.046, 0.13], [0.016, 0.138], [0, 0.139]].map(v2), 44);
  group.add(solid(cabin, white, 0, 0.137, 0));
  group.add(solid(new THREE.CylinderGeometry(0.0955, 0.0955, 0.014, 44, 1, true), orange, 0, 0.18, 0));
  const port = new THREE.Group();
  port.position.set(0, 0.2, 0.078);
  port.rotation.x = -0.28;
  port.add(solid(new THREE.TorusGeometry(0.036, 0.0068, 14, 40), steel, 0, 0, 0.006));
  port.add(solid(new THREE.SphereGeometry(0.036, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.35), enamel("#152a52", { roughness: 0.03, clearcoat: 1, emissive: "#3a6bff", emissiveIntensity: 0.25 }), 0, 0, 0.004));
  group.add(port);
  group.add(solid(new THREE.CylinderGeometry(0.0022, 0.003, 0.07, 8), steel, 0.02, 0.3, -0.01));
  const beacon = enamel("#ff3b3b", { emissive: "#ff2b2b", emissiveIntensity: 1 });
  group.add(solid(new THREE.SphereGeometry(0.0072, 14, 10), beacon, 0.02, 0.337, -0.01));
  const dish = solid(new THREE.SphereGeometry(0.026, 24, 12, 0, Math.PI * 2, 0, 0.95), enamel("#f6f4ef", { side: THREE.DoubleSide }), -0.05, 0.3, 0);
  dish.rotation.set(2.6, 0, 0.5);
  group.add(dish, solid(new THREE.CylinderGeometry(0.002, 0.002, 0.045, 6), steel, -0.046, 0.262, 0));

  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    const leg = new THREE.Group();
    leg.rotation.y = -a;
    const strut = (from: [number, number, number], to: [number, number, number], r: number, paint: THREE.Material) => {
      const [f, t] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
      const rod = solid(new THREE.CylinderGeometry(r, r, f.distanceTo(t), 10), paint);
      rod.position.lerpVectors(f, t, 0.5);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t.clone().sub(f).normalize());
      leg.add(rod);
    };
    strut([0.095, 0.122, 0], [0.165, 0.014, 0], 0.0058, white);
    strut([0.09, 0.078, 0.035], [0.14, 0.05, 0], 0.0034, steel);
    strut([0.09, 0.078, -0.035], [0.14, 0.05, 0], 0.0034, steel);
    leg.add(solid(new THREE.LatheGeometry([[0, 0.004], [0.02, 0.003], [0.029, 0.009], [0.027, 0], [0, -0.002]].map(v2), 24), steel, 0.167, 0.004, 0));
    group.add(leg);
  }
  const bell = new THREE.LatheGeometry([[0.014, 0.066], [0.016, 0.05], [0.03, 0.03], [0.036, 0.022], [0.033, 0.022], [0.012, 0.05]].map(v2), 28);
  group.add(solid(bell, dark));

  const plume = new THREE.Group();
  plume.position.y = 0.032;
  for (const [w, h, color, opacity] of [
    [0.03, 0.17, "#ff7a2a", 0.4],
    [0.02, 0.12, "#ffd45a", 0.7],
    [0.011, 0.07, "#ffffff", 0.95],
  ] as const) {
    const cone = new THREE.ConeGeometry(w, h, 24, 6, true).rotateX(Math.PI).translate(0, -h / 2, 0);
    plume.add(live(new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))));
  }
  group.add(plume);
  return { group, plume, beacon };
}

/** A small Earth, painted by hand: seas, land, weather. */
function earth() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext("2d")!;
  const image = g.createImageData(512, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      // Two reads of the noise, faded over each other, so the map joins up with itself.
      const blendAt = x / 512;
      const read = (f: number, o: number) => noise((x / 512) * f + o, (y / 256) * f * 0.6 + o) * (1 - blendAt) + noise(((x - 512) / 512) * f + o + 40, (y / 256) * f * 0.6 + o) * blendAt;
      const land = read(8, 3) * 0.65 + read(22, 9) * 0.35;
      const cloud = read(10, 60) * 0.6 + read(30, 90) * 0.4;
      const cold = Math.abs(y - 128) > 108;
      let c = cold ? rgb("#f4f8fb") : land > 0.54 ? blend(rgb("#4f8a3f"), rgb("#b79b5c"), smooth(0.56, 0.7, land)) : blend(rgb("#1c57a8"), rgb("#2f86cf"), smooth(0.38, 0.54, land));
      c = blend(c, [1, 1, 1], smooth(0.52, 0.66, cloud) * 0.9);
      image.data.set([...c.map((v) => 255 * v ** (1 / 2.2)), 255], (y * 512 + x) * 4);
    }
  g.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return solid(new THREE.SphereGeometry(0.062, 40, 28), new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.5, clearcoat: 0.4, emissive: "#16304f", emissiveIntensity: 0.4 }));
}

export function dontCrater(): Diorama {
  const group = new THREE.Group();
  const next = seeded(70);
  const dimples = Array.from({ length: 26 }, () => [(next() - 0.5) * 0.8, (next() - 0.5) * 0.8, 0.009 + next() * 0.016]);
  const height = (x: number, z: number) => {
    let y = 0.055 + 0.016 * noise(x * 6 + 1, z * 6) + 0.004 * noise(x * 30, z * 30);
    for (const [cx, cz, r] of CRATERS) {
      const d = Math.hypot(x - cx, z - cz) / r;
      if (d < 1.7) y += r * (-0.42 * smooth(0.95, 0.35, d) + 0.17 * Math.exp(-(((d - 1.02) / 0.16) ** 2)));
    }
    for (const [cx, cz, r] of dimples) {
      const d = Math.hypot(x - cx, z - cz) / r;
      if (d < 1.4) y += r * (-0.3 * smooth(1, 0.3, d) + 0.08 * Math.exp(-(((d - 1.05) / 0.18) ** 2)));
    }
    const flat = smooth(0.24, 0.15, Math.hypot(x - PAD.x, z - PAD.z));
    return y + (0.062 - y) * flat * 0.85;
  };
  group.add(
    landscape({
      height,
      rings: 74,
      color(x, z, y) {
        const speck = 0.88 + 0.24 * noise(x * 140, z * 140);
        const lift = smooth(0.02, 0.09, y);
        const scorch = smooth(0.1, 0.02, Math.hypot(x - PAD.x, z - PAD.z)) * 0.35;
        return tint(blend(blend(rgb("#7d7b84"), rgb("#c9c6c8"), lift), rgb("#3d3a42"), scorch), speck);
      },
      strata: ["#a5a2a8", "#87848c", "#6c6a73", "#54525b"],
    }).group,
  );

  const craft = lander();
  craft.group.scale.setScalar(0.92);
  group.add(craft.group);
  const planet = earth();
  planet.position.set(-0.28, 0.5, -0.3);
  planet.userData.live = true;
  // Held up on a brass wire, as in an orrery.
  const wire = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.36, 0.05, -0.36), new THREE.Vector3(-0.4, 0.3, -0.36), new THREE.Vector3(-0.33, 0.47, -0.32), new THREE.Vector3(-0.285, 0.46, -0.3)]);
  group.add(planet, solid(new THREE.TubeGeometry(wire, 30, 0.003, 8), enamel("#d9a441", { metalness: 0.8, roughness: 0.3 })));

  const astronaut = person({ head: "helmet", hat: "#ffffff", coat: "#f3f1ec", trousers: "#e9e6df", boots: "#8b909c", scarf: "#ff6b1a", skin: "#e9e6df", hair: "#ffffff" });
  astronaut.scale.setScalar(0.52);
  astronaut.position.set(0.17, height(0.17, 0.3), 0.3);
  astronaut.rotation.y = 1.9;
  group.add(astronaut);
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 80;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#ffcf3a";
  g.fillRect(0, 0, 64, 80);
  g.fillStyle = "#6a48ff";
  g.fillRect(64, 0, 64, 80);
  const flagMap = new THREE.CanvasTexture(canvas);
  flagMap.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.PlaneGeometry(0.1, 0.062, 10, 2);
  const bp = banner.attributes.position;
  // No wind here: the cloth keeps the creases it was folded with.
  for (let i = 0; i < bp.count; i++) bp.setZ(i, Math.sin(bp.getX(i) * 110) * 0.003);
  banner.computeVertexNormals();
  const [fx, fz] = [0.33, 0.06];
  const fy = height(fx, fz);
  const pole = enamel("#c9ced6", { metalness: 0.8, roughness: 0.3 });
  group.add(solid(new THREE.CylinderGeometry(0.0022, 0.0022, 0.19, 8), pole, fx - 0.051, fy + 0.09, fz), solid(new THREE.CylinderGeometry(0.0016, 0.0016, 0.104, 6).rotateZ(Math.PI / 2), pole, fx, fy + 0.183, fz), solid(banner, new THREE.MeshStandardMaterial({ map: flagMap, side: THREE.DoubleSide, roughness: 0.7 }), fx, fy + 0.151, fz));

  const dust = Array.from({ length: 16 }, (_, i) => puff("#cfccd0", { size: 0.036 + (i % 4) * 0.008, life: 1, rise: 0.012, drift: [Math.cos(i * 0.785) * 0.17, Math.sin(i * 0.785) * 0.17] }));
  dust.forEach((d) => group.add(d.mesh));
  const under = new THREE.Vector3(PAD.x, 0.07, PAD.z);
  let blown = 0;
  let lastBlow = 0;
  const CYCLE = 11;
  const HIGH = 0.3;
  return {
    group,
    lamp: "#dfe6ff",
    glow: [craft.beacon],
    step(dt, time) {
      // Down slowly, a breath on the ground, then up for another go.
      const t = time % CYCLE;
      const down = 1 - smooth(0.5, 5, t) + smooth(8, 10.6, t);
      const burning = t < 5 || t > 7.9;
      const drift = Math.sin(time * 1.4) * 0.03 * down;
      craft.group.position.set(PAD.x + drift, 0.06 + down * HIGH, PAD.z);
      craft.group.rotation.set(Math.sin(time * 1.1) * 0.04 * down, 0.3 + Math.sin(time * 0.3) * 0.1 * down, -Math.cos(time * 1.4) * 0.07 * down);
      craft.plume.visible = burning;
      const throttle = 0.75 + 0.25 * Math.sin(time * 41) * Math.sin(time * 27) + 0.2 * smooth(0.5, 0, down);
      craft.plume.scale.set(1, Math.min(throttle, 0.25 + down * 3.4), 1);
      const near = down < 0.42 && burning;
      if (near && time > lastBlow + 0.07 && dt > 0) {
        lastBlow = time;
        dust[blown++ % dust.length].play(under);
      }
      if (lastBlow > time) lastBlow = time;
      dust.forEach((d) => d.step(dt));
      planet.rotation.y = time * 0.12;
      astronaut.position.y = height(0.17, 0.3) + Math.max(0, Math.sin(time * 1.7)) * (down < 0.05 ? 0.05 : 0.006);
      craft.beacon.emissiveIntensity = Math.sin(time * 5) > 0.3 ? 2 : 0.2;
    },
  };
}
