"use client";

import { useEffect, useRef } from "react";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { startDemoLoop } from "@/components/five-tanks/play/demoLoop";
import styles from "./FiveTanksPreview.module.css";

/** Two computer commanders fighting on the model battlefield, silently, at the card's size. Rests when out of view. */
export function FiveTanksPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<ReturnType<typeof startDemoLoop> | null>(null);
  const dark = useDarkAppearance();
  const darkRef = useRef(dark);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // A modest frame rate and pixel ratio, and no blur: the card sits among many others.
    const loop = startDemoLoop(canvas, { seed: "preview", fps: 20, maxRatio: 1.5, theme: darkRef.current ? "dark" : "light", miniature: false, fill: true });
    loopRef.current = loop;
    return () => {
      loop.stop();
      loopRef.current = null;
    };
  }, []);

  useEffect(() => {
    darkRef.current = dark;
    loopRef.current?.setTheme(dark ? "dark" : "light");
  }, [dark]);

  return (
    <div className={styles.preview}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label={dark ? "Animated preview: two tanks duel on a model battlefield at night, headlamps cutting through the dark" : "Animated preview: two tanks duel on a sunny model battlefield of brick walls and bushes"}
      />
    </div>
  );
}
