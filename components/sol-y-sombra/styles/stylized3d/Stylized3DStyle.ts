/*
 * The Stylized 3D style: the same RingFrame the poster draws, as a lit 3D
 * scene in three.js. The plaza, the sand, the crowd, the people, the bull
 * and the cape are built in code (plaza3d, sand3d, crowd3d, people/, bull/,
 * props3d); the people and the bull are sculpted once in workers and
 * skinned to the rig. The sun throws real shadows, so the stands lay their
 * shade across the sand; the ring itself, rendered into an environment map,
 * is what the silk, the gold and the wet hide reflect. After the render come
 * ambient occlusion, bloom, the tone curve and a grade (post.ts). By evening
 * the ring sits under warm lamps with stars over the stands.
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
import type { MatadorColours } from "../../render/matadorFigure";
import { POSTER_LIGHT, type PosterPalette } from "../poster/palette";
import type { RingFrame, RingStyle } from "../style";
import { Bull3D, bullGeometries } from "./bull/Bull3D";
import { Crowd3D } from "./crowd3d";
import { aimSky, buildEnvironment, skyDome } from "./environment";
import { Attributes3D, Cape3D, Dust3D, Hook3D, Thrown3D } from "./props3d";
import { attributePoints, hookTip } from "@/lib/sol-y-sombra/rig/camargue";
import { type Lighting, lightingFor, paletteFor } from "./palette";
import { Person3D, personGeometries } from "./people/Person3D";
import { buildPlaza, pensLamp, shakeBoards, swingToril } from "./plaza3d";
import { AO_LAYER, Post, type Quality } from "./post";
import { Sand } from "./sand3d";

export type { Quality };

const QUALITY: Record<Quality, { pixelRatio: number; shadow: number }> = {
  low: { pixelRatio: 1, shadow: 2048 },
  medium: { pixelRatio: 1, shadow: 2048 },
  high: { pixelRatio: 1.5, shadow: 4096 },
};

/** Four lamps light the ring as well as eight, at half the cost per pixel. */
const LAMPS = 4;
const MOTES = 120;

type People = Awaited<ReturnType<typeof personGeometries>>;
type BullShapes = Awaited<ReturnType<typeof bullGeometries>>;

