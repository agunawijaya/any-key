import * as THREE from "three";
import { enamel, noise, seeded, solid } from "./sculpt";

/* The desk the keyboard stands on: oiled oak, the coiled cable, and the glow the keys throw at night. */

/** Oiled oak: long grain, a few knots, and the joints between the boards. */
function oak() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const next = seeded(12);
  const BOARD = 205;
  for (let b = 0; b < 5; b++) {
    const tone = 0.93 + next() * 0.12;
    g.fillStyle = `rgb(${222 * tone},${186 * tone},${140 * tone})`;
    g.fillRect(0, b * BOARD, 2048, BOARD);
    const knots = Array.from({ length: 2 }, () => [next() * 2048, (b + 0.2 + next() * 0.6) * BOARD, 10 + next() * 16]);
    for (let i = 0; i < 120; i++) {
      const y0 = b * BOARD + next() * BOARD;
      g.strokeStyle = `rgba(${120 + next() * 40},${78 + next() * 26},${40},${0.05 + next() * 0.16})`;
      g.lineWidth = 0.6 + next() * 2;
      g.beginPath();
      for (let x = 0; x <= 2048; x += 24) {
        let y = y0 + (noise(x * 0.0035 + b * 9, y0 * 0.02) - 0.5) * 26;
        for (const [kx, ky, r] of knots) {
          const near = Math.exp(-(((x - kx) / (r * 5)) ** 2));
          y += Math.sign(y - ky || 1) * near * r * Math.exp(-Math.abs(y - ky) / (r * 2.4));
        }
        g.lineTo(x, y);
      }
      g.stroke();
    }
    for (const [kx, ky, r] of knots) {
      const shade = g.createRadialGradient(kx, ky, 0, kx, ky, r);
      shade.addColorStop(0, "rgba(84,48,22,.75)");
      shade.addColorStop(1, "rgba(120,74,36,0)");
      g.fillStyle = shade;
      g.beginPath();
      g.ellipse(kx, ky, r * 1.5, r * 0.75, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = "rgba(74,42,20,.65)";
    g.fillRect(0, b * BOARD - 1.5, 2048, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 4);
  t.anisotropy = 8;
  return t;
}
/** The coiled cable, off over the back of the desk. */
function cable() {
  const TURNS = 34;
  const line = Array.from({ length: 901 }, (_, i) => {
    const t = i / 900;
    const a = t * Math.PI * 2 * TURNS;
    const wound = Math.min(1, t * 14) * Math.min(1, (1 - t) * 14);
    const r = 0.115 * wound;
    return new THREE.Vector3(4.3 + Math.sin(t * 2.6) * 1.9 + Math.cos(a) * r, 0.02 + 0.06 * (1 - wound) + (Math.sin(a) + 1) * r * 0.98, -2.85 - t * 4.4);
  });
  return solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 2600, 0.03, 7), enamel("#ff6b1a", { roughness: 0.42 }));
}

function glow() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.filter = "blur(26px)";
  g.fillStyle = "#6a48ff";
  g.beginPath();
  g.roundRect(74, 66, 364, 124, 26);
  g.fill();
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
}

export function buildDesk() {
  const group = new THREE.Group();
  const wood = new THREE.MeshPhysicalMaterial({ map: oak(), roughness: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.5 });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), wood);
  top.position.y = -0.15;
  top.receiveShadow = true;
  const spill = glow();
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 11.4).rotateX(-Math.PI / 2), spill);
  pool.position.y = -0.14;
  group.add(top, pool, cable());
  return {
    group,
    setNight(night: boolean) {
      wood.color.set(night ? "#4b3f52" : "#ffffff");
      spill.opacity = night ? 0.55 : 0;
    },
  };
}
