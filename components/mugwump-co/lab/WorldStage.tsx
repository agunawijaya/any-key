"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { FOREST_FONTS, loadWorldFonts, neonFont, POND_FONTS, pondFont, roundFont } from "../fonts";
import { duskPondWorld } from "../worlds/duskPond/DuskPondView";
import { glowForestWorld } from "../worlds/glowForest/GlowForestView";
import type { World } from "../worlds/world";
import { WORLD_SHOTS } from "./worldShots";
import styles from "./HeroStage.module.css";

/*
 * A stage for the newer worlds' hero frames: a staged hunt painted by the
 * world's own view. `?world=dusk-pond&shot=pebble` picks it, `?t=` freezes it
 * (`t=still` for the shot's own still) and `?night=1|0` overrides the
 * collection's appearance.
 */

function subscribeTheme(listener: () => void) {
  const watcher = new MutationObserver(listener);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
}
const readDark = () => document.documentElement.dataset.theme === "dark";

/** The worlds the lab can paint, ready for Settings or not. */
const LAB_WORLDS: World[] = [duskPondWorld, glowForestWorld];

export function WorldStage({ world, shot, frozen, night }: { world: string; shot: string; frozen: string | null; night: boolean | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dark = useSyncExternalStore(subscribeTheme, readDark, () => false);
  const nightRef = useRef(night ?? dark);
  useEffect(() => {
    nightRef.current = night ?? dark;
  }, [night, dark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const create = LAB_WORLDS.find((w) => w.id === world)?.create;
    const staged = WORLD_SHOTS[`${world}/${shot}`];
    if (!canvas || !create || !staged) return;
    const view = create(canvas.getContext("2d")!);
    const stillAt = frozen === null ? null : frozen === "still" ? staged.still : Number(frozen);
    let ready = false;
    let frames = 0;
    let size = { width: 0, height: 0 };
    const grid = staged.scene(staged.still).size;
    const fit = () => {
      const box = canvas.getBoundingClientRect();
      size = { width: box.width, height: box.height };
      view.resize(box.width, box.height, Math.min(2, window.devicePixelRatio || 1), grid, true, "page");
    };
    fit();
    const sizing = new ResizeObserver(fit);
    sizing.observe(canvas);
    void Promise.all([loadWorldFonts(POND_FONTS), loadWorldFonts(FOREST_FONTS)]).finally(() => {
      // Let the view notice its fonts and repaint its scenery with them.
      window.setTimeout(() => (ready = true), 150);
    });

    let raf = 0;
    const started = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!ready || !size.width) return;
      view.setNight(nightRef.current);
      const t = stillAt ?? ((now - started) / 1000) % staged.loop;
      view.paint(staged.scene(t));
      if (++frames === 3) canvas.dataset.ready = "true";
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      sizing.disconnect();
    };
  }, [world, shot, frozen]);

  return (
    <div className={`${styles.stage} ${pondFont.variable} ${neonFont.variable} ${roundFont.variable}`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={`Mugwump & Co. hero frame: the ${world} world`} />
    </div>
  );
}
