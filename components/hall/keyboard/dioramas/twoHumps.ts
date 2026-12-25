import * as THREE from "three";
import { blend, clay, egg, enamel, landscape, limb, live, noise, rgb, sculpt, shrubGeometry, smooth, solid, tint, type Diorama } from "../sculpt";
import { person } from "../people";

/* Two Humps: a camel and its rider crossing dunes that never end. The camel stays; the desert goes by. */

const COAT = "#b9793f";
const LIGHT = "#d9a467";
const DARK = "#6d4021";

function camelBody() {
  const parts = [
    egg([-0.02, 0.62, 0], [0.3, 0.15, 0.135], COAT, 0.05),
    egg([0.17, 0.62, 0], [0.13, 0.155, 0.125], COAT, 0.06),
    egg([-0.21, 0.64, 0], [0.12, 0.13, 0.12], COAT, 0.06),
    limb([-0.14, 0.72, 0], [-0.155, 0.9, 0], 0.1, 0.045, COAT, 0.06),
    limb([0.12, 0.73, 0], [0.115, 0.9, 0], 0.095, 0.045, COAT, 0.06),
    // The neck dips forward and then climbs to a proud head.
    limb([0.26, 0.64, 0], [0.38, 0.6, 0], 0.085, 0.062, COAT, 0.06),
    limb([0.38, 0.6, 0], [0.48, 0.7, 0], 0.062, 0.05, COAT, 0.03),
    limb([0.48, 0.7, 0], [0.515, 0.86, 0], 0.05, 0.043, COAT, 0.03),
    egg([0.545, 0.895, 0], [0.066, 0.05, 0.047], COAT, 0.03),
    limb([0.57, 0.89, 0], [0.655, 0.862, 0], 0.036, 0.028, LIGHT, 0.025),
    egg([0.665, 0.868, 0], [0.026, 0.024, 0.027], LIGHT, 0.012),
    egg([0.655, 0.843, 0], [0.024, 0.014, 0.02], "#c08a55", 0.008),
    egg([0.52, 0.948, 0], [0.034, 0.026, 0.036], DARK, 0.02),
    egg([0.503, 0.94, 0.045], [0.011, 0.024, 0.01], COAT, 0.012),
    egg([0.503, 0.94, -0.045], [0.011, 0.024, 0.01], COAT, 0.012),
    limb([-0.33, 0.68, 0], [-0.37, 0.5, 0], 0.017, 0.012, COAT, 0.02),
    egg([-0.372, 0.47, 0], [0.018, 0.04, 0.018], DARK, 0.012),
  ];
  return sculpt(parts, {
    min: [-0.42, 0.4, -0.17],
    max: [0.72, 0.99, 0.17],
    cell: 0.0105,
    paint(x, y, z, color, normal) {
      const dark = rgb(DARK);
      // Shaggy winter wool: on the humps, under the throat, across the chest.
      const hump = smooth(0.84, 0.93, y) * (x < 0.3 ? 1 : 0);
      const throat = x > 0.24 && x < 0.52 ? smooth(0.1, -0.65, normal[1]) : 0;
      const strands = 0.86 + 0.28 * noise(x * 90 + z * 30, y * 22);
      const shaded = blend(color, dark, Math.min(1, (hump + throat) * 0.85));
      const belly = x < 0.25 ? smooth(-0.2, -0.95, normal[1]) * 0.35 : 0;
      return tint(blend(shaded, rgb(LIGHT), belly), strands);
    },
  });
}

function camelLeg() {
  const hipToKnee = sculpt([limb([0, 0, 0], [0.012, -0.25, 0], 0.062, 0.032, COAT, 0.02), egg([0.014, -0.255, 0], [0.036, 0.038, 0.034], LIGHT, 0.015)], { min: [-0.08, -0.31, -0.08], max: [0.08, 0.08, 0.08], cell: 0.0095 });
  const kneeToFoot = sculpt([limb([0, 0, 0], [0, -0.235, 0], 0.028, 0.02, COAT, 0.02), egg([0.014, -0.262, 0], [0.044, 0.02, 0.035], DARK, 0.014)], { min: [-0.06, -0.3, -0.06], max: [0.08, 0.04, 0.06], cell: 0.0085 });
  return { hipToKnee, kneeToFoot };
}

