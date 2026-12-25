import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import type { GameManifest } from "@/lib/kit/manifest";
import { GAME_KEYS, ROWS, WIDTH } from "./layout";
import { enamel, live, roundedOutline, solid, v2 } from "./sculpt";

/* The keyboard itself: keycaps, legends, the emblem pins, the case, and how it all looks by day and by night. */

export const CAP_HEIGHT = 0.46;
const REST = 0.2;

export type Key = {
  code: string;
  label: string;
  units: number;
  group: THREE.Group;
  home: THREE.Vector3;
  game?: GameManifest;
  /** Where the game's diorama stands, on top of the cap. */
  stage: THREE.Group;
  pressed: boolean;
  /** How far down it is, and how far it has risen to meet the pointer, 0 to 1. */
  press: number;
  lift: number;
};

const caps = new Map<string, THREE.BufferGeometry>();

/** A keycap: straight skirts leaning in, soft shoulders, and a shallow dish for the finger. */
function capGeometry(units: number, dish: number) {
  const id = `${units}/${dish}`;
  const made = caps.get(id);
  if (made) return made;
  const w = units - 0.07;
  const d = 0.93;
  const lean = 0.075;
  const soft = 0.045;
  const levels: [number, number][] = [[0, 0], [0, 0.03]];
  for (let i = 1; i <= 5; i++) levels.push([(lean * i) / 5, 0.03 + ((CAP_HEIGHT - soft - 0.03) * i) / 5]);
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    levels.push([lean + soft * (1 - Math.cos(a)), CAP_HEIGHT - soft + soft * Math.sin(a)]);
  }
  const position: number[] = [];
  const faces: number[] = [];
  const m = roundedOutline(1, 1, 0.1, 8).length;
  for (const [inset, y] of levels) for (const [x, z] of roundedOutline(w - inset * 2, d - inset * 2, 0.1, 8)) position.push(x, y, z);
  const topInset = lean + soft;
  const RINGS = 7;
  for (let r = 1; r < RINGS; r++) {
    const s = 1 - r / RINGS;
    for (const [x, z] of roundedOutline(w - topInset * 2, d - topInset * 2, 0.1, 8)) position.push(x * s, CAP_HEIGHT - dish * (1 - s * s), z * s);
  }
  position.push(0, CAP_HEIGHT - dish, 0);
  const total = levels.length + RINGS - 1;
  for (let l = 0; l < total - 1; l++)
    for (let j = 0; j < m; j++) {
      const a = l * m + j;
      const b = l * m + ((j + 1) % m);
      faces.push(a, a + m, b, b, a + m, b + m);
    }
  for (let j = 0; j < m; j++) faces.push((total - 1) * m + j, total * m, (total - 1) * m + ((j + 1) % m));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  caps.set(id, geometry);
  return geometry;
}

/** Shared by every cap: how strongly the lamps under the keys are lit. */
export const lamps = { value: 0 };

function capMaterial(color: string, lamp: string) {
  const material = new THREE.MeshPhysicalMaterial({ color, roughness: 0.58, clearcoat: 0.12, clearcoatRoughness: 0.6 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLamp = { value: new THREE.Color(lamp) };
    shader.uniforms.uLampOn = lamps;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying float vRise;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRise = position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uLamp;\nuniform float uLampOn;\nvarying float vRise;")
      // Light from below soaks up the skirts of the cap and dies out before the top.
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uLamp * uLampOn * pow(1.0 - clamp(vRise / 0.4, 0.0, 1.0), 2.0) * 1.5;");
  };
  return material;
}

function legendTexture(text: string, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.font = `700 ${size}px "Bricolage Grotesque", system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 80, 84);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The game's emblem as an enamel pin, for a game that has no diorama yet. */
function emblemPin(path: string, metal: THREE.Material) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`);
  const shapes = paths.flatMap((p) => SVGLoader.createShapes(p));
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 1.6, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.3, bevelSegments: 3, curveSegments: 14 });
  geometry.translate(-12, -12, 0);
  geometry.scale(0.0232, 0.0232, 0.0232);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, 0.04, 0);
  return solid(geometry, metal);
}

