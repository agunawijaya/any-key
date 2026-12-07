"use client";

import { useEffect, useState } from "react";

/**
 * The scene clock: performance.now(), re-read every animation frame while
 * `running` says something is moving, and left still otherwise so an idle
 * board costs nothing.
 */
export function useClock(running: (now: number) => boolean, kick: unknown): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (running(t)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // `kick` restarts the loop when something new starts moving.
  }, [running, kick]);
  return now;
}
