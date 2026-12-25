import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { blend, clay, enamel, grass, landscape, live, noise, puff, rgb, scatter, seeded, shrubGeometry, smooth, solid, tint, type Diorama, v2 } from "../sculpt";

/* Five Tanks: Olive and Rust trade shells round a broken brick wall. */

const box = (w: number, h: number, d: number, r = 0.006) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

/** Points along a track's loop: flat below, sloping up to the sprocket and the idler. */
function trackLoop() {
  const p = [
    [-0.115, 0.006],
    [0.115, 0.006],
    [0.158, 0.034],
    [0.17, 0.056],
    [0.158, 0.078],
    [0.12, 0.086],
    [-0.12, 0.086],
    [-0.158, 0.078],
    [-0.17, 0.056],
    [-0.158, 0.034],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  return new THREE.CatmullRomCurve3(p, true, "catmullrom", 0.35);
}

function tank(body: string, dark: string, stripe: string) {
  const group = new THREE.Group();
  const paint = enamel(body, { roughness: 0.55 });
  const shadow = enamel(dark, { roughness: 0.6 });
  const steel = enamel("#4a4741", { metalness: 0.55, roughness: 0.45 });
  const rubber = enamel("#22201d", { roughness: 0.85, clearcoat: 0 });

  // The hull's side profile, with its sloping front plate.
  const side = new THREE.Shape([
    [-0.165, 0.058],
    [-0.15, 0.036],
    [0.13, 0.036],
    [0.168, 0.066],
    [0.105, 0.108],
    [-0.158, 0.108],
  ].map(v2));
  const hull = new THREE.ExtrudeGeometry(side, { depth: 0.118, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 });
  hull.translate(0, 0, -0.059);
  group.add(solid(hull, paint));
  for (const s of [-1, 1]) {
    group.add(solid(box(0.31, 0.008, 0.05), paint, -0.004, 0.1, s * 0.086));
    group.add(solid(box(0.075, 0.024, 0.032), shadow, -0.075, 0.115, s * 0.088));
    group.add(solid(box(0.05, 0.018, 0.028), paint, 0.045, 0.112, s * 0.09));
    const lamp = solid(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 14).rotateZ(Math.PI / 2), enamel("#fff2c4", { emissive: "#ffdf8a", emissiveIntensity: 0.8 }), 0.14, 0.108, s * 0.05);
    group.add(lamp);
    const wheels = [-0.115, -0.069, -0.023, 0.023, 0.069, 0.115].map((x) => ({ x, y: 0.03, z: s * 0.088, rx: Math.PI / 2 }));
    group.add(scatter(new THREE.CylinderGeometry(0.0215, 0.0215, 0.03, 20), rubber, wheels));
    group.add(scatter(new THREE.CylinderGeometry(0.0145, 0.0145, 0.036, 16), paint, wheels));
    group.add(scatter(new THREE.CylinderGeometry(0.004, 0.004, 0.041, 8), steel, wheels));
    group.add(scatter(new THREE.CylinderGeometry(0.021, 0.021, 0.036, 12), shadow, [-0.147, 0.147].map((x) => ({ x, y: 0.056, z: s * 0.088, rx: Math.PI / 2 }))));
  }

  const loop = trackLoop();
  const LINKS = 46;
  const link = box(0.0125, 0.0075, 0.046, 0.002);
  const tracks = [-1, 1].map((s) => {
    const mesh = new THREE.InstancedMesh(link, rubber, LINKS);
    mesh.castShadow = true;
    mesh.position.z = s * 0.088;
    group.add(mesh);
    return mesh;
  });
  const dummy = new THREE.Object3D();
  const roll = (distance: number) => {
    for (let i = 0; i < LINKS; i++) {
      const t = ((((i + distance * 60) / LINKS) % 1) + 1) % 1;
      const p = loop.getPointAt(t);
      const d = loop.getTangentAt(t);
      dummy.position.copy(p);
      dummy.rotation.z = Math.atan2(d.y, d.x);
      dummy.updateMatrix();
      tracks.forEach((mesh) => mesh.setMatrixAt(i, dummy.matrix));
    }
    tracks.forEach((mesh) => (mesh.instanceMatrix.needsUpdate = true));
  };
  roll(0);

  // Engine deck: grilles and two exhausts at the back.
  group.add(scatter(box(0.004, 0.004, 0.07, 0.001), shadow, Array.from({ length: 7 }, (_, i) => ({ x: -0.145 + i * 0.0085, y: 0.115, z: 0 }))));
  for (const s of [-1, 1]) group.add(solid(new THREE.CapsuleGeometry(0.009, 0.03, 4, 10).rotateX(Math.PI / 2), steel, -0.172, 0.085, s * 0.03));

  const turret = new THREE.Group();
  turret.position.set(0.005, 0.113, 0);
  const dome = new THREE.LatheGeometry([
    [0, 0.058],
    [0.03, 0.056],
    [0.052, 0.046],
    [0.066, 0.026],
    [0.07, 0.008],
    [0.064, 0],
  ].map(v2).reverse(), 40);
  const cast = solid(dome, paint);
  cast.scale.set(1.12, 1, 0.95);
  turret.add(cast);
  turret.add(solid(box(0.05, 0.03, 0.08, 0.008), paint, -0.075, 0.026, 0));
  turret.add(solid(box(0.036, 0.034, 0.052, 0.012), shadow, 0.068, 0.027, 0));
  const gun = new THREE.Group();
  gun.position.set(0.078, 0.028, 0);
  const barrel = new THREE.LatheGeometry([
    [0.0115, 0],
    [0.0105, 0.03],
    [0.0078, 0.036],
    [0.0068, 0.125],
    [0.0105, 0.127],
    [0.0105, 0.152],
    [0.006, 0.153],
    [0.0045, 0.14],
  ].map(v2), 20);
  barrel.rotateZ(-Math.PI / 2);
  gun.add(solid(barrel, paint));
  turret.add(gun);
  turret.add(solid(new THREE.CylinderGeometry(0.0235, 0.0255, 0.014, 24), shadow, -0.018, 0.06, 0.02));
  turret.add(solid(new THREE.CylinderGeometry(0.019, 0.019, 0.005, 24), paint, -0.018, 0.069, 0.02));
  turret.add(solid(box(0.013, 0.01, 0.009, 0.002), steel, 0.018, 0.059, -0.022));
  turret.add(solid(new THREE.TorusGeometry(0.0705, 0.0028, 8, 48).rotateX(Math.PI / 2).scale(1.12, 1, 0.95), enamel(stripe), 0, 0.014, 0));
  const mast = solid(new THREE.CylinderGeometry(0.0011, 0.0016, 0.15, 6), steel, -0.085, 0.105, -0.028);
  turret.add(mast);
  const flag = new THREE.PlaneGeometry(0.05, 0.026, 8, 1);
  flag.translate(-0.025, 0, 0);
  const pennant = live(solid(flag, new THREE.MeshStandardMaterial({ color: stripe, side: THREE.DoubleSide, roughness: 0.8 }), -0.085, 0.165, -0.028));
  turret.add(pennant);
  group.add(turret);
  return { group, turret, gun, pennant, roll };
}

