import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { blend, clay, egg, enamel, grass, landscape, noise, puff, rgb, sculpt, seeded, smooth, solid, tint, type Diorama, v2 } from "../sculpt";

/* Over / Short: a field gun dug in behind sandbags, firing over the edge of its key. */

const box = (w: number, h: number, d: number, r = 0.004) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

function wheel(timber: THREE.Material, iron: THREE.Material) {
  const group = new THREE.Group();
  const R = 0.098;
  group.add(solid(new THREE.TorusGeometry(R, 0.0085, 12, 56), timber));
  group.add(solid(new THREE.CylinderGeometry(R + 0.0095, R + 0.0095, 0.015, 56, 1, true).rotateX(Math.PI / 2), iron));
  for (let i = 0; i < 12; i++) {
    const spoke = solid(new THREE.CylinderGeometry(0.0042, 0.0058, R - 0.012, 10).translate(0, R / 2 + 0.006, 0), timber);
    spoke.rotation.z = (i / 12) * Math.PI * 2;
    group.add(spoke);
  }
  group.add(solid(new THREE.CylinderGeometry(0.019, 0.019, 0.032, 24).rotateX(Math.PI / 2), timber));
  group.add(solid(new THREE.CylinderGeometry(0.0095, 0.0125, 0.046, 18).rotateX(Math.PI / 2), iron));
  return group;
}

/** A filled sandbag: a slumped pillow with its tied ears and a seam. */
function sandbag() {
  return sculpt(
    [egg([0, 0, 0], [0.056, 0.022, 0.033], "#b79c6c", 0.01), egg([0.034, -0.002, 0], [0.026, 0.02, 0.03], "#b79c6c", 0.02), egg([-0.034, -0.002, 0], [0.026, 0.02, 0.03], "#b79c6c", 0.02), egg([0.058, 0.003, 0.018], [0.01, 0.006, 0.008], "#a58a5b", 0.006), egg([0.058, 0.003, -0.018], [0.01, 0.006, 0.008], "#a58a5b", 0.006)],
    {
      min: [-0.075, -0.035, -0.045],
      max: [0.078, 0.035, 0.045],
      cell: 0.0045,
      paint: (x, y, z, c) => tint(c, Math.abs(y) < 0.0022 && Math.abs(x) < 0.055 ? 0.68 : 0.88 + 0.17 * (Math.sin(x * 900) * Math.sin(z * 900) * 0.5 + 0.5)),
    },
  );
}

