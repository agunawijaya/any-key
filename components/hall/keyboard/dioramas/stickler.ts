import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { enamel, landscape, live, noise, puff, rgb, seeded, smooth, solid, tint, blend, type Diorama } from "../sculpt";

/* Stickler: a row of giant matches in a block of wood. The flame is passed along; nobody wants the last one. */

const COUNT = 7;

function flame() {
  const group = new THREE.Group();
  const drop = (w: number, h: number) =>
    new THREE.LatheGeometry(
      Array.from({ length: 25 }, (_, i) => {
        const t = i / 24;
        return new THREE.Vector2(w * Math.sin(Math.PI * t ** 0.62) * (1 - t * 0.35), t * h);
      }),
      24,
    );
  const outer = new THREE.MeshBasicMaterial({ color: "#ff7a1a", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const middle = new THREE.MeshBasicMaterial({ color: "#ffc53a", transparent: true, opacity: 0.85, depthWrite: false });
  const heart = new THREE.MeshBasicMaterial({ color: "#fff7cf" });
  const layers = [
    [0.042, 0.17, outer],
    [0.028, 0.125, middle],
    [0.0165, 0.075, heart],
  ] as const;
  for (const [w, h, paint] of layers) {
    const mesh = live(new THREE.Mesh(drop(w, h), paint));
    mesh.position.y = 0.004;
    group.add(mesh);
  }
  // The warm haze round it.
  const haze = document.createElement("canvas");
  haze.width = haze.height = 128;
  const g = haze.getContext("2d")!;
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,180,80,.9)");
  fade.addColorStop(0.4, "rgba(255,130,40,.28)");
  fade.addColorStop(1, "rgba(255,110,30,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(haze), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  halo.scale.setScalar(0.42);
  halo.position.y = 0.06;
  group.add(halo);
  return group;
}

function matchbox() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#f3c53c";
  g.fillRect(0, 0, 512, 320);
  g.save();
  g.translate(256, 190);
  for (let i = 0; i < 24; i += 2) {
    g.fillStyle = "#ee9a2f";
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 420, (i * Math.PI) / 12, ((i + 1) * Math.PI) / 12);
    g.fill();
  }
  g.restore();
  g.strokeStyle = "#a3221f";
  g.lineWidth = 12;
  g.strokeRect(14, 14, 484, 292);
  g.fillStyle = "#a3221f";
  g.textAlign = "center";
  g.font = '800 92px "Bricolage Grotesque", sans-serif';
  g.fillText("STICKLER", 256, 128, 420);
  g.font = '700 34px "Bricolage Grotesque", sans-serif';
  g.fillText("23 matches. Leave the last one.", 256, 272, 420);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = "#f7e6bf";
    g.fillRect(196 + i * 54, 172, 13, 56);
    g.fillStyle = "#c3271f";
    g.beginPath();
    g.ellipse(202.5 + i * 54, 168, 12, 17, 0, 0, 7);
    g.fill();
  }
  const label = new THREE.CanvasTexture(canvas);
  label.colorSpace = THREE.SRGBColorSpace;
  label.anisotropy = 8;
  const group = new THREE.Group();
  group.add(solid(new RoundedBoxGeometry(0.34, 0.062, 0.205, 3, 0.004), enamel("#a3221f", { roughness: 0.8, clearcoat: 0 }), 0, 0.031, 0));
  group.add(solid(new THREE.PlaneGeometry(0.33, 0.195).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: label, roughness: 0.85 }), 0, 0.0625, 0));
  group.add(solid(new THREE.BoxGeometry(0.32, 0.046, 0.002), enamel("#4b2e22", { roughness: 1, clearcoat: 0 }), 0, 0.031, 0.1035));
  group.add(solid(new RoundedBoxGeometry(0.05, 0.05, 0.19, 3, 0.003), enamel("#efe0c2", { roughness: 0.9, clearcoat: 0 }), 0.185, 0.031, 0));
  return group;
}

