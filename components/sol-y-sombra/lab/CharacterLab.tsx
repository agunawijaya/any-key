"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Ring, type BeatRequest } from "@/lib/sol-y-sombra/rig/ring";
import { Bull } from "@/lib/sol-y-sombra/rig/bull";
import type { Figure } from "../styles/style";
import styles from "./MotionLab.module.css";

/*
 * The character lab: the Stylized 3D matador and bull on a turntable of
 * sand, close enough to judge faces, hands, embroidery and hide, under the
 * afternoon sun or the evening lamps (the page's appearance picks which).
 * `?characters=1` opens it; `pose=rest|veronica` and
 * `cam=full|head|hands|bull|pair` set it up from the address. `window.__chars` lets a recorder aim the camera and step time.
 */

type Pose = "rest" | "veronica";
type Shot = "full" | "head" | "hands" | "bull" | "pair";

const VERONICA: BeatRequest[] = [
  { kind: "pass", pass: "veronica", side: -1, paw: true },
  { kind: "pass", pass: "veronica", side: 1 },
  { kind: "walk-off", distance: 5 },
  { kind: "wait", seconds: 0.4 },
];

const readDark = () => document.documentElement.dataset.theme === "dark";

declare global {
  interface Window {
    __chars?: { look(eye: number[], at: number[], fov?: number): void; advance(seconds: number): void; ready: boolean };
  }
}

/** Where each preset camera looks from and at, relative to the figure it frames. */
const SHOTS: Record<Shot, { eye: [number, number, number]; at: [number, number, number]; fov: number }> = {
  full: { eye: [3.2, 1.3, 1.1], at: [0, 0.95, 0], fov: 32 },
  head: { eye: [0.62, 1.6, 0.2], at: [0.02, 1.56, 0], fov: 30 },
  hands: { eye: [0.75, 1.15, -0.85], at: [0.08, 0.98, -0.52], fov: 30 },
  bull: { eye: [2.2, 1.5, 5.6], at: [0.3, 0.95, 2.6], fov: 34 },
  pair: { eye: [3.4, 1.7, 5.2], at: [0, 1, 0], fov: 34 },
};

