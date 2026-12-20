/*
 * The Sci-Fi Lab's test chamber, painted once per size, appearance and pit:
 * a round floor of white tiles with target rings and a drain, a wall of
 * curved panels with a light strip round it, a steel lip with a hazard band,
 * the deck beyond, and the observation window high on the far wall where the
 * scientists watch. On emergency power everything is dim and red, beacons
 * glow round the rim, and the screens behind the glass stay green.
 */

import type { PitCamera, ScreenPoint } from "../../scene/camera";
import type { Look } from "../storybook/look";
import { alpha, mix, noise2, scatter, type Pt } from "../storybook/paint";
import { type PitLayers, type PitShape, ring, wallFacesCamera, wallRadius } from "../storybook/pit";
import { type Chamber, chamberFor } from "./look";

const TAU = Math.PI * 2;
/** The deck between the chamber's lip and the room's far wall, and how tall that wall is. */
const DECK = 2.6;
const ROOM = 4.2;

export function paintChamber(camera: PitCamera, look: Look, width: number, height: number, dpr: number, shape: PitShape, seed = 23): PitLayers {
  const make = () => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    return { canvas, ctx };
  };
  const back = make();
  const front = make();
  const c = chamberFor(look);

  deck(back.ctx, camera, shape, look, c, width, height);
  roomWall(back.ctx, camera, shape, look, c, seed);
  const rimRing = ring(camera, shape.rim, shape.depth, 220);
  back.ctx.save();
  back.ctx.beginPath();
  polygon(back.ctx, rimRing);
  back.ctx.clip();
  panels(back.ctx, camera, shape, look, c);
  tiles(back.ctx, camera, shape, look, c, seed);
  back.ctx.restore();
  lip(back.ctx, front.ctx, camera, shape, look);
  if (look.night) beacons(back.ctx, camera, shape, c);
  grade(back.ctx, look, c, width, height);
  return { backdrop: back.canvas, foreground: front.canvas };
}