export function fiveTanks(): Diorama {
  const group = new THREE.Group();
  const height = (x: number, z: number) => 0.045 + 0.02 * noise(x * 4 + 9, z * 4) + 0.03 * smooth(0.2, 0.42, Math.hypot(x + 0.28, z + 0.3) < 0.3 ? 0.35 : 0) - 0.028 * smooth(0.075, 0.02, Math.hypot(x - 0.24, z + 0.24)) + 0.012 * smooth(0.03, 0.0, Math.abs(Math.hypot(x - 0.24, z + 0.24) - 0.085));
  const lawn = (x: number, z: number) => noise(x * 5 + 2, z * 5 + 7) + 0.55 * Math.max(Math.abs(x), Math.abs(z)) > 0.77 && Math.hypot(x - 0.24, z + 0.24) > 0.13;
  const sand = rgb("#dcb97c");
  const damp = rgb("#b98f56");
  const turf = rgb("#86a04a");
  group.add(
    landscape({
      height,
      color: (x, z) => {
        const speck = 0.9 + 0.2 * noise(x * 120, z * 120);
        return tint(blend(lawn(x, z) ? turf : sand, damp, 0.55 * noise(x * 9, z * 9)), speck);
      },
      strata: ["#b98f56", "#9a6f41", "#7b5433", "#5f3f28"],
    }).group,
    grass({ count: 420, seed: 11, height, where: lawn }),
  );

  // The wall, brick by brick, with a bite blown out of it and the bricks lying below.
  const next = seeded(4);
  const brick = box(0.062, 0.028, 0.034, 0.003);
  const bricks: Parameters<typeof scatter>[2] = [];
  const tones = ["#b5472f", "#a33c28", "#c25a3d", "#93351f"];
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 8; i++) {
      const x = -0.225 + i * 0.0655 + (row % 2) * 0.033;
      const bite = Math.hypot((x - 0.075) / 0.11, (row - 6) / 3.6);
      if (bite < 1 || (x > 0.24 && row > 3)) continue;
      bricks.push({ x, y: 0.072 + row * 0.0305, z: 0.0 + (next() - 0.5) * 0.003, ry: (next() - 0.5) * 0.05, color: tones[Math.floor(next() * 4)] });
    }
  for (let i = 0; i < 17; i++) {
    const x = 0.075 + (next() - 0.5) * 0.24;
    const z = (next() < 0.5 ? -1 : 1) * (0.035 + next() * 0.075);
    bricks.push({ x, y: height(x, z) + 0.012, z, rx: next() * 3, ry: next() * 3, rz: next() * 3, s: 0.45 + next() * 0.5, color: tones[Math.floor(next() * 4)] });
  }
  group.add(scatter(brick, new THREE.MeshStandardMaterial({ roughness: 0.85 }), bricks));
  group.add(solid(box(0.5, 0.18, 0.02), enamel("#cdb594", { roughness: 1, clearcoat: 0 }), 0, -0.02, 0));

  const shrub = shrubGeometry(3);
  const leaf = clay();
  [
    [-0.33, -0.31, 1.05],
    [-0.22, -0.35, 0.75],
    [0.36, 0.05, 0.7],
    [-0.35, 0.33, 0.65],
  ].forEach(([x, z, s]) => {
    const bush = solid(shrub, leaf, x, height(x, z) - 0.008, z);
    bush.scale.setScalar(s);
    bush.rotation.y = x * 9;
    group.add(bush);
  });

  const olive = tank("#74853a", "#4b5826", "#f2d14a");
  olive.group.scale.setScalar(1.12);
  olive.group.rotation.y = 0.42;
  const rust = tank("#b85a30", "#7a3719", "#fbf1dc");
  rust.group.rotation.y = Math.PI + 0.25;
  rust.group.scale.setScalar(1.05);
  group.add(olive.group, rust.group);

  const flashes = [puff("#ffcf66", { size: 0.06, life: 0.14, rise: 0, glow: true }), puff("#ffcf66", { size: 0.06, life: 0.14, rise: 0, glow: true })];
  const smoke = Array.from({ length: 10 }, (_, i) => puff("#e9e0cf", { size: 0.032 + (i % 3) * 0.012, life: 1.1 + (i % 4) * 0.2, rise: 0.09 + (i % 3) * 0.03, drift: [((i * 7) % 5) * 0.012 - 0.024, ((i * 3) % 5) * 0.012 - 0.024] }));
  const dust = Array.from({ length: 5 }, (_, i) => puff("#d08a62", { size: 0.03 + i * 0.006, life: 0.8, rise: 0.05, drift: [(i - 2) * 0.022, 0.02] }));
  [...flashes, ...smoke, ...dust].forEach((p) => group.add(p.mesh));
  const muzzle = new THREE.Vector3();
  let lastBeat = -1;

  const shoot = (who: ReturnType<typeof tank>, k: number) => {
    who.gun.localToWorld(muzzle.set(0.16, 0, 0));
    group.worldToLocal(muzzle);
    flashes[k].play(muzzle);
    for (let i = 0; i < 5; i++) smoke[k * 5 + i].play(muzzle, i * 0.03);
    const hit = new THREE.Vector3(k ? 0.12 : 0.02, 0.17, k ? -0.03 : 0.03);
    dust.forEach((d, i) => d.play(hit, 0.05 + i * 0.02));
  };

  return {
    group,
    lamp: "#ffd9a0",
    step(dt: number, time: number) {
      const CYCLE = 5.2;
      const t = time % CYCLE;
      const beat = Math.floor((time % CYCLE) / (CYCLE / 2));
      const inBeat = t % (CYCLE / 2);
      // Each has its turn: creep forward, lay the gun, fire, rock back.
      const drive = Math.sin((time / CYCLE) * Math.PI * 2) * 0.035;
      const c = Math.cos(0.42);
      const s = Math.sin(0.42);
      const ox = -0.17 + drive * c;
      const oz = 0.24 - drive * s;
      olive.group.position.set(ox, height(ox, oz), oz);
      const rx = 0.12 - drive;
      const rz = -0.22;
      rust.group.position.set(rx, height(rx, rz) + 0.004, rz);
      olive.roll(-drive);
      rust.roll(-drive);
      olive.turret.rotation.y = 0.16 + 0.22 * Math.sin((time / CYCLE) * Math.PI * 2 + 0.6);
      rust.turret.rotation.y = 0.55 + 0.2 * Math.sin((time / CYCLE) * Math.PI * 2 + 2.4);
      const fired = inBeat - 1.7;
      if (fired >= 0 && lastBeat !== beat) {
        lastBeat = beat;
        shoot(beat ? rust : olive, beat);
      }
      [olive, rust].forEach((who, k) => {
        const kick = fired > 0 && beat === k ? Math.exp(-fired * 7) : 0;
        who.gun.position.x = 0.078 - kick * 0.034;
        who.group.rotation.z = kick * 0.05;
        const p = who.pennant.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(time * 7 + p.getX(i) * 110 + k) * 0.006 * Math.min(1, -p.getX(i) * 40));
        p.needsUpdate = true;
      });
      [...flashes, ...smoke, ...dust].forEach((p) => p.step(dt));
    },
  };
}
