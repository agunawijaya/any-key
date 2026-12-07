"use client";

import { useEffect, useRef } from "react";
import { fontsReady } from "../fonts";
import type { ThrowScene } from "./ThrowScene";

/*
 * Mounts a ThrowScene on a canvas: keeps it sized to its box and the device's
 * pixels, follows the appearance live, and runs the frame loop. `frozen`
 * stops the clock (hero stills); `onFrame` lets a page read the scene each
 * frame (the lab's needle readout).
 */

const readDark = () => document.documentElement.dataset.theme === "dark";

type Options = {
  frozen?: boolean;
  /** Neither advance nor paint. */
  asleep?: boolean;
  onFrame?: (scene: ThrowScene) => void;
};

export function useSceneCanvas(scene: ThrowScene | null, options: Options = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene) return;
    const ctx = canvas.getContext("2d")!;
    let ready = false;

    const measure = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      scene.resize(box.width, box.height, dpr);
    };
    measure();
    const sizing = new ResizeObserver(measure);
    sizing.observe(canvas);

    scene.setDark(readDark());
    const theme = new MutationObserver(() => scene.setDark(readDark()));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    fontsReady().finally(() => {
      ready = true;
      canvas.dataset.ready = "true";
    });

    // Off-screen or in a hidden tab the scene sleeps: no clock, no painting.
    let onScreen = true;
    const sight = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
    sight.observe(canvas);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (optionsRef.current.asleep || !onScreen || document.hidden) return;
      if (!optionsRef.current.frozen) scene.advance(dt);
      // Which venue is on screen, for tests and anyone inspecting the page.
      if (canvas.dataset.venue !== scene.venue.id) canvas.dataset.venue = scene.venue.id;
      optionsRef.current.onFrame?.(scene);
      if (ready) scene.paint(ctx);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      sight.disconnect();
      sizing.disconnect();
      theme.disconnect();
    };
  }, [scene]);

  return canvasRef;
}