function Stage({ pose, shot }: { pose: Pose; shot: Shot }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Sculpting…");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let raf = 0;
    const teardown: (() => void)[] = [];
    (async () => {
      const [{ Person3D, personGeometries }, { Bull3D, bullGeometries }, { humanRig }, { lightingFor, paletteFor }, props, { buildEnvironment }] = await Promise.all([
        import("../styles/stylized3d/people/Person3D"),
        import("../styles/stylized3d/bull/Bull3D"),
        import("../styles/stylized3d/people/humanRig"),
        import("../styles/stylized3d/palette"),
        import("../styles/stylized3d/props3d"),
        import("../styles/stylized3d/environment"),
      ]);
      const t0 = performance.now();
      const [geometry, bullGeometry] = await Promise.all([personGeometries(), bullGeometries()]);
      if (disposed) return;
      setStatus(`Sculpted in ${((performance.now() - t0) / 1000).toFixed(1)} s`);

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      teardown.push(() => renderer.dispose());
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
      const sun = new THREE.DirectionalLight();
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 });
      sun.shadow.bias = -0.0002;
      sun.shadow.normalBias = 0.01;
      const hemisphere = new THREE.HemisphereLight();
      scene.add(sun, sun.target, hemisphere);
      const sand = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardMaterial({ color: "#e4c48c", roughness: 1 }));
      sand.rotation.x = -Math.PI / 2;
      sand.receiveShadow = true;
      scene.add(sand);

      let dark: boolean | null = null;
      let people: InstanceType<typeof Person3D>[] = [];
      let bull: InstanceType<typeof Bull3D> | null = null;
      let restBull: Bull | null = null;
      let cape: InstanceType<typeof props.Cape3D> | null = null;
      const ring = new Ring({ program: VERONICA, loop: true });
      const rest = humanRig().rest;
      const restFigure: Figure = { skeleton: rest, strands: [], holds: { left: 0, right: 0 } };

      const build = (isDark: boolean) => {
        dark = isDark;
        const l = lightingFor(isDark);
        const palette = paletteFor(isDark);
        for (const p of people) {
          scene.remove(p.group);
          p.dispose();
        }
        if (bull) {
          scene.remove(bull.group);
          bull.dispose();
        }
        if (cape) scene.remove(cape.group);
        sun.color.set(l.sun.color);
        sun.intensity = isDark ? 2.2 : l.sun.intensity;
        if (isDark) sun.color.set("#ffc77a");
        hemisphere.color.set(l.hemisphere.sky);
        hemisphere.groundColor.set(l.hemisphere.ground);
        hemisphere.intensity = l.hemisphere.intensity;
        renderer.toneMappingExposure = l.exposure;
        scene.background = new THREE.Color(isDark ? "#151a2e" : "#c9dcea");
        const env = buildEnvironment(renderer, l);
        scene.environment = env;
        teardown.push(() => env.dispose());
        people = [new Person3D(geometry, palette.matador)];
        scene.add(people[0].group);
        bull = new Bull3D(bullGeometry, palette);
        scene.add(bull.group);
        cape = new props.Cape3D(ring.cape, palette);
        scene.add(cape.group);
      };

      const look = { eye: new THREE.Vector3(...SHOTS[shot].eye), at: new THREE.Vector3(...SHOTS[shot].at), fov: SHOTS[shot].fov };
      let spin = 0;
      const drag = { on: false, x: 0, y: 0 };
      const down = (e: PointerEvent) => Object.assign(drag, { on: true, x: e.clientX, y: e.clientY });
      const move = (e: PointerEvent) => {
        if (!drag.on) return;
        spin += (e.clientX - drag.x) * 0.006;
        look.eye.y += (e.clientY - drag.y) * 0.004;
        drag.x = e.clientX;
        drag.y = e.clientY;
      };
      const up = () => (drag.on = false);
      const wheel = (e: WheelEvent) => {
        e.preventDefault();
        const toEye = look.eye.clone().sub(look.at).multiplyScalar(Math.exp(e.deltaY * 0.001));
        if (toEye.length() > 0.25 && toEye.length() < 14) look.eye.copy(look.at).add(toEye);
      };
      canvas.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      canvas.addEventListener("wheel", wheel, { passive: false });
      teardown.push(() => {
        canvas.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        canvas.removeEventListener("wheel", wheel);
      });

      const resize = () => {
        const box = canvas.getBoundingClientRect();
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.setSize(box.width, box.height, false);
        camera.aspect = box.width / Math.max(1, box.height);
      };
      resize();
      const sizing = new ResizeObserver(resize);
      sizing.observe(canvas);
      teardown.push(() => sizing.disconnect());

      const params = new URLSearchParams(window.location.search);
      const frozen = params.get("t");
      if (frozen !== null) ring.advance(Number(frozen));
      let manual = false;
      window.__chars = {
        look: (eye, at, fov) => {
          manual = true;
          look.eye.set(eye[0], eye[1], eye[2]);
          look.at.set(at[0], at[1], at[2]);
          if (fov) look.fov = fov;
        },
        advance: (seconds) => ring.advance(seconds),
        ready: true,
      };
      teardown.push(() => delete window.__chars);
      canvas.dataset.ready = "true";

      let last = performance.now();
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (readDark() !== dark) build(readDark());
        if (pose === "veronica" && frozen === null && !manual) ring.advance(dt * ring.slowMotion());
        const figure: Figure =
          pose === "rest"
            ? restFigure
            : { skeleton: ring.skeleton, strands: [...ring.tassels.map((c) => c.points), ...ring.fringes.map((c) => c.points)], holds: { left: ring.grip.leftHold, right: ring.grip.rightHold } };
        people[0].update(figure);
        // At rest the bull stands to one side, facing the matador.
        restBull ??= new Bull({ x: 0.9, y: 0, z: 2.6 }, Math.PI);
        bull!.update(pose === "rest" ? restBull.current : ring.bullPose);
        cape!.group.visible = pose === "veronica";
        if (pose === "veronica") cape!.update();
        // The turntable: the camera circles the figure; drag to turn it by hand.
        const s = pose === "veronica" ? ring.skeleton.pelvis : { x: 0, y: 0, z: 0 };
        const focus = new THREE.Vector3(look.at.x + s.x, look.at.y, look.at.z + s.z);
        const offset = look.eye.clone().sub(look.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), spin + (manual || frozen !== null ? 0 : now * 0.00008));
        camera.position.copy(focus).add(offset);
        camera.fov = look.fov;
        camera.lookAt(focus);
        camera.updateProjectionMatrix();
        sun.position.set(-6, 9, 4).add(focus);
        sun.target.position.copy(focus);
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(loop);
    })();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      teardown.forEach((t) => t());
    };
  }, [pose, shot]);

  return (
    <div className={styles.stage}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label="The matador and the bull on a turntable of sand" />
      <p className={styles.beat} aria-live="polite">
        {status}
      </p>
    </div>
  );
}

const POSES: Pose[] = ["rest", "veronica"];
const SHOT_NAMES: Shot[] = ["full", "head", "hands", "bull", "pair"];

export function CharacterLab() {
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const [pose, setPose] = useState<Pose>(params.get("pose") === "veronica" ? "veronica" : "rest");
  const [shot, setShot] = useState<Shot>((SHOT_NAMES as string[]).includes(params.get("cam") ?? "") ? (params.get("cam") as Shot) : "full");

  return (
    <div className={styles.lab}>
      <Stage pose={pose} shot={shot} />
      <div className={styles.controls} role="toolbar" aria-label="Character lab">
        <div className={styles.group} role="group" aria-label="Pose">
          {POSES.map((p) => (
            <button key={p} type="button" className={styles.button} aria-pressed={pose === p} onClick={() => setPose(p)}>
              {p === "rest" ? "Rest pose" : "Veronica"}
            </button>
          ))}
        </div>
        <div className={styles.group} role="group" aria-label="Camera">
          {SHOT_NAMES.map((s) => (
            <button key={s} type="button" className={styles.button} aria-pressed={shot === s} onClick={() => setShot(s)}>
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
          <span className={styles.hint}>Drag to turn, wheel to go close</span>
        </div>
      </div>
    </div>
  );
}
