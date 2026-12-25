import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { enamel, landscape, noise, rgb, seeded, smooth, solid, tint, type Diorama, v2 } from "../sculpt";

/* Dart Dare: the lantern-festival booth. Three darts fly, one after another, and land. */

const wood = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.18);

function boardTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d")!;
  const rings: [number, string][] = [
    [256, "#1d2f36"],
    [226, "#f7ead0"],
    [186, "#2a8c82"],
    [146, "#f7ead0"],
    [106, "#d8402f"],
    [66, "#f7c23c"],
    [27, "#c3271f"],
  ];
  for (const [r, c] of rings) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(256, 256, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(60,35,20,.55)";
    g.lineWidth = 3;
    g.stroke();
  }
  // Sisal fibres.
  const next = seeded(2);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = next() < 0.5 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.07)";
    g.fillRect(next() * 512, next() * 512, 1.5, 5);
  }
  g.fillStyle = "#23170f";
  g.font = "700 26px 'Bricolage Grotesque', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const scores: [string, number][] = [
    ["10", 206],
    ["20", 166],
    ["30", 126],
    ["40", 86],
  ];
  scores.forEach(([t, r]) => {
    g.fillText(t, 256, 256 - r);
    g.fillText(t, 256, 256 + r);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function dart(color: string) {
  const group = new THREE.Group();
  const steel = enamel("#c9ced6", { metalness: 0.9, roughness: 0.25 });
  const brass = enamel("#d9a441", { metalness: 0.8, roughness: 0.3 });
  // It flies along -z, its point first.
  const body = new THREE.LatheGeometry([
    [0, -0.06],
    [0.0018, -0.045],
    [0.0022, -0.03],
    [0.0062, -0.026],
    [0.0066, 0.012],
    [0.003, 0.018],
    [0.0026, 0.05],
    [0, 0.05],
  ].map(v2), 16).rotateX(Math.PI / 2);
  group.add(solid(body, brass));
  group.add(solid(new THREE.ConeGeometry(0.0022, 0.03, 8).rotateX(-Math.PI / 2), steel, 0, 0, -0.045));
  const fin = new THREE.Shape([
    [0, 0.03],
    [0.02, 0.045],
    [0.02, 0.066],
    [0, 0.07],
  ].map(v2));
  const flight = new THREE.ShapeGeometry(fin).rotateX(Math.PI / 2);
  const paint = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const mesh = solid(flight, paint);
    mesh.rotation.z = (i * Math.PI) / 2 + 0.4;
    group.add(mesh);
  }
  return group;
}

/** A paper lantern: pleated silk with black caps and a tassel, lit from inside. */
function lantern(color: string, size: number) {
  const group = new THREE.Group();
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const pleat = 0.0022 * Math.cos(t * Math.PI * 14);
    profile.push(new THREE.Vector2(0.018 + 0.027 * Math.sin(t * Math.PI) ** 0.75 + pleat, (t - 0.5) * 0.07));
  }
  const silk = enamel(color, { emissive: color, emissiveIntensity: 0.75, side: THREE.DoubleSide });
  group.add(solid(new THREE.LatheGeometry(profile, 28), silk));
  const black = enamel("#241a17");
  for (const s of [-1, 1]) group.add(solid(new THREE.CylinderGeometry(0.0195, 0.0195, 0.007, 20), black, 0, s * 0.037, 0));
  group.add(solid(new THREE.CylinderGeometry(0.0012, 0.005, 0.034, 8), enamel("#f2b632"), 0, -0.058, 0));
  group.scale.setScalar(size);
  return { group, silk };
}