export function buildKeyboard(games: readonly GameManifest[]) {
  const group = new THREE.Group();
  const byKey = new Map(games.map((game) => [GAME_KEYS[game.id], game]));
  const keys: Key[] = [];
  const paper = capMaterial("#f7f3ea", "#6a48ff");
  const stone = capMaterial("#d9d2c4", "#6a48ff");
  const lime = capMaterial("#c9f73a", "#c9f73a");
  const pink = capMaterial("#ff4f9a", "#ff4f9a");
  type Legend = { paint: THREE.MeshBasicMaterial; on: "game" | "bright" | "plain" };
  const legends: Legend[] = [];
  const pinMetal = enamel("#fff7e4", { roughness: 0.3, clearcoat: 1 });

  ROWS.forEach((specs, r) => {
    let x = -WIDTH / 2;
    for (const { code, label, units } of specs) {
      const game = label ? byKey.get(label) : undefined;
      const key = new THREE.Group();
      key.position.set(x + units / 2, REST, r - 2);
      x += units;
      const material = game ? capMaterial(game.accent, game.accent) : code === "Enter" ? lime : code === "Escape" ? pink : label.length > 1 || units !== 1 ? stone : paper;
      const cap = solid(capGeometry(units, game ? 0 : 0.028), material);
      key.add(cap);

      if (label) {
        const word = label.length > 1;
        const paint = new THREE.MeshBasicMaterial({ map: legendTexture(label, word ? 46 : 92), transparent: true, depthWrite: false });
        const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), paint);
        if (game) {
          // A game's top is taken, so its letter is printed on the front of the cap, as it is on some real ones.
          mark.scale.setScalar(0.4);
          mark.position.set(0, CAP_HEIGHT * 0.66, 0.93 / 2 - 0.075 * 0.7 + 0.006);
          mark.rotation.x = -Math.atan2(0.075, CAP_HEIGHT - 0.075);
        } else {
          mark.rotation.x = -Math.PI / 2;
          mark.position.set(word ? -units / 2 + 0.5 : 0, CAP_HEIGHT + 0.002, 0);
        }
        legends.push({ paint, on: game ? "game" : code === "Enter" || code === "Escape" ? "bright" : "plain" });
        key.add(mark);
      }
      const stage = new THREE.Group();
      stage.position.y = CAP_HEIGHT + 0.07;
      key.add(stage);
      keys.push({ code, label, units, group: key, home: key.position.clone(), game, stage, pressed: false, press: 0, lift: 0 });
      group.add(key);
    }
  });

  // The case: a deep tray with a rounded lip, and the bright plate the switches sit in.
  const shell = new THREE.Shape(roundedOutline(WIDTH + 0.62, 5.62, 0.42, 12).map(v2));
  shell.holes.push(new THREE.Path(roundedOutline(WIDTH + 0.08, 5.06, 0.14, 8).map(v2)));
  const wall = new THREE.ExtrudeGeometry(shell, { depth: 0.4, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 6, curveSegments: 20 }).rotateX(Math.PI / 2);
  const caseMaterial = new THREE.MeshPhysicalMaterial({ color: "#efe8da", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  group.add(solid(wall, caseMaterial, 0, 0.33, 0));
  const plate = new THREE.MeshStandardMaterial({ color: "#2a2438", roughness: 0.6, emissive: "#6a48ff", emissiveIntensity: 0 });
  group.add(solid(new RoundedBoxGeometry(WIDTH + 0.2, 0.1, 5.2, 2, 0.04), plate, 0, 0.08, 0));

  /** Pins the game's emblem to its key. */
  const pin = (key: Key) => {
    if (!key.game) return;
    const badge = live(emblemPin(key.game.emblem, pinMetal));
    badge.position.y = -0.058;
    key.stage.add(badge);
  };

  const setNight = (night: boolean) => {
    for (const { paint, on } of legends) paint.color.set(on === "game" ? "#ffffff" : on === "bright" ? "#16131f" : night ? "#cfc2ff" : "#4a4458");
    paper.color.set(night ? "#2b2738" : "#f7f3ea");
    stone.color.set(night ? "#1f1c2a" : "#d9d2c4");
    caseMaterial.color.set(night ? "#211d2e" : "#efe8da");
    plate.emissiveIntensity = night ? 1.1 : 0;
  };

  const step = (dt: number, selected: Key | null, hovered: Key | null) => {
    for (const key of keys) {
      const down = key.pressed ? 1 : 0;
      key.press += (down - key.press) * Math.min(1, dt * (down ? 38 : 13));
      const up = key.game && (key === selected || key === hovered) && !key.pressed ? 1 : 0;
      key.lift += (up - key.lift) * Math.min(1, dt * 10);
      key.group.position.y = key.home.y - key.press * 0.15 + key.lift * 0.07;
    }
  };
  return { group, keys, pin, setNight, step };
}
