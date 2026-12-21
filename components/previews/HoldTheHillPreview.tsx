"use client";

import { useEffect, useRef } from "react";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { startDuelLoop } from "@/components/hold-the-hill/play/duelLoop";
import styles from "./HoldTheHillPreview.module.css";

/** Two field guns duelling across the hill, silently, at the card's size: golden hour, or the night battle. Rests when out of view. */
export function HoldTheHillPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<ReturnType<typeof startDuelLoop> | null>(null);
  const dark = useDarkAppearance();
  const darkRef = useRef(dark);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // A modest frame rate and pixel ratio: the card sits among many others.
    const loop = startDuelLoop(canvas, { seed: "preview", fps: 20, maxRatio: 1.5, theme: darkRef.current ? "dark" : "light" });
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
        aria-label={dark ? "Animated preview: two field guns duel across a hill by moonlight, its craters burning" : "Animated preview: two field guns duel across a hill at golden hour, each camp watching the shells go over"}
      />
    </div>
  );
}
