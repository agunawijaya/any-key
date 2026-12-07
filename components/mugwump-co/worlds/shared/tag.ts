import { rgba, type Pt } from "../fieldGuide/ink";

/*
 * A word or a number on a small rounded tag, for the newer worlds' maps:
 * pale with deep lettering by day, dark with lettering in the tag's own
 * colour by night, so it reads on any ground (AA against its own fill).
 */

export type TagStyle = { night: boolean; u: number; font: string };

/** The tag's box for `text` centred on `at`. */
export function tagBox(ctx: CanvasRenderingContext2D, style: TagStyle, text: string, at: Pt, size: number) {
  const px = size * style.u;
  ctx.save();
  ctx.font = `700 ${Math.round(px)}px ${style.font}`;
  const w = ctx.measureText(text).width + px * 0.9;
  ctx.restore();
  const h = px * 1.35;
  return { x: at.x - w / 2, y: at.y - h / 2, w, h };
}

export function drawTag(ctx: CanvasRenderingContext2D, style: TagStyle, text: string, at: Pt, colour: string, size = 19, alpha = 1) {
  const { night, u } = style;
  const px = size * u;
  const box = tagBox(ctx, style, text, at, size);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `700 ${Math.round(px)}px ${style.font}`;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, box.h / 2);
  ctx.fillStyle = night ? rgba("#06101e", 0.88) : rgba("#fffaf0", 0.94);
  ctx.fill();
  if (night) {
    ctx.strokeStyle = rgba(colour, 0.25);
    ctx.lineWidth = 6 * u;
    ctx.stroke();
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  ctx.fillStyle = readable(night ? lighten(colour) : deepen(colour), night ? "#06101e" : "#fffaf0");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, at.x, at.y + px * 0.05);
  ctx.restore();
}

/** A colour deep enough to read on the pale tag. */
export function deepen(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const f = 0.55;
  return `rgb(${Math.round(((n >> 16) & 255) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`;
}

/** A colour light enough to read on the dark tag. */
export function lighten(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const up = (c: number) => Math.round(c + (255 - c) * 0.35);
  return `rgb(${up((n >> 16) & 255)},${up((n >> 8) & 255)},${up(n & 255)})`;
}

const channels = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** WCAG relative luminance of a colour. */
function luminance(rgb: number[]): number {
  const c = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/**
 * The colour itself if it reads on `ground` at AA (4.5:1), otherwise the
 * same hue taken darker (on light ground) or lighter (on dark ground) until
 * it does. Lettering in a creature's colour stays that creature's colour.
 */
export function readable(hex: string, ground: string): string {
  if (!hex.startsWith("#")) return hex;
  const g = luminance(channels(ground));
  const dark = g > 0.4;
  const rgb = channels(hex);
  for (let step = 0; step <= 20; step++) {
    const t = step / 20;
    const c = rgb.map((v) => (dark ? v * (1 - t) : v + (255 - v) * t));
    const l = luminance(c);
    const ratio = (Math.max(l, g) + 0.05) / (Math.min(l, g) + 0.05);
    if (ratio >= 4.6) return `rgb(${c.map((v) => Math.round(v)).join(",")})`;
  }
  return dark ? "#000000" : "#ffffff";
}