export function twoHumps(): Diorama {
  const group = new THREE.Group();
  let travelled = 0;

  const dune = (x: number) => 0.035 * Math.sin(x * 3.1) + 0.022 * Math.sin(x * 5.7 + 1);
  const height = (x: number, z: number) => {
    const wx = x + travelled;
    const crest = 0.07 * smooth(0.02, 0.42, -z) * (0.6 + 0.5 * Math.sin(wx * 2.3 + 0.7));
    const ripple = 0.0042 * Math.sin((wx * 1 + z * 0.55 + 0.02 * Math.sin(wx * 9)) * 95);
    return 0.055 + dune(wx) * (1 - 0.5 * smooth(0.1, 0.42, z)) + crest + ripple;
  };
  const lit = rgb("#efbf77");
  const shade = rgb("#c8803c");
  const ground = landscape({
    height,
    color(x, z, y) {
      const slope = height(x + 0.012, z) - y;
      const grain = 0.95 + 0.1 * noise((x + travelled) * 160, z * 160);
      return tint(blend(lit, shade, smooth(-0.003, 0.006, slope)), grain);
    },
    strata: ["#e2a85f", "#cf8c47", "#b56f35", "#8f5429"],
  });
  group.add(ground.group);

  const wool = clay();
  const camel = new THREE.Group();
  const torso = solid(camelBody(), wool);
  camel.add(torso);
  const eye = enamel("#1a100a", { roughness: 0.1 });
  for (const s of [-1, 1]) torso.add(solid(new THREE.SphereGeometry(0.0095, 14, 12), eye, 0.572, 0.908, s * 0.043));

  const { hipToKnee, kneeToFoot } = camelLeg();
  // Camels pace: both legs of one side go together.
  const legs = [
    [0.19, 0.075, 0],
    [-0.19, 0.075, 0.12],
    [0.19, -0.075, 0.5],
    [-0.19, -0.075, 0.62],
  ].map(([x, z, phase]) => {
    const thigh = solid(hipToKnee, wool, x, 0.55, z);
    const shin = solid(kneeToFoot, wool, 0.014, -0.25, 0);
    thigh.add(shin);
    camel.add(thigh);
    return { thigh, shin, phase };
  });

  // The saddle blanket between the humps: red weave, gold border, tassels.
  const weave = document.createElement("canvas");
  weave.width = 128;
  weave.height = 256;
  const ink = weave.getContext("2d")!;
  ink.fillStyle = "#b3202c";
  ink.fillRect(0, 0, 128, 256);
  ["#f2b632", "#1f5f8b", "#f7e8c8"].forEach((c, i) => {
    ink.strokeStyle = c;
    ink.lineWidth = 5;
    ink.strokeRect(7 + i * 11, 7 + i * 11, 114 - i * 22, 242 - i * 22);
  });
  ink.fillStyle = "#f2b632";
  for (let y = 56; y < 220; y += 24) {
    ink.beginPath();
    ink.moveTo(64, y - 10);
    ink.lineTo(80, y);
    ink.lineTo(64, y + 10);
    ink.lineTo(48, y);
    ink.fill();
  }
  const cloth = new THREE.CanvasTexture(weave);
  cloth.colorSpace = THREE.SRGBColorSpace;
  const blanket = new THREE.CylinderGeometry(0.152, 0.158, 0.13, 28, 1, true, -Math.PI * 0.62, Math.PI * 1.24);
  blanket.rotateZ(Math.PI / 2);
  blanket.rotateX(-Math.PI / 2);
  const saddle = solid(blanket, new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.9, side: THREE.DoubleSide }), -0.018, 0.632, 0);
  saddle.scale.set(1, 1.02, 0.96);
  camel.add(saddle);
  const rider = person({ head: "bobble", hat: "#c5283d", coat: "#25508f", trousers: "#e0c79a", scarf: "#f2b632", seated: true });
  rider.position.set(-0.03, 0.695, 0);
  rider.scale.setScalar(1.02);
  camel.add(rider);

  const rope = new THREE.CatmullRomCurve3([
    [0.02, 0.835, 0.06],
    [0.2, 0.83, 0.075],
    [0.42, 0.79, 0.06],
    [0.62, 0.868, 0.034],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  camel.add(solid(new THREE.TubeGeometry(rope, 24, 0.0042, 6), enamel("#7b1b24")));
  camel.scale.setScalar(0.66);
  camel.position.set(-0.075, 0, 0.09);
  group.add(camel);

  // What goes by: saxaul shrubs, stones and bones of old wood. They sink into the sand at the edges.
  const shrub = shrubGeometry(5, "#5d6b32", "#a9b45e");
  const leaf = clay();
  const stone = new THREE.DodecahedronGeometry(0.03, 1);
  const rock = enamel("#a5764e", { roughness: 0.9, clearcoat: 0 });
  const roadside = [
    { offset: 0, z: -0.27, make: () => solid(shrub, leaf), size: 0.75 },
    { offset: 0.36, z: 0.34, make: () => solid(shrub, leaf), size: 0.5 },
    { offset: 0.62, z: -0.18, make: () => solid(stone, rock), size: 1 },
    { offset: 0.8, z: -0.33, make: () => solid(shrub, leaf), size: 0.95 },
    { offset: 0.9, z: 0.33, make: () => solid(stone, rock), size: 0.7 },
  ];
  const passing = roadside.map(({ offset, z, make, size }) => {
    const mesh = live(make());
    group.add(mesh);
    return { mesh, offset, z, size };
  });

  const LOOP = 1.05;
  return {
    group,
    lamp: "#ffb35c",
    step(dt: number, time: number) {
      travelled += dt * 0.085;
      ground.refresh();
      const stride = time * 0.62;
      for (const { thigh, shin, phase } of legs) {
        const p = ((stride + phase) % 1) * Math.PI * 2;
        thigh.rotation.z = Math.sin(p) * 0.34;
        // The knee bends only while the foot is off the ground.
        shin.rotation.z = -Math.max(0, Math.cos(p)) * 0.75;
      }
      const under = height(camel.position.x, camel.position.z);
      camel.position.y = under - 0.008 + Math.abs(Math.sin(stride * Math.PI * 2)) * 0.006;
      camel.rotation.z = (height(camel.position.x + 0.1, camel.position.z) - height(camel.position.x - 0.1, camel.position.z)) * 1.6 + Math.sin(stride * Math.PI * 2) * 0.012;
      camel.rotation.x = Math.sin(stride * Math.PI * 2) * 0.03;
      rider.rotation.z = -Math.sin(stride * Math.PI * 2 + 0.6) * 0.05;
      for (const { mesh, offset, z, size } of passing) {
        const x = ((((offset - travelled) % LOOP) + LOOP) % LOOP) - LOOP / 2;
        const room = smooth(0.4, 0.33, Math.abs(x));
        mesh.scale.setScalar(Math.max(0.001, size * room));
        mesh.position.set(x, height(x, z) - 0.01, z);
      }
    },
  };
}
