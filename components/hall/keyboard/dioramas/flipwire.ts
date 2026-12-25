import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { enamel, landscape, live, noise, rgb, seeded, solid, tint, v2, type Diorama } from "../sculpt";

/* Flipwire: a walnut switchboard with brass levers, and bulbs that answer to the wrong ones. */

const LINES = 5;
/** Which bulb each lever really feeds. */
const WIRES = [2, 0, 4, 1, 3];
const xOf = (i: number) => (i - (LINES - 1) / 2) * 0.132;

function walnut() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#6b3d22";
  g.fillRect(0, 0, 256, 256);
  const next = seeded(31);
  for (let i = 0; i < 150; i++) {
    const y = next() * 256;
    g.strokeStyle = `rgba(${40 + next() * 30},${20 + next() * 12},10,${0.1 + next() * 0.25})`;
    g.lineWidth = 0.6 + next() * 2;
    g.beginPath();
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + (noise(x * 0.02, y * 0.05) - 0.5) * 22);
    g.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function marble() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 200;
  const g = canvas.getContext("2d")!;
  const image = g.createImageData(512, 200);
  for (let y = 0; y < 200; y++)
    for (let x = 0; x < 512; x++) {
      const cloud = noise(x * 0.012, y * 0.02) * 0.6 + noise(x * 0.04 + 9, y * 0.06) * 0.4;
      const vein = 1 - Math.min(1, Math.abs(Math.sin(x * 0.018 + y * 0.03 + cloud * 7)) * 9);
      const v = 236 - cloud * 26 - vein * 60;
      image.data.set([v, v + 2, v + 3, 255], (y * 512 + x) * 4);
    }
  g.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function flipwire(): Diorama {
  const group = new THREE.Group();
  // A workbench of green baize.
  group.add(
    landscape({
      height: (x, z) => 0.03 + 0.0012 * noise(x * 220, z * 220),
      color: (x, z) => tint(rgb("#2f5d4c"), 0.82 + 0.3 * noise(x * 200, z * 200)),
      strata: ["#7a4a2a", "#6b3d22", "#55301b"],
      depth: 0.07,
    }).group,
  );

  const panel = new THREE.Group();
  panel.position.set(0, 0.045, 0.06);
  panel.rotation.x = -0.62;
  group.add(panel);
  const timber = new THREE.MeshPhysicalMaterial({ map: walnut(), roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const brass = enamel("#dba842", { metalness: 0.85, roughness: 0.22 });
  const dark = enamel("#241a14", { roughness: 0.6 });
  panel.add(solid(new RoundedBoxGeometry(0.76, 0.54, 0.055, 4, 0.016), timber, 0, 0.25, 0));
  const FACE = 0.028;
  panel.add(solid(new THREE.PlaneGeometry(0.67, 0.19), new THREE.MeshPhysicalMaterial({ map: marble(), roughness: 0.2, clearcoat: 1 }), 0, 0.275, FACE + 0.001));
  for (const [w, h, x, y] of [
    [0.7, 0.014, 0, 0.375],
    [0.7, 0.014, 0, 0.175],
    [0.014, 0.214, -0.343, 0.275],
    [0.014, 0.214, 0.343, 0.275],
  ])
    panel.add(solid(new RoundedBoxGeometry(w, h, 0.012, 2, 0.004), brass, x, y, FACE + 0.003));
  for (const x of [-0.355, 0.355]) for (const y of [0.012, 0.488]) panel.add(solid(new THREE.SphereGeometry(0.01, 14, 10), brass, x, y, FACE));
  // The stand behind it.
  for (const s of [-1, 1]) {
    const prop = solid(new RoundedBoxGeometry(0.03, 0.3, 0.03, 2, 0.005), timber, s * 0.27, 0.155, -0.2);
    prop.rotation.x = 0.2;
    group.add(prop);
  }

  const cloth = [enamel("#b87333", { metalness: 0.8, roughness: 0.28 }), enamel("#a8322c", { roughness: 0.6 }), enamel("#c98a3b", { metalness: 0.7, roughness: 0.3 }), enamel("#2f5f8f", { roughness: 0.6 }), enamel("#b87333", { metalness: 0.8, roughness: 0.28 })];
  WIRES.forEach((bulb, lever) => {
    const lift = 0.014 + lever * 0.0045;
    const wire = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOf(lever), 0.185, FACE + 0.004),
      new THREE.Vector3(xOf(lever), 0.21, FACE + lift),
      new THREE.Vector3((xOf(lever) + xOf(bulb)) / 2, 0.275, FACE + lift + 0.004),
      new THREE.Vector3(xOf(bulb), 0.34, FACE + lift),
      new THREE.Vector3(xOf(bulb), 0.365, FACE + 0.004),
    ]);
    panel.add(solid(new THREE.TubeGeometry(wire, 48, 0.0055, 10), cloth[lever]));
  });

  const levers = Array.from({ length: LINES }, (_, i) => {
    const plate = new THREE.Group();
    plate.position.set(xOf(i), 0.095, FACE);
    plate.add(solid(new THREE.CylinderGeometry(0.044, 0.047, 0.01, 40).rotateX(Math.PI / 2), brass, 0, 0, 0.004));
    plate.add(solid(new THREE.TorusGeometry(0.038, 0.003, 8, 40), brass, 0, 0, 0.01));
    plate.add(solid(new RoundedBoxGeometry(0.013, 0.05, 0.004, 2, 0.0015), dark, 0, 0, 0.0095));
    const arm = new THREE.Group();
    arm.position.z = 0.006;
    arm.add(solid(new THREE.CylinderGeometry(0.0055, 0.0075, 0.06, 14).rotateX(Math.PI / 2).translate(0, 0, 0.03), brass));
    arm.add(solid(new THREE.SphereGeometry(0.0145, 22, 16), enamel("#fbf6ea", { roughness: 0.15, clearcoat: 1 }), 0, 0, 0.066));
    plate.add(arm);
    panel.add(plate);
    return arm;
  });

  const bulbShape = new THREE.LatheGeometry([[0.0135, 0], [0.0145, 0.012], [0.021, 0.026], [0.0325, 0.046], [0.0345, 0.062], [0.029, 0.081], [0.016, 0.0925], [0, 0.096]].map(v2), 32);
  const bulbs = Array.from({ length: LINES }, (_, i) => {
    const bulb = new THREE.Group();
    bulb.position.set(xOf(i), 0.418, FACE + 0.022);
    bulb.add(solid(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 24), brass, 0, 0.006, 0));
    for (let k = 0; k < 3; k++) bulb.add(solid(new THREE.TorusGeometry(0.0145, 0.0022, 8, 24).rotateX(Math.PI / 2), brass, 0, 0.018 + k * 0.0042, 0));
    const glass = new THREE.MeshPhysicalMaterial({ color: "#fff3d6", roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.32, emissive: "#ffb43a", emissiveIntensity: 0, depthWrite: false });
    const shell = live(new THREE.Mesh(bulbShape, glass));
    shell.position.y = 0.024;
    const thread = new THREE.MeshBasicMaterial({ color: "#5b4632" });
    const zigzag = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_v, k) => new THREE.Vector3((k - 4) * 0.0036, 0.078 + (k % 2 ? 0.007 : -0.004), 0)));
    const filament = live(new THREE.Mesh(new THREE.TubeGeometry(zigzag, 40, 0.0014, 6), thread));
    bulb.add(filament, shell);
    for (const s of [-1, 1]) bulb.add(solid(new THREE.CylinderGeometry(0.0009, 0.0009, 0.05, 5), dark, s * 0.0135, 0.052, 0));
    panel.add(bulb);
    return { glass, thread, lit: 0 };
  });

  const cold = new THREE.Color("#5b4632");
  const hot = new THREE.Color("#fff6cf");
  const BEAT = 1.15;
  // Each beat flips one lever; the pattern comes home after a while.
  const FLIPS = [0, 2, 4, 1, 0, 3, 2, 1, 4, 3];
  return {
    group,
    lamp: "#ffcf87",
    step(_dt, time) {
      const beat = Math.floor(time / BEAT);
      const part = (time % BEAT) / BEAT;
      const lap = Math.floor(beat / FLIPS.length);
      levers.forEach((arm, i) => {
        const flips = FLIPS.reduce((n, lever, k) => n + (lever === i && k <= beat % FLIPS.length ? 1 : 0), 0);
        const perLap = FLIPS.filter((lever) => lever === i).length;
        const on = (lap * perLap + flips + i) % 2 === 1;
        const turning = FLIPS[beat % FLIPS.length] === i ? Math.min(1, part * 7) : 1;
        const swing = (on ? 1 : -1) * (turning * 2 - 1);
        arm.rotation.x = -swing * 0.62;
        const bulb = bulbs[WIRES[i]];
        const want = on === turning > 0.5 ? 1 : 0;
        bulb.lit += (want - bulb.lit) * 0.18;
        bulb.glass.emissiveIntensity = bulb.lit * 1.25;
        bulb.glass.opacity = 0.32 + bulb.lit * 0.5;
        bulb.thread.color.lerpColors(cold, hot, bulb.lit);
      });
    },
  };
}
