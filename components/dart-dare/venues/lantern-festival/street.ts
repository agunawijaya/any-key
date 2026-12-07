import { createRng } from "@/lib/kit/rng";
import { add, vec, type Camera, type Vec3 } from "../../scene/camera";
import { mixColour, strandFootprints } from "./lanterns";
import type { FestivalPalette } from "./palette";

/*
 * The fairground behind and around our booth: the trodden ground, the other
 * stalls, and the crowd drifting between them as soft silhouettes.
 */

type Stall = { x: number; z: number; w: number; h: number; colour: number; stripe: number };
type Person = { at: Vec3; height: number; width: number; colour: number; phase: number; kind: "plain" | "hat" | "child" | "shoulders" | "balloon" | "bun"; cheers: boolean };

const STALLS: Stall[] = (() => {
  const rng = createRng("festival/stalls");
  const stalls: Stall[] = [];
  for (const side of [-1, 1]) {
    let z = 6.5;
    while (z < 46) {
      const w = 3 + rng.float() * 2.2;
      stalls.push({ x: side * (3.6 + rng.float() * 2.5 + (z - 6) * 0.08), z, w, h: 2.4 + rng.float() * 0.8, colour: rng.int(0, 4), stripe: rng.int(0, 5) });
      z += 4 + rng.float() * 4;
    }
  }
  return stalls.sort((a, b) => b.z - a.z);
})();

const CROWD: Person[] = (() => {
  const rng = createRng("festival/crowd");
  const kinds: Person["kind"][] = ["plain", "plain", "hat", "child", "shoulders", "balloon", "bun", "plain"];
  const people: Person[] = [];
  for (let i = 0; i < 70; i++) {
    const side = rng.float() < 0.5 ? -1 : 1;
    const z = 5 + rng.float() ** 1.3 * 28;
    const x = side * (2.25 + rng.float() * (2 + z * 0.35));
    const kind = rng.pick(kinds);
    const height = kind === "child" ? 1.05 + rng.float() * 0.2 : 1.55 + rng.float() * 0.3;
    people.push({ at: vec(x, 0, z), height, width: height * (0.25 + rng.float() * 0.05), colour: rng.int(0, 4), phase: rng.float() * 6, kind, cheers: rng.float() < 0.45 });
  }
  return people.sort((a, b) => b.at.z - a.at.z);
})();

export function paintGround(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, dark: boolean) {
  const { width, height } = camera;
  const horizon = camera.project(add(camera.eye, vec(0, 0, 1000))).y;
  const far = camera.project(vec(0, 0, 140)).y;
  const g = ctx.createLinearGradient(0, far, 0, height);
  g.addColorStop(0, pal.groundFar);
  g.addColorStop(1, pal.ground);
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.min(far, horizon), width, height);

  // Paving joints running away from us, for the sense of a wide square.
  ctx.strokeStyle = dark ? "rgba(255,190,130,0.06)" : "rgba(120,80,40,0.12)";
  ctx.lineWidth = 1;
  for (let x = -30; x <= 30; x += 1.5) {
    const a = camera.project(vec(x, 0, 1.2));
    const b = camera.project(vec(x, 0, 80));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let z = 2; z < 60; z *= 1.18) {
    const a = camera.project(vec(-40, 0, z));
    const b = camera.project(vec(40, 0, z));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  if (dark) {
    // Warm light pooling under each strand of lanterns.
    ctx.globalCompositeOperation = "lighter";
    for (const f of strandFootprints()) {
      const c = camera.project(vec(0, 0, f.z));
      if (c.depth <= 0) continue;
      const rx = ((f.x1 - f.x0) / 2) * c.scale;
      const ry = Math.max(2, 1.6 * c.scale * 0.35);
      const pool = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, rx);
      pool.addColorStop(0, "rgba(255,140,60,0.16)");
      pool.addColorStop(1, "rgba(255,140,60,0)");
      ctx.fillStyle = pool;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, ry / rx);
      ctx.translate(-c.x, -c.y);
      ctx.fillRect(c.x - rx, c.y - rx, rx * 2, rx * 2);
      ctx.restore();
    }
    ctx.globalCompositeOperation = "source-over";
  }
}

export function paintStalls(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, dark: boolean, time: number) {
  for (const s of STALLS) paintStall(ctx, camera, s, pal, dark, time);
}