export class Stylized3DStyle implements RingStyle {
  readonly id: StyleId = "stylized-3d";
  /** Settles once the people and the bull are sculpted; until then the ring is drawn empty. */
  readonly ready: Promise<void>;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 400);
  private post: Post;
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
  private sand: Sand | null = null;
  private crowd: { source: Crowd; view: Crowd3D } | null = null;
  private people: Person3D[] = [];
  /** The dress each figure was sculpted in. */
  private dresses: (Partial<MatadorColours> | undefined)[] = [];
  private bull: Bull3D | null = null;
  private capes: { cloth: Cloth; view: Cape3D }[] = [];
  private dust: Dust3D | null = null;
  private thrown: Thrown3D | null = null;
  private assist: THREE.Mesh | null = null;
  private hooks: Hook3D[] = [];
  private attributes: Attributes3D | null = null;
  private environment: THREE.Texture | null = null;
  private shapes: { people: People; bull: BullShapes } | null = null;
  private width = 1;
  private height = 1;
  private sunWay = new THREE.Vector3(0.5, 0.6, -0.4);
  /** Where the camera is this frame: anyone standing almost on the lens is left out of the picture. */
  private eye = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    private readonly quality: Quality = "medium",
  ) {
    const q = QUALITY[quality];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    const reach = roofRim().radius + 4;
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 });
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.025;
    this.scene.add(this.world, this.sun, this.sun.target, this.rim, this.hemisphere);
    this.post = new Post(this.renderer, this.scene, this.camera, quality);
    this.ready = Promise.all([personGeometries(), bullGeometries()]).then(([people, bull]) => {
      this.shapes = { people, bull };
    });
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    const ratio = Math.min(dpr, QUALITY[this.quality].pixelRatio);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.post.setSize(width, height, ratio);
  }

  dispose() {
    this.post.dispose();
    this.environment?.dispose();
    this.renderer.dispose();
  }

  /* ---------- Building the world for an appearance ---------- */

  private build(dark: boolean) {
    this.dark = dark;
    this.palette = paletteFor(dark);
    this.lighting = lightingFor(dark);
    const l = this.lighting;
    this.world.clear();
    for (const p of this.people) p.dispose();
    this.bull?.dispose();
    this.crowd?.view.dispose();
    this.crowd = null;
    this.people = [];
    this.dresses = [];
    this.bull = null;
    this.capes = [];
    this.hooks = [];
    this.attributes = null;
    this.scene.fog = new THREE.Fog(l.fog.color, l.fog.near, l.fog.far);
    this.renderer.toneMappingExposure = l.exposure;
    this.sky = skyDome(l);
    aimSky(this.sky, this.sunWay);
    this.world.add(this.sky);
    this.plaza = buildPlaza(this.palette);
    this.world.add(this.plaza);
    if (dark) this.world.add(pensLamp(this.plaza));
    this.sand = new Sand(sandColour(), dampColour(this.palette, dark), this.palette.painted.sun);
    this.world.add(this.sand.group);
    this.stars = l.stars ? starField() : null;
    if (this.stars) this.world.add(this.stars);
    this.lamps = l.lamps ? lampRing(l.lamps) : null;
    if (this.lamps) this.world.add(this.lamps);
    this.motes = moteCloud(l.motes);
    this.world.add(this.motes);
    this.dust = new Dust3D(this.palette.dust);
    this.thrown = new Thrown3D(this.palette);
    this.world.add(this.dust.points, this.thrown.group);
    this.sun.color.set(l.sun.color);
    this.sun.intensity = l.sun.intensity;
    this.rim.color.set(l.rim.color);
    this.rim.intensity = l.rim.intensity;
    this.hemisphere.color.set(l.hemisphere.sky);
    this.hemisphere.groundColor.set(l.hemisphere.ground);
    this.hemisphere.intensity = l.hemisphere.intensity;
    this.post.setLook(dark);
    this.environment?.dispose();
    this.environment = null;
  }

  /** The ring as seen from its middle, rendered once per appearance for everything to reflect. */
  private reflectRing() {
    const view = new THREE.Group();
    for (const o of [this.sky, this.plaza, this.sand?.group, this.lamps, this.stars]) if (o) view.add(o.clone());
    if (this.crowd) view.add(this.crowd.view.group.clone());
    // The capture needs the light too, without the cost of shadows.
    const sun = this.sun.clone();
    sun.castShadow = false;
    sun.target.position.set(0, 0, 0);
    view.add(sun, sun.target, this.hemisphere.clone());
    this.environment = buildEnvironment(this.renderer, this.lighting, view, this.sunWay);
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = this.dark ? 0.4 : 0.7;
  }

  /* ---------- A frame ---------- */

  paint(frame: RingFrame, camera: Camera, dark: boolean) {
    if (this.dark !== dark) this.build(dark);
    this.eye.set(camera.eye.x, camera.eye.y, camera.eye.z);
    this.light(frame);
    this.place(frame);
    if (!this.environment) this.reflectRing();
    this.aim(camera);
    this.post.render();
  }

  private place(frame: RingFrame) {
    if (!this.crowd || this.crowd.source !== frame.crowd) {
      if (this.crowd) {
        this.world.remove(this.crowd.view.group);
        this.crowd.view.dispose();
      }
      this.crowd = { source: frame.crowd, view: new Crowd3D(frame.crowd, this.palette, !this.dark) };
      this.world.add(this.crowd.view.group);
    }
    this.crowd.view.update(frame.time);

    if (this.shapes) {
      // A figure is sculpted in its dress once; a new afternoon may put someone else in its place (a raseteur where the menu's matador stood).
      frame.figures.forEach((figure, i) => {
        if (i < this.people.length && this.dresses[i] === figure.dress) return;
        const old = this.people[i];
        if (old) {
          this.world.remove(old.group);
          old.dispose();
        }
        const person = new Person3D(this.shapes!.people, this.palette.matador, figure.dress);
        person.group.traverse((o) => o.layers.enable(AO_LAYER));
        this.people[i] = person;
        this.dresses[i] = figure.dress;
        this.world.add(person.group);
      });
      this.people.forEach((p, i) => {
        // The matador (the first figure) is always drawn; his crew are left out when they stand on the lens.
        p.group.visible = i < frame.figures.length && (i === 0 || !this.onTheLens(frame.figures[i].skeleton.pelvis));
        if (p.group.visible) p.update(frame.figures[i]);
      });
      if (frame.bull) {
        if (!this.bull) {
          this.bull = new Bull3D(this.shapes.bull, this.palette, !!this.dark);
          this.bull.group.traverse((o) => o.layers.enable(AO_LAYER));
          this.world.add(this.bull.group);
        }
        this.bull.group.visible = true;
        this.bull.update(frame.bull);
      } else if (this.bull) {
        this.bull.group.visible = false;
        this.bull.reset();
      }
    }
    this.sand?.mark(frame.bull, frame.figures.map((f) => f.skeleton));

    for (const cloth of frame.capes) {
      if (!this.capes.some((c) => c.cloth === cloth)) {
        const view = new Cape3D(cloth, this.palette);
        view.group.traverse((o) => o.layers.enable(AO_LAYER));
        this.capes.push({ cloth, view });
        this.world.add(view.group);
      }
    }
    for (const c of this.capes) {
      const pos = c.cloth.pos;
      const first = frame.capes[0] === c.cloth;
      c.view.group.visible = frame.capes.includes(c.cloth) && (first || !this.onTheLens({ x: pos[0], z: pos[2] }));
      if (c.view.group.visible) c.view.update();
    }
    this.dust?.update(frame.dust);
    this.thrown?.update(frame.thrown);
    this.placeCamargue(frame);
    this.showAssist(frame.assist ?? null);
    this.drift(frame.time);
    const opening = this.plaza?.userData.gateOpening as THREE.Mesh | undefined;
    if (opening) {
      const u = (opening.material as THREE.ShaderMaterial).uniforms;
      u.uGlow.value = frame.gateGlow;
      u.uDark.value = this.dark ? 1 : 0;
    }
    if (this.plaza) {
      swingToril(this.plaza, frame.toril ?? 0, !!this.dark);
      shakeBoards(this.plaza, frame.boards ?? null);
    }
  }

  /** The raseteurs' hooks in their hands, and the Camargue bull's rosette, tassels and strings. */
  private placeCamargue(frame: RingFrame) {
    const holders = frame.figures.filter((f) => f.hook);
    while (this.hooks.length < holders.length) {
      const hook = new Hook3D();
      this.hooks.push(hook);
      this.world.add(hook.group);
    }
    this.hooks.forEach((hook, i) => {
      const figure = holders[i];
      hook.group.visible = !!figure;
      if (figure?.hook) hook.update(figure.hook === "L" ? figure.skeleton.gripL : figure.skeleton.gripR, hookTip(figure.skeleton, figure.hook));
    });
    const camargue = frame.bull?.breed === "camargue";
    if (!camargue && !frame.rosette && !frame.trophy) {
      if (this.attributes) this.attributes.group.visible = false;
      return;
    }
    if (!this.attributes) {
      this.attributes = new Attributes3D();
      this.world.add(this.attributes.group);
    }
    const facing = frame.bull ? new THREE.Vector3(Math.cos(frame.bull.heading), 0, -Math.sin(frame.bull.heading)) : new THREE.Vector3(1, 0, 0);
    this.attributes.update(camargue && frame.bull ? attributePoints(frame.bull) : null, frame.rosette ?? null, facing, frame.attributes ?? null, frame.trophy ?? null);
  }

  /**
   * A crew man (or his cape) closer to the lens than anyone would stand to a
   * film camera: the director's shots are framed for the matador and the
   * bull, and a man that near would fill a corner of the picture with half
   * a body. He is simply not drawn.
   */
  private onTheLens(p: { x: number; z: number }) {
    return Math.hypot(p.x - this.eye.x, p.z - this.eye.z) < 3.2;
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
    this.sunWay.set(-s.x, -s.y, -s.z);
    this.sun.position.set(-s.x * 90, -s.y * 90, -s.z * 90);
    this.sun.target.position.set(0, 0, 0);
    this.rim.position.set(s.x * 60, 14, s.z * 60);
    if (this.sky) aimSky(this.sky, this.sunWay);
  }

  private aim(camera: Camera) {
    this.camera.fov = (camera.fov * 180) / Math.PI;
    this.camera.aspect = this.width / this.height;
    this.camera.near = 0.05;
    this.camera.position.set(camera.eye.x, camera.eye.y, camera.eye.z);
    this.camera.lookAt(camera.target.x, camera.target.y, camera.target.z);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  /** Motes turning slowly in the light over the sand. */
  private drift(time: number) {
    if (!this.motes) return;
    this.motes.rotation.y = time * 0.02;
    this.motes.position.y = Math.sin(time * 0.3) * 0.2;
  }
}