function polygon(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

const at = (camera: PitCamera, r: number, a: number, z: number) => camera.project(Math.cos(a) * r, Math.sin(a) * r, z);

function band(camera: PitCamera, r1: number, z1: number, r2: number, z2: number, a0: number, a1: number, steps = 48): ScreenPoint[] {
  const pts: ScreenPoint[] = [];
  for (let i = 0; i <= steps; i++) pts.push(at(camera, r1, a0 + ((a1 - a0) * i) / steps, z1));
  for (let i = steps; i >= 0; i--) pts.push(at(camera, r2, a0 + ((a1 - a0) * i) / steps, z2));
  return pts;
}

function line(ctx: CanvasRenderingContext2D, a: Pt, b: Pt) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

/* ---------- The deck and the room ---------- */

function deck(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, c: Chamber, width: number, height: number) {
  ctx.fillStyle = look.night ? "#121318" : "#aeb9c2";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = c.deck;
  ctx.beginPath();
  polygon(ctx, ring(camera, shape.rim + DECK, shape.depth, 160));
  ctx.fill();
  // Deck plates on a square grid, with a rivet at each corner.
  ctx.strokeStyle = alpha(c.deckLine, 0.7);
  ctx.lineWidth = Math.max(0.7, camera.project(0, 0).scale * 0.025);
  const reach = shape.rim + DECK;
  const plate = 1.6;
  for (let k = -Math.ceil(reach / plate); k <= Math.ceil(reach / plate); k++) {
    const v = k * plate;
    const span = Math.sqrt(Math.max(0, reach * reach - v * v));
    line(ctx, camera.project(v, -span, shape.depth), camera.project(v, span, shape.depth));
    line(ctx, camera.project(-span, v, shape.depth), camera.project(span, v, shape.depth));
  }
  // A walkway of yellow-and-black hazard stripes round the lip.
  const stripes = 120;
  for (let i = 0; i < stripes; i++) {
    const a0 = (i / stripes) * TAU;
    const a1 = ((i + 1) / stripes) * TAU;
    ctx.fillStyle = c.hazard[i % 2];
    ctx.beginPath();
    polygon(ctx, [at(camera, shape.rim + 0.3, a0, shape.depth), at(camera, shape.rim + 0.3, a1, shape.depth), at(camera, shape.rim + 0.75, a1 + 0.02, shape.depth), at(camera, shape.rim + 0.75, a0 + 0.02, shape.depth)]);
    ctx.fill();
  }
}

/** The room's wall beyond the deck, seen on the far side: panels, a light strip, and the observation window. */
function roomWall(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, c: Chamber, seed: number) {
  const r = shape.rim + DECK;
  const z0 = shape.depth;
  const z1 = shape.depth + ROOM;
  ctx.fillStyle = c.panel;
  ctx.beginPath();
  polygon(ctx, band(camera, r, z0, r, z1, 0, Math.PI, 90));
  ctx.fill();
  // Shade towards the sides, where the wall turns away.
  const left = at(camera, r, Math.PI, z0);
  const right = at(camera, r, 0, z0);
  const shade = ctx.createLinearGradient(left.x, 0, right.x, 0);
  shade.addColorStop(0, alpha(c.panelShade, 0.8));
  shade.addColorStop(0.3, alpha(c.panelShade, 0));
  shade.addColorStop(0.7, alpha(c.panelShade, 0));
  shade.addColorStop(1, alpha(c.panelShade, 0.8));
  ctx.fillStyle = shade;
  ctx.fill();
  // Panel seams.
  ctx.strokeStyle = alpha(c.seam, 0.7);
  ctx.lineWidth = Math.max(0.8, at(camera, r, Math.PI / 2, z0).scale * 0.03);
  for (let i = 1; i < 24; i++) {
    const a = (i / 24) * Math.PI;
    line(ctx, at(camera, r, a, z0), at(camera, r, a, z1));
  }
  // A skirting of hazard stripes, and the glowing strip along the wall.
  for (const [z, color, glow] of [
    [z0 + 0.2, c.strip, c.stripGlow],
    [z0 + 2.5, c.strip, c.stripGlow],
  ] as const) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = glow;
    ctx.shadowBlur = at(camera, r, Math.PI / 2, z).scale * 0.6;
    ctx.lineWidth = Math.max(2, at(camera, r, Math.PI / 2, z).scale * 0.12);
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const p = at(camera, r, (i / 90) * Math.PI, z);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }
  observation(ctx, camera, look, c, r, z0 + 0.35, z0 + 2.3, seed);
}

