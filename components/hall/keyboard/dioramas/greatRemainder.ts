import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { enamel, landscape, live, noise, rgb, solid, tint, v2, type Diorama } from "../sculpt";
import { person } from "../people";

/* The Great Remainder: a magician, his curtain, and the brass wheels that do the real work. */

function gear(teeth: number, module: number, brass: THREE.Material, steel: THREE.Material) {
  const pitch = (teeth * module) / 2;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const w = (Math.PI * 2) / teeth;
    const points: [number, number][] = [
      [pitch - module * 1.05, -0.3],
      [pitch - module * 0.2, -0.24],
      [pitch + module * 0.85, -0.12],
      [pitch + module * 0.85, 0.12],
      [pitch - module * 0.2, 0.24],
      [pitch - module * 1.05, 0.3],
    ];
    points.forEach(([r, o], k) => {
      const at = a + o * w;
      if (i === 0 && k === 0) shape.moveTo(Math.cos(at) * r, Math.sin(at) * r);
      else shape.lineTo(Math.cos(at) * r, Math.sin(at) * r);
    });
  }
  shape.closePath();
  // Windows between the spokes.
  const spokes = teeth > 14 ? 5 : 4;
  const outer = pitch - module * 2.4;
  const inner = module * 2.3;
  if (outer - inner > 0.012)
    for (let i = 0; i < spokes; i++) {
      const from = (i / spokes) * Math.PI * 2 + 0.17;
      const to = ((i + 1) / spokes) * Math.PI * 2 - 0.17;
      const window = new THREE.Path();
      window.absarc(0, 0, outer, from, to, false);
      window.absarc(0, 0, inner, to - 0.12, from + 0.12, true);
      window.closePath();
      shape.holes.push(window);
    }
  const group = new THREE.Group();
  group.add(solid(new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 12 }), brass));
  group.add(solid(new THREE.CylinderGeometry(module * 1.3, module * 1.5, 0.026, 24).rotateX(Math.PI / 2), brass, 0, 0, 0.01));
  group.add(solid(new THREE.SphereGeometry(module * 0.7, 14, 10), steel, 0, 0, 0.024));
  return { group, pitch };
}

