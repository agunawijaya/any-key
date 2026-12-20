"use client";

import { useEffect, useRef } from "react";
import { bookFont, shoutFont } from "../fonts";
import { useDarkAppearance } from "../hooks";
import { styleEntry } from "../styles";
import type { StyleId } from "../styles/style";
import { ARENA_SHOTS } from "./arenaShots";
import { HERO_SHOTS } from "./heroShots";
import { STYLE_SHOTS } from "./styleShots";
import styles from "./LifelineHero.module.css";

/*
 * A stage for the hero frames: one shot, painted live by the real Storybook
 * style. `?shot=walk|stumble|haul|arena-target|arena-near` picks it, `?t=` freezes it at a
 * moment, and `?night=1` or `?night=0` overrides the collection's appearance.
 */

export function LifelineHero({ shot, frozen, night, style: styleId = "storybook" }: { shot: string; frozen: number | null; night: boolean | null; style?: StyleId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dark = useDarkAppearance();
  const nightRef = useRef(night ?? dark);
  useEffect(() => {
    nightRef.current = night ?? dark;
  }, [night, dark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const style = styleEntry(styleId).create(ctx, { shout: shoutFont.style.fontFamily, book: bookFont.style.fontFamily });
    const hero = HERO_SHOTS[shot] ?? ARENA_SHOTS[shot] ?? STYLE_SHOTS[shot] ?? HERO_SHOTS.walk;
    let ready = false;
    let boardSet = false;
    let preluded = false;

    const fit = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      style.resize(box.width, box.height, dpr);
    };
    fit();
    const sizing = new ResizeObserver(fit);
    sizing.observe(canvas);

    Promise.all([shoutFont, bookFont].map((f) => document.fonts.load(`40px ${f.style.fontFamily}`))).finally(() => {
      ready = true;
    });

    let raf = 0;
    let frames = 0;
    const started = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!ready) return;
      style.setNight(nightRef.current);
      const time = frozen ?? (now - started) / 1000;
      if (hero.release) style.renderRelease(hero.release(time));
      else {
        const frame = hero.frame(time);
        if (!boardSet) {
          style.setBoard(frame.board);
          boardSet = true;
        }
        if (!preluded) {
          for (const before of hero.prelude?.() ?? []) style.render(before);
          preluded = true;
        }
        style.render(frame);
      }
      // A few frames in, the backdrop is painted and the picture is ready to be captured.
      if (++frames === 6) canvas.dataset.ready = "true";
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      sizing.disconnect();
      style.dispose();
    };
  }, [shot, frozen, styleId]);

  return (
    <div className={`${styles.stage} ${bookFont.variable} ${shoutFont.variable}`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label="Lifeline: a friend on the rim of the pit with a rope, and a rabbit inside" />
    </div>
  );
}
