"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { capsFont, FIELD_FONTS, handFont, plateFont } from "../fonts";
import { FieldPage } from "../worlds/fieldGuide/FieldPage";
import { HERO_SHOTS } from "./heroShots";
import styles from "./HeroStage.module.css";

/*
 * A stage for the hero frames: one shot, painted live by the Field Guide
 * world. `?shot=ripple|vane|journal` picks it, `?t=` freezes it at a moment
 * (`t=still` for the shot's own still), and `?night=1|0` overrides the
 * collection's appearance.
 */

function subscribeTheme(listener: () => void) {
  const watcher = new MutationObserver(listener);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
}
const readDark = () => document.documentElement.dataset.theme === "dark";

export function HeroStage({ shot, frozen, night }: { shot: string; frozen: string | null; night: boolean | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dark = useSyncExternalStore(subscribeTheme, readDark, () => false);
  const nightRef = useRef(night ?? dark);
  useEffect(() => {
    nightRef.current = night ?? dark;
  }, [night, dark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const page = new FieldPage(canvas.getContext("2d")!, FIELD_FONTS);
    const hero = HERO_SHOTS[shot] ?? HERO_SHOTS.ripple;
    const stillAt = frozen === null ? null : frozen === "still" ? hero.still : Number(frozen);
    let ready = false;
    let frames = 0;

    const fit = () => {
      const box = canvas.getBoundingClientRect();
      page.resize(box.width, box.height, Math.min(2, window.devicePixelRatio || 1));
    };
    fit();
    const sizing = new ResizeObserver(fit);
    sizing.observe(canvas);
    // Lettering waits for its fonts, so the first frame isn't written in a fallback hand.
    Promise.all([handFont, plateFont, capsFont].map((f) => document.fonts.load(`40px ${f.style.fontFamily}`))).finally(() => {
      ready = true;
    });

    let raf = 0;
    const started = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!ready) return;
      page.setNight(nightRef.current);
      const t = stillAt ?? ((now - started) / 1000) % hero.loop;
      hero.paint(page, t);
      if (++frames === 3) canvas.dataset.ready = "true";
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      sizing.disconnect();
    };
  }, [shot, frozen]);

  return (
    <div className={`${styles.stage} ${handFont.variable} ${plateFont.variable} ${capsFont.variable}`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label="Mugwump & Co. hero frame: a naturalist's map of a marsh" />
    </div>
  );
}
