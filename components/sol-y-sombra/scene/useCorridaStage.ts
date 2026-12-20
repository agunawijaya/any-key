"use client";

import { useEffect, useRef, useState } from "react";
import type { QualityId, StyleId } from "@/lib/sol-y-sombra/progress";
import type { RingOptions } from "@/lib/sol-y-sombra/rig/ring";
import { bannerFont, headlineFont, printFont } from "../fonts";
import { createStyle } from "../styles/style";
import { CorridaStage } from "./stage";

/*
 * The one stage behind every screen of the game: the ring, made once, drawn
 * in whichever style the player chose, sized with its box, following the
 * appearance, and resting while the page is hidden, the Story tab is open or
 * the game is paused.
 *
 * Changing the style (or the 3D style's quality) mid-afternoon swaps only
 * the painter: the ring, the bull, the crowd and the afternoon carry on. A
 * canvas that has drawn in 2D cannot draw in WebGL, so each style gets a
 * fresh canvas element (`canvasKey`).
 */

/** A stable handle for the screens; the stage itself arrives once the canvas exists. */
export class StageHandle {
  stage: CorridaStage | null = null;
  /** Nothing moves while this is set (the pause menu, the Story tab, a covering screen). */
  frozen = false;

  attach(stage: CorridaStage | null) {
    this.stage = stage;
  }

  freeze(on: boolean) {
    this.frozen = on;
  }
}

const readDark = () => document.documentElement.dataset.theme === "dark";

/** What the ring is doing that can be read off the canvas (the end-to-end tests do): how often the bull has met the boards, and the bulls' door. */
function markRing(canvas: HTMLCanvasElement | null, stage: CorridaStage) {
  if (!canvas) return;
  const knocks = String(stage.ring.knocks);
  if (canvas.dataset.knocks !== knocks) canvas.dataset.knocks = knocks;
  const door = stage.ring.toril >= 1 ? "open" : stage.ring.toril > 0 ? "swinging" : "shut";
  if (canvas.dataset.toril !== door) canvas.dataset.toril = door;
}

export function useCorridaStage(opening: RingOptions, density: number, style: StyleId, quality: QualityId) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => new StageHandle());
  const [ready, setReady] = useState(false);
  // The stage is made once, with whatever the ring and the stands were when the game opened.
  const [first] = useState(() => ({ opening, density }));
  const canvasKey = style === "stylized-3d" ? `3d/${quality}` : "poster";
  const view = useRef({ width: 0, height: 0, painting: false });

  // The stage and its clock, for the life of the game.
  useEffect(() => {
    const stage = new CorridaStage(null, first.opening, first.density);
    handle.attach(stage);
    let dark = readDark();
    const theme = new MutationObserver(() => (dark = readDark()));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    let raf = 0;
    let last = performance.now();
    let painted = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!view.current.painting || view.current.width === 0) return;
      if (!handle.frozen && !document.hidden) stage.advance(dt);
      // Frozen, the picture only needs repainting now and then (a theme switch, a resize).
      if (handle.frozen && now - painted < 250) return;
      painted = now;
      stage.paint(dark);
      markRing(canvasRef.current, stage);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      theme.disconnect();
      stage.release();
      stage.setStyle(null)?.dispose?.();
      handle.attach(null);
    };
  }, [first, handle]);

  // The painter, for the canvas element of the chosen style.
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = handle.stage;
    if (!canvas || !stage) return;
    const shown = view.current;
    let cancelled = false;
    const measure = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      shown.width = box.width;
      shown.height = box.height;
      stage.resize(box.width, box.height, dpr);
      // The poster's unit, for the HUD to sit inside the poster's window as the painter lays it out.
      canvas.parentElement?.style.setProperty("--u", `${Math.min(box.width / 1920, box.height / 1080)}px`);
    };
    const sizing = new ResizeObserver(measure);
    // The lettering waits for its fonts, so the first frame isn't printed in a fallback face.
    const fonts = Promise.all([headlineFont, bannerFont, printFont].map((f) => document.fonts.load(`40px ${f.style.fontFamily}`))).catch(() => undefined);
    void Promise.all([createStyle(style, canvas, quality), fonts]).then(([painter]) => {
      if (cancelled) {
        painter?.dispose?.();
        return;
      }
      stage.setStyle(painter)?.dispose?.();
      measure();
      sizing.observe(canvas);
      shown.painting = painter !== null;
      canvas.dataset.ready = "true";
      canvas.dataset.style = painter?.id ?? "none";
      setReady(true);
    });
    return () => {
      cancelled = true;
      sizing.disconnect();
      shown.painting = false;
    };
    // The key names the style and quality; the canvas element is new whenever it changes.
  }, [canvasKey, handle, style, quality]);

  return { canvasRef, handle, ready, canvasKey };
}
