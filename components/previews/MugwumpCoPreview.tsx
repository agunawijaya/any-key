"use client";

import { useEffect } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { createDemo } from "@/components/mugwump-co/demo";
import { useWorldCanvas } from "@/components/mugwump-co/useWorldCanvas";
import styles from "./MugwumpCoPreview.module.css";

/** The marsh hunting by itself, silently: pebbles splash, ink rings spread and stop, fireflies gather, mugwumps peek out. */
export function MugwumpCoPreview() {
  const reduced = useReducedMotion();
  const { canvasRef, setPainter, dark } = useWorldCanvas("field-guide", true);

  useEffect(() => {
    setPainter(createDemo("hall", reduced, "map"));
    return () => setPainter(null);
  }, [reduced, setPainter]);

  return (
    <div className={styles.preview}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label={dark ? "Animated preview: glowing ink rings spread across a marsh at night and fireflies gather where they cross" : "Animated preview: a pebble splashes into a sketchbook marsh and coloured ink rings spread across the page"}
      />
    </div>
  );
}
