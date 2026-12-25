import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { GameManifest } from "@/lib/kit/manifest";
import { buildKeyboard, CAP_HEIGHT, lamps, type Key } from "./board";
import { buildDesk } from "./desk";
import { DIORAMAS } from "./dioramas";
import { settle, type Diorama } from "./sculpt";

/*
 * The picture behind the Keyboard view: the desk, the keyboard, sixteen
 * dioramas, the light and the camera. It knows nothing of React; the view
 * tells it what is picked, pressed and pointed at, and it calls back when a
 * key is clicked. The dioramas are made one at a time after the first frame,
 * each taking its place as it is finished, so the desk is there at once.
 */

const SUN_FROM = new THREE.Vector3(-8.5, 8.6, 2.2);
const UP = new THREE.Vector3(0, 1, 0);
/** Half the width of desk the shadows are worked out for: all of it, or one key. */
const SHADOWS_WIDE = 9;
const SHADOWS_CLOSE = 2.1;
const SLOW_FRAME = 0.026;

export type SceneEvents = {
  onPick: (gameId: string | null) => void;
  /** A key without a game was clicked. */
  onTap: (label: string) => void;
  onHover: (gameId: string | null, x: number, y: number) => void;
};

type Placed = { diorama: Diorama; key: Key; offset: number; /** 1 standing, 0 out of the way. */ standing: number };

/** Dioramas stand a little larger than they were modelled. */
const STAGE_SCALE = 1.05;

/** Whether a diorama on `key` would hide the one on `picked` from the close camera, which looks from the front right. */
function blocks(key: Key, picked: Key) {
  const x = key.home.x - picked.home.x;
  const z = key.home.z - picked.home.z;
  return z > 0.5 && z < 1.5 && x > -1.3 && x < 1.7;
}

