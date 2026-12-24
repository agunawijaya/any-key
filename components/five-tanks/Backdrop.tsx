"use client";

import { useEffect, useRef } from "react";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { startDemoLoop } from "./play/demoLoop";
import styles from "./FiveTanks.module.css";

/** The live battlefield behind the game menu: two computer commanders at it. */
export function Backdrop({ miniature }: { miniature: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<ReturnType<typeof startDemoLoop> | null>(null);
  const dark = useDarkAppearance();
  const darkRef = useRef(dark);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const loop = startDemoLoop(canvas, { seed: "menu", fps: 30, maxRatio: 1.5, theme: darkRef.current ? "dark" : "light", miniature });
    loopRef.current = loop;
    return () => {
      loop.stop();
      loopRef.current = null;
    };
  }, [miniature]);

  useEffect(() => {
    darkRef.current = dark;
    loopRef.current?.setTheme(dark ? "dark" : "light");
  }, [dark]);

  return <canvas ref={canvasRef} className={styles.backdrop} aria-hidden="true" />;
}
