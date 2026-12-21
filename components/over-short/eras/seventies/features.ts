import { css, jitter, mix, shade, type Rgb } from "../../scene/color";
import type { Ctx } from "../../scene/paint";
import type { Palette } from "./palette";

/*
 * What stands on the 1970s plain, side-on at any size: flat-topped mesas,
 * a line of power pylons, a farmstead with its silo and windpump, a water
 * tower, scrub, telephone poles along a road, a sandbag berm and a wire
 * fence. `h` is a feature's height in pixels; (x, y) is where it meets the
 * ground. Light comes from the upper right, the afternoon sun.
 */

/** A flat-topped mesa: steep banded sides and a long talus slope at its foot. */
export function mesa(ctx: Ctx, x: number, y: number, w: number, h: number, pal: Palette, r: () => number, color: Rgb = pal.far) {
  const top = y - h;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y + 1);
  ctx.quadraticCurveTo(x - w * 0.42, y - h * 0.18, x - w * 0.34, top + h * 0.1);
  ctx.lineTo(x - w * 0.3, top);
  ctx.lineTo(x + w * 0.3 + r() * w * 0.05, top + h * 0.02);
  ctx.lineTo(x + w * 0.36, top + h * 0.14);
  ctx.quadraticCurveTo(x + w * 0.44, y - h * 0.2, x + w * 0.66, y + 1);
  ctx.closePath();
  ctx.fill();
  // The cap rock catching the sun, banding down the sunny face.
  ctx.fillStyle = css(mix(color, pal.rim, 0.25));
  ctx.fillRect(x - w * 0.3, top, w * 0.62, h * 0.06);
  ctx.fillStyle = css(shade(color, 0.86), 0.8);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, top + h * 0.1);
  ctx.lineTo(x - w * 0.12, top + h * 0.1);
  ctx.lineTo(x - w * 0.2, y);
  ctx.lineTo(x - w * 0.6, y);
  ctx.closePath();
  ctx.fill();
  for (let k = 1; k < 4; k++) {
    ctx.strokeStyle = css(shade(color, 0.9), 0.5);
    ctx.lineWidth = Math.max(0.6, h * 0.02);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.32, top + h * (0.1 + k * 0.12));
    ctx.lineTo(x + w * 0.36, top + h * (0.12 + k * 0.12));
    ctx.stroke();
  }
}

/** A steel lattice pylon, waisted, with its cross-arms; the wires are drawn by the caller between pylons. */
export function pylon(ctx: Ctx, x: number, y: number, h: number, color: Rgb) {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = Math.max(0.6, h * 0.025);
  ctx.beginPath();
  ctx.moveTo(x - h * 0.16, y + 1);
  ctx.lineTo(x - h * 0.05, y - h * 0.62);
  ctx.lineTo(x - h * 0.03, y - h);
  ctx.moveTo(x + h * 0.16, y + 1);
  ctx.lineTo(x + h * 0.05, y - h * 0.62);
  ctx.lineTo(x + h * 0.03, y - h);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.5, h * 0.015);
  for (let k = 0; k < 5; k++) {
    const y0 = y - (k / 5) * h * 0.62;
    const y1 = y - ((k + 1) / 5) * h * 0.62;
    const w0 = h * (0.16 - k * 0.022);
    const w1 = h * (0.16 - (k + 1) * 0.022);
    ctx.beginPath();
    ctx.moveTo(x - w0, y0);
    ctx.lineTo(x + w1, y1);
    ctx.moveTo(x + w0, y0);
    ctx.lineTo(x - w1, y1);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(0.6, h * 0.022);
  for (const [at, half] of [
    [0.68, 0.28],
    [0.86, 0.2],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x - h * half, y - h * at);
    ctx.lineTo(x + h * half, y - h * at);
    ctx.stroke();
  }
}

/** A farmstead: a white frame house, a red barn, a silo and a windpump turning above them. */
export function farmstead(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number, night: boolean) {
  const white: Rgb = night ? pal.concrete : [236, 230, 214];
  const red: Rgb = night ? shade(pal.concrete, 0.7) : [150, 64, 46];
  // Barn.
  ctx.fillStyle = css(red);
  ctx.beginPath();
  ctx.moveTo(x - h * 1.1, y + 1);
  ctx.lineTo(x - h * 1.1, y - h * 0.5);
  ctx.lineTo(x - h * 0.85, y - h * 0.78);
  ctx.lineTo(x - h * 0.45, y - h * 0.78);
  ctx.lineTo(x - h * 0.2, y - h * 0.5);
  ctx.lineTo(x - h * 0.2, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(red, 0.7));
  ctx.fillRect(x - h * 0.78, y - h * 0.36, h * 0.24, h * 0.36);
  // Silo.
  ctx.fillStyle = css(mix(white, pal.metal, 0.4));
  ctx.fillRect(x - h * 0.17, y - h * 1.05, h * 0.2, h * 1.05 + 1);
  ctx.beginPath();
  ctx.ellipse(x - h * 0.07, y - h * 1.05, h * 0.1, h * 0.07, 0, Math.PI, 0);
  ctx.fill();
  // House.
  ctx.fillStyle = css(white);
  ctx.fillRect(x + h * 0.1, y - h * 0.4, h * 0.6, h * 0.4 + 1);
  ctx.fillStyle = css(shade(pal.metal, 0.7));
  ctx.beginPath();
  ctx.moveTo(x + h * 0.05, y - h * 0.4);
  ctx.lineTo(x + h * 0.4, y - h * 0.62);
  ctx.lineTo(x + h * 0.75, y - h * 0.4);
  ctx.fill();
  if (h > 10) {
    ctx.fillStyle = css(night ? [255, 210, 130] : shade(white, 0.45));
    ctx.fillRect(x + h * 0.2, y - h * 0.3, h * 0.08, h * 0.1);
    ctx.fillRect(x + h * 0.5, y - h * 0.3, h * 0.08, h * 0.1);
  }
  // The windpump: a lattice tower and its many-bladed wheel.
  const wx = x + h * 1.05;
  ctx.strokeStyle = css(shade(pal.metal, 0.7));
  ctx.lineWidth = Math.max(0.5, h * 0.02);
  ctx.beginPath();
  ctx.moveTo(wx - h * 0.1, y + 1);
  ctx.lineTo(wx, y - h * 1.1);
  ctx.lineTo(wx + h * 0.1, y + 1);
  ctx.stroke();
  ctx.beginPath();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + r();
    ctx.moveTo(wx, y - h * 1.12);
    ctx.lineTo(wx + Math.cos(a) * h * 0.16, y - h * 1.12 + Math.sin(a) * h * 0.16);
  }
  ctx.stroke();
}