export class KeyboardScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(19, 1, 0.1, 80);
  private desk = buildDesk();
  private board: ReturnType<typeof buildKeyboard>;
  private placed: Placed[] = [];
  private sun = new THREE.DirectionalLight("#ffe3b8", 2.7);
  private moon = new THREE.DirectionalLight("#8fa5ff", 0);
  private haze = new THREE.PointLight("#8a6bff", 0, 22, 1.4);
  /** After dark, the one lamp that follows whatever is being looked at. */
  private lamp = new THREE.PointLight("#ffffff", 0, 2.6, 1.8);
  private look = { at: new THREE.Vector3(), from: new THREE.Vector3(), span: SHADOWS_WIDE };
  private want = { at: new THREE.Vector3(), from: new THREE.Vector3(), span: SHADOWS_WIDE };
  private pointer = new THREE.Vector2();
  private selected: Key | null = null;
  private hovered: Key | null = null;
  private night = false;
  private calm = false;
  private running = false;
  private frameId = 0;
  private last = 0;
  private time = 0;
  private slowFrames = 0;
  private frames = 0;
  private gone = false;
  private tidy = new AbortController();

  constructor(
    private canvas: HTMLCanvasElement,
    games: readonly GameManifest[],
    private events: SceneEvents,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const surroundings = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = surroundings.fromScene(new RoomEnvironment(), 0.04).texture;
    surroundings.dispose();

    this.board = buildKeyboard(games);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.012;
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 40;
    this.moon.position.set(5, 9, -4);
    this.haze.position.set(0, 4.5, 3.4);
    this.scene.add(this.desk.group, this.board.group, this.sun, this.sun.target, this.moon, this.haze, this.lamp);

    const sizing = new ResizeObserver(() => this.resize());
    sizing.observe(canvas);
    this.tidy.signal.addEventListener("abort", () => sizing.disconnect());
    this.resize();
    this.aim();
    this.look.at.copy(this.want.at);
    this.look.from.copy(this.want.from);
    this.listen();
  }

  /** Makes the dioramas, one between frames; `onProgress` runs from 0 to 1. */
  async furnish(onProgress: (done: number) => void) {
    const homes = this.board.keys.filter((key) => key.game);
    for (const [i, key] of homes.entries()) {
      await new Promise((resolve) => setTimeout(resolve, 16));
      if (this.gone) return;
      const build = DIORAMAS[key.game!.id];
      if (build) {
        const diorama = build();
        settle(diorama.group);
        key.stage.add(diorama.group);
        this.placed.push({ diorama, key, offset: i * 1.7, standing: 1 });
        this.setGlow(diorama);
      } else this.board.pin(key);
      onProgress((i + 1) / homes.length);
    }
  }

  /* ---------- What the view tells it ---------- */

  setNight(night: boolean) {
    this.night = night;
    const dark = "#0a0811";
    this.scene.background = new THREE.Color(night ? dark : "#d9b88c");
    this.scene.fog = night ? new THREE.Fog(dark, 20, 34) : null;
    this.scene.environmentIntensity = night ? 0.12 : 0.42;
    this.renderer.toneMappingExposure = night ? 1.15 : 1;
    this.sun.color.set(night ? "#ffcf9a" : "#ffe3b8");
    this.sun.intensity = night ? 0.75 : 2.7;
    this.moon.intensity = night ? 0.5 : 0;
    this.haze.intensity = night ? 5 : 0;
    lamps.value = night ? 1 : 0;
    this.board.setNight(night);
    this.desk.setNight(night);
    for (const { diorama } of this.placed) this.setGlow(diorama);
  }

  setCalm(calm: boolean) {
    this.calm = calm;
  }

  pick(gameId: string | null) {
    this.selected = this.board.keys.find((key) => key.game && key.game.id === gameId) ?? null;
  }

  /** A key on the real keyboard, by its `event.code`: down or up. Says which key it was. */
  press(code: string, down: boolean) {
    const key = this.board.keys.find((k) => k.code === code);
    if (key) key.pressed = down;
    return key;
  }

  releaseAll() {
    for (const key of this.board.keys) key.pressed = false;
  }

  /** Knocks a game's key down and lets it come back. */
  tap(gameId: string) {
    const key = this.board.keys.find((k) => k.game?.id === gameId);
    if (key) this.knock(key);
  }

  start() {
    if (this.running || this.gone) return;
    this.running = true;
    this.last = performance.now();
    this.frameId = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frameId);
  }

  dispose() {
    this.gone = true;
    this.stop();
    this.tidy.abort();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }

  /* ---------- The pointer ---------- */

  private listen() {
    const { signal } = this.tidy;
    this.canvas.addEventListener(
      "pointermove",
      (event) => {
        this.pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
        this.hovered = this.keyUnder(event);
        this.canvas.style.cursor = this.hovered?.game ? "pointer" : "";
        const named = this.hovered !== this.selected ? this.hovered?.game : undefined;
        this.events.onHover(named?.id ?? null, event.clientX, event.clientY);
      },
      { signal },
    );
    this.canvas.addEventListener(
      "pointerleave",
      () => {
        this.hovered = null;
        this.events.onHover(null, 0, 0);
      },
      { signal },
    );
    this.canvas.addEventListener(
      "click",
      (event) => {
        const key = this.keyUnder(event);
        if (key) this.knock(key);
        if (key?.game) this.events.onPick(key.game.id);
        else if (key) this.events.onTap(key.label);
        else this.events.onPick(null);
      },
      { signal },
    );
  }

  private knock(key: Key) {
    key.pressed = true;
    window.setTimeout(() => (key.pressed = false), 140);
  }

  private ray = new THREE.Raycaster();
  private box = new THREE.Box3();
  private hit = new THREE.Vector3();

  /** The nearest key under the pointer, its diorama included; a box round each is close enough. */
  private keyUnder(event: MouseEvent): Key | null {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, 1 - ((event.clientY - r.top) / r.height) * 2), this.camera);
    let nearest: Key | null = null;
    let near = Infinity;
    for (const key of this.board.keys) {
      const { x, z } = key.home;
      this.box.min.set(x - key.units / 2 + 0.05, 0, z - 0.46);
      this.box.max.set(x + key.units / 2 - 0.05, key.game ? 1.15 : 0.7, z + 0.46);
      if (!this.ray.ray.intersectBox(this.box, this.hit)) continue;
      const distance = this.hit.distanceTo(this.ray.ray.origin);
      if (distance < near) [near, nearest] = [distance, key];
    }
    return nearest;
  }

  /* ---------- Every frame ---------- */

  private resize() {
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
  }

  /** Where the camera would like to be: over the whole keyboard, or down beside the key that was picked. */
  private aim() {
    const { want, camera, pointer, selected } = this;
    const narrow = camera.aspect < 1;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const sway = this.calm ? 0 : 1;
    if (!selected) {
      const elevation = THREE.MathUtils.degToRad(narrow ? 62 : 51);
      const distance = Math.max(7.5 / (half * camera.aspect) + 1.6, 19);
      const turn = pointer.x * 0.05 * sway;
      want.at.set(0, 0, narrow ? 0 : -0.62);
      want.from.set(Math.sin(turn) * Math.cos(elevation), Math.sin(elevation) + pointer.y * 0.02 * sway, Math.cos(turn) * Math.cos(elevation)).multiplyScalar(distance).add(want.at);
      want.span = SHADOWS_WIDE;
      return;
    }
    const elevation = THREE.MathUtils.degToRad(31 + pointer.y * 4 * sway);
    const turn = 0.2 + pointer.x * 0.22 * sway + Math.sin(this.time * 0.25) * 0.05 * sway;
    const distance = narrow ? 6.2 : 4.7;
    const direction = new THREE.Vector3(Math.sin(turn) * Math.cos(elevation), Math.sin(elevation), Math.cos(turn) * Math.cos(elevation));
    want.at.copy(selected.home).setY(CAP_HEIGHT + 0.5);
    // The card with the words is on the left, or at the bottom on a phone: keep the diorama out from behind it.
    if (narrow) want.at.y -= 0.7;
    else want.at.addScaledVector(new THREE.Vector3().crossVectors(UP, direction).normalize(), -0.257 * distance * half * camera.aspect);
    want.from.copy(want.at).addScaledVector(direction, distance);
    want.span = SHADOWS_CLOSE;
  }

  private frame = (now: number) => {
    if (!this.running) return;
    this.frameId = requestAnimationFrame(this.frame);
    const real = (now - this.last) / 1000;
    const dt = Math.min(0.1, real);
    this.last = now;
    this.easeOff(real);
    if (!this.calm) this.time += dt;

    this.aim();
    const { look, want } = this;
    const ease = this.calm ? 1 : 1 - Math.exp(-dt * 4.2);
    look.at.lerp(want.at, ease);
    look.from.lerp(want.from, ease);
    look.span += (want.span - look.span) * ease;
    this.camera.position.copy(look.from);
    this.camera.lookAt(look.at);
    this.light(ease);

    this.board.step(dt, this.selected, this.hovered);
    for (const placed of this.placed) {
      this.makeRoom(placed, ease);
      const { diorama, offset } = placed;
      if (this.calm) diorama.step(0, diorama.still ?? offset);
      else diorama.step(dt, this.time + offset);
    }
    // Every other frame is plenty for the shadows of things this small, and halves their cost.
    this.renderer.shadowMap.needsUpdate = this.frames++ % 2 === 0;
    this.renderer.render(this.scene, this.camera);
  };

  /** The games in front of the picked one duck out of the camera's way, and come back afterwards. */
  private makeRoom(placed: Placed, ease: number) {
    const { key } = placed;
    const target = this.selected && blocks(key, this.selected) ? 0 : 1;
    placed.standing += (target - placed.standing) * ease;
    key.stage.visible = placed.standing > 0.02;
    key.stage.scale.setScalar(STAGE_SCALE * Math.max(0.02, placed.standing));
  }

  /** Still slow after a second or two: draw fewer pixels rather than fewer frames. */
  private easeOff(seconds: number) {
    this.slowFrames = seconds > SLOW_FRAME ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    const ratio = this.renderer.getPixelRatio();
    if (this.slowFrames < 90 || ratio <= 1) return;
    this.renderer.setPixelRatio(Math.max(1, ratio - 0.5));
    this.resize();
    this.slowFrames = 0;
  }

  private light(ease: number) {
    const { sun, look, lamp, selected } = this;
    // The closer the camera, the smaller the area the shadows cover, so they stay crisp.
    if (selected) sun.target.position.copy(look.at).setY(0);
    else sun.target.position.set(0, 0, 0);
    sun.position.copy(sun.target.position).add(SUN_FROM);
    const view = sun.shadow.camera;
    if (Math.abs(view.right - look.span) > 0.01) {
      view.left = view.bottom = -look.span;
      view.right = view.top = look.span;
      view.updateProjectionMatrix();
      // Up close a shadow edge covers many more texels, so it needs a wider blur to look as soft.
      sun.shadow.radius = 1 + (SHADOWS_WIDE - look.span) * 0.6;
    }
    const lit = this.night ? this.placed.find((p) => p.key === selected) : undefined;
    lamp.intensity += ((lit ? 1.1 : 0) - lamp.intensity) * ease;
    if (!lit) return;
    lamp.color.set(lit.diorama.lamp);
    lamp.position.copy(lit.key.home).add(new THREE.Vector3(0.05, CAP_HEIGHT + 0.85, 0.32));
  }

  private setGlow({ glow }: Diorama) {
    glow?.forEach((paint) => (paint.emissiveIntensity = this.night ? 1.5 : 0.35));
  }
}
