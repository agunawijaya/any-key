"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { worldById } from "./worlds";
import type { SquareOnScreen } from "./useMapInput";
import type { Scene, WorldId, WorldView } from "./worlds/world";

/*
 * One canvas, one world view, one animation loop. Whoever owns the screen
 * sets a painter: a function from the seconds since the last frame to the
 * scene to draw (or null to leave the canvas as it is). The loop sleeps
 * while the page is hidden or the canvas is off screen, and the view is
 * rebuilt when the world, the size of the canvas, the grid, the appearance
 * or the fonts change.
 */

export type Painter = (dt: number) => Scene | null;

function subscribeTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const readDark = () => document.documentElement.dataset.theme === "dark";

/** True while the collection wears its dark appearance, live as the player switches it. */
export function useDarkAppearance() {
  return useSyncExternalStore(subscribeTheme, readDark, () => false);
}

export function useWorldCanvas(worldId: WorldId, running: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<WorldView | null>(null);
  const painterRef = useRef<Painter | null>(null);
  const shape = useRef({ width: 0, height: 0, dpr: 1, size: 0, coordinates: true, framing: "page" as "page" | "map", stale: true });
  const dark = useDarkAppearance();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const create = worldById(worldId).create;
    if (!canvas || !ctx || !create) return;
    viewRef.current = create(ctx);
    shape.current.stale = true;
    const measure = () => {
      const box = canvas.getBoundingClientRect();
      shape.current = { ...shape.current, width: Math.max(1, Math.round(box.width)), height: Math.max(1, Math.round(box.height)), dpr: Math.min(2, window.devicePixelRatio || 1), stale: true };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    // Fonts can arrive after the first frames; the page's cached layers are redrawn with them.
    void document.fonts?.ready.then(() => (shape.current.stale = true));
    return () => {
      observer.disconnect();
      viewRef.current = null;
    };
  }, [worldId]);

  useEffect(() => {
    viewRef.current?.setNight(dark);
  }, [dark]);

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    let frame = 0;
    let last = performance.now();
    let visible = true;
    const watcher = canvas ? new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)) : null;
    if (canvas) watcher?.observe(canvas);
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const view = viewRef.current;
      const painter = painterRef.current;
      if (!view || !painter || !visible || document.hidden) return;
      const scene = painter(dt);
      if (!scene) return;
      const s = shape.current;
      const framing = scene.framing ?? "page";
      if (s.stale || s.size !== scene.size || s.coordinates !== scene.coordinates || s.framing !== framing) {
        view.setNight(readDark());
        view.resize(s.width, s.height, s.dpr, scene.size, scene.coordinates, framing);
        shape.current = { ...s, size: scene.size, coordinates: scene.coordinates, framing, stale: false };
      }
      view.paint(scene);
      if (canvas && !canvas.dataset.ready) canvas.dataset.ready = "1";
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      watcher?.disconnect();
    };
  }, [running]);

  const setPainter = useCallback((painter: Painter | null) => {
    painterRef.current = painter;
  }, []);

  /** The cell under a pointer event, in the current view. */
  const cellAt = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return null;
    const box = canvas.getBoundingClientRect();
    return view.cellAt(clientX - box.left, clientY - box.top);
  }, []);

  /** A square's centre on the screen and its side, in the current view, and how far from it a point lies on the ground. */
  const centreOf = useCallback((cell: { x: number; y: number }): SquareOnScreen | null => {
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return null;
    const box = canvas.getBoundingClientRect();
    const c = view.centreOf(cell);
    const centre = { x: c.x + box.left, y: c.y + box.top };
    // A world seen at a slant measures along its ground; a flat one in its squares on the screen.
    const reachTo = (clientX: number, clientY: number) => view.reachFrom?.(cell, clientX - box.left, clientY - box.top) ?? Math.hypot(clientX - centre.x, clientY - centre.y) / c.side;
    return { ...centre, side: c.side, reachTo };
  }, []);

  const timing = useCallback(() => viewRef.current, []);

  return { canvasRef, setPainter, cellAt, centreOf, view: timing, dark };
}
