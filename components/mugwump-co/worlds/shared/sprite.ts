import type { Drawing } from "../fieldGuide/creatures";
import type { Pt } from "../fieldGuide/ink";

/*
 * Creatures as small cached pictures. The newer worlds paint the Field
 * Guide's drawings (the same shapes, so a mugwump is the same mugwump in
 * every world) in their own manner, once per size, and then only copy the
 * picture each frame. A sprite remembers where the drawing's origin (where
 * the creature meets the water or the ground) falls inside it.
 */

export type Sprite = { canvas: HTMLCanvasElement; origin: Pt; scale: number; dpr: number };

/** The drawing's extent in its own units, with a margin for strokes and glow. */
export function boundsOf(drawing: Drawing, pad: number) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const take = (p: Pt) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  };
  drawing.patches.forEach((patch) => patch.shape.forEach(take));
  drawing.strokes.forEach((stroke) => stroke.points.forEach(take));
  return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
}

/** Paints a drawing into a fresh sprite: `paint` draws in the drawing's own units. */
export function makeSprite(drawing: Drawing, scale: number, dpr: number, pad: number, paint: (ctx: CanvasRenderingContext2D) => void): Sprite {
  const box = boundsOf(drawing, pad);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(box.w * scale * dpr));
  canvas.height = Math.max(1, Math.ceil(box.h * scale * dpr));
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, -box.x * scale * dpr, -box.y * scale * dpr);
  paint(ctx);
  return { canvas, origin: { x: -box.x * scale, y: -box.y * scale }, scale, dpr };
}

/** Draws a sprite with its origin on `at` (CSS pixels), mirrored if asked. */
export function placeSprite(ctx: CanvasRenderingContext2D, sprite: Sprite, at: Pt, flip = false, alpha = 1) {
  const w = sprite.canvas.width / sprite.dpr;
  const h = sprite.canvas.height / sprite.dpr;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (flip) {
    ctx.translate(at.x, at.y);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite.canvas, -sprite.origin.x, -sprite.origin.y, w, h);
  } else {
    ctx.drawImage(sprite.canvas, at.x - sprite.origin.x, at.y - sprite.origin.y, w, h);
  }
  ctx.restore();
}

/** A small keyed cache that forgets the oldest pictures. */
export class SpriteCache {
  private store = new Map<string, Sprite>();
  constructor(private readonly limit = 48) {}

  get(key: string, make: () => Sprite): Sprite {
    const found = this.store.get(key);
    if (found) return found;
    const sprite = make();
    this.store.set(key, sprite);
    if (this.store.size > this.limit) this.store.delete(this.store.keys().next().value as string);
    return sprite;
  }

  clear() {
    this.store.clear();
  }
}

/** Rounds a scale so nearly equal sizes share a sprite. */
export const quantise = (scale: number) => Math.max(0.05, Math.round(scale * 40) / 40);
