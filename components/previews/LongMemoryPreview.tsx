"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { useDarkAppearance } from "@/components/long-memory/hooks";
import { BoardScene } from "@/components/long-memory/scene/BoardScene";
import { useAttract } from "@/components/long-memory/useAttract";
import { BoardHandle } from "@/components/long-memory/useBoardScene";
import styles from "./LongMemoryPreview.module.css";

const START_DELAY_MS = 250;
/** A hall's entrance and float animations are over by then. */
const SETTLE_MS = 700;
/** The card is small, so the screen's own pixel density (and a bit more where a hall zooms it) costs little. */
const MAX_PIXEL_RATIO = 2.5;
const MAX_MAGNIFY = 1.6;

/** The board's own palette, used by the SVG placeholder. */
const PALETTE = { wood: "#b5652d", dark: "#2c2a4a", grain: "#e9c98f" };

/**
 * A light Hall preview for Same Trick Twice: a carved board that only starts
 * after the card has been visible for a short moment, then renders the coarse
 * "card" board at full sharpness and rests when nothing moves. A code-drawn placeholder keeps the
 * card alive while WebGL initialises, and the context is released on unmount.
 */
export function LongMemoryPreview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const dark = useDarkAppearance();
  const reduced = useReducedMotion();
  const [handle] = useState(() => new BoardHandle());
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const darkRef = useRef(dark);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let canvas: HTMLCanvasElement | null = null;
    let scene: BoardScene | null = null;
    let mounted = true;
    let idleHandle: number | undefined;
    let rafHandle = 0;
    let intersection: IntersectionObserver | null = null;
    let resize: ResizeObserver | null = null;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    function release() {
      if (idleHandle !== undefined) {
        window.cancelIdleCallback?.(idleHandle);
        clearTimeout(idleHandle as unknown as number);
        idleHandle = undefined;
      }
      cancelAnimationFrame(rafHandle);
      if (scene) {
        scene.dispose();
        handle.attach(null);
        scene = null;
      }
      if (canvas) {
        const gl = canvas.getContext("webgl2");
        const ext = gl?.getExtension("WEBGL_lose_context");
        ext?.loseContext();
        if (typeof window !== "undefined") {
          const w = window as typeof window & { __longMemoryPreviewReleases?: number };
          w.__longMemoryPreviewReleases = (w.__longMemoryPreviewReleases ?? 0) + 1;
        }
        canvas.remove();
        canvas = null;
      }
    }

    function start() {
      if (!mounted || !container || canvas) return;
      canvas = document.createElement("canvas");
      canvas.className = styles.canvas;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", "Animated preview: seeds sown one by one round a carved wooden mancala board");
      container.appendChild(canvas);

      try {
        scene = new BoardScene(canvas, { detail: "card" });
      } catch {
        release();
        return;
      }

      (canvas as typeof canvas & { __boardScene?: BoardScene }).__boardScene = scene;
      const s = scene;
      handle.attach(s);
      s.setAppearance(darkRef.current, true);
      s.frameBoardOnly();
      s.setSafeArea({ left: 0.03, right: 0.03, top: 0.06, bottom: 0.06 });
      s.setTempo("relaxed");

      // Sized from the layout box, not the on-screen one: a hall mid-animation would otherwise size the drawing for a
      // shrunken card. But Orbit floats the card forward in 3D, so it shows larger than its layout box: the drawing
      // gets that many more pixels, or the browser would stretch it and blur the board.
      const measure = () => {
        const c = canvas!;
        const shown = c.getBoundingClientRect().width / Math.max(1, c.clientWidth);
        const magnified = Math.min(MAX_MAGNIFY, Math.max(1, shown));
        s.resize(c.clientWidth, c.clientHeight, Math.min(MAX_PIXEL_RATIO, (window.devicePixelRatio || 1) * magnified));
      };
      measure();
      resize = new ResizeObserver(measure);
      resize.observe(canvas);
      // Transforms do not trigger the ResizeObserver: measure again once the hall's entrance animations have settled.
      settleTimer = setTimeout(measure, SETTLE_MS);

      const checkReady = () => {
        if (!mounted || !canvas) return;
        // BoardScene marks the canvas data-ready once the first drawable frame is ready.
        if (canvas.dataset.ready) {
          setReady(true);
        } else {
          rafHandle = requestAnimationFrame(checkReady);
        }
      };
      rafHandle = requestAnimationFrame(checkReady);

      const onVisibility = () => {
        if (document.visibilityState === "hidden" || !visibleRef.current) s.stop();
        else s.start();
      };
      document.addEventListener("visibilitychange", onVisibility);

      if (visibleRef.current) s.start();

      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }

    const visibleRef = { current: false };
    let delayTimer: ReturnType<typeof setTimeout> | null = null;

    intersection = new IntersectionObserver(([entry]) => {
      const isVisible = entry.isIntersecting;
      visibleRef.current = isVisible;
      setVisible(isVisible);
      if (scene) {
        if (isVisible && document.visibilityState === "visible") scene.start();
        else scene.stop();
      } else if (isVisible && !delayTimer) {
        delayTimer = setTimeout(() => {
          delayTimer = null;
          if (typeof window.requestIdleCallback === "function") {
            idleHandle = window.requestIdleCallback(start, { timeout: 300 });
          } else {
            idleHandle = window.setTimeout(start, 1) as unknown as number;
          }
        }, START_DELAY_MS);
      } else if (!isVisible && delayTimer) {
        clearTimeout(delayTimer);
        delayTimer = null;
      }
    });
    intersection.observe(container);

    return () => {
      mounted = false;
      if (delayTimer) clearTimeout(delayTimer);
      clearTimeout(settleTimer);
      intersection?.disconnect();
      resize?.disconnect();
      release();
      setReady(false);
    };
  }, [handle]);

  useEffect(() => {
    darkRef.current = dark;
    handle.scene?.setAppearance(dark);
  }, [dark, handle]);

  useAttract(handle, visible && ready, reduced, 404);

  return (
    <div ref={containerRef} className={styles.preview}>
      <BoardPlaceholder className={`${styles.placeholder} ${ready ? styles.placeholderHidden : ""}`} dark={dark} />
    </div>
  );
}

