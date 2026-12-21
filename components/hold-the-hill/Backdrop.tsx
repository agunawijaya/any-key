"use client";

import { useEffect, useRef } from "react";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { startDuelLoop } from "./play/duelLoop";
import styles from "./HoldTheHill.module.css";

/** The live hill behind the game menu: two computer commanders at it, the whole field in view. */
export function Backdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<ReturnType<typeof startDuelLoop> | null>(null);
  const dark = useDarkAppearance();
  const darkRef = useRef(dark);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const loop = startDuelLoop(canvas, { seed: "menu", fps: 30, maxRatio: 2, theme: darkRef.current ? "dark" : "light" });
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

  return <canvas ref={canvasRef} className={styles.backdrop} aria-hidden="true" />;
}
