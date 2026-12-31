import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { Flower, News, Round } from "@/lib/pane-and-simple/round";
import { ahead, at, COLS, LEANS, ROWS, stepsTo, turn, type Cell, type Heading, type Pane } from "@/lib/pane-and-simple/table";
import { buildFlower, buildMarble, buildPane, colourOf, crack, HUES, MARBLE, SIDES } from "./glass";
import { HALF_D, HALF_W, Table } from "./table";

/*
 * The picture: it follows a round and shows what the round tells it. It
 * knows nothing of React, menus or scores.
 */

const X = (c: number) => c - (COLS - 1) / 2;
const Z = (r: number) => r - (ROWS - 1) / 2;
/** How close to a cell's centre the marble starts to curve round a pane, in cells. */
const CURVE = 0.45;
const BLOOM_SECONDS = 1.5;
const LAMPLIGHT = "#ffe2ad";
/** Where an unlit flower stands, from bud (0) to bloom (1). */
const HALF_OPEN = 0.52;
const BUD = 0.22;

type Twin = { above: THREE.Object3D; below: THREE.Object3D };
type PaneView = ReturnType<typeof buildPane> & { pane: Pane; rise: number; speed: number; flash: number; swing: number; answer?: number };
type FlowerView = ReturnType<typeof buildFlower> & { flower: Flower; colour: string; bloom: number; size: number; age: number; gone: boolean; refused: number; litAt?: number };
type Bit = { life: number; at: THREE.Vector3; speed: THREE.Vector3; spin: THREE.Vector3; size: number };

/** The room's floor: a wide pool of light round the table, falling away, and the table's own soft shadow. */
const floorMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { near: { value: new THREE.Color() }, far: { value: new THREE.Color() }, half2: { value: new THREE.Vector2(HALF_W + 0.7, HALF_D + 0.7) } },
    vertexShader: `varying vec2 p; void main() { vec4 w = modelMatrix * vec4(position, 1.0); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 near, far; uniform vec2 half2; varying vec2 p;
      void main() {
        vec2 q = max(abs(p - vec2(0.7, 0.8)) - half2, 0.0);
        float shade = mix(0.45, 1.0, smoothstep(0.0, 3.2, length(q)));
        gl_FragColor = vec4(mix(near, far, smoothstep(7.0, 26.0, length(p * vec2(0.8, 1.2)))) * shade, 1.0);
      }`,
  });

export type FrameOptions = {
  guides?: boolean;
  /** Puzzle: the cell under the pointer or the keyboard's cursor. */
  pick?: Cell | null;
  /** On a menu the table slides out from under the title. */
  aside?: boolean;
};

export class PaneScene {
  calm = false;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(26, 1, 1, 120);
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private table = new Table();
  private floor = floorMaterial();
  private sun = new THREE.DirectionalLight("#fff0d2", 2.2);
  private fill = new THREE.DirectionalLight("#cfe0ff", 0.5);
  private glow = new THREE.PointLight(LAMPLIGHT, 0, 14, 1.5);
  /** Everything stands twice: once on the table, once upside down in its polish. */
  private above = new THREE.Group();
  private below = new THREE.Group();
  private marble = buildMarble();
  private panes = new Map<number, PaneView>();
  private flowers: FlowerView[] = [];
  private tint = new THREE.Color(LAMPLIGHT);
  private tintGoal = new THREE.Color(LAMPLIGHT);
  private stale = true;
  private splinters: THREE.InstancedMesh;
  private bits: Bit[] = [];
  private nextBit = 0;
  private day = 1;
  private dayGoal = 1;
  private sway = new THREE.Vector2();
  private kick = 0;
  private aside = 1;
  private round: Round | null = null;
  private sizing: ResizeObserver;