function BoardPlaceholder({ className, dark }: { className: string; dark: boolean }) {
  const colors = dark
    ? { board: PALETTE.dark, pit: "#4a4870", grain: PALETTE.grain, seed: "#d4b476" }
    : { board: PALETTE.wood, pit: "#8c4a1f", grain: PALETTE.grain, seed: "#5a3215" };
  return (
    <svg className={className} viewBox="0 0 200 88" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="lmp-board" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.board} />
          <stop offset="1" stopColor={colors.pit} />
        </linearGradient>
        <filter id="lmp-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" result="noise" />
          <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
        </filter>
      </defs>
      <rect x="8" y="12" width="184" height="64" rx="10" fill="url(#lmp-board)" filter="url(#lmp-grain)" opacity="0.95" />
      <rect x="12" y="16" width="176" height="56" rx="8" fill="none" stroke={colors.grain} strokeWidth="1.5" opacity="0.35" />
      <ellipse cx="26" cy="44" rx="10" ry="22" fill={colors.pit} opacity="0.6" />
      <ellipse cx="174" cy="44" rx="10" ry="22" fill={colors.pit} opacity="0.6" />
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <circle cx={44 + i * 22} cy="30" r="6.5" fill={colors.pit} opacity="0.55" />
          <circle cx={44 + i * 22} cy="58" r="6.5" fill={colors.pit} opacity="0.55" />
          <circle cx={44 + i * 22 + 2} cy="28" r="2.5" fill={colors.seed} opacity="0.7" />
          <circle cx={44 + i * 22 - 2} cy="60" r="2.5" fill={colors.seed} opacity="0.7" />
        </g>
      ))}
    </svg>
  );
}