function paintStall(ctx: CanvasRenderingContext2D, camera: Camera, s: Stall, pal: FestivalPalette, dark: boolean, time: number) {
  const bl = camera.project(vec(s.x - s.w / 2, 0, s.z));
  const tr = camera.project(vec(s.x + s.w / 2, s.h, s.z));
  if (bl.depth <= 0 || tr.x < -50 || bl.x > camera.width + 50) return;
  const k = bl.scale;
  const front = pal.stallFronts[s.colour];
  // The stall's body and its open counter.
  ctx.fillStyle = front;
  ctx.fillRect(bl.x, tr.y, tr.x - bl.x, bl.y - tr.y);
  const openTop = tr.y + 0.55 * k;
  const openBottom = bl.y - 1.0 * k;
  ctx.fillStyle = dark ? "#ffb45a" : "rgba(30,20,20,0.55)";
  ctx.fillRect(bl.x + 0.25 * k, openTop, tr.x - bl.x - 0.5 * k, openBottom - openTop);
  if (dark) {
    const glow = ctx.createRadialGradient((bl.x + tr.x) / 2, openBottom, 0, (bl.x + tr.x) / 2, openBottom, (tr.x - bl.x) * 0.9);
    glow.addColorStop(0, "rgba(255,170,80,0.35)");
    glow.addColorStop(1, "rgba(255,170,80,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.fillRect(bl.x - (tr.x - bl.x) * 0.5, openTop - (tr.x - bl.x) * 0.4, (tr.x - bl.x) * 2, (tr.x - bl.x) * 1.4);
    ctx.globalCompositeOperation = "source-over";
  }
  // Striped awning, leaning out over the counter, with a scalloped hem.
  const stripes = 8;
  const top = camera.project(vec(s.x - s.w / 2 - 0.15, s.h + 0.1, s.z));
  const hem = camera.project(vec(s.x - s.w / 2 - 0.15, s.h - 0.45, s.z - 0.7));
  const topR = camera.project(vec(s.x + s.w / 2 + 0.15, s.h + 0.1, s.z));
  const hemR = camera.project(vec(s.x + s.w / 2 + 0.15, s.h - 0.45, s.z - 0.7));
  for (let i = 0; i < stripes; i++) {
    const t0 = i / stripes;
    const t1 = (i + 1) / stripes;
    ctx.fillStyle = i % 2 === 0 ? (s.stripe % 2 ? pal.awningA : pal.stallFronts[(s.colour + 2) % 5]) : pal.awningB;
    ctx.beginPath();
    ctx.moveTo(top.x + (topR.x - top.x) * t0, top.y + (topR.y - top.y) * t0);
    ctx.lineTo(top.x + (topR.x - top.x) * t1, top.y + (topR.y - top.y) * t1);
    ctx.lineTo(hem.x + (hemR.x - hem.x) * t1, hem.y + (hemR.y - hem.y) * t1);
    const midX = hem.x + (hemR.x - hem.x) * ((t0 + t1) / 2);
    const midY = hem.y + (hemR.y - hem.y) * ((t0 + t1) / 2);
    ctx.quadraticCurveTo(midX, midY + 0.22 * hem.scale, hem.x + (hemR.x - hem.x) * t0, hem.y + (hemR.y - hem.y) * t0);
    ctx.closePath();
    ctx.fill();
  }
  if (dark) {
    // A row of bulbs along the hem, blinking out of step.
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const x = hem.x + (hemR.x - hem.x) * t;
      const y = hem.y + (hemR.y - hem.y) * t + 0.05 * hem.scale;
      const on = Math.sin(time * 2.1 + i * 1.7 + s.z) > -0.6;
      ctx.fillStyle = on ? "rgba(255,226,160,0.95)" : "rgba(255,200,120,0.3)";
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.8, 0.05 * hem.scale), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
  // Day shadow under the awning.
  if (!dark) {
    ctx.fillStyle = "rgba(40,20,10,0.18)";
    ctx.fillRect(bl.x, hem.y, tr.x - bl.x, 0.35 * k);
  }
}

export function paintCrowd(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, dark: boolean, time: number, excitement: number) {
  for (const p of CROWD) paintPerson(ctx, camera, p, pal, dark, time, excitement);
}

function paintPerson(ctx: CanvasRenderingContext2D, camera: Camera, p: Person, pal: FestivalPalette, dark: boolean, time: number, excitement: number) {
  const bob = Math.abs(Math.sin(time * (1.6 + excitement * 3) + p.phase)) * (0.02 + excitement * 0.06);
  const feet = camera.project(vec(p.at.x, bob, p.at.z));
  if (feet.depth <= 0 || feet.x < -60 || feet.x > camera.width + 60) return;
  const k = feet.scale;
  const h = p.height * k;
  const w = p.width * k;
  const head = h * 0.13;
  // By day the crowd fades into the dusty air with distance; at night it is all silhouette.
  const colour = dark ? pal.crowd[p.colour] : mixColour(pal.crowd[p.colour], "#efe2cc", Math.min(0.7, 0.2 + p.at.z / 40));
  ctx.save();
  ctx.translate(feet.x, feet.y);
  ctx.fillStyle = colour;
  // Body: shoulders tapering to the legs.
  ctx.beginPath();
  ctx.moveTo(-w * 0.35, 0);
  ctx.lineTo(-w * 0.5, -h * 0.55);
  ctx.quadraticCurveTo(-w * 0.55, -h * 0.8, -w * 0.25, -h * 0.82);
  ctx.lineTo(w * 0.25, -h * 0.82);
  ctx.quadraticCurveTo(w * 0.55, -h * 0.8, w * 0.5, -h * 0.55);
  ctx.lineTo(w * 0.35, 0);
  ctx.closePath();
  ctx.fill();
  const haze = Math.min(0.75, 0.25 + p.at.z / 40);
  if (!dark) {
    // Trousers and hair, in the same dusty light as the shirt.
    ctx.fillStyle = mixColour("#3d3a4a", "#efe2cc", haze);
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, 0);
    ctx.lineTo(-w * 0.42, -h * 0.45);
    ctx.lineTo(w * 0.42, -h * 0.45);
    ctx.lineTo(w * 0.35, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mixColour("#5a3e30", "#efe2cc", haze);
  }
  ctx.beginPath();
  ctx.arc(0, -h * 0.82 - head * 0.9, head, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour;
  const cheering = p.cheers && excitement > 0.55;
  if (cheering) {
    // Arms up.
    ctx.strokeStyle = colour;
    ctx.lineWidth = w * 0.18;
    ctx.lineCap = "round";
    const wave = Math.sin(time * 8 + p.phase) * w * 0.12;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * w * 0.42, -h * 0.75);
      ctx.lineTo(side * w * 0.65 + wave, -h * 1.08);
      ctx.stroke();
    }
  }
  if (p.kind === "hat") {
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.82 - head * 1.5, head * 1.7, head * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-head * 0.8, -h * 0.82 - head * 2.4, head * 1.6, head);
  } else if (p.kind === "bun") {
    ctx.beginPath();
    ctx.arc(0, -h * 0.82 - head * 2, head * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === "shoulders") {
    // A small child sitting on the shoulders.
    const top = -h * 0.82 - head * 1.6;
    ctx.beginPath();
    ctx.ellipse(0, top - head * 0.9, w * 0.32, head * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, top - head * 2.6, head * 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === "balloon") {
    ctx.strokeStyle = dark ? "rgba(255,220,180,0.35)" : "rgba(60,50,50,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.45, -h * 0.6);
    ctx.lineTo(w * 0.6, -h * 1.35);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = dark ? "#c8463a" : pal.lanterns[(p.colour + 1) % pal.lanterns.length];
    ctx.beginPath();
    ctx.ellipse(w * 0.6, -h * 1.45, head * 1.1, head * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (dark) {
    // Lantern light catches the tops of heads and shoulders.
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(255,170,90,0.55)";
    ctx.lineWidth = Math.max(0.6, k * 0.02);
    ctx.beginPath();
    ctx.arc(0, -h * 0.82 - head * 0.9, head, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.45, -h * 0.72);
    ctx.quadraticCurveTo(-w * 0.5, -h * 0.8, -w * 0.25, -h * 0.82);
    ctx.lineTo(w * 0.25, -h * 0.82);
    ctx.stroke();
  }
  ctx.restore();
}