/** The window high on the far wall: dark glass, the watchers behind it, their screens, and glints on the glass. */
function observation(ctx: CanvasRenderingContext2D, camera: PitCamera, look: Look, c: Chamber, r: number, z0: number, z1: number, seed: number) {
  const a0 = 0.7;
  const a1 = Math.PI - 0.7;
  const glass = band(camera, r - 0.02, z0, r - 0.02, z1, a0, a1, 40);
  ctx.save();
  ctx.fillStyle = c.glass;
  ctx.beginPath();
  polygon(ctx, glass);
  ctx.fill();
  ctx.clip();
  // The control room behind: a warm or green wash, screens, and people at the glass.
  const mid = at(camera, r, Math.PI / 2, (z0 + z1) / 2);
  const wash = ctx.createRadialGradient(mid.x, mid.y, 0, mid.x, mid.y, mid.scale * 9);
  wash.addColorStop(0, alpha(look.night ? "#3a1a1e" : "#6a8aa0", 0.9));
  wash.addColorStop(1, alpha(c.glass, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(mid.x - mid.scale * 9, mid.y - mid.scale * 9, mid.scale * 18, mid.scale * 18);
  const rand = scatter(seed);
  for (let i = 0; i < 6; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / 6;
    const p = at(camera, r - 0.4, a, z0 + 0.9);
    const s = p.scale;
    ctx.fillStyle = c.screen;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(p.x - s * 0.5, p.y - s * 0.9, s * 1, s * 0.6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = alpha("#ffffff", 0.5);
    for (let k = 0; k < 3; k++) ctx.fillRect(p.x - s * 0.42, p.y - s * (0.82 - k * 0.15), s * (0.3 + rand() * 0.5), s * 0.04);
  }
  for (let i = 0; i < 7; i++) {
    const a = a0 + 0.08 + ((a1 - a0 - 0.16) * (i + rand() * 0.6)) / 7;
    const p = at(camera, r - 0.15, a, z0 + 0.15);
    const s = p.scale * (1.5 + rand() * 0.3);
    // A watcher: head, shoulders, the white collar of a lab coat; some with a clipboard, one pointing.
    ctx.fillStyle = c.watchers;
    ctx.beginPath();
    ctx.moveTo(p.x - s * 0.36, p.y);
    ctx.quadraticCurveTo(p.x - s * 0.36, p.y - s * 0.46, p.x, p.y - s * 0.5);
    ctx.quadraticCurveTo(p.x + s * 0.36, p.y - s * 0.46, p.x + s * 0.36, p.y);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - s * 0.72, s * 0.17, s * 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = alpha(look.night ? "#8a6a6e" : "#e8f0f6", 0.8);
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(p.x - s * 0.12, p.y - s * 0.5);
    ctx.lineTo(p.x, p.y - s * 0.28);
    ctx.lineTo(p.x + s * 0.12, p.y - s * 0.5);
    ctx.stroke();
    if (look.night) {
      // Screen glow on their faces.
      ctx.fillStyle = alpha(c.screen, 0.5);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - s * 0.66, s * 0.12, s * 0.08, 0, 0, TAU);
      ctx.fill();
    }
  }
  // Glints across the glass.
  ctx.strokeStyle = alpha(c.glassGlint, look.night ? 0.25 : 0.4);
  for (let i = 0; i < 4; i++) {
    const a = a0 + (a1 - a0) * (0.15 + i * 0.22);
    const p0 = at(camera, r - 0.02, a, z1);
    const p1 = at(camera, r - 0.02, a + 0.1, z0);
    ctx.lineWidth = p0.scale * (i % 2 ? 0.08 : 0.2);
    line(ctx, p0, p1);
  }
  ctx.restore();
  // The frame.
  ctx.strokeStyle = look.night ? "#5a5e6a" : "#7a8894";
  ctx.lineWidth = Math.max(2, mid.scale * 0.12);
  ctx.lineJoin = "round";
  ctx.beginPath();
  polygon(ctx, glass);
  ctx.stroke();
  for (let i = 1; i < 4; i++) {
    const a = a0 + ((a1 - a0) * i) / 4;
    ctx.lineWidth = Math.max(1.5, mid.scale * 0.08);
    line(ctx, at(camera, r - 0.02, a, z0), at(camera, r - 0.02, a, z1));
  }
}

/* ---------- The chamber's own wall and floor ---------- */

function panels(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, c: Chamber) {
  const rows = 4;
  for (let k = 0; k <= rows; k++) {
    const z = shape.depth * (1 - k / rows);
    ctx.fillStyle = k % 2 ? c.panel : mix(c.panel, c.panelLit, 0.5);
    ctx.beginPath();
    polygon(ctx, ring(camera, wallRadius(shape, z), z, 220));
    ctx.fill();
  }
  // Soft light from the ceiling: the far wall bright, the sides falling into shade.
  const centre = camera.project(0, 0, shape.depth / 2);
  const conic = ctx.createConicGradient(-Math.PI / 2, centre.x, centre.y);
  conic.addColorStop(0, alpha(c.panelShade, 0));
  conic.addColorStop(0.25, alpha(c.panelShade, look.night ? 0.5 : 0.35));
  conic.addColorStop(0.5, alpha(c.panelShade, look.night ? 0.6 : 0.4));
  conic.addColorStop(0.75, alpha(c.panelShade, look.night ? 0.5 : 0.35));
  conic.addColorStop(1, alpha(c.panelShade, 0));
  ctx.fillStyle = conic;
  ctx.beginPath();
  polygon(ctx, ring(camera, shape.rim, shape.depth, 180));
  ctx.fill();
  // Seams between the curved panels, and the light strip round the chamber at half height.
  const unit = camera.project(0, 0).scale;
  ctx.strokeStyle = alpha(c.seam, 0.6);
  ctx.lineWidth = Math.max(0.7, unit * 0.03);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    if (!wallFacesCamera(camera, shape, a, shape.depth / 2)) continue;
    line(ctx, at(camera, wallRadius(shape, 0.05) - 0.02, a, 0.05), at(camera, wallRadius(shape, shape.depth) - 0.02, a, shape.depth));
  }
  const strip = shape.depth * 0.62;
  ctx.save();
  ctx.strokeStyle = c.strip;
  ctx.shadowColor = c.stripGlow;
  ctx.shadowBlur = unit * 0.8;
  ctx.lineWidth = Math.max(2, unit * 0.13);
  ctx.beginPath();
  let drawing = false;
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * TAU;
    if (!wallFacesCamera(camera, shape, a, strip)) {
      drawing = false;
      continue;
    }
    const p = at(camera, wallRadius(shape, strip) - 0.03, a, strip);
    if (!drawing) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
    drawing = true;
  }
  ctx.stroke();
  ctx.restore();
  // A big painted chamber number on the far wall.
  const label = at(camera, wallRadius(shape, shape.depth * 0.3) - 0.03, Math.PI / 2 + 0.5, shape.depth * 0.3);
  ctx.save();
  ctx.fillStyle = alpha(c.accent, look.night ? 0.5 : 0.65);
  ctx.font = `700 ${Math.round(label.scale * 1.1)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("07", label.x, label.y);
  ctx.restore();
  // The shadow where the wall meets the floor.
  ctx.save();
  ctx.filter = `blur(${Math.max(2, unit * 0.3)}px)`;
  ctx.strokeStyle = alpha(look.shadow, look.night ? 0.6 : 0.25);
  ctx.lineWidth = unit * 0.6;
  ctx.beginPath();
  polygon(ctx, ring(camera, shape.floor + 0.25, 0.12, 160));
  ctx.stroke();
  ctx.restore();
}

function tiles(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, c: Chamber, seed: number) {
  const f = c.floor;
  const edge = ring(camera, shape.floor, 0, 200);
  const unit = camera.project(0, 0).scale;
  ctx.save();
  ctx.beginPath();
  polygon(ctx, edge);
  ctx.fillStyle = f.base;
  ctx.fill();
  ctx.clip();
  // Tiles a cell across, each a shade off the next, with dark grout.
  for (let y = -Math.ceil(shape.floor); y <= shape.floor; y++) {
    for (let x = -Math.ceil(shape.floor); x <= shape.floor; x++) {
      const tone = noise2(x * 1.7, y * 1.3, seed);
      if (tone < 0.72 && tone > 0.2) continue;
      const q = [camera.project(x - 0.5, y - 0.5, 0), camera.project(x + 0.5, y - 0.5, 0), camera.project(x + 0.5, y + 0.5, 0), camera.project(x - 0.5, y + 0.5, 0)];
      ctx.fillStyle = alpha(tone > 0.5 ? f.light : f.dark, 0.35);
      ctx.beginPath();
      polygon(ctx, q);
      ctx.fill();
    }
  }
  ctx.strokeStyle = alpha(f.line, 0.6);
  ctx.lineWidth = Math.max(0.6, unit * 0.022);
  for (let k = -Math.ceil(shape.floor); k <= shape.floor + 1; k++) {
    const v = k - 0.5;
    line(ctx, camera.project(v, -shape.floor - 1, 0), camera.project(v, shape.floor + 1, 0));
    line(ctx, camera.project(-shape.floor - 1, v, 0), camera.project(shape.floor + 1, v, 0));
  }
  // Target rings and the centre drain.
  ctx.strokeStyle = alpha(c.accent, look.night ? 0.35 : 0.4);
  for (const r of [3, 6, 9]) {
    ctx.lineWidth = Math.max(1, unit * 0.06);
    ctx.beginPath();
    polygon(ctx, ring(camera, r, 0, 120));
    ctx.stroke();
  }
  ctx.fillStyle = look.night ? "#121318" : "#8a96a2";
  ctx.beginPath();
  polygon(ctx, ring(camera, 0.55, 0, 40));
  ctx.fill();
  ctx.strokeStyle = alpha(look.night ? "#3a3e48" : "#dfe6eb", 0.9);
  ctx.lineWidth = Math.max(1, unit * 0.06);
  for (let k = -2; k <= 2; k++) line(ctx, camera.project(-0.4, k * 0.18, 0), camera.project(0.4, k * 0.18, 0));
  // Scuffs and a few spilled pellets.
  const rand = scatter(seed + 5);
  for (let i = 0; i < 18; i++) {
    const a = rand() * TAU;
    const r = Math.sqrt(rand()) * (shape.floor - 1);
    const p = camera.project(Math.cos(a) * r, Math.sin(a) * r, 0);
    ctx.strokeStyle = alpha(f.line, 0.35);
    ctx.lineWidth = Math.max(0.6, unit * 0.03);
    ctx.beginPath();
    ctx.arc(p.x, p.y, unit * (0.3 + rand() * 0.4), rand() * TAU, rand() * TAU);
    ctx.stroke();
  }
  // A hazard ring round the edge of the floor.
  const stripes = 140;
  for (let i = 0; i < stripes; i++) {
    const a0 = (i / stripes) * TAU;
    const a1 = ((i + 1) / stripes) * TAU;
    ctx.fillStyle = alpha(c.hazard[i % 2], 0.85);
    ctx.beginPath();
    polygon(ctx, [at(camera, shape.floor - 0.05, a0, 0), at(camera, shape.floor - 0.05, a1, 0), at(camera, shape.floor - 0.4, a1 + 0.015, 0), at(camera, shape.floor - 0.4, a0 + 0.015, 0)]);
    ctx.fill();
  }
  ctx.restore();
}

/** The chamber's lip: polished steel round the top of the wall, the far half behind everyone, the near half in front. */
function lip(back: CanvasRenderingContext2D, front: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look) {
  const unit = camera.project(0, 0).scale;
  for (const [ctx, a0, a1] of [
    [back, 0, Math.PI],
    [front, Math.PI, TAU],
  ] as const) {
    const pts = band(camera, shape.rim - 0.08, shape.depth, shape.rim + 0.3, shape.depth + 0.06, a0, a1, 90);
    const top = Math.min(...pts.map((p) => p.y));
    const bottom = Math.max(...pts.map((p) => p.y));
    const steel = ctx.createLinearGradient(0, top, 0, bottom);
    steel.addColorStop(0, look.night ? "#6a6e7a" : "#f4f8fa");
    steel.addColorStop(0.5, look.night ? "#3a3e48" : "#b8c4ce");
    steel.addColorStop(1, look.night ? "#5a5e6a" : "#e2e9ee");
    ctx.fillStyle = steel;
    ctx.beginPath();
    polygon(ctx, pts);
    ctx.fill();
    ctx.strokeStyle = alpha(look.ink, 0.6);
    ctx.lineWidth = Math.max(1, unit * 0.035);
    ctx.stroke();
  }
}

/** Emergency beacons round the rim, each throwing a red glow over the deck and down the wall. */
function beacons(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, c: Chamber) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5;
    const p = at(camera, shape.rim + 0.55, a, shape.depth + 0.35);
    const s = p.scale;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 6);
    g.addColorStop(0, alpha(c.beacon, 0.55));
    g.addColorStop(0.3, alpha(c.beacon, 0.15));
    g.addColorStop(1, alpha(c.beacon, 0));
    ctx.fillStyle = g;
    ctx.fillRect(p.x - s * 6, p.y - s * 6, s * 12, s * 12);
    ctx.restore();
    ctx.fillStyle = "#2a2c32";
    ctx.fillRect(p.x - s * 0.22, p.y, s * 0.44, s * 0.18);
    ctx.fillStyle = c.beacon;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s * 0.2, Math.PI, 0);
    ctx.fill();
  }
}

function grade(ctx: CanvasRenderingContext2D, look: Look, c: Chamber, width: number, height: number) {
  const reach = Math.hypot(width, height);
  const g = ctx.createRadialGradient(width / 2, height * 0.5, reach * 0.18, width / 2, height * 0.5, reach * 0.7);
  if (look.night) {
    g.addColorStop(0, alpha(c.beacon, 0.06));
    g.addColorStop(1, "rgb(20 0 4 / 0.55)");
  } else {
    // Cool, even panel light: a touch of blue at the edges, nothing harsh.
    g.addColorStop(0, "rgb(255 255 255 / 0.06)");
    g.addColorStop(1, "rgb(40 70 100 / 0.18)");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}