export function dartDare(): Diorama {
  const group = new THREE.Group();
  const height = (x: number, z: number) => {
    const col = Math.round((x + 0.42) / 0.105);
    const row = Math.round((z + 0.42) / 0.105);
    const gap = Math.min(Math.abs((x + 0.42) / 0.105 - col + 0.5) % 1, Math.abs((z + 0.42) / 0.105 - row + 0.5) % 1);
    return 0.028 + 0.004 * noise(col * 3.1, row * 7.7) - 0.006 * smooth(0.06, 0.01, gap);
  };
  group.add(
    landscape({
      height,
      rings: 44,
      color(x, z) {
        const tone = 0.82 + 0.3 * noise(Math.round((x + 0.42) / 0.105) * 5.3, Math.round((z + 0.42) / 0.105) * 2.9);
        return tint(rgb("#c9a987"), tone * (0.94 + 0.12 * noise(x * 120, z * 120)));
      },
      strata: ["#a98867", "#8b6a4d", "#6d4f39"],
      depth: 0.07,
    }).group,
  );

  const red = enamel("#c2331f");
  const teal = enamel("#1e7d76", { roughness: 0.8, clearcoat: 0, side: THREE.DoubleSide });
  const timber = enamel("#8a4d26", { roughness: 0.6 });
  const gold = enamel("#e8b23e", { metalness: 0.5, roughness: 0.35 });

  // Pleated curtain at the back.
  const curtain = new THREE.PlaneGeometry(0.62, 0.52, 120, 1);
  const cp = curtain.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 105) * 0.009 + Math.sin(cp.getX(i) * 31) * 0.005);
  curtain.computeVertexNormals();
  group.add(solid(curtain, teal, 0, 0.3, -0.27));
  group.add(solid(wood(0.66, 0.55, 0.014), timber, 0, 0.3, -0.295));

  for (const x of [-0.33, 0.33])
    for (const z of [-0.27, 0.1]) {
      group.add(solid(new THREE.CylinderGeometry(0.019, 0.021, 0.56, 24), red, x, 0.305, z));
      group.add(solid(new THREE.CylinderGeometry(0.027, 0.03, 0.026, 24), gold, x, 0.042, z));
      group.add(solid(new THREE.CylinderGeometry(0.0225, 0.0225, 0.012, 24), gold, x, 0.545, z));
    }

  // The counter, its front boards and a gold rail.
  group.add(solid(wood(0.7, 0.022, 0.1), timber, 0, 0.185, 0.115));
  for (let i = 0; i < 10; i++) group.add(solid(wood(0.0615, 0.135, 0.012), i % 2 ? red : enamel("#f3e3c4"), -0.2835 + i * 0.063, 0.1, 0.135));
  group.add(solid(new THREE.CylinderGeometry(0.006, 0.006, 0.66, 12).rotateZ(Math.PI / 2), gold, 0, 0.171, 0.146));

  // The striped awning with its scalloped edge.
  const awning = new THREE.Group();
  const STRIPES = 11;
  const w = 0.78 / STRIPES;
  const cloths = [enamel("#d63a26", { side: THREE.DoubleSide, roughness: 0.75, clearcoat: 0 }), enamel("#fbf0d9", { side: THREE.DoubleSide, roughness: 0.75, clearcoat: 0 })];
  for (let i = 0; i < STRIPES; i++) {
    const slope = new THREE.PlaneGeometry(w, 1, 5, 14);
    const p = slope.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const across = p.getX(k) / w;
      const down = 0.5 - p.getY(k);
      p.setXYZ(k, p.getX(k), 0.1 * (1 - down) ** 1.35 + 0.006 * (1 - 4 * across * across), -0.41 + down * 0.21);
    }
    slope.computeVertexNormals();
    const stripe = solid(slope, cloths[i % 2], -0.39 + (i + 0.5) * w, 0.565, 0);
    awning.add(stripe);
    const flap = new THREE.Shape();
    flap.moveTo(-w / 2, 0);
    flap.lineTo(-w / 2, -0.032);
    flap.quadraticCurveTo(-w / 2, -0.062, 0, -0.064);
    flap.quadraticCurveTo(w / 2, -0.062, w / 2, -0.032);
    flap.lineTo(w / 2, 0);
    awning.add(solid(new THREE.ShapeGeometry(flap, 10), cloths[i % 2], -0.39 + (i + 0.5) * w, 0.569, -0.2));
  }
  group.add(awning);

  const board = new THREE.Group();
  board.position.set(0, 0.352, -0.2);
  board.rotation.x = -0.14;
  const R = 0.165;
  board.add(solid(new THREE.CylinderGeometry(R, R, 0.03, 64).rotateX(Math.PI / 2), enamel("#3a2418")));
  const face = solid(new THREE.CircleGeometry(R * 0.965, 64), new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.95 }), 0, 0, 0.0155);
  board.add(face, solid(new THREE.TorusGeometry(R, 0.012, 16, 72), enamel("#7a3d1c"), 0, 0, 0.012));
  group.add(board);

  const places: [number, number, number, string, number][] = [
    [-0.245, 0.49, 0.13, "#ff5a36", 1],
    [0.245, 0.49, 0.13, "#ffb02e", 1],
    [-0.41, 0.42, 0.2, "#ffb02e", 0.72],
    [0.41, 0.42, 0.2, "#ff5a36", 0.72],
  ];
  const lanterns = places.map(([x, y, z, c, s]) => {
    const l = lantern(c, s);
    const hang = new THREE.Group();
    hang.position.set(x, y + 0.06, z);
    l.group.position.y = -0.06;
    hang.add(l.group, solid(new THREE.CylinderGeometry(0.001, 0.001, 0.05, 4), enamel("#3a2418"), 0, 0, 0));
    group.add(hang);
    return { hang, silk: l.silk };
  });

  // Prizes on the counter: a bowl of darts and a stack of tickets.
  group.add(solid(new THREE.CylinderGeometry(0.03, 0.022, 0.03, 24), enamel("#f3e3c4"), 0.25, 0.211, 0.115));
  ["#13c2e3", "#ff4f9a", "#c9f73a"].forEach((c, i) => {
    const spare = dart(c);
    spare.position.set(0.24 + i * 0.01, 0.245, 0.11 + i * 0.006);
    spare.rotation.set(1.35 + i * 0.12, 0, -0.25 + i * 0.25);
    spare.scale.setScalar(0.8);
    group.add(spare);
  });

  const spots = [
    [0.012, -0.008],
    [-0.055, 0.04],
    [0.05, 0.062],
  ];
  const darts = ["#ff4f9a", "#3a5bff", "#c9f73a"].map((c) => {
    const d = dart(c);
    d.scale.setScalar(1.25);
    group.add(d);
    return d;
  });

  return {
    group,
    lamp: "#ff9d4a",
    glow: lanterns.map((l) => l.silk),
    step(dt: number, time: number) {
      const CYCLE = 6.5;
      const t = time % CYCLE;
      darts.forEach((d, i) => {
        const flight = (t - 0.6 - i * 1.15) / 0.42;
        d.visible = flight > 0 && t < CYCLE - 0.35;
        if (!d.visible) return;
        const p = Math.min(1, flight);
        const [x, y] = spots[i];
        const from = [x * 3, 0.3, 0.42];
        d.position.set(from[0] + (x - from[0]) * p, from[1] + (0.352 + y - from[1]) * p + 0.07 * Math.sin(p * Math.PI), from[2] + (-0.122 - from[2]) * p);
        const shiver = p === 1 ? Math.exp(-(flight - 1) * 3) * Math.sin(flight * 34) * 0.12 : 0;
        d.rotation.set(p < 1 ? -0.35 * Math.cos(p * Math.PI) : 0.08 + shiver, 0, p < 1 ? time * 14 : i);
      });
      lanterns.forEach(({ hang }, i) => (hang.rotation.z = Math.sin(time * 1.3 + i * 1.7) * 0.09));
    },
  };
}
