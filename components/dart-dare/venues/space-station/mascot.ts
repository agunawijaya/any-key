import { vec, type Camera } from "../../scene/camera";
import { hash, inPlane, mixHex, type Ctx } from "../paint";
import type { ModuleMood } from "./cupola";

/*
 * The win in orbit: Pip, the crew's plush (a round coral bear of our own,
 * button eyes and a stitched grin), tumbles across the windows in the
 * winner's scarf, and a cloud of paper scraps that will never fall drifts
 * out from the board.
 */

export type WinMood = ModuleMood & { winAge: number | null; winnerColour: string | null };

const TUMBLE = { start: 0.15, length: 7, from: -3.5, to: 3.5, height: 3.18, z: 3.62 };

export function paintPip(ctx: Ctx, camera: Camera, mood: WinMood) {
  if (mood.winAge === null || !mood.winnerColour) return;
  // With reduced motion Pip simply hangs, upright, in the upper left window.
  const age = mood.reducedMotion ? TUMBLE.start + TUMBLE.length * 0.27 : mood.winAge;
  const t = (age - TUMBLE.start) / TUMBLE.length;
  if (t < 0 || t > 1) return;
  const x = TUMBLE.from + (TUMBLE.to - TUMBLE.from) * t;
  const y = TUMBLE.height + Math.sin(t * 5.2) * 0.22;
  const spin = mood.reducedMotion ? 0.15 : age * 1.8 + 0.4;
  inPlane(ctx, camera, mood.dpr, vec(x, y, TUMBLE.z), () => {
    ctx.rotate(spin);
    ctx.scale(1.5, 1.5);
    paintPlush(ctx, mood.winnerColour!, mood.dark, age);
  });
}

/** Pip in its own units: about a third of a metre tall, centred on its tummy, y down. */
function paintPlush(ctx: Ctx, scarf: string, dark: boolean, age: number) {
  const fur = dark ? "#9a5446" : "#f2876b";
  const furShade = mixHex(fur, "#000000", 0.3);
  const cream = dark ? "#a89684" : "#fbe6cf";
  const blob = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    ctx.fill();
  };
  const furry = (x: number, y: number, r: number) => {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, mixHex(fur, "#ffffff", dark ? 0.05 : 0.25));
    g.addColorStop(0.7, fur);
    g.addColorStop(1, furShade);
    return g;
  };
  // Limbs flail a little as it turns.
  const flail = Math.sin(age * 4) * 0.25;
  blob(-0.1, 0.17, 0.05, 0.065, furShade, 0.4 + flail);
  blob(0.1, 0.17, 0.05, 0.065, furShade, -0.4 - flail);
  blob(-0.15, 0.02, 0.04, 0.07, furShade, 0.9 - flail);
  blob(0.15, 0.02, 0.04, 0.07, furShade, -0.9 + flail);
  ctx.fillStyle = furry(0, 0.06, 0.15);
  ctx.beginPath();
  ctx.ellipse(0, 0.06, 0.13, 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  blob(0, 0.09, 0.085, 0.09, cream);
  // A little star patch, embroidered.
  ctx.fillStyle = dark ? "#b8962a" : "#ffc93d";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 0.03 : 0.013;
    ctx.lineTo(Math.cos(a) * r, 0.1 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  // Ears, head, muzzle.
  for (const side of [-1, 1]) {
    blob(side * 0.11, -0.25, 0.055, 0.055, fur);
    blob(side * 0.11, -0.25, 0.03, 0.03, cream);
  }
  ctx.fillStyle = furry(0, -0.13, 0.15);
  ctx.beginPath();
  ctx.arc(0, -0.13, 0.145, 0, Math.PI * 2);
  ctx.fill();
  if (dark) {
    // On the dark side, the module's blue panel light catches its fuzz.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(110,160,255,0.35)";
    ctx.lineWidth = 0.014;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0.06, 0.13, 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  blob(0, -0.085, 0.065, 0.048, cream);
  blob(0, -0.105, 0.02, 0.014, "#3a2420");
  // Button eyes, sewn on with a cross of thread.
  for (const side of [-1, 1]) {
    blob(side * 0.058, -0.155, 0.022, 0.022, "#1e1a22");
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    ctx.moveTo(side * 0.058 - 0.008, -0.163);
    ctx.lineTo(side * 0.058 + 0.008, -0.147);
    ctx.moveTo(side * 0.058 + 0.008, -0.163);
    ctx.lineTo(side * 0.058 - 0.008, -0.147);
    ctx.stroke();
  }
  ctx.strokeStyle = "#3a2420";
  ctx.lineWidth = 0.006;
  ctx.setLineDash([0.008, 0.006]);
  ctx.beginPath();
  ctx.arc(0, -0.085, 0.035, 0.3, Math.PI - 0.3);
  ctx.stroke();
  // The seam down the front.
  ctx.strokeStyle = furShade;
  ctx.beginPath();
  ctx.moveTo(0, -0.28);
  ctx.lineTo(0, -0.2);
  ctx.stroke();
  ctx.setLineDash([]);
  // The winner's scarf, its end streaming out.
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.ellipse(0, -0.01, 0.12, 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0.06, 0);
  ctx.quadraticCurveTo(0.16, 0.02 + Math.sin(age * 5) * 0.03, 0.24, -0.02 + Math.sin(age * 5 + 1) * 0.04);
  ctx.lineTo(0.23, 0.03 + Math.sin(age * 5 + 1) * 0.04);
  ctx.quadraticCurveTo(0.15, 0.06, 0.05, 0.03);
  ctx.closePath();
  ctx.fill();
}

const SCRAPS = Array.from({ length: 96 }, (_, i) => {
  const a = hash(i * 1.37) * Math.PI * 2;
  const speed = 0.25 + hash(i * 2.11) * 0.5;
  return {
    from: vec(Math.cos(a) * 0.3, 1.98 + Math.sin(a) * 0.3, 4.15),
    v: vec(Math.cos(a) * speed, Math.sin(a) * speed * 0.8, -(0.15 + hash(i * 4.4) * 0.5)),
    spin: (hash(i * 5.3) - 0.5) * 3,
    flip: hash(i * 6.1) * 6,
    colour: i % 7,
    size: 0.04 + hash(i * 7.7) * 0.03,
  };
});

/** Paper scraps that float off the board in every direction and keep going, slowing a little. */
export function paintFloatingScraps(ctx: Ctx, camera: Camera, mood: WinMood) {
  if (mood.winAge === null || !mood.winnerColour || mood.reducedMotion) return;
  const colours = ["#ffc93d", "#ff7a33", "#eef2f6", "#5dc8ff", "#7dff9a", "#ff7aa2", mood.winnerColour];
  const age = mood.winAge;
  const travel = 3 * (1 - Math.exp(-age / 3));
  const fade = Math.min(1, Math.max(0, (10 - age) / 2));
  for (const s of SCRAPS) {
    const p = camera.project(vec(s.from.x + s.v.x * travel, s.from.y + s.v.y * travel, s.from.z + s.v.z * travel));
    if (p.depth <= camera.near) continue;
    const size = s.size * p.scale;
    const flip = Math.cos(age * 2 + s.flip);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(s.spin * age + s.flip);
    ctx.scale(1, Math.max(0.1, Math.abs(flip)));
    ctx.globalAlpha = fade * (mood.dark ? 0.85 : 1);
    ctx.fillStyle = flip < 0 ? mixHex(colours[s.colour], "#ffffff", 0.4) : colours[s.colour];
    ctx.fillRect(-size / 2, -size * 0.35, size, size * 0.7);
    ctx.restore();
  }
}