/** A water tower: a tank on four splayed legs. */
export function waterTower(ctx: Ctx, x: number, y: number, h: number, color: Rgb) {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = Math.max(0.6, h * 0.03);
  ctx.beginPath();
  ctx.moveTo(x - h * 0.22, y + 1);
  ctx.lineTo(x - h * 0.12, y - h * 0.6);
  ctx.moveTo(x + h * 0.22, y + 1);
  ctx.lineTo(x + h * 0.12, y - h * 0.6);
  ctx.moveTo(x - h * 0.2, y - h * 0.2);
  ctx.lineTo(x + h * 0.2, y - h * 0.2);
  ctx.stroke();
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.78, h * 0.22, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - h * 0.02, y - h * 1.02, h * 0.04, h * 0.06);
}

/** A clump of scrub: sage or mesquite, low and spiky, darker underneath. */
export function scrub(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number, color: Rgb = pal.scrub) {
  const w = h * (1.2 + r() * 1.2);
  ctx.fillStyle = css(shade(color, 0.75));
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.3, w * 0.5, h * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let k = 0; k < 6; k++) {
    ctx.fillStyle = css(jitter(color, 0.08, r));
    ctx.beginPath();
    ctx.ellipse(x + (r() - 0.5) * w * 0.8, y - h * (0.4 + r() * 0.4), w * (0.15 + r() * 0.15), h * (0.2 + r() * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(mix(color, pal.rim, 0.25), 0.6);
  ctx.beginPath();
  ctx.ellipse(x + w * 0.1, y - h * 0.7, w * 0.2, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A run of sandbags: a low wall, each bag a rounded lozenge lit on its top. */
export function sandbagRun(ctx: Ctx, x0: number, x1: number, ground: (x: number) => number, bag: number, courses: number, pal: Palette, r: () => number) {
  for (let c = 0; c < courses; c++) {
    const offset = c % 2 ? bag * 0.5 : 0;
    for (let x = x0 - offset; x < x1; x += bag * 0.95) {
      const y = ground(x) - c * bag * 0.42;
      const color = jitter(mix(pal.dust, pal.olive, 0.25), 0.07, r);
      ctx.fillStyle = css(shade(color, 0.8));
      ctx.beginPath();
      ctx.ellipse(x + bag / 2, y - bag * 0.2, bag * 0.5, bag * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(color);
      ctx.beginPath();
      ctx.ellipse(x + bag / 2, y - bag * 0.27, bag * 0.46, bag * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(pal.rim, 0.2);
      ctx.fillRect(x + bag * 0.2, y - bag * 0.4, bag * 0.6, bag * 0.05);
    }
  }
}

/** Steel fence posts at the given x positions with three strands of wire, sagging between posts. */
export function wireFence(ctx: Ctx, posts: number[], ground: (x: number) => number, h: number, color: Rgb) {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = Math.max(1, h * 0.07);
  for (const x of posts) {
    ctx.beginPath();
    ctx.moveTo(x, ground(x) + 2);
    ctx.lineTo(x, ground(x) - h);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(0.5, h * 0.02);
  for (const level of [0.35, 0.65, 0.95]) {
    ctx.beginPath();
    for (let k = 0; k + 1 < posts.length; k++) {
      const x = posts[k];
      const next = posts[k + 1];
      const mid = (x + next) / 2;
      ctx.moveTo(x, ground(x) - h * level);
      ctx.quadraticCurveTo(mid, ground(mid) - h * level + h * 0.06, next, ground(next) - h * level);
    }
    ctx.stroke();
  }
}

/** A telephone pole with its cross-arm. */
export function telephonePole(ctx: Ctx, x: number, y: number, h: number, color: Rgb) {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = Math.max(0.7, h * 0.04);
  ctx.beginPath();
  ctx.moveTo(x, y + 1);
  ctx.lineTo(x, y - h);
  ctx.moveTo(x - h * 0.14, y - h * 0.9);
  ctx.lineTo(x + h * 0.14, y - h * 0.9);
  ctx.stroke();
}
