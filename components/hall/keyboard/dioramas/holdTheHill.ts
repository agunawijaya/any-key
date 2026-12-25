import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { blend, clay, enamel, grass, landscape, live, noise, puff, rgb, scatter, seeded, smooth, solid, tint, type Diorama } from "../sculpt";
import { person } from "../people";

/* Hold the Hill: Blue on the crest, Red below it, and iron going both ways over the trees. */

const FIRE_EVERY = 3.4;
const FLIGHT = 1.25;

function fieldPiece(paint: string) {
  const group = new THREE.Group();
  const timber = enamel(paint, { roughness: 0.6 });
  const iron = enamel("#2b2a2c", { metalness: 0.7, roughness: 0.35 });
  const bronze = enamel("#c08a3e", { metalness: 0.8, roughness: 0.28 });
  for (const s of [-1, 1]) {
    group.add(solid(new THREE.TorusGeometry(0.03, 0.0038, 8, 30), timber, 0, 0.034, s * 0.03));
    for (let i = 0; i < 4; i++) {
      const spoke = solid(new THREE.BoxGeometry(0.0032, 0.058, 0.003), timber, 0, 0.034, s * 0.03);
      spoke.rotation.z = (i * Math.PI) / 4;
      group.add(spoke);
    }
    group.add(solid(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 12).rotateX(Math.PI / 2), iron, 0, 0.034, s * 0.03));
  }
  const trail = solid(new RoundedBoxGeometry(0.1, 0.01, 0.018, 2, 0.003), timber, -0.042, 0.02, 0);
  trail.rotation.z = 0.3;
  group.add(trail);
  const barrel = new THREE.Group();
  barrel.position.set(0.004, 0.047, 0);
  barrel.rotation.z = 0.38;
  barrel.add(solid(new THREE.CylinderGeometry(0.0085, 0.0125, 0.085, 18).rotateZ(-Math.PI / 2).translate(0.016, 0, 0), bronze));
  barrel.add(solid(new THREE.TorusGeometry(0.0095, 0.0026, 8, 20).rotateY(Math.PI / 2), bronze, 0.056, 0, 0), solid(new THREE.SphereGeometry(0.0065, 12, 10), bronze, -0.032, 0, 0));
  group.add(barrel);
  return { group, barrel };
}

function flag(color: string, stripe: string) {
  const group = new THREE.Group();
  group.add(solid(new THREE.CylinderGeometry(0.0024, 0.0028, 0.2, 8).translate(0, 0.1, 0), enamel("#6b4a2c")));
  group.add(solid(new THREE.SphereGeometry(0.0055, 10, 8), enamel("#e2b04a", { metalness: 0.7, roughness: 0.3 }), 0, 0.203, 0));
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 64;
  const g = canvas.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, 96, 64);
  g.fillStyle = stripe;
  g.fillRect(0, 24, 96, 16);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const cloth = new THREE.PlaneGeometry(0.095, 0.06, 16, 3).translate(0.0475, 0, 0);
  group.add(live(solid(cloth, new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.8 }), 0, 0.165, 0)));
  const wave = (time: number) => {
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 62 - time * 7) * 0.009 * Math.min(1, p.getX(i) * 22));
    p.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  return { group, wave };
}