export function stickler(): Diorama {
  const group = new THREE.Group();
  // A slab of dark bar top.
  group.add(
    landscape({
      height: (x, z) => 0.03 - 0.0022 * smooth(0.05, 0.0, Math.abs((((z + 0.42) / 0.14) % 1) - 0.0)),
      rings: 50,
      roughness: 0.4,
      color(x, z) {
        const board = Math.floor((z + 0.42) / 0.14);
        const grain = Math.sin((z * 90 + noise(x * 4 + board * 7, z * 18) * 9 + board * 3) * 1.6);
        return tint(blend(rgb("#4a2a19"), rgb("#6e4226"), 0.5 + 0.5 * grain), 0.85 + 0.25 * noise(board * 9.1, 1) + 0.08 * noise(x * 200, z * 30));
      },
      strata: ["#5a3420", "#4a2a19", "#3b2114"],
      depth: 0.07,
    }).group,
  );
  const rack = enamel("#c48a4e", { roughness: 0.55 });
  group.add(solid(new RoundedBoxGeometry(0.72, 0.075, 0.13, 4, 0.014), rack, 0, 0.066, -0.17));
  const brass = enamel("#d9a441", { metalness: 0.75, roughness: 0.28 });
  group.add(solid(new RoundedBoxGeometry(0.16, 0.026, 0.004, 2, 0.0015), brass, 0, 0.066, -0.104));

  const next = seeded(6);
  const ash = rgb("#1d1815");
  const STICK = 0.4;
  const matches = Array.from({ length: COUNT }, (_, i) => {
    // Square splints with a little grain, dipped heads.
    const stick = new RoundedBoxGeometry(0.03, STICK, 0.03, 3, 0.004).translate(0, STICK / 2, 0);
    const p = stick.attributes.position;
    const paintAt = (burn: number) => {
      const colors: number[] = [];
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k) / STICK;
        const wood = tint(rgb("#ecc890"), 0.9 + 0.16 * noise(p.getX(k) * 300 + i * 9, y * 9));
        colors.push(...blend(wood, ash, smooth(1 - burn * 0.55 - 0.1, 1 - burn * 0.55 + 0.05, y) * (burn > 0 ? 1 : 0)));
      }
      stick.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    };
    paintAt(0);
    const splint = live(solid(stick, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })));
    const headPaint = new THREE.MeshPhysicalMaterial({ color: "#cf2f28", roughness: 0.55, clearcoat: 0.5 });
    const head = live(solid(new THREE.SphereGeometry(0.031, 28, 20), headPaint, 0, STICK + 0.012, 0));
    head.scale.set(1, 1.35, 1);
    const match = new THREE.Group();
    match.add(splint, head);
    match.position.set((i - (COUNT - 1) / 2) * 0.094, 0.085, -0.17);
    match.rotation.set((next() - 0.5) * 0.05, next(), (next() - 0.5) * 0.07);
    group.add(match);
    return { match, head, headPaint, paintAt, burnt: -1 };
  });

  const fire = flame();
  group.add(fire);
  const box = matchbox();
  box.position.set(-0.06, 0.03, 0.16);
  box.rotation.y = 0.18;
  group.add(box);
  // Three loose ones beside it.
  const loose = enamel("#ecc890", { roughness: 0.8, clearcoat: 0 });
  const tip = enamel("#cf2f28");
  [
    [0.27, 0.12, 1.1],
    [0.3, 0.2, 1.5],
    [0.24, 0.27, 0.8],
  ].forEach(([x, z, a]) => {
    const spare = new THREE.Group();
    spare.add(solid(new RoundedBoxGeometry(0.014, 0.014, 0.17, 2, 0.002), loose, 0, 0.007, 0));
    const end = solid(new THREE.SphereGeometry(0.0125, 16, 12), tip, 0, 0.0085, -0.088);
    end.scale.z = 1.35;
    spare.add(end);
    spare.position.set(x, 0.03, z);
    spare.rotation.y = a;
    group.add(spare);
  });
  const smoke = Array.from({ length: 6 }, (_, i) => puff("#d8d2cc", { size: 0.022 + i * 0.004, life: 1.5, rise: 0.17, drift: [((i % 3) - 1) * 0.02, 0] }));
  smoke.forEach((s) => group.add(s.mesh));

  const red = new THREE.Color("#cf2f28");
  const soot = new THREE.Color("#1a1513");
  const top = new THREE.Vector3();
  const from = new THREE.Vector3();
  const EACH = 2.1;
  let current = -1;
  return {
    group,
    lamp: "#ffb066",
    step(dt, time) {
      const t = time / EACH;
      const turn = Math.floor(t) % (COUNT + 1);
      const part = t % 1;
      if (turn !== current) {
        if (current >= 0 && current < COUNT && dt > 0) {
          tipOf(current, from);
          smoke.forEach((s, i) => s.play(from, i * 0.11));
        }
        current = turn;
      }
      matches.forEach((m, i) => {
        const burn = turn === COUNT ? 1 - smooth(0.2, 0.7, part) : i < turn ? 1 : i === turn ? smooth(0.15, 1, part) : 0;
        const stage = Math.round(burn * 10);
        if (stage !== m.burnt) {
          m.burnt = stage;
          m.paintAt(stage / 10);
          m.headPaint.color.lerpColors(red, soot, Math.min(1, burn * 1.6));
        }
        const wilt = 1 - 0.28 * burn;
        m.head.scale.set(wilt, 1.35 * wilt, wilt);
      });
      fire.visible = turn < COUNT;
      if (!fire.visible) return;
      // It leaps from the match before to this one.
      tipOf(turn, top);
      const leap = smooth(0, 0.16, part);
      if (turn > 0 && leap < 1) {
        tipOf(turn - 1, from);
        top.lerpVectors(from, top, leap);
        top.y += Math.sin(leap * Math.PI) * 0.06;
      }
      fire.position.copy(top);
      const flicker = 1 + 0.07 * Math.sin(time * 21) + 0.05 * Math.sin(time * 33.7);
      const life = turn === 0 ? smooth(0, 0.2, part) : 1;
      fire.scale.set(life * (2 - flicker), life * flicker * 1.1, life * (2 - flicker));
      fire.rotation.z = 0.08 * Math.sin(time * 3.1) + (leap < 1 ? 0.5 : 0);
    },
  };

  function tipOf(i: number, out: THREE.Vector3) {
    out.set(0, STICK + 0.01, 0).applyEuler(matches[i].match.rotation).add(matches[i].match.position);
  }
}
