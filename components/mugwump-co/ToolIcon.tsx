"use client";

import { useEffect, useRef } from "react";
import { useDarkAppearance } from "./useWorldCanvas";
import { paletteFor } from "./worlds/fieldGuide/palette";
import { drawToolIcon } from "./worlds/fieldGuide/tools";

/* A tool drawn small in the Field Guide's ink, for the knapsack's buttons. */

export function ToolIcon({ tool, size = 28 }: { tool: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dark = useDarkAppearance();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawToolIcon(ctx, tool, { x: size / 2, y: size / 2 }, size * 0.86, paletteFor(dark), size / 48, 0);
  }, [tool, size, dark]);

  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden="true" />;
}
