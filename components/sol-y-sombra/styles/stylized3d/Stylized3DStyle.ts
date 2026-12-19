/*
 * The Stylized 3D style: the same RingFrame the poster draws, as a lit 3D
 * diorama in three.js. The plaza, the crowd, the people, the bull and the
 * cape are built in code (plaza3d, crowd3d, figures3d); the sun throws real
 * shadows, so the stands lay their shade across the sand; a blue sky fills
 * the shade and a rim light picks out the figures. By evening the ring sits
 * under warm lamps with stars over the stands.
 *
 * The camera is the director's, as for the poster: a pinhole aimed at the
 * action, here copied into a perspective camera.
 */

import * as THREE from "three";
import type { Crowd } from "@/lib/sol-y-sombra/crowd";
import { roofRim } from "@/lib/sol-y-sombra/plaza";
import type { Cloth } from "@/lib/sol-y-sombra/rig/cloth";
import type { StyleId } from "@/lib/sol-y-sombra/progress";
import type { Camera } from "../../render/camera";
import type { PosterPalette } from "../poster/palette";
import type { RingFrame, RingStyle } from "../style";
import { Crowd3D } from "./crowd3d";
import { Bull3D, Cape3D, Dust3D, Person3D, Thrown3D } from "./figures3d";
import { type Lighting, lightingFor, paletteFor } from "./palette";
import { buildPlaza } from "./plaza3d";

export type Quality = "low" | "medium" | "high";

const QUALITY: Record<Quality, { pixelRatio: number; shadow: number; antialias: boolean }> = {
  low: { pixelRatio: 1, shadow: 1024, antialias: false },
  medium: { pixelRatio: 1.5, shadow: 2048, antialias: true },
  high: { pixelRatio: 2, shadow: 4096, antialias: true },
};

const LAMPS = 8;
const MOTES = 120;

export class Stylized3DStyle implements RingStyle {
  readonly id: StyleId = "stylized-3d";
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 400);
  private dark: boolean | null = null;
  private palette: PosterPalette = paletteFor(false);
  private lighting: Lighting = lightingFor(false);
  private world = new THREE.Group();
  private sun = new THREE.DirectionalLight();
  private rim = new THREE.DirectionalLight();
  private hemisphere = new THREE.HemisphereLight();
  private sky: THREE.Mesh | null = null;
  private stars: THREE.Points | null = null;
  private lamps: THREE.Group | null = null;
  private motes: THREE.Points | null = null;
  private plaza: THREE.Group | null = null;
  private crowd: { source: Crowd; view: Crowd3D } | null = null;
  private people: Person3D[] = [];
  private bull: Bull3D | null = null;
  private capes: { cloth: Cloth; view: Cape3D }[] = [];
  private dust: Dust3D | null = null;
  private thrown: Thrown3D | null = null;
  private assist: THREE.Mesh | null = null;
  private width = 1;
  private height = 1;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly quality: Quality = "medium",
  ) {
    const q = QUALITY[quality];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.antialias, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    const reach = roofRim().radius + 4;
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.world, this.sun, this.sun.target, this.rim, this.hemisphere);
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(Math.min(dpr, QUALITY[this.quality].pixelRatio));
    this.renderer.setSize(width, height, false);
  }

  dispose() {
    this.renderer.dispose();
  }

  /* ---------- Building the world for an appearance ---------- */

  private build(dark: boolean) {
    this.dark = dark;
    this.palette = paletteFor(dark);
    this.lighting = lightingFor(dark);
    const l = this.lighting;
    this.world.clear();
    this.crowd = null;
    this.people = [];
    this.bull = null;
    this.capes = [];
    this.scene.fog = new THREE.Fog(l.fog.color, l.fog.near, l.fog.far);
    this.renderer.toneMappingExposure = l.exposure;
    this.sky = skyDome(l);
    this.world.add(this.sky);
    this.plaza = buildPlaza(this.palette);
    this.world.add(this.plaza);
    this.stars = l.stars ? starField() : null;
    if (this.stars) this.world.add(this.stars);
    this.lamps = l.lamps ? lampRing(l.lamps) : null;
    if (this.lamps) this.world.add(this.lamps);
    this.motes = moteCloud(l.motes);
    this.world.add(this.motes);
    this.dust = new Dust3D(this.palette.dust);
    this.thrown = new Thrown3D(this.palette);
    this.world.add(this.dust.points, this.thrown.mesh);
    this.sun.color.set(l.sun.color);
    this.sun.intensity = l.sun.intensity;
    this.rim.color.set(l.rim.color);
    this.rim.intensity = l.rim.intensity;
    this.hemisphere.color.set(l.hemisphere.sky);
    this.hemisphere.groundColor.set(l.hemisphere.ground);
    this.hemisphere.intensity = l.hemisphere.intensity;
  }

  /* ---------- A frame ---------- */

  paint(frame: RingFrame, camera: Camera, dark: boolean) {
    if (this.dark !== dark) this.build(dark);
    this.place(frame);
    this.light(frame);
    this.aim(camera);
    this.renderer.render(this.scene, this.camera);
  }

  private place(frame: RingFrame) {
    if (!this.crowd || this.crowd.source !== frame.crowd) {
      if (this.crowd) {
        this.world.remove(this.crowd.view.group);
        this.crowd.view.dispose();
      }
      this.crowd = { source: frame.crowd, view: new Crowd3D(frame.crowd, this.palette) };
      this.world.add(this.crowd.view.group);
    }
    this.crowd.view.update();

    while (this.people.length < frame.figures.length) {
      const i = this.people.length;
      const person = new Person3D(this.palette.matador, frame.figures[i].dress);
      this.people.push(person);
      this.world.add(person.group);
    }
    this.people.forEach((p, i) => {
      p.group.visible = i < frame.figures.length;
      if (p.group.visible) p.update(frame.figures[i]);
    });

    if (frame.bull) {
      if (!this.bull) {
        this.bull = new Bull3D(this.palette);
        this.world.add(this.bull.group);
      }
      this.bull.group.visible = true;
      this.bull.update(frame.bull);
    } else if (this.bull) this.bull.group.visible = false;

    for (const cloth of frame.capes) {
      if (!this.capes.some((c) => c.cloth === cloth)) {
        const view = new Cape3D(cloth, this.palette);
        this.capes.push({ cloth, view });
        this.world.add(view.group);
      }
    }
    for (const c of this.capes) {
      c.view.group.visible = frame.capes.includes(c.cloth);
      if (c.view.group.visible) c.view.update();
    }
    this.dust?.update(frame.dust);
    this.thrown?.update(frame.thrown);
    this.showAssist(frame.assist ?? null);
    this.drift(frame.time);
    const opening = this.plaza?.userData.gateOpening as THREE.Mesh | undefined;
    if (opening) (opening.material as THREE.MeshBasicMaterial).color.set(this.palette.gateDark).lerp(new THREE.Color(this.palette.gateGlow), frame.gateGlow);
  }

  /** The assist ring: a gold circle on the sand drawing in on the crossing point, turning white when it is time to sweep. */
  private showAssist(assist: RingFrame["assist"]) {
    if (!this.assist) {
      this.assist = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }));
      this.assist.rotation.x = -Math.PI / 2;
      this.assist.renderOrder = 2;
      this.scene.add(this.assist);
    }
    this.assist.visible = assist !== null;
    if (!assist) return;
    const radius = 2.4 - 1.75 * assist.closing;
    this.assist.position.set(assist.x, 0.03, assist.z);
    this.assist.scale.set(radius, radius, 1);
    const material = this.assist.material as THREE.MeshBasicMaterial;
    material.color.set(assist.sweep ? "#fff6dc" : this.dark ? "#ffc77a" : "#b8860b");
    material.opacity = assist.sweep ? 0.95 : 0.55 + 0.3 * assist.closing;
  }

  /** The sun from where the frame says it is; the rim light from across the ring, low. */
  private light(frame: RingFrame) {
    const s = frame.sun;
    this.sun.position.set(-s.x * 90, -s.y * 90, -s.z * 90);
    this.sun.target.position.set(0, 0, 0);
    this.rim.position.set(s.x * 60, 14, s.z * 60);
    if (this.sky) (this.sky.material as THREE.ShaderMaterial).uniforms.sun.value.set(-s.x, -s.y, -s.z);
  }

  private aim(camera: Camera) {
    this.camera.fov = (camera.fov * 180) / Math.PI;
    this.camera.aspect = this.width / this.height;
    this.camera.position.set(camera.eye.x, camera.eye.y, camera.eye.z);
    this.camera.lookAt(camera.target.x, camera.target.y, camera.target.z);
    this.camera.updateProjectionMatrix();
  }

  /** Motes turning slowly in the light over the sand. */
  private drift(time: number) {
    if (!this.motes) return;
    this.motes.rotation.y = time * 0.02;
    this.motes.position.y = Math.sin(time * 0.3) * 0.2;
  }
}

