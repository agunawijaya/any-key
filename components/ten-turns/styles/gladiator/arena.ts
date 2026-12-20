/*
 * The Gladiator Arena, painted once per size, appearance and pit: a floor of
 * raked sand, a podium wall of dressed stone with banners and an arched gate,
 * a coping round the top, and tier after tier of stone seats rising to a
 * striped awning, every seat taken by the shadow crowd. By night torches
 * burn along the wall and the crowd's eyes catch their light.
 *
 * The bowl is the same as the Storybook's (`PitShape`), so the camera, the
 * figures and the clicks all line up; only what it is made of changes.
 */

import type { PitCamera, ScreenPoint } from "../../scene/camera";
import type { Look } from "../storybook/look";
import { alpha, fbm2, mix, noise2, scatter, type Pt } from "../storybook/paint";
import { type PitLayers, type PitShape, ring, wallFacesCamera, wallRadius } from "../storybook/pit";
import { type ArenaStone, stoneFor } from "./look";

const TAU = Math.PI * 2;

/** The stands: how many tiers, and each one's depth and rise in pit units. */
const TIERS = 9;
const TIER_DEPTH = 1.15;
const TIER_RISE = 0.8;
/** A walkway round the top of the podium wall before the first tier. */
const WALKWAY = 0.9;

export function paintArena(camera: PitCamera, look: Look, width: number, height: number, dpr: number, shape: PitShape, seed = 11): PitLayers {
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
  const stone = stoneFor(look);

  sky(back.ctx, look, stone, width, height);
  stands(back.ctx, front.ctx, camera, shape, look, stone, seed);
  const rimRing = ring(camera, shape.rim, shape.depth, 220);
  back.ctx.save();
  back.ctx.beginPath();
  polygon(back.ctx, rimRing);
  back.ctx.clip();
  podium(back.ctx, camera, shape, look, stone, seed);
  sand(back.ctx, camera, shape, look, stone, seed);
  back.ctx.restore();
  coping(back.ctx, front.ctx, camera, shape, look, stone);
  if (look.night) torches(back.ctx, camera, shape, stone);
  grade(back.ctx, look, stone, width, height);
  return { backdrop: back.canvas, foreground: front.canvas };
}

