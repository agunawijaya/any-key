"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import type { Teller, Telling } from "../eras/types";
import { appearanceOf, useDarkAppearance } from "../hooks";
import styles from "./FiringScreen.module.css";

/*
 * The era's messenger on the slip: plays the telling once from the moment
 * the slip appears, then holds its last frame. With less motion it shows
 * the last frame at once. Decorative: the slip's words carry the report.
 */
export function TellerPicture({ teller, telling }: { teller: Teller; telling: Telling }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dark = useDarkAppearance();
  const calm = useReducedMotion();

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    const appearance = appearanceOf(dark);
    const duration = teller.duration(telling);
    const start = performance.now();
    let raf = 0;
    const paint = (now: number) => {
      const box = element.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(1, box.width);
      const height = Math.max(1, box.height);
      if (element.width !== Math.round(width * dpr)) element.width = Math.round(width * dpr);
      if (element.height !== Math.round(height * dpr)) element.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const seconds = calm ? duration : (now - start) / 1000;
      teller.draw(ctx, width, height, telling, Math.min(seconds, duration), appearance);
      if (seconds < duration) raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [teller, telling, dark, calm]);

  return <canvas ref={canvas} className={styles.teller} style={{ aspectRatio: String(teller.aspect) }} aria-hidden="true" />;
}