/* ---------- Colours ---------- */

/**
 * The sand, from the poster's afternoon gold a little paled (pure poster gold turns olive in the sky's shade).
 * The evening uses the same sand: under the lamps it should still look like sand, not mud.
 */
const sandColour = () => new THREE.Color(POSTER_LIGHT.sand.sun).lerp(new THREE.Color("#ead8bf"), 0.18).getStyle();
const dampColour = (p: PosterPalette, dark: boolean) => new THREE.Color(p.sand.sun).lerp(new THREE.Color(dark ? "#3a2a22" : "#8a5a32"), 0.55).getStyle();

/* ---------- The stars, the lamps and the motes ---------- */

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

/**
 * Lamps on posts round the top of the stands: each a glowing globe bright
 * enough to bloom, and a floodlight thrown down onto the sand, so the ring
 * lies in warm overlapping pools with the moonlit shade between them.
 */
function lampRing(lamp: { color: string; intensity: number }): THREE.Group {
  const group = new THREE.Group();
  const rim = roofRim();
  const globe = new THREE.MeshBasicMaterial({ color: new THREE.Color(lamp.color).multiplyScalar(4) });
  for (let i = 0; i < LAMPS; i++) {
    const a = (i / LAMPS) * Math.PI * 2 + 0.6;
    const at = new THREE.Vector3(Math.cos(a) * (rim.radius - 1), rim.height + 0.9, Math.sin(a) * (rim.radius - 1));
    const light = new THREE.SpotLight(lamp.color, lamp.intensity, 90, 0.3, 0.6, 1.1);
    light.position.copy(at);
    // Each lamp throws its pool onto the sand across the ring, a little round from opposite, so the pools sit apart.
    light.target.position.set(-Math.cos(a + 0.5) * 6, 0, -Math.sin(a + 0.5) * 6);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), globe);
    bulb.position.copy(at);
    group.add(light, light.target, bulb);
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