/* ---------- The sky, the stars, the lamps and the motes ---------- */

function skyDome(l: Lighting): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(l.sky.top) },
      horizon: { value: new THREE.Color(l.sky.horizon) },
      sun: { value: new THREE.Vector3(0, 1, 0) },
      glow: { value: new THREE.Color(l.sun.color) },
      night: { value: l.stars ? 1 : 0 },
    },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 top; uniform vec3 horizon; uniform vec3 sun; uniform vec3 glow; uniform float night;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(horizon, top, pow(h, 0.55));
        float s = max(0.0, dot(normalize(vDir), normalize(sun)));
        c += glow * (pow(s, 64.0) * 1.6 + pow(s, 6.0) * 0.25) * (1.0 - night * 0.8);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), material);
}

function starField(): THREE.Points {
  const n = 1400;
  const pos = new Float32Array(n * 3);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const y = 0.15 + rand() * 0.85;
    const r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * 280, y * 280, Math.sin(a) * r * 280], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: "#f3e9cf", size: 1.1, sizeAttenuation: false, fog: false }));
}

/** Lamps on posts round the top of the stands, each a warm light over the sand and a glowing globe. */
function lampRing(lamp: { color: string; intensity: number }): THREE.Group {
  const group = new THREE.Group();
  const rim = roofRim();
  const globe = new THREE.MeshBasicMaterial({ color: lamp.color });
  for (let i = 0; i < LAMPS; i++) {
    const a = (i / LAMPS) * Math.PI * 2 + 0.2;
    const at = new THREE.Vector3(Math.cos(a) * (rim.radius - 1), rim.height + 0.9, Math.sin(a) * (rim.radius - 1));
    const light = new THREE.PointLight(lamp.color, lamp.intensity, 70, 1.4);
    light.position.copy(at);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), globe);
    bulb.position.copy(at);
    group.add(light, bulb);
  }
  return group;
}

function moteCloud(color: string): THREE.Points {
  const pos = new Float32Array(MOTES * 3);
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < MOTES; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 18;
    pos.set([Math.cos(a) * r, 0.3 + rand() * 3.2, Math.sin(a) * r], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.035, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
}