export function greatRemainder(): Diorama {
  const group = new THREE.Group();
  const boards = (x: number) => Math.floor((x + 0.42) / 0.07);
  group.add(
    landscape({
      height: (x) => 0.03 - (((x + 0.42) / 0.07) % 1 < 0.05 ? 0.002 : 0),
      rings: 56,
      roughness: 0.45,
      color(x, z) {
        const grain = 0.86 + 0.2 * noise(boards(x) * 7.7, 3) + 0.12 * noise(x * 160, z * 14 + boards(x) * 5);
        return tint(rgb("#b77b45"), grain);
      },
      strata: ["#8e2436", "#7a1b2c", "#5f1322"],
      depth: 0.07,
    }).group,
  );

  // The proscenium: dark blue with a gold sunburst behind the machine.
  const gold = enamel("#e2b04a", { metalness: 0.75, roughness: 0.28 });
  const burst = document.createElement("canvas");
  burst.width = 512;
  burst.height = 384;
  const g = burst.getContext("2d")!;
  g.fillStyle = "#2b1f55";
  g.fillRect(0, 0, 512, 384);
  g.translate(200, 215);
  for (let i = 0; i < 32; i += 2) {
    g.fillStyle = i % 4 ? "#3a2b73" : "#46348a";
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 560, (i * Math.PI) / 16, ((i + 1) * Math.PI) / 16);
    g.fill();
  }
  const sky = new THREE.CanvasTexture(burst);
  sky.colorSpace = THREE.SRGBColorSpace;
  group.add(solid(new THREE.PlaneGeometry(0.76, 0.54), new THREE.MeshStandardMaterial({ map: sky, roughness: 0.9 }), 0, 0.3, -0.315));
  group.add(solid(new RoundedBoxGeometry(0.8, 0.56, 0.02, 2, 0.006), enamel("#3b1220"), 0, 0.3, -0.328));
  group.add(solid(new RoundedBoxGeometry(0.82, 0.035, 0.05, 3, 0.01), gold, 0, 0.585, -0.305));

  // Red velvet at both sides, tied back, and a swagged pelmet above.
  const velvet = new THREE.MeshPhysicalMaterial({ color: "#a5182c", roughness: 0.75, sheen: 1, sheenColor: new THREE.Color("#ff8a94"), sheenRoughness: 0.4, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const cloth = new THREE.PlaneGeometry(1, 0.53, 70, 26);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5;
      const v = (p.getY(i) + 0.265) / 0.53;
      // Gathered at the tie, a third of the way up, and spreading again below it.
      const tie = Math.exp(-(((v - 0.4) / 0.16) ** 2));
      const width = 0.2 * (1 - 0.58 * tie) * (v < 0.4 ? 0.86 : 1);
      p.setXYZ(i, s * (0.385 - u * width), 0.035 + v * 0.53, -0.27 + Math.sin(u * 34) * 0.014 * (1 - 0.5 * tie) + 0.02 * tie);
    }
    cloth.computeVertexNormals();
    group.add(solid(cloth, velvet));
    group.add(solid(new THREE.TorusGeometry(0.044, 0.007, 10, 28).rotateX(Math.PI / 2).scale(1, 1, 0.55), gold, s * 0.342, 0.247, -0.25));
    group.add(solid(new THREE.ConeGeometry(0.012, 0.05, 14), gold, s * 0.305, 0.21, -0.235));
  }
  for (let i = 0; i < 5; i++) {
    const swag = new THREE.PlaneGeometry(0.168, 1, 22, 9);
    const p = swag.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / 0.084;
      const v = 0.5 - p.getY(k);
      p.setXYZ(k, p.getX(k), 0.57 - v * (0.045 + 0.055 * (1 - u * u)), -0.262 + 0.013 * Math.sin(v * 13 + 1) * (1 - 0.6 * u * u) + 0.012 * (1 - u * u));
    }
    swag.computeVertexNormals();
    group.add(solid(swag, velvet, -0.32 + i * 0.16, 0, 0));
  }

  // The machine: three wheels in mesh, on a stand.
  const steel = enamel("#5a5f6e", { metalness: 0.8, roughness: 0.3 });
  const MODULE = 0.0125;
  const big = gear(20, MODULE, gold, steel);
  const middle = gear(13, MODULE, enamel("#c98a3b", { metalness: 0.8, roughness: 0.3 }), steel);
  const small = gear(9, MODULE, gold, steel);
  const AT = new THREE.Vector3(-0.145, 0.24, -0.2);
  const reach = big.pitch + middle.pitch;
  const lean = 0.62;
  big.group.position.copy(AT);
  middle.group.position.set(AT.x + Math.cos(lean) * reach, AT.y + Math.sin(lean) * reach, AT.z);
  const reach2 = middle.pitch + small.pitch;
  small.group.position.set(middle.group.position.x + Math.cos(-0.95) * reach2, middle.group.position.y + Math.sin(-0.95) * reach2, AT.z);
  group.add(big.group, middle.group, small.group);
  const stand = enamel("#3a2418", { roughness: 0.4 });
  group.add(solid(new RoundedBoxGeometry(0.3, 0.05, 0.09, 3, 0.01), stand, -0.12, 0.055, -0.21));
  for (const w of [big, middle, small]) {
    const { x, y } = w.group.position;
    group.add(solid(new RoundedBoxGeometry(0.02, y - 0.05, 0.01, 2, 0.003), stand, x, (y + 0.05) / 2, -0.222));
  }
  // A crank on the big wheel.
  big.group.add(solid(new THREE.CylinderGeometry(0.004, 0.004, 0.045, 10).rotateX(Math.PI / 2), steel, 0.078, 0, 0.034), solid(new THREE.SphereGeometry(0.0115, 16, 12), enamel("#b3202c", { roughness: 0.2, clearcoat: 1 }), 0.078, 0, 0.06));

  // The magician, arms wide, with cape and wand.
  const magician = new THREE.Group();
  const figure = person({ head: "topper", hat: "#1b1626", coat: "#1f1a2c", trousers: "#1f1a2c", boots: "#0f0c14", scarf: "#c8202e", hair: "#d8d3cc", flourish: true });
  magician.add(figure);
  const cape = new THREE.PlaneGeometry(1, 1, 28, 16);
  const cp = cape.attributes.position;
  const drape = (time: number) => {
    for (let i = 0; i < cp.count; i++) {
      const row = Math.floor(i / 29);
      const u = (i % 29) / 14 - 1;
      const v = row / 16;
      const wide = 0.055 + 0.075 * v;
      cp.setXYZ(i, -0.035 - 0.05 * v - 0.03 * (1 - u * u) + 0.007 * Math.sin(u * 11 + time * 2) * v, 0.232 - v * 0.215, u * wide);
    }
    cp.needsUpdate = true;
    cape.computeVertexNormals();
  };
  drape(0);
  magician.add(live(solid(cape, new THREE.MeshPhysicalMaterial({ color: "#6d1fa0", roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color("#d9a8ff"), side: THREE.DoubleSide }))));
  const wand = new THREE.Group();
  wand.position.set(0.026, 0.205, 0.118);
  wand.add(solid(new THREE.CylinderGeometry(0.0036, 0.0042, 0.11, 10).translate(0, 0.05, 0), enamel("#17131f")));
  for (const y of [-0.004, 0.106]) wand.add(solid(new THREE.CylinderGeometry(0.0046, 0.0046, 0.016, 10), enamel("#ffffff"), 0, y, 0));
  magician.add(wand);
  magician.scale.setScalar(1.06);
  magician.position.set(0.215, 0.031, 0.04);
  magician.rotation.y = -Math.PI / 2 + 0.35;
  group.add(magician);

  // Sparks off the wand, and a hat on the floor for the coins.
  const star = new THREE.OctahedronGeometry(0.008, 0);
  const sparkle = enamel("#ffe9a0", { emissive: "#ffcf4a", emissiveIntensity: 1 });
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const mesh = live(solid(star, sparkle));
    mesh.castShadow = false;
    group.add(mesh);
    return { mesh, offset: i / 14, a: i * 2.4 };
  });
  const brim = [[0.03, 0.0], [0.03, 0.05], [0.049, 0.053], [0.049, 0.056], [0.027, 0.054], [0.027, 0.004], [0, 0.004]].map(v2);
  group.add(solid(new THREE.LatheGeometry(brim, 30), enamel("#1b1626", { side: THREE.DoubleSide }), -0.2, 0.03, 0.2));
  // Playing cards fanned beside it: backs only.
  const card = new RoundedBoxGeometry(0.044, 0.0016, 0.064, 2, 0.0007);
  ["#b3202c", "#f7f0dc", "#b3202c", "#f7f0dc"].forEach((c, i) => {
    const mesh = solid(card, enamel(c, { roughness: 0.4 }), -0.06 + i * 0.018, 0.0315 + i * 0.0015, 0.25 - i * 0.004);
    mesh.rotation.y = 0.5 - i * 0.28;
    group.add(mesh);
  });

  const tip = new THREE.Vector3();
  return {
    group,
    lamp: "#ffdf9e",
    glow: [sparkle],
    step(_dt, time) {
      const turn = time * 0.45;
      big.group.rotation.z = turn;
      middle.group.rotation.z = -turn * (20 / 13) + 0.12;
      small.group.rotation.z = turn * (20 / 9) + 0.2;
      magician.rotation.y = -Math.PI / 2 + 0.35 + 0.16 * Math.sin(time * 0.7);
      wand.rotation.set(0.35 + 0.35 * Math.sin(time * 1.9), 0, -0.25 + 0.3 * Math.sin(time * 1.3));
      drape(time);
      wand.localToWorld(tip.set(0, 0.112, 0));
      group.worldToLocal(tip);
      for (const { mesh, offset, a } of sparks) {
        const t = (time * 0.55 + offset) % 1;
        const r = 0.02 + t * 0.12;
        mesh.position.set(tip.x + Math.cos(a + t * 2) * r, tip.y + 0.09 * t - 0.12 * t * t, tip.z + Math.sin(a + t * 2) * r * 0.6);
        mesh.scale.setScalar((1 - t) * (0.6 + 0.4 * Math.sin(time * 14 + a)));
        mesh.rotation.set(time * 3 + a, time * 4, 0);
      }
    },
  };
}
