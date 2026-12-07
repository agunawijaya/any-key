"use client";

import { useEffect, useRef } from "react";
import { FIELD_FONTS } from "./fonts";
import { artFor } from "./worlds/fieldGuide/art";
import { drawCreature } from "./worlds/fieldGuide/creatures";
import { arc, inkLine } from "./worlds/fieldGuide/ink";
import { paletteFor } from "./worlds/fieldGuide/palette";
import { useDarkAppearance } from "./useWorldCanvas";

/*
 * A creature drawn in the journal's ink and wash, for the creature cards,
 * the results card and the journal itself. `ink` below 1 leaves the sketch
 * unfinished; `washes` 0 leaves it uncoloured. Below the "Coming soon"
 * threshold (no art yet) it draws a pencilled question of a shape.
 */

type Props = { creature: string; width: number; height: number; ink?: number; washes?: number; label: string; className?: string };

export function CreatureSketch({ creature, width, height, ink = 1, washes = 1, label, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dark = useDarkAppearance();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const palette = paletteFor(dark);
    const art = artFor(creature);
    const scale = Math.min(width / 300, height / 210);
    const centre = { x: width / 2, y: height * (art?.peeks ? 0.78 : 0.7) };
    if (!art) {
      // Not described yet: a dotted outline where a creature might be.
      for (let k = 0; k < 18; k += 2) {
        inkLine(ctx, arc(centre.x, centre.y - 40 * scale, 70 * scale, 55 * scale, (k / 18) * Math.PI * 2, ((k + 1) / 18) * Math.PI * 2, 8), { color: palette.inkSoft, width: 2 * scale, wobble: 0.3, seed: 40 + k, taper: true });
      }
      ctx.font = `${Math.round(64 * scale)}px ${FIELD_FONTS.plate}`;
      ctx.fillStyle = palette.inkSoft;
      ctx.textAlign = "center";
      ctx.fillText("?", centre.x, centre.y - 18 * scale);
      return;
    }
    if (art.peeks && ink > 0) {
      inkLine(ctx, arc(centre.x, centre.y + 8 * scale, 95 * scale * Math.min(1, ink * 3), 12 * scale, Math.PI * 0.05, Math.PI * 0.95, 30), { color: palette.inkSoft, width: 1.6 * scale, wobble: 0.6, seed: 940, taper: true });
    }
    drawCreature(ctx, art.drawing, art.colours(palette), palette, { x: centre.x, y: centre.y, scale, ink, washes, peeking: art.peeks });
    canvas.dataset.ready = "1";
  }, [creature, width, height, ink, washes, dark]);

  return <canvas ref={ref} className={className} style={{ width, height }} role="img" aria-label={label} />;
}