export function overShort(): Diorama {
  const group = new THREE.Group();
  const height = (x: number, z: number) => 0.05 + 0.055 * smooth(-0.4, 0.35, x) + 0.03 * noise(x * 5, z * 5 + 4) + 0.008 * noise(x * 22, z * 22) - 0.03 * smooth(0.1, 0.0, Math.hypot(x - 0.31, z - 0.26));
  const lawn = (x: number, z: number) => noise(x * 6 + 1, z * 6 + 12) > 0.52 && Math.hypot(x, z) > 0.2 && Math.hypot(x - 0.31, z - 0.26) > 0.13;
  const mud = rgb("#7b5a3a");
  const wet = rgb("#4d3726");
  const turf = rgb("#7c8746");
  group.add(
    landscape({
      height,
      color(x, z) {
        const ruts = Math.abs(Math.abs(z) - 0.115) < 0.018 && x < -0.05 ? 0.72 : 1;
        const speck = 0.88 + 0.24 * noise(x * 110, z * 110);
        return tint(blend(lawn(x, z) ? turf : mud, wet, 0.7 * noise(x * 8 + 5, z * 8)), speck * ruts);
      },
      strata: ["#5f4530", "#70533a", "#54402f", "#3f2f24"],
    }).group,
    grass({ count: 380, seed: 33, height, where: lawn, colors: ["#77823f", "#8f9950", "#626d33", "#a59b58"] }),
  );
  const puddle = solid(new THREE.CircleGeometry(0.062, 40).rotateX(-Math.PI / 2), enamel("#5d6d78", { roughness: 0.04, metalness: 0.2, clearcoat: 1 }), 0.31, height(0.31, 0.26) + 0.014, 0.26);
  group.add(puddle);

  const green = enamel("#66734a", { roughness: 0.55 });
  const iron = enamel("#3b3a38", { metalness: 0.7, roughness: 0.42 });
  const timber = enamel("#8a6236", { roughness: 0.65 });
  const brass = enamel("#d6a03d", { metalness: 0.85, roughness: 0.25 });

  const gun = new THREE.Group();
  gun.position.set(-0.02, height(-0.02, 0) + 0.093, 0);
  gun.rotation.y = 0.2;
  for (const s of [-1, 1]) {
    const w = wheel(timber, iron);
    w.position.z = s * 0.112;
    gun.add(w);
  }
  gun.add(solid(new THREE.CylinderGeometry(0.0095, 0.0095, 0.2, 16).rotateX(Math.PI / 2), iron));
  // The box trail, back to its spade in the mud.
  for (const s of [-1, 1]) {
    const beam = solid(box(0.31, 0.022, 0.016), green, -0.15, -0.035, s * 0.028);
    beam.rotation.set(0, s * 0.05, 0.24);
    gun.add(beam);
  }
  const spade = solid(box(0.012, 0.06, 0.09), iron, -0.302, -0.085, 0);
  spade.rotation.z = 0.35;
  gun.add(spade);

  const cradle = new THREE.Group();
  cradle.position.set(0.012, 0.03, 0);
  cradle.rotation.z = 0.42;
  cradle.add(solid(box(0.19, 0.026, 0.034, 0.008), green, 0.03, -0.005, 0));
  const barrel = new THREE.Group();
  barrel.add(
    solid(
      new THREE.LatheGeometry([
        [0, -0.12],
        [0.021, -0.12],
        [0.0225, -0.105],
        [0.0225, -0.05],
        [0.0195, -0.045],
        [0.0185, 0.05],
        [0.0145, 0.056],
        [0.0118, 0.225],
        [0.0165, 0.23],
        [0.0165, 0.248],
        [0.0135, 0.252],
        [0.008, 0.252],
        [0.0075, 0.2],
      ].map(v2), 32).rotateZ(-Math.PI / 2),
      green,
      0,
      0.026,
      0,
    ),
  );
  barrel.add(solid(box(0.04, 0.05, 0.05, 0.006), iron, -0.118, 0.026, 0));
  const handle = solid(new THREE.CylinderGeometry(0.0036, 0.0036, 0.05, 10), iron, -0.122, 0.036, 0.035);
  handle.rotation.x = 0.9;
  barrel.add(handle);
  cradle.add(barrel);
  gun.add(cradle);

  // The shield, bent back at the sides, riveted, with a slot for the barrel.
  const plate = new THREE.Shape([
    [-0.098, -0.05],
    [0.098, -0.05],
    [0.1, 0.095],
    [0.072, 0.128],
    [-0.072, 0.128],
    [-0.1, 0.095],
  ].map(v2));
  plate.holes.push(new THREE.Path([
    [-0.024, 0.01],
    [-0.024, 0.09],
    [0.024, 0.09],
    [0.024, 0.01],
  ].map(v2)));
  const shield = new THREE.ExtrudeGeometry(plate, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }).rotateY(Math.PI / 2);
  const armour = solid(shield, green, 0.05, 0.012, 0);
  armour.rotation.z = 0.14;
  gun.add(armour);
  for (let i = 0; i < 14; i++) {
    const z = -0.088 + (i % 7) * 0.0293;
    if (Math.abs(z) < 0.02 && i > 6) continue;
    armour.add(solid(new THREE.SphereGeometry(0.0032, 8, 6), iron, 0.0065, i < 7 ? -0.038 : 0.082, z));
  }
  group.add(gun);

  const bag = sandbag();
  const sack = clay();
  sack.roughness = 0.95;
  sack.clearcoat = 0;
  const next = seeded(6);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6 - row; i++) {
      const a = -0.92 + (i + row * 0.5) * 0.36;
      if (row === 2 && (i === 1 || i === 2)) continue;
      const x = 0.02 + Math.cos(a) * 0.3;
      const z = Math.sin(a) * 0.32;
      const mesh = solid(bag, sack, x, height(x, z) + 0.016 + row * 0.034, z);
      mesh.rotation.set((next() - 0.5) * 0.12, -a + Math.PI / 2 + (next() - 0.5) * 0.18, (next() - 0.5) * 0.1);
      group.add(mesh);
    }

  // Shells stood ready, spent cases in the mud, and the crate they came in.
  const shell = new THREE.LatheGeometry([
    [0, 0],
    [0.0125, 0],
    [0.0135, 0.003],
    [0.012, 0.006],
    [0.012, 0.052],
    [0.0105, 0.056],
  ].map(v2), 20);
  const point = new THREE.LatheGeometry([
    [0.0104, 0.056],
    [0.0104, 0.07],
    [0.0075, 0.088],
    [0.002, 0.1],
    [0, 0.1],
  ].map(v2), 20);
  const nose = enamel("#8d2f22", { roughness: 0.4 });
  [
    [-0.15, -0.27],
    [-0.115, -0.285],
    [-0.13, -0.245],
    [-0.095, -0.255],
  ].forEach(([x, z]) => {
    const y = height(x, z) - 0.002;
    group.add(solid(shell, brass, x, y, z), solid(point, nose, x, y, z));
  });
  [
    [-0.24, 0.2, 0.4],
    [-0.2, 0.245, 1.3],
    [-0.3, 0.255, 2.2],
  ].forEach(([x, z, a]) => {
    const spent = solid(shell, brass, x, height(x, z) + 0.011, z);
    spent.rotation.set(0, a, Math.PI / 2 - 0.06, "YXZ");
    group.add(spent);
  });
  const crate = new THREE.Group();
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) crate.add(solid(box(0.14, 0.021, 0.006, 0.0015), timber, 0, 0.013 + i * 0.0235, s * 0.043));
  for (const s of [-1, 1]) crate.add(solid(box(0.006, 0.068, 0.084, 0.0015), timber, s * 0.069, 0.036, 0), solid(box(0.012, 0.074, 0.006, 0.0015), iron, s * 0.05, 0.037, 0.048));
  crate.add(solid(box(0.13, 0.004, 0.08, 0.001), timber, 0, 0.004, 0));
  crate.position.set(-0.29, height(-0.29, -0.24) - 0.002, -0.24);
  crate.rotation.y = 0.35;
  group.add(crate);

  // Poppies, where the grass has come back.
  const petals = enamel("#d3281f", { side: THREE.DoubleSide, roughness: 0.6 });
  const bloom = new THREE.SphereGeometry(0.0125, 14, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.5).translate(0, 0.0125, 0);
  const poppies: { poppy: THREE.Group; sway: number }[] = [];
  for (let tries = 0; poppies.length < 13 && tries < 400; tries++) {
    const x = (next() - 0.5) * 0.72;
    const z = (next() - 0.5) * 0.72;
    if (!lawn(x, z) || Math.hypot(x, z) > 0.42) continue;
    const poppy = new THREE.Group();
    const tall = 0.035 + next() * 0.03;
    poppy.add(solid(new THREE.CylinderGeometry(0.0011, 0.0015, tall, 5).translate(0, tall / 2, 0), enamel("#5d6d33")));
    poppy.add(solid(bloom, petals, 0, tall - 0.002, 0), solid(new THREE.SphereGeometry(0.0038, 8, 6), enamel("#1c1512"), 0, tall + 0.005, 0));
    poppy.position.set(x, height(x, z), z);
    group.add(poppy);
    poppies.push({ poppy, sway: next() * 6 });
  }

  const flash = puff("#ffc04d", { size: 0.095, life: 0.16, rise: 0, glow: true });
  const smoke = Array.from({ length: 9 }, (_, i) => puff("#efe8da", { size: 0.045 + (i % 3) * 0.018, life: 1.5 + (i % 4) * 0.3, rise: 0.07 + i * 0.013, drift: [0.05 + i * 0.012, ((i * 5) % 7) * 0.011 - 0.033] }));
  [flash, ...smoke].forEach((p) => group.add(p.mesh));
  const muzzle = new THREE.Vector3();
  let shots = 0;

  return {
    group,
    lamp: "#ffcf94",
    step(dt: number, time: number) {
      const CYCLE = 4.6;
      const since = (time % CYCLE) - 1.2;
      const shot = Math.floor((time - 1.2) / CYCLE) + 1;
      if (shot > shots) {
        shots = shot;
        barrel.localToWorld(muzzle.set(0.27, 0.026, 0));
        group.worldToLocal(muzzle);
        flash.play(muzzle);
        smoke.forEach((p, i) => p.play(muzzle, i * 0.025));
      }
      // The barrel slams back, then the springs bring it home.
      const kick = since > 0 ? Math.min(1, since * 22) * Math.exp(-Math.max(0, since - 0.05) * 3.2) : 0;
      barrel.position.x = -kick * 0.062;
      gun.rotation.z = kick * 0.03;
      cradle.rotation.z = 0.42 + 0.05 * Math.sin(time * 0.7);
      poppies.forEach(({ poppy, sway }) => (poppy.rotation.z = Math.sin(time * 1.6 + sway) * 0.09 - kick * 0.2));
      flash.step(dt);
      smoke.forEach((p) => p.step(dt));
    },
  };
}