function polygon(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

const at = (camera: PitCamera, r: number, a: number, z: number) => camera.project(Math.cos(a) * r, Math.sin(a) * r, z);

/** A band between two rings over an arc of angles: an edge of a seat, a riser, a stripe of awning. */
function band(camera: PitCamera, r1: number, z1: number, r2: number, z2: number, a0: number, a1: number, steps = 48): ScreenPoint[] {
  const pts: ScreenPoint[] = [];
  for (let i = 0; i <= steps; i++) pts.push(at(camera, r1, a0 + ((a1 - a0) * i) / steps, z1));
  for (let i = steps; i >= 0; i--) pts.push(at(camera, r2, a0 + ((a1 - a0) * i) / steps, z2));
  return pts;
}

/* ---------- Sky ---------- */

function sky(ctx: CanvasRenderingContext2D, look: Look, stone: ArenaStone, width: number, height: number) {
  const g = ctx.createLinearGradient(0, 0, 0, height * 0.5);
  g.addColorStop(0, stone.sky.top);
  g.addColorStop(1, stone.sky.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  if (look.night) {
    const rand = scatter(91);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgb(255 250 230 / ${0.2 + rand() * 0.6})`;
      ctx.fillRect(rand() * width, rand() * height * 0.4, 1.4, 1.4);
    }
  }
}

/* ---------- The stands and the crowd ---------- */

const tierRadius = (shape: PitShape, i: number) => shape.rim + WALKWAY + i * TIER_DEPTH;
const tierHeight = (shape: PitShape, i: number) => shape.depth + 0.35 + i * TIER_RISE;

function stands(back: CanvasRenderingContext2D, front: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, stone: ArenaStone, seed: number) {
  const rand = scatter(seed + 3);
  // The walkway behind the wall's coping.
  back.fillStyle = mix(stone.seat, stone.seatShade, 0.3);
  back.beginPath();
  polygon(back, band(camera, shape.rim, shape.depth, tierRadius(shape, 0), shape.depth, 0, TAU, 180));
  back.fill();

  // The far half, from the top tier down, so each nearer tier covers the one behind; then the near half from the bottom up.
  const halves: { a0: number; a1: number; order: number[]; facing: boolean }[] = [
    { a0: 0, a1: Math.PI, order: [...Array(TIERS).keys()].reverse(), facing: true },
    { a0: Math.PI, a1: TAU, order: [...Array(TIERS).keys()], facing: false },
  ];
  for (const half of halves) {
    for (const i of half.order) {
      const r0 = tierRadius(shape, i);
      const r1 = tierRadius(shape, i + 1);
      const z = tierHeight(shape, i);
      const below = i === 0 ? shape.depth : tierHeight(shape, i - 1);
      // The seat.
      back.fillStyle = i % 2 ? stone.seat : mix(stone.seat, stone.stoneLit, 0.25);
      back.beginPath();
      polygon(back, band(camera, r0, z, r1, z, half.a0, half.a1));
      back.fill();
      // The riser at its front, which only the far half shows.
      if (half.facing) {
        back.fillStyle = stone.seatShade;
        back.beginPath();
        polygon(back, band(camera, r0, below, r0, z, half.a0, half.a1));
        back.fill();
        back.strokeStyle = alpha(look.ink, 0.35);
        back.lineWidth = Math.max(0.6, at(camera, r0, Math.PI / 2, z).scale * 0.02);
        back.beginPath();
        const edge = band(camera, r0, z, r0, z, half.a0, half.a1).slice(0, 49);
        back.moveTo(edge[0].x, edge[0].y);
        for (const p of edge) back.lineTo(p.x, p.y);
        back.stroke();
      }
      crowdRow(back, camera, look, stone, r0 + TIER_DEPTH * 0.45, z, half.a0, half.a1, half.facing, rand, i);
    }
  }
  awning(back, camera, shape, stone);
  // The near tiers come up in front of nothing in the pit; the foreground keeps only the wall's coping.
  void front;
}

/** A row of the crowd along a tier: heads and shoulders, some arms up; facing the pit on the far side. */
function crowdRow(ctx: CanvasRenderingContext2D, camera: PitCamera, look: Look, stone: ArenaStone, r: number, z: number, a0: number, a1: number, facing: boolean, rand: () => number, tier: number) {
  const spacing = 0.62 / r;
  for (let a = a0 + spacing * 0.5 * (tier % 2); a < a1; a += spacing * (0.85 + rand() * 0.3)) {
    if (rand() < 0.06) continue;
    const p = at(camera, r, a, z);
    const s = p.scale * (0.95 + rand() * 0.15);
    const color = stone.crowd[Math.floor(rand() * stone.crowd.length)];
    const cheering = rand() < 0.12;
    ctx.fillStyle = color;
    // Broad shoulders sloping to the seat, a neck, and a head: people, not skittles.
    ctx.beginPath();
    ctx.moveTo(p.x - s * 0.33, p.y);
    ctx.quadraticCurveTo(p.x - s * 0.34, p.y - s * 0.38, p.x - s * 0.12, p.y - s * 0.44);
    ctx.lineTo(p.x + s * 0.12, p.y - s * 0.44);
    ctx.quadraticCurveTo(p.x + s * 0.34, p.y - s * 0.38, p.x + s * 0.33, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(p.x - s * 0.06, p.y - s * 0.52, s * 0.12, s * 0.1);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - s * 0.66, s * 0.14, s * 0.16, 0, 0, TAU);
    ctx.fill();
    if (cheering) {
      ctx.strokeStyle = color;
      ctx.lineWidth = s * 0.09;
      ctx.lineCap = "round";
      const side = rand() < 0.5 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(p.x + side * s * 0.18, p.y - s * 0.45);
      ctx.lineTo(p.x + side * s * 0.32, p.y - s * 0.95);
      ctx.stroke();
    }
    if (!look.night) {
      // The noon sun from above catches heads and shoulders.
      ctx.fillStyle = alpha(stone.crowdLit, 0.55);
      ctx.beginPath();
      ctx.arc(p.x - s * 0.03, p.y - s * 0.7, s * 0.09, Math.PI * 1.05, Math.PI * 1.85);
      ctx.fill();
    } else if (facing && rand() < 0.45) {
      // Eyes catching the torchlight.
      ctx.fillStyle = stone.eyes;
      const look = (rand() - 0.5) * s * 0.04;
      for (const dx of [-0.055, 0.055]) {
        ctx.beginPath();
        ctx.arc(p.x + dx * s + look, p.y - s * 0.66, Math.max(0.8, s * 0.022), 0, TAU);
        ctx.fill();
      }
    }
  }
}

/** The awning stretched over the top of the stands, in alternating stripes. */
function awning(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, stone: ArenaStone) {
  const r0 = tierRadius(shape, TIERS) - 0.2;
  const r1 = r0 + 4;
  const z0 = tierHeight(shape, TIERS - 1) + 1.6;
  const z1 = z0 + 1.2;
  const stripes = 48;
  for (let i = 0; i < stripes; i++) {
    const a0 = (i / stripes) * TAU;
    const a1 = ((i + 1) / stripes) * TAU;
    if (Math.sin((a0 + a1) / 2) < -0.1) continue;
    ctx.fillStyle = stone.awning[i % 2];
    ctx.beginPath();
    polygon(ctx, band(camera, r0, z0, r1, z1, a0, a1, 6));
    ctx.fill();
  }
  // Its hem: a dark scalloped edge and the shadow it throws on the top tiers.
  ctx.strokeStyle = alpha("#2a160c", 0.45);
  ctx.lineWidth = Math.max(1, at(camera, r0, Math.PI / 2, z0).scale * 0.05);
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI;
    const p = at(camera, r0, a, z0 - 0.08 * Math.abs(Math.sin(i * 1.3)));
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

/* ---------- The podium wall ---------- */

function podium(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, stone: ArenaStone, seed: number) {
  // The wall as a whole, from the top down, so the far side shows as a band of stone.
  const courses = 7;
  for (let k = 0; k <= courses; k++) {
    const z = shape.depth * (1 - k / courses);
    const tone = noise2(k, 3, seed);
    ctx.fillStyle = mix(stone.stone, k % 2 ? stone.stoneShade : stone.stoneLit, 0.15 + tone * 0.2);
    ctx.beginPath();
    polygon(ctx, ring(camera, wallRadius(shape, z), z, 220));
    ctx.fill();
  }
  // Light and shade round the bowl.
  const centre = camera.project(0, 0, shape.depth / 2);
  const l = look.lightGround;
  const cosE = Math.cos(look.lightElevation);
  const sinE = Math.sin(look.lightElevation);
  const run = shape.rim - shape.floor;
  const len = Math.hypot(run, shape.depth);
  const start = -Math.PI;
  const stops: { at: number; dark: number }[] = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * TAU;
    const lit = Math.max(0, ((-Math.cos(a) * shape.depth) / len) * l.x * cosE + ((-Math.sin(a) * shape.depth) / len) * l.y * cosE + (run / len) * sinE);
    const p = at(camera, wallRadius(shape, shape.depth / 2), a, shape.depth / 2);
    let angle = Math.atan2(p.y - centre.y, p.x - centre.x) - start;
    angle = ((angle % TAU) + TAU) % TAU;
    stops.push({ at: angle / TAU, dark: 1 - Math.min(1, lit * 1.2) });
  }
  stops.sort((a, b) => a.at - b.at);
  const conic = ctx.createConicGradient(start, centre.x, centre.y);
  for (const s of stops) conic.addColorStop(s.at, alpha(look.shadow, s.dark * (look.night ? 0.6 : 0.55)));
  ctx.fillStyle = conic;
  ctx.beginPath();
  polygon(ctx, ring(camera, shape.rim, shape.depth, 180));
  ctx.fill();

  // Mortar: the courses, and the joints between blocks, staggered row by row.
  const unit = camera.project(0, 0).scale;
  ctx.strokeStyle = alpha(stone.mortar, 0.55);
  ctx.lineWidth = Math.max(0.8, unit * 0.03);
  for (let k = 1; k < courses; k++) {
    const z = shape.depth * (k / courses);
    ctx.beginPath();
    let drawing = false;
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * TAU;
      if (!wallFacesCamera(camera, shape, a, z)) {
        drawing = false;
        continue;
      }
      const p = at(camera, wallRadius(shape, z) - 0.01, a, z);
      if (!drawing) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
      drawing = true;
    }
    ctx.stroke();
  }
  const blocks = 40;
  for (let k = 0; k < courses; k++) {
    const z0 = shape.depth * (k / courses);
    const z1 = shape.depth * ((k + 1) / courses);
    for (let j = 0; j < blocks; j++) {
      const a = ((j + (k % 2) * 0.5) / blocks) * TAU;
      if (!wallFacesCamera(camera, shape, a, (z0 + z1) / 2)) continue;
      const p0 = at(camera, wallRadius(shape, z0) - 0.01, a, z0);
      const p1 = at(camera, wallRadius(shape, z1) - 0.01, a, z1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }

  gate(ctx, camera, shape, look, stone);
  for (const [i, a] of [1.0, 1.32, 1.82, 2.14].entries()) banner(ctx, camera, shape, stone, a, i);
  // Soft darkness where the wall meets the sand.
  ctx.save();
  ctx.filter = `blur(${Math.max(2, unit * 0.35)}px)`;
  ctx.strokeStyle = alpha(look.shadow, look.night ? 0.7 : 0.35);
  ctx.lineWidth = unit * 0.7;
  ctx.beginPath();
  polygon(ctx, ring(camera, shape.floor + 0.25, 0.15, 160));
  ctx.stroke();
  ctx.restore();
}

/** A point on the face of the wall, at angle a and height z, nudged off it by `inset`. */
const onWall = (camera: PitCamera, shape: PitShape, a: number, z: number, inset = 0.03) => at(camera, wallRadius(shape, z) - inset, a, z);

/** The arched gate the champion comes out of, in the middle of the far wall: dark, with a grille. */
function gate(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, stone: ArenaStone) {
  const a = Math.PI / 2;
  const half = 0.075;
  const top = shape.depth * 0.78;
  const outline: Pt[] = [];
  outline.push(onWall(camera, shape, a - half, 0.02));
  for (let i = 0; i <= 16; i++) {
    const t = Math.PI - (i / 16) * Math.PI;
    outline.push(onWall(camera, shape, a + Math.cos(t) * half, top - 0.45 * (1 - Math.sin(t))));
  }
  outline.push(onWall(camera, shape, a + half, 0.02));
  // The arch's voussoirs: a lighter band round the opening.
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = stone.stoneLit;
  ctx.lineWidth = camera.project(0, 0).scale * 0.28;
  ctx.beginPath();
  polygon(ctx, outline);
  ctx.stroke();
  ctx.fillStyle = look.night ? "#07040c" : "#2a1a14";
  ctx.fill();
  ctx.clip();
  // The grille.
  ctx.strokeStyle = alpha(look.night ? "#6a5a50" : "#4a3020", 0.9);
  ctx.lineWidth = Math.max(1, camera.project(0, 0).scale * 0.05);
  for (let i = -3; i <= 3; i++) {
    const p0 = onWall(camera, shape, a + (i / 3.5) * half, 0);
    const p1 = onWall(camera, shape, a + (i / 3.5) * half, top + 0.2);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  for (let k = 1; k < 5; k++) {
    const z = (top * k) / 5;
    const p0 = onWall(camera, shape, a - half, z);
    const p1 = onWall(camera, shape, a + half, z);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = alpha(look.ink, 0.6);
  ctx.lineWidth = Math.max(1, camera.project(0, 0).scale * 0.03);
  ctx.beginPath();
  polygon(ctx, outline);
  ctx.stroke();
}

/** A banner hung from the coping down the far wall, with a swallowtail and a laurel wreath. */
function banner(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, stone: ArenaStone, a: number, index: number) {
  const colors = stone.banners[index % stone.banners.length];
  const w = 0.055;
  const top = shape.depth - 0.05;
  const bottom = shape.depth * 0.32;
  const tip = bottom + 0.35;
  const cloth = [onWall(camera, shape, a - w, top), onWall(camera, shape, a + w, top), onWall(camera, shape, a + w, bottom), onWall(camera, shape, a, tip), onWall(camera, shape, a - w, bottom)];
  const unit = camera.project(0, 0).scale;
  ctx.save();
  ctx.fillStyle = colors.cloth;
  ctx.beginPath();
  polygon(ctx, cloth);
  ctx.fill();
  // A fold of shade down one side, and the gold trim.
  ctx.clip();
  ctx.fillStyle = alpha("#000000", 0.18);
  ctx.beginPath();
  polygon(ctx, [onWall(camera, shape, a + w * 0.35, top), onWall(camera, shape, a + w, top), onWall(camera, shape, a + w, bottom), onWall(camera, shape, a + w * 0.35, bottom)]);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = colors.trim;
  ctx.lineWidth = Math.max(1, unit * 0.05);
  ctx.lineJoin = "round";
  ctx.beginPath();
  polygon(ctx, cloth);
  ctx.stroke();
  // The wreath: two arcs of leaves round a little rabbit's head.
  const c = onWall(camera, shape, a, (top + bottom) / 2 + 0.15);
  const r = Math.abs(onWall(camera, shape, a + w, top).x - onWall(camera, shape, a - w, top).x) * 0.3;
  ctx.strokeStyle = colors.emblem;
  ctx.lineWidth = Math.max(1, r * 0.18);
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, Math.PI * 0.6, Math.PI * 1.45);
  ctx.moveTo(c.x + Math.cos(Math.PI * 0.4) * r, c.y + Math.sin(Math.PI * 0.4) * r);
  ctx.arc(c.x, c.y, r, Math.PI * 0.4, -Math.PI * 0.45, true);
  ctx.stroke();
  ctx.fillStyle = colors.emblem;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + r * 0.15, r * 0.35, r * 0.3, 0, 0, TAU);
  ctx.ellipse(c.x - r * 0.18, c.y - r * 0.45, r * 0.09, r * 0.32, -0.2, 0, TAU);
  ctx.ellipse(c.x + r * 0.18, c.y - r * 0.45, r * 0.09, r * 0.32, 0.2, 0, TAU);
  ctx.fill();
}

/* ---------- The sand ---------- */

function sand(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, stone: ArenaStone, seed: number) {
  const s = stone.sand;
  const edge = ring(camera, shape.floor, 0, 200);
  ctx.save();
  ctx.beginPath();
  polygon(ctx, edge);
  ctx.fillStyle = s.base;
  ctx.fill();
  ctx.clip();
  const rand = scatter(seed + 33);
  const unit = camera.project(0, 0).scale;
  for (let i = 0; i < 1200; i++) {
    const a = rand() * TAU;
    const r = Math.sqrt(rand()) * shape.floor;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    const p = camera.project(x, y, 0);
    const n = fbm2(x * 0.25, y * 0.25, seed + 5, 3);
    ctx.fillStyle = alpha(n > 0.5 ? s.light : s.dark, 0.18 + Math.abs(n - 0.5) * 0.5);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, unit * (0.3 + rand() * 0.5), unit * (0.15 + rand() * 0.2), 0, 0, TAU);
    ctx.fill();
  }
  // Raked in rings round the middle this morning, faint now, and broken where feet have scuffed them.
  ctx.lineCap = "round";
  for (let r = 0.9; r < shape.floor; r += 0.7) {
    for (const [color, dr, width, opacity] of [
      [s.rake, 0, 0.03, 0.3],
      [s.light, 0.07, 0.022, 0.4],
    ] as const) {
      ctx.strokeStyle = alpha(color, opacity * (look.night ? 0.8 : 1));
      ctx.lineWidth = Math.max(0.6, unit * width);
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * TAU;
        const worn = fbm2(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, seed + 9, 2) < 0.42;
        if (worn) {
          drawing = false;
          continue;
        }
        const rr = r + dr + (noise2(a * 5, r, seed) - 0.5) * 0.08;
        const p = camera.project(Math.cos(a) * rr, Math.sin(a) * rr, 0);
        if (!drawing) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
        drawing = true;
      }
      ctx.stroke();
    }
  }
  // Grains of sand catching the light.
  for (let i = 0; i < 1600; i++) {
    const a = rand() * TAU;
    const r = Math.sqrt(rand()) * shape.floor;
    const p = camera.project(Math.cos(a) * r, Math.sin(a) * r, 0);
    ctx.fillStyle = alpha(rand() < 0.6 ? s.light : s.rake, 0.5);
    ctx.fillRect(p.x, p.y, 1.2, 1.2);
  }
  for (let i = 0; i < 26; i++) {
    const a = rand() * TAU;
    const r = Math.sqrt(rand()) * (shape.floor - 1);
    const p = camera.project(Math.cos(a) * r, Math.sin(a) * r, 0);
    ctx.fillStyle = alpha(s.dark, 0.35);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, unit * (0.5 + rand() * 0.6), unit * 0.25, rand(), 0, TAU);
    ctx.fill();
  }
  // Pebbles, a dropped wooden sword, a lost sandal: someone has been here before.
  for (let i = 0; i < 30; i++) {
    const a = rand() * TAU;
    const r = Math.sqrt(rand()) * (shape.floor - 0.4);
    const p = camera.project(Math.cos(a) * r, Math.sin(a) * r, 0);
    ctx.fillStyle = mix(stone.stone, stone.stoneShade, rand());
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, unit * (0.05 + rand() * 0.06), unit * 0.04, rand(), 0, TAU);
    ctx.fill();
  }
  woodenSword(ctx, camera, look, { x: -6.2, y: -4.2 }, 0.5);
  laurel(ctx, camera, look, { x: 5.4, y: 4.6 });

  // The wall's shadow on the sand, short at noon.
  const reach = shape.depth / Math.tan(look.lightElevation);
  const l = look.lightGround;
  const lit: Pt[] = [];
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * TAU;
    lit.push(camera.project(-l.x * reach + Math.cos(a) * shape.rim, -l.y * reach + Math.sin(a) * shape.rim, 0));
  }
  ctx.save();
  ctx.filter = `blur(${Math.max(1.5, unit * 0.12)}px)`;
  ctx.beginPath();
  polygon(ctx, ring(camera, shape.floor + 2, 0, 160));
  polygon(ctx, lit);
  ctx.fillStyle = alpha(look.shadow, look.night ? 0.55 : 0.28);
  ctx.fill("evenodd");
  ctx.restore();
  ctx.restore();
}

function woodenSword(ctx: CanvasRenderingContext2D, camera: PitCamera, look: Look, where: Pt, angle: number) {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const p = (k: number, side = 0) => camera.project(where.x + along.x * k - along.y * side, where.y + along.y * k + along.x * side, 0.02);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = alpha(look.ink, 0.8);
  ctx.lineWidth = p(0).scale * 0.16;
  ctx.beginPath();
  ctx.moveTo(p(-0.3).x, p(-0.3).y);
  ctx.lineTo(p(1.3).x, p(1.3).y);
  ctx.stroke();
  ctx.strokeStyle = look.night ? "#8a6a50" : "#c8955a";
  ctx.lineWidth = p(0).scale * 0.1;
  ctx.stroke();
  ctx.strokeStyle = alpha(look.ink, 0.8);
  ctx.lineWidth = p(0).scale * 0.1;
  ctx.beginPath();
  ctx.moveTo(p(0, -0.25).x, p(0, -0.25).y);
  ctx.lineTo(p(0, 0.25).x, p(0, 0.25).y);
  ctx.stroke();
  ctx.restore();
}

function laurel(ctx: CanvasRenderingContext2D, camera: PitCamera, look: Look, where: Pt) {
  const c = camera.project(where.x, where.y, 0.02);
  const r = c.scale * 0.32;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(1, 0.55);
  ctx.fillStyle = look.night ? "#4a6a4a" : "#6f8f3c";
  ctx.strokeStyle = alpha(look.ink, 0.6);
  ctx.lineWidth = Math.max(0.6, r * 0.06);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(r, 0);
    ctx.rotate(0.8);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.28, r * 0.11, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/* ---------- The coping, torches and light ---------- */

function coping(back: CanvasRenderingContext2D, front: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, look: Look, stone: ArenaStone) {
  const unit = camera.project(0, 0).scale;
  // A broad band of pale dressed stone round the top of the wall: the far half behind everything, the near half in front.
  for (const [ctx, a0, a1] of [
    [back, 0, Math.PI],
    [front, Math.PI, TAU],
  ] as const) {
    ctx.fillStyle = stone.coping;
    ctx.beginPath();
    polygon(ctx, band(camera, shape.rim - 0.05, shape.depth, shape.rim + 0.45, shape.depth + 0.12, a0, a1, 90));
    ctx.fill();
    ctx.strokeStyle = alpha(look.ink, 0.55);
    ctx.lineWidth = Math.max(1, unit * 0.04);
    ctx.stroke();
    // Its joints.
    ctx.strokeStyle = alpha(stone.mortar, 0.6);
    ctx.lineWidth = Math.max(0.6, unit * 0.025);
    for (let i = 0; i < 72; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / 72;
      const p0 = at(camera, shape.rim - 0.05, a, shape.depth);
      const p1 = at(camera, shape.rim + 0.45, a, shape.depth + 0.12);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }
}

/** By night, torches in iron brackets along the top of the wall, each in its pool of light. */
function torches(ctx: CanvasRenderingContext2D, camera: PitCamera, shape: PitShape, stone: ArenaStone) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.26;
    const base = at(camera, shape.rim + 0.15, a, shape.depth + 0.12);
    const flame = at(camera, shape.rim + 0.15, a, shape.depth + 0.9);
    const s = base.scale;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(flame.x, flame.y, 0, flame.x, flame.y, s * 5);
    glow.addColorStop(0, alpha(stone.torch.glow, 0.6));
    glow.addColorStop(0.35, alpha(stone.torch.glow, 0.2));
    glow.addColorStop(1, alpha(stone.torch.glow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(flame.x - s * 5, flame.y - s * 5, s * 10, s * 10);
    // Its warm pool down the wall and out across the sand.
    const pool = at(camera, shape.floor - 1.2, a, 0);
    const p = ctx.createRadialGradient(pool.x, pool.y, 0, pool.x, pool.y, pool.scale * 3.2);
    p.addColorStop(0, alpha(stone.torch.glow, 0.22));
    p.addColorStop(1, alpha(stone.torch.glow, 0));
    ctx.fillStyle = p;
    ctx.beginPath();
    ctx.ellipse(pool.x, pool.y, pool.scale * 3.2, pool.scale * 2, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#1a1210";
    ctx.lineWidth = Math.max(1.2, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(flame.x, flame.y + s * 0.15);
    ctx.stroke();
    ctx.fillStyle = stone.torch.flame;
    ctx.beginPath();
    ctx.moveTo(flame.x, flame.y - s * 0.4);
    ctx.quadraticCurveTo(flame.x + s * 0.16, flame.y, flame.x, flame.y + s * 0.14);
    ctx.quadraticCurveTo(flame.x - s * 0.16, flame.y, flame.x, flame.y - s * 0.4);
    ctx.fill();
  }
}

function grade(ctx: CanvasRenderingContext2D, look: Look, stone: ArenaStone, width: number, height: number) {
  const reach = Math.hypot(width, height);
  if (look.night) {
    const g = ctx.createRadialGradient(width / 2, height * 0.55, reach * 0.15, width / 2, height * 0.55, reach * 0.7);
    g.addColorStop(0, "rgb(255 150 70 / 0.08)");
    g.addColorStop(1, "rgb(5 2 10 / 0.5)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  // The blazing noon: a white-gold glare from above, and a haze of dust in the air over the sand.
  const glare = ctx.createRadialGradient(width * 0.7, -height * 0.1, 0, width * 0.7, -height * 0.1, reach * 0.8);
  glare.addColorStop(0, alpha(stone.sky.sun, 0.45));
  glare.addColorStop(0.4, "rgb(255 230 160 / 0.12)");
  glare.addColorStop(1, "rgb(120 70 30 / 0.14)");
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, width, height);
}