  constructor(private canvas: HTMLCanvasElement) {
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    const room = new THREE.PMREMGenerator(renderer);
    this.scene.environment = room.fromScene(new RoomEnvironment(), 0.03).texture;
    room.dispose();
    this.sun.position.set(-9, 10, -9);
    this.fill.position.set(4, 9, 12);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), this.floor);
    ground.position.y = -1.4;
    ground.renderOrder = -4;
    this.scene.background = new THREE.Color();
    this.scene.add(this.sun, this.fill, this.glow, this.table.group, ground);
    this.below.scale.y = -1;
    this.scene.add(this.above, this.below);

    this.stand(this.marble);
    this.splinters = this.makeSplinters();

    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.7, 0.9);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.sizing = new ResizeObserver(() => this.resize());
    this.sizing.observe(canvas);
    this.resize();
  }

  dispose() {
    this.sizing.disconnect();
    this.scene.environment?.dispose();
    this.table.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }

  /** Day in the collection's light appearance, night in its dark one. */
  setNight(night: boolean, atOnce = false) {
    this.dayGoal = night ? 0 : 1;
    if (atOnce) this.day = this.dayGoal;
  }

  private stand({ above, below }: Twin) {
    this.above.add(above);
    this.below.add(below);
  }

  private clear({ above, below }: Twin) {
    this.above.remove(above);
    this.below.remove(below);
  }

  /* ---------- Following a round ---------- */

  follow(round: Round) {
    this.round = round;
    for (const view of this.panes.values()) this.clear(view);
    for (const flower of this.flowers) this.clear(flower);
    this.panes.clear();
    this.flowers = [];
    for (const pane of round.panes.values()) this.paneAdded(pane);
    for (const flower of round.flowers) this.flowerAdded(flower);
    this.table.clearTrail();
    this.tintGoal.set(LAMPLIGHT);
    // Where the colour is the puzzle, the marble's light takes all of it.
    this.table.uniforms.tinting.value = this.coloured ? 0.8 : 0.18;
    this.stale = true;
  }

  private get coloured() {
    return !!this.round?.flowers.some((f) => f.hue);
  }

  show(news: News) {
    switch (news.what) {
      case "pane":
        return this.paneAdded(news.pane);
      case "gone":
        return this.paneGone(news.pane);
      case "knock":
        return this.knocked(news.pane);
      case "shatter":
        return this.shattered(news.pane);
      case "flower":
        return this.flowerAdded(news.flower);
      case "lit":
        return this.lit(news.flower);
      case "missed": {
        const view = this.viewOf(news.flower);
        if (view) view.gone = true;
        return;
      }
      case "wrong-colour": {
        const view = this.viewOf(news.flower);
        if (view) view.refused = 1;
        return;
      }
      case "back":
        this.tintGoal.set(LAMPLIGHT);
    }
  }

  private viewOf(flower: Flower) {
    return this.flowers.find((f) => f.flower === flower);
  }

  /** The marble's colour in a stained puzzle, which only the round knows. */
  setHue(hue: keyof typeof HUES | null) {
    this.tintGoal.set(hue ? HUES[hue] : LAMPLIGHT);
  }

  private paneAdded(pane: Pane) {
    const view: PaneView = Object.assign(buildPane(pane), { pane, rise: 0, speed: 0, flash: 0.6, swing: 0 });
    for (const o of [view.above, view.below]) o.position.set(X(pane.c), 0, Z(pane.r));
    this.stand(view);
    this.panes.set(at(pane), view);
    this.stale = true;
  }

  private paneGone(pane: Pane) {
    const view = this.panes.get(at(pane));
    if (!view) return;
    this.clear(view);
    view.glass.dispose();
    this.panes.delete(at(pane));
    this.stale = true;
  }

  private knocked(pane: Pane) {
    const view = this.panes.get(at(pane));
    if (!view) return;
    view.flash = 1;
    view.swing = 1;
    const colour = colourOf(pane);
    if (!this.coloured) this.tintGoal.set(colour);
    this.table.ripple(X(pane.c), Z(pane.r), colour, 0.8);
    if (this.round?.mode === "endless" || this.round?.mode === "duel") crack(view.above, pane.knocks);
  }

  private shattered(pane: Pane) {
    this.burst(X(pane.c), Z(pane.r), [colourOf(pane), "#ffffff"], 34, 0.5);
    this.paneGone(pane);
    this.kick = 0.5;
  }

  private flowerAdded(flower: Flower) {
    const colour = flower.hue ? HUES[flower.hue] : flower.owner !== undefined ? SIDES[flower.owner] : undefined;
    const view: FlowerView = Object.assign(buildFlower(colour), { flower, colour: colour ?? "#ffb857", bloom: 0, size: 0, age: 0, gone: false, refused: 0 });
    for (const o of [view.above, view.below]) o.position.set(X(flower.c), 0, Z(flower.r));
    view.open(0);
    this.stand(view);
    this.flowers.push(view);
  }

  private lit(flower: Flower) {
    const lit = this.viewOf(flower);
    if (lit) lit.litAt = lit.age;
    const [x, z] = [X(flower.c), Z(flower.r)];
    this.burst(x, z, lit?.flower.hue || flower.owner !== undefined ? [lit!.colour, "#ffffff"] : ["#ffd45c", "#ff8aa0", "#9be1ff", "#fff2c4"], 60, 0.75);
    this.table.ripple(x, z, "#ffd98a", 1.5);
    this.kick = 1;
    // The light runs outwards and every pane answers as it passes.
    for (const view of this.panes.values()) view.answer = Math.hypot(view.above.position.x - x, view.above.position.z - z) / 9;
  }

  /** Flashes a pane by itself, for the replay of the tune. */
  ring({ c, r }: Cell) {
    const view = this.panes.get(at({ c, r }));
    if (view) Object.assign(view, { flash: 1.3, swing: 1 });
    this.table.ripple(X(c), Z(r), view ? colourOf(view.pane) : "#ffd98a", 1);
  }

  /* ---------- Splinters ---------- */

  private makeSplinters() {
    const MOST = 180;
    const geometry = new THREE.TetrahedronGeometry(0.075).scale(1, 0.35, 1);
    const splinters = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1, emissive: "#ffffff", emissiveIntensity: 0.12 }), MOST);
    splinters.frustumCulled = false;
    this.bits = Array.from({ length: MOST }, () => ({ life: 0, at: new THREE.Vector3(), speed: new THREE.Vector3(), spin: new THREE.Vector3(), size: 1 }));
    for (let i = 0; i < MOST; i++) splinters.setColorAt(i, new THREE.Color("#ffffff"));
    this.scene.add(splinters);
    return splinters;
  }

  private burst(x: number, z: number, colours: string[], count: number, height: number) {
    for (let i = 0; i < count; i++) {
      const slot = this.nextBit++ % this.bits.length;
      const a = Math.random() * Math.PI * 2;
      const out = 0.6 + Math.random() * 2.2;
      const bit = this.bits[slot];
      bit.life = 0.9 + Math.random() * 0.6;
      bit.size = 0.5 + Math.random();
      bit.at.set(x, height, z);
      bit.speed.set(Math.cos(a) * out, 1.6 + Math.random() * 3.4, Math.sin(a) * out);
      bit.spin.set(Math.random() * 9, Math.random() * 9, Math.random() * 9);
      this.splinters.setColorAt(slot, new THREE.Color(colours[i % colours.length]));
    }
    this.splinters.instanceColor!.needsUpdate = true;
  }

  private stepSplinters(dt: number) {
    const pose = new THREE.Object3D();
    this.bits.forEach((bit, i) => {
      if (bit.life > 0) {
        bit.life -= dt;
        bit.speed.y -= 9 * dt;
        bit.at.addScaledVector(bit.speed, dt);
        if (bit.at.y < 0.04) {
          bit.at.y = 0.04;
          bit.speed.multiply(new THREE.Vector3(0.6, -0.35, 0.6));
        }
      }
      pose.position.copy(bit.at);
      pose.rotation.set(bit.spin.x * bit.life, bit.spin.y * bit.life, bit.spin.z * bit.life);
      pose.scale.setScalar(bit.life > 0 ? bit.size * Math.min(1, bit.life * 3) : 0);
      pose.updateMatrix();
      this.splinters.setMatrixAt(i, pose.matrix);
    });
    this.splinters.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Every frame ---------- */

  /** Where the marble is, rounding the corner at a pane instead of turning on the spot. */
  private marblePlace(): [number, number] {
    const { marble, panes, asked } = this.round!;
    const next = ahead(marble);
    const corner = ({ c, r }: Cell, from: Heading, to: Heading, t: number): [number, number] => {
      const a = (1 - t) ** 2;
      const e = t * t;
      return [X(c) - from[0] * CURVE * a + to[0] * CURVE * e, Z(r) - from[1] * CURVE * a + to[1] * CURVE * e];
    };
    if (marble.before && marble.part < CURVE) return corner(marble, marble.before, marble.d, 0.5 + marble.part / CURVE / 2);
    if (marble.part > 1 - CURVE && next.d === marble.d) {
      const pane = panes.get(at(next));
      const lean = asked && !this.round!.flowerAt(next) ? asked.lean : pane?.lean;
      const out = lean ? turn(next.d, lean) : next.d;
      return corner(next, next.d, out, (marble.part - 1 + CURVE) / CURVE / 2);
    }
    return [X(marble.c) + next.d[0] * marble.part, Z(marble.r) + next.d[1] * marble.part];
  }

  frame(dt: number, { guides = false, pick = null, aside = false }: FrameOptions = {}) {
    if (!this.round) return;
    const { table } = this;
    const u = table.uniforms;
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);
    this.day += (this.dayGoal - this.day) * ease(3.2);
    const { day } = this;
    const time = u.seconds.value;

    const [x, z] = this.marblePlace();
    const rolled = new THREE.Vector3(x, MARBLE, z);
    this.roll(rolled);
    this.tint.lerp(this.tintGoal, ease(6));
    this.marble.paint.emissive.set("#ffffff").lerp(this.tint, this.coloured ? 0.85 : 0);
    this.marble.paint.color.copy(this.marble.paint.emissive);
    this.marble.paint.emissiveIntensity = 0.1 + (1 - day) * 1.2;
    this.glow.position.set(x, 0.75, z);
    this.glow.intensity = (1 - day) * 6;
    this.glow.color.set(LAMPLIGHT).lerp(this.tint, 0.3);

    this.stepPanes(dt, day, x, z);
    this.stepFlowers(dt, day, time);
    this.stepSplinters(dt);
    this.point(guides, pick);

    u.day.value = day;
    table.draw(this.renderer, rolled, this.tint, dt);
    this.light(day);
    this.look(dt, x, z, aside);
    this.composer.render();
  }

  private roll(place: THREE.Vector3) {
    const { above, below } = this.marble;
    const moved = place.clone().sub(above.position);
    const distance = Math.hypot(moved.x, moved.z);
    if (distance > 1e-5 && distance < 2) {
      const axis = new THREE.Vector3(moved.z, 0, -moved.x).normalize();
      above.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, distance / MARBLE));
    }
    for (const o of [above, below]) o.position.copy(place);
    below.quaternion.copy(above.quaternion);
  }

  private stepPanes(dt: number, day: number, x: number, z: number) {
    let moving = this.stale;
    for (const view of this.panes.values()) {
      if (Math.abs(1 - view.rise) > 0.002 || Math.abs(view.speed) > 0.01) {
        view.speed += ((1 - view.rise) * 420 - view.speed * 24) * dt;
        view.rise = Math.max(0, view.rise + view.speed * dt);
        moving = true;
      }
      if (view.answer !== undefined && (view.answer -= dt) < 0) {
        view.flash = Math.max(view.flash, 0.9);
        view.answer = undefined;
      }
      view.flash *= Math.exp(-dt * 3.4);
      view.swing *= Math.exp(-dt * 5);
      const tilt = Math.sin(view.swing * 26) * view.swing * 0.09;
      for (const o of [view.above, view.below]) {
        o.scale.y = Math.max(0.01, view.rise);
        o.rotation.x = tilt;
      }
      const near = Math.exp(-((view.above.position.x - x) ** 2 + (view.above.position.z - z) ** 2) / 9);
      view.glass.emissiveIntensity = 0.3 * day + (1 - day) * (0.16 + near * 0.9) + view.flash * (1.1 + (1 - day) * 1.3);
    }
    if (!moving) return;
    this.stale = false;
    this.table.setPanes([...this.panes.values()].map((v) => ({ x: v.above.position.x, z: v.above.position.z, pane: v.pane, rise: v.rise })));
  }

  private stepFlowers(dt: number, day: number, time: number) {
    const stays = this.round!.mode === "puzzle";
    const spots = this.table.uniforms.flowers.value;
    spots.forEach((s) => (s.w = 0));
    this.flowers = this.flowers.filter((view) => {
      const { flower } = view;
      view.age += dt;
      // A puzzle that starts over closes its flowers again.
      if (!flower.done) view.litAt = undefined;
      const lit = view.litAt !== undefined;
      const leaving = view.gone || (lit && !stays && view.age - view.litAt! > BLOOM_SECONDS);
      view.size += ((leaving ? 0 : 1) - view.size) * (1 - Math.exp(-dt * (leaving ? 5 : 7)));
      const hurry = flower.time && !flower.done ? 1 - flower.left! / flower.time : 0;
      const breathe = (stays ? BUD : HALF_OPEN) + Math.sin(time * (2.4 + hurry * 9)) * 0.07;
      view.refused *= Math.exp(-dt * 3);
      view.bloom += ((lit ? 1 : view.gone ? -0.1 : breathe * (1 - view.refused)) - view.bloom) * (1 - Math.exp(-dt * 7));
      view.open(view.bloom);
      // The wrong colour: it shakes its head and shuts.
      const shake = Math.sin(view.refused * 24) * view.refused * 0.5;
      for (const o of [view.above, view.below]) {
        o.scale.setScalar(Math.max(0.001, view.size * (1.75 + view.bloom * 0.35)));
        o.rotation.y = time * 0.4 + shake;
      }
      const shine = (lit ? 1.5 : stays ? 0.45 : 0.75 + breathe) * view.size;
      view.core.emissiveIntensity = shine * (1.4 + (1 - day) * 2.4);
      view.petals.forEach((p) => (p.emissiveIntensity = shine * (0.22 + (1 - day) * 0.55)));
      if (!leaving || view.size > 0.02) return true;
      this.clear(view);
      return false;
    });
    this.flowers.slice(-spots.length).forEach((view, i) => {
      const { flower } = view;
      const ring = !flower.time || flower.done ? -1 : flower.left! / flower.time;
      const glow = view.litAt !== undefined ? 1.3 : stays ? 0.16 : 0.5;
      spots[i].set(view.above.position.x, view.above.position.z, ring, view.size * glow);
      this.table.uniforms.flowerTints.value[i].set(view.colour);
    });
  }

  /** The two ways on from the next cell; a way that ends at the flower turns to gold. */
  private point(guides: boolean, cursor: Cell | null) {
    const { beamA, beamB, beamGold, guides: strength, pick } = this.table.uniforms;
    pick.value.set(cursor ? X(cursor.c) : 0, cursor ? Z(cursor.r) : 0, cursor ? 1 : 0, 0);
    const round = this.round!;
    const show = guides && round.mode !== "puzzle" && !round.over && !round.waiting && !round.asked;
    strength.value = show ? 1 : 0;
    if (!show) return;
    const next = ahead(round.marble);
    let gold = 0;
    const goal = round.flowers.find((f) => !f.done && !f.owner);
    LEANS.forEach((lean, i) => {
      const d = turn(next.d, lean);
      const hits = goal ? stepsTo({ ...next, d }, round.panes, goal, 24) : Infinity;
      if (hits < Infinity) gold += i + 1;
      const long = hits < Infinity ? 2.6 : 1.15;
      const start = 0.2;
      (i ? beamB : beamA).value.set(X(next.c) + d[0] * start, Z(next.r) + d[1] * start, d[0] * long, d[1] * long);
    });
    beamGold.value = gold;
  }

  private light(day: number) {
    const mix = (night: number, noon: number) => night + (noon - night) * day;
    this.scene.environmentIntensity = mix(0.1, 0.6);
    this.sun.intensity = mix(0, 2);
    this.fill.intensity = mix(0.1, 0.55);
    this.fill.color.set("#7f8dff").lerp(new THREE.Color("#ffe9d0"), day);
    this.floor.uniforms.near.value.set("#17123a").lerp(new THREE.Color("#ff9d7a"), day);
    this.floor.uniforms.far.value.set("#07050f").lerp(new THREE.Color("#f26f63"), day);
    (this.scene.background as THREE.Color).copy(this.floor.uniforms.far.value);
    this.table.under.color.set("#0a0916").lerp(new THREE.Color("#a79f96"), day);
    this.bloom.strength = mix(0.42, 0.12);
    this.bloom.threshold = mix(0.85, 1);
  }

  /** `aside` slides the table out from under the title on the menu, and brings the camera down to it. */
  private look(dt: number, x: number, z: number, aside: boolean) {
    const { camera } = this;
    this.aside += ((aside ? 1 : 0) - this.aside) * (this.calm ? 1 : 1 - Math.exp(-dt * 3));
    this.kick *= Math.exp(-dt * 6);
    const k = this.calm ? 0 : 1 - Math.exp(-dt * 1.4);
    this.sway.x += (x / HALF_W - this.sway.x) * k;
    this.sway.y += (z / HALF_D - this.sway.y) * k;
    const tall = camera.aspect < 0.9;
    const elevation = THREE.MathUtils.degToRad((tall ? 72 : 56) - this.aside * 16);
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max((HALF_W + 1.1) / (half * camera.aspect) + (tall ? 0 : 4.6), (HALF_D + 2.1) / half * 0.93);
    const closer = 1 - this.aside * (tall ? 0 : 0.24) - (this.calm ? 0 : this.kick * 0.012);
    camera.position.set(0, Math.sin(elevation), Math.cos(elevation)).multiplyScalar(distance * closer);
    const across = this.sway.x * 0.35 - (tall ? 0 : this.aside * 5.2);
    camera.position.x += across;
    camera.lookAt(across, 0, tall ? 0.6 + this.aside * 2 : 0.7 + this.sway.y * 0.12 + this.aside * 1.9);
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Fewer pixels, for a machine that can't keep up. */
  easeOff() {
    const ratio = this.renderer.getPixelRatio();
    if (ratio <= 0.75) return;
    this.renderer.setPixelRatio(Math.max(0.75, ratio - 0.35));
    this.resize();
  }

  /** The cell under a point on the screen. */
  cellAt(clientX: number, clientY: number): Cell | null {
    const r = this.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!hit) return null;
    const c = Math.round(hit.x + (COLS - 1) / 2);
    const row = Math.round(hit.z + (ROWS - 1) / 2);
    return c >= 0 && row >= 0 && c < COLS && row < ROWS ? { c, r: row } : null;
  }

  /** Where a cell is on the canvas, for a number that floats up from it. */
  onScreen({ c, r }: Cell): [number, number] {
    const p = new THREE.Vector3(X(c), 1, Z(r)).project(this.camera);
    return [(p.x / 2 + 0.5) * this.canvas.clientWidth, (0.5 - p.y / 2) * this.canvas.clientHeight];
  }
}