export function holdTheHill(): Diorama {
  const group = new THREE.Group();
  const height = (x: number, z: number) => 0.045 + 0.23 * smooth(0.16, -0.2, x + 0.05 * Math.sin(z * 5)) + 0.014 * noise(x * 7 + 2, z * 7) + 0.004 * noise(x * 26, z * 26);
  const track = (x: number, z: number) => smooth(0.034, 0.014, Math.abs(z - 0.05 - 0.09 * Math.sin(x * 7)));
  group.add(
    landscape({
      height,
      color(x, z, y) {
        const speck = 0.9 + 0.2 * noise(x * 100, z * 100);
        const steep = smooth(0.006, 0.014, height(x - 0.012, z) - y);
        const turf = blend(rgb("#8fae4c"), rgb("#6c8f3a"), noise(x * 11, z * 11));
        return tint(blend(blend(turf, rgb("#a8b262"), steep * 0.6), rgb("#c69a62"), track(x, z) * 0.9), speck);
      },
      strata: ["#7d9a42", "#a9693a", "#8f5630", "#6f6660", "#57504d", "#46403f"],
    }).group,
    grass({ count: 560, seed: 52, height, where: (x, z) => track(x, z) < 0.2 }),
  );

  // Firs and round-headed trees on the slope.
  const next = seeded(19);
  const bark = enamel("#6b4a2f", { roughness: 0.9, clearcoat: 0 });
  const firs: Parameters<typeof scatter>[2] = [];
  const crowns: Parameters<typeof scatter>[2] = [];
  const trunks: Parameters<typeof scatter>[2] = [];
  for (let tries = 0; trunks.length < 21 && tries < 300; tries++) {
    const x = -0.17 + next() * 0.32;
    const z = (next() - 0.5) * 0.76;
    if (track(x, z) > 0.05 || trunks.some((t) => Math.hypot(t.x - x, t.z - z) < 0.058)) continue;
    const y = height(x, z) - 0.004;
    const s = 0.75 + next() * 0.5;
    trunks.push({ x, y: y + 0.014, z });
    if (next() < 0.62) {
      const green = ["#2f5d38", "#3a6d3f", "#28503a"][Math.floor(next() * 3)];
      for (let layer = 0; layer < 4; layer++) firs.push({ x, y: y + 0.03 + layer * 0.02 * s, z, ry: next() * 3, s: s * (1 - layer * 0.21), color: green });
    } else {
      const green = ["#6f9a3c", "#83ad48"][Math.floor(next() * 2)];
      for (let k = 0; k < 6; k++) crowns.push({ x: x + (next() - 0.5) * 0.03, y: y + 0.045 * s + next() * 0.024, z: z + (next() - 0.5) * 0.03, s: s * (0.7 + next() * 0.5), color: green });
    }
  }
  const foliage = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  group.add(scatter(new THREE.CylinderGeometry(0.0035, 0.005, 0.04, 8), bark, trunks), scatter(new THREE.ConeGeometry(0.03, 0.036, 11), foliage, firs), scatter(new THREE.IcosahedronGeometry(0.0175, 2), foliage, crowns));

  // Two companies in line, sculpted once each and stood in ranks.
  const cloth = clay();
  const companies = [
    { coat: "#2c4f9e", hat: "#1c2f63", trousers: "#f1ead8", x: -0.33, face: 0, tent: "#efe6d0", flag: ["#2c4f9e", "#ffffff"] },
    { coat: "#c02a2a", hat: "#1f1a1a", trousers: "#ece4d2", x: 0.345, face: Math.PI, tent: "#e6dcc4", flag: ["#c02a2a", "#f2c94c"] },
  ].map((side) => {
    const model = person({ head: "shako", hat: side.hat, coat: side.coat, trousers: side.trousers, cell: 0.0075 });
    const body = (model.children[0] as THREE.Mesh).geometry;
    const ranks: Parameters<typeof scatter>[2] = [];
    for (let i = 0; i < 9; i++) {
      const z = -0.3 + i * 0.052;
      const x = side.x + (i % 2 ? 0.026 : 0) * (side.face ? 1 : -1);
      ranks.push({ x, y: height(x, z) - 0.002, z, ry: side.face + (next() - 0.5) * 0.2, s: 0.34 });
    }
    group.add(scatter(body, cloth, ranks));
    const musket = new THREE.CylinderGeometry(0.0011, 0.0016, 0.085, 5).translate(0.018, 0.075, 0.016);
    group.add(scatter(musket, enamel("#4a3526"), ranks.map((r) => ({ ...r, s: 1 }))));

    const gun = fieldPiece(side.face ? "#5f6d73" : "#5d7a4a");
    const gx = side.x + (side.face ? -0.005 : 0.03);
    gun.group.position.set(gx, height(gx, 0.27) - 0.002, 0.27);
    gun.group.rotation.y = side.face;
    gun.group.scale.setScalar(1.25);
    group.add(gun.group);
    const colours = flag(side.flag[0], side.flag[1]);
    const fx = side.x + (side.face ? 0.035 : -0.03);
    colours.group.position.set(fx, height(fx, 0.17) - 0.004, 0.17);
    group.add(colours.group);
    const tent = solid(new THREE.ConeGeometry(0.045, 0.066, 4, 1).rotateY(Math.PI / 4), enamel(side.tent, { roughness: 0.9, clearcoat: 0 }));
    const tx = side.x + (side.face ? 0.012 : -0.01);
    tent.position.set(tx, height(tx, 0.365) + 0.03, 0.365);
    tent.scale.z = 1.2;
    group.add(tent);
    return { gun, wave: colours.wave };
  });

  const ball = live(solid(new THREE.SphereGeometry(0.0095, 16, 12), enamel("#1d1b1e", { metalness: 0.6, roughness: 0.35 })));
  group.add(ball);
  const flash = puff("#ffc65a", { size: 0.055, life: 0.14, rise: 0, glow: true });
  const smoke = Array.from({ length: 6 }, (_, i) => puff("#f1ede4", { size: 0.034 + (i % 3) * 0.009, life: 1.4, rise: 0.06 + i * 0.01, drift: [((i % 3) - 1) * 0.02, ((i % 2) - 0.5) * 0.03] }));
  const earth = Array.from({ length: 7 }, (_, i) => puff("#9b7a50", { size: 0.026 + (i % 3) * 0.008, life: 0.8, rise: 0.09, drift: [Math.cos(i * 0.9) * 0.05, Math.sin(i * 0.9) * 0.05] }));
  const puffs = [flash, ...smoke, ...earth];
  puffs.forEach((p) => group.add(p.mesh));

  const muzzles = [new THREE.Vector3(), new THREE.Vector3()];
  // Each side is a little off: one drops short, the other goes over.
  const lands = [new THREE.Vector3(0.24, 0, 0.18), new THREE.Vector3(-0.2, 0, 0.35)];
  lands.forEach((p) => p.setY(height(p.x, p.z)));
  let fired = -1;
  let landed = -1;
  return {
    group,
    lamp: "#ffd9a0",
    step(dt, time) {
      companies.forEach(({ wave }, i) => wave(time + i));
      const shot = Math.floor(time / FIRE_EVERY);
      const since = time % FIRE_EVERY;
      const side = shot % 2;
      if (shot !== fired && dt > 0) {
        fired = shot;
        companies[side].gun.barrel.localToWorld(muzzles[side].set(0.066, 0, 0));
        group.worldToLocal(muzzles[side]);
        flash.play(muzzles[side]);
        smoke.forEach((p, i) => p.play(muzzles[side], i * 0.03));
      }
      const t = since / FLIGHT;
      ball.visible = t < 1 && fired === shot;
      if (ball.visible) {
        ball.position.lerpVectors(muzzles[side], lands[side], t);
        ball.position.y += Math.sin(t * Math.PI) * 0.2;
      } else if (landed !== shot && fired === shot) {
        landed = shot;
        earth.forEach((p) => p.play(lands[side]));
      }
      companies.forEach(({ gun }, i) => {
        const kick = i === side ? Math.exp(-since * 5) : 0;
        gun.barrel.position.x = 0.004 - kick * 0.014;
        gun.group.rotation.z = kick * 0.06;
      });
      puffs.forEach((p) => p.step(dt));
    },
  };
}
