import { FONT_STACKS } from "../../fonts";
import { vec, type Camera } from "../../scene/camera";
import { boardPoint } from "../../scene/board";
import { BOARD_CENTRE, BOARD_RADIUS } from "../../scene/layout";
import { glow, inPlane, mixHex, offscreen, rgbOf, trace, type Ctx } from "../paint";
import { BULKHEAD_Z, corner, INNER, STATUS_RING } from "./layout";
import type { StationPalette } from "./palette";
import type { ModuleMood } from "./cupola";

/*
 * The padded bulkhead the target is strapped to: quilted white cloth, Velcro
 * patches, stencilled labels, two handrails, and round the board a ring of
 * status lights that chase after a bullseye and take the winner's colour.
 * By day, the windows throw patches of sunlight across it that creep along
 * as the station turns; by night, an LED strip round its edge lights it.
 */

export type BulkheadMood = ModuleMood & { sinceBullseye: number | null; winnerColour: string | null; winAge: number | null };

const octagon = () => Array.from({ length: 8 }, (_, i) => corner(i, INNER, BULKHEAD_Z));

const PAD_PX = 260;
const SIZE = INNER * 2;
const paddingTextures = new Map<string, HTMLCanvasElement>();

/** The quilting, drawn once per appearance: diamond cells, each puffed up in the middle, with stitched seams. */
function paddingTexture(pal: StationPalette): HTMLCanvasElement {
  const cached = paddingTextures.get(pal.padding);
  if (cached) return cached;
  const px = Math.round(SIZE * PAD_PX);
  const [canvas, t] = offscreen(px, px);
  t.fillStyle = pal.padding;
  t.fillRect(0, 0, px, px);
  const cell = 0.26 * PAD_PX;
  t.save();
  t.translate(px / 2, px / 2);
  t.rotate(Math.PI / 4);
  for (let x = -px; x < px; x += cell)
    for (let y = -px; y < px; y += cell) {
      const g = t.createRadialGradient(x + cell * 0.4, y + cell * 0.4, cell * 0.05, x + cell / 2, y + cell / 2, cell * 0.75);
      g.addColorStop(0, mixHex(pal.padding, "#ffffff", 0.35));
      g.addColorStop(0.6, pal.padding);
      g.addColorStop(1, mixHex(pal.padding, "#000000", 0.18));
      t.fillStyle = g;
      t.fillRect(x, y, cell, cell);
    }
  t.strokeStyle = pal.paddingSeam;
  t.lineWidth = 2;
  t.setLineDash([5, 4]);
  for (let x = -px; x < px; x += cell) {
    t.beginPath();
    t.moveTo(x, -px);
    t.lineTo(x, px);
    t.stroke();
    t.beginPath();
    t.moveTo(-px, x);
    t.lineTo(px, x);
    t.stroke();
  }
  t.restore();
  paddingTextures.set(pal.padding, canvas);
  return canvas;
}

export function paintBulkhead(ctx: Ctx, camera: Camera, pal: StationPalette, mood: BulkheadMood) {
  ctx.save();
  trace(ctx, camera, octagon());
  ctx.clip();
  inPlane(ctx, camera, mood.dpr, vec(BOARD_CENTRE.x, BOARD_CENTRE.y, BULKHEAD_Z), () => {
    ctx.drawImage(paddingTexture(pal), -INNER, -INNER, SIZE, SIZE);
    paintFittings(ctx, pal, mood);
  });
  if (mood.dark) paintNightLight(ctx, camera);
  else paintSunPatches(ctx, camera, mood);
  ctx.restore();
  paintEdgeStrip(ctx, camera, pal, mood, mood.winAge !== null ? mood.winnerColour : null);
  paintMountRing(ctx, camera, pal, mood);
  paintStatusLights(ctx, camera, mood);
}

/** Velcro, a stencilled label and hazard stripes, in the bulkhead's own plane (y down). */
function paintFittings(ctx: Ctx, pal: StationPalette, mood: ModuleMood) {
  ctx.fillStyle = pal.velcro;
  for (const [x, y, w, h] of [
    [-1.12, -0.55, 0.14, 0.09],
    [1.0, 0.62, 0.16, 0.08],
    [-0.98, 0.78, 0.1, 0.1],
    [1.08, -0.72, 0.12, 0.08],
  ]) {
    ctx.fillRect(x, y, w, h);
  }
  // A label plate under the board.
  ctx.fillStyle = pal.label;
  ctx.fillRect(-0.34, 1.12, 0.68, 0.12);
  ctx.strokeStyle = mixHex(pal.label, "#000000", 0.4);
  ctx.lineWidth = 0.006;
  ctx.strokeRect(-0.34, 1.12, 0.68, 0.12);
  ctx.save();
  ctx.scale(0.001, 0.001);
  ctx.font = `600 ${52}px ${FONT_STACKS.round}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = pal.labelInk;
  ctx.fillText("TARGET MOUNT  ·  D-4", 0, 1180);
  ctx.restore();
  // Hazard stripes at the top, where the hatch latch is.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-0.3, -1.36, 0.6, 0.08);
  ctx.clip();
  ctx.fillStyle = mood.dark ? "#5a4a1a" : "#f2c230";
  ctx.fillRect(-0.3, -1.36, 0.6, 0.08);
  ctx.fillStyle = mood.dark ? "#101216" : "#22242a";
  for (let x = -0.4; x < 0.4; x += 0.08) {
    ctx.beginPath();
    ctx.moveTo(x, -1.28);
    ctx.lineTo(x + 0.04, -1.36);
    ctx.lineTo(x + 0.08, -1.36);
    ctx.lineTo(x + 0.04, -1.28);
    ctx.fill();
  }
  ctx.restore();
}

/** A broad band of sunlight from the windows, creeping across the padding as the station turns. */
function paintSunPatches(ctx: Ctx, camera: Camera, mood: ModuleMood) {
  const sweep = mood.reducedMotion ? 0.35 : (mood.time * 0.03) % 1;
  const from = camera.project(vec(BOARD_CENTRE.x - 2.2, BOARD_CENTRE.y + 1.4, BULKHEAD_Z));
  const to = camera.project(vec(BOARD_CENTRE.x + 2.2, BOARD_CENTRE.y - 1.4, BULKHEAD_Z));
  const band = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  const at = 0.1 + sweep * 0.8;
  band.addColorStop(0, "rgba(255,248,225,0)");
  band.addColorStop(Math.max(0.001, at - 0.12), "rgba(255,248,225,0)");
  band.addColorStop(at, "rgba(255,248,225,0.16)");
  band.addColorStop(Math.min(0.999, at + 0.12), "rgba(255,248,225,0)");
  band.addColorStop(1, "rgba(255,248,225,0)");
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, camera.width, camera.height);
  ctx.restore();
}

function paintNightLight(ctx: Ctx, camera: Camera) {
  const c = camera.project(BOARD_CENTRE);
  // A cool work light on the board, falling off across the padding.
  glow(ctx, c.x, c.y, BOARD_RADIUS * 2.6 * c.scale, "150,190,255", 0.22);
}

/** The LED strip round the bulkhead's edge: cool blue at night, and the winner's colour, pulsing, after a win. */
function paintEdgeStrip(ctx: Ctx, camera: Camera, pal: StationPalette, mood: ModuleMood, winner: string | null) {
  trace(ctx, camera, octagon());
  ctx.lineJoin = "round";
  const lit = mood.dark || winner !== null;
  const rgb = winner ? rgbOf(winner) : "110,170,255";
  const pulse = winner && !mood.reducedMotion ? 0.7 + 0.3 * Math.sin(mood.time * 5) : 1;
  ctx.strokeStyle = winner ? mixHex(winner, "#ffffff", 0.35) : mood.dark ? "rgba(140,200,255,0.9)" : mixHex(pal.frameShade, "#ffffff", 0.3);
  ctx.lineWidth = Math.max(2, camera.project(BOARD_CENTRE).scale * 0.025);
  ctx.stroke();
  if (lit) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [w, a] of [
      [22, 0.1],
      [9, 0.2],
    ]) {
      ctx.strokeStyle = `rgba(${rgb},${a * pulse * (mood.dark ? 1 : 1.6)})`;
      ctx.lineWidth = w * (camera.height / 1080);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** The round plate the target is strapped to, with the status ring set into it. */
function paintMountRing(ctx: Ctx, camera: Camera, pal: StationPalette, mood: ModuleMood) {
  inPlane(ctx, camera, mood.dpr, vec(BOARD_CENTRE.x, BOARD_CENTRE.y, BULKHEAD_Z - 0.01), () => {
    const r = BOARD_RADIUS * (STATUS_RING.radius + 0.12);
    const plate = ctx.createRadialGradient(-0.2, -0.3, 0.1, 0, 0, r);
    plate.addColorStop(0, mixHex(pal.frame, "#ffffff", mood.dark ? 0 : 0.3));
    plate.addColorStop(1, pal.frameShade);
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.frameEdge;
    ctx.lineWidth = 0.012;
    ctx.stroke();
    // Eight bolts hold it to the bulkhead.
    ctx.fillStyle = mood.dark ? "#4a5262" : "#7a8494";
    for (let k = 0; k < 8; k++) {
      const a = Math.PI / 8 + (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r - 0.035), Math.sin(a) * (r - 0.035), 0.014, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/**
 * Twenty-four status lights round the board. Idle they glow a calm green,
 * one breathing; a bullseye sends a wave of white round the ring and back;
 * a win turns them all the winner's colour, pulsing.
 */
function paintStatusLights(ctx: Ctx, camera: Camera, mood: BulkheadMood) {
  const { count, radius } = STATUS_RING;
  const t = mood.sinceBullseye;
  if (t !== null && t < 1.8 && mood.winAge === null) paintPing(ctx, camera, mood, t);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.PI / 2;
    const p = camera.project(boardPoint(vec(BOARD_CENTRE.x, BOARD_CENTRE.y, BULKHEAD_Z - 0.015), Math.cos(a) * radius, Math.sin(a) * radius));
    let colour = "#4dff88";
    let strength = mood.dark ? 0.55 : 0.45;
    if (!mood.reducedMotion && i === Math.floor(mood.time * 0.8) % count) strength = 0.9;
    if (mood.winnerColour && mood.winAge !== null) {
      colour = mood.winnerColour;
      strength = mood.reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(mood.winAge * 6 + i * 0.5);
    } else if (t !== null && t < 2.4) {
      // The wave runs round twice, the lit light white and its tail fading to cyan.
      const head = (t / 1.2) * count;
      const behind = (head - i + count * 4) % count;
      const lit = mood.reducedMotion ? 1 : Math.max(0, 1 - behind / 6);
      if (lit > 0) {
        colour = lit > 0.8 ? "#ffffff" : "#7fe8ff";
        strength = 0.5 + lit * 0.5;
      }
    }
    const r = Math.max(1.8, p.scale * 0.028);
    glow(ctx, p.x, p.y, r * 5, rgbOf(colour), strength * (mood.dark ? 0.55 : 0.4));
    ctx.fillStyle = "#14181e";
    ctx.fillRect(p.x - r * 1.3, p.y - r * 1.3, r * 2.6, r * 2.6);
    ctx.fillStyle = mixHex(mixHex("#1a2a22", colour, 0.35 + strength * 0.65), "#ffffff", strength > 0.85 ? 0.35 : 0);
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
}

/** A bullseye's ping: the ring flares, and rings of light run out across the padding like sonar. */
function paintPing(ctx: Ctx, camera: Camera, mood: ModuleMood, t: number) {
  const ring = BOARD_RADIUS * STATUS_RING.radius;
  inPlane(ctx, camera, mood.dpr, vec(BOARD_CENTRE.x, BOARD_CENTRE.y, BULKHEAD_Z - 0.012), () => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const flare = Math.max(0, 1 - t / 1.2);
    ctx.strokeStyle = `rgba(140,230,255,${0.55 * flare})`;
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    ctx.arc(0, 0, ring, 0, Math.PI * 2);
    ctx.stroke();
    if (!mood.reducedMotion)
      for (const delay of [0, 0.25, 0.5]) {
        const age = t - delay;
        if (age <= 0) continue;
        const fade = Math.max(0, 1 - age / 1.1);
        ctx.strokeStyle = `rgba(170,240,255,${0.5 * fade})`;
        ctx.lineWidth = 0.035 * fade + 0.01;
        ctx.beginPath();
        ctx.arc(0, 0, ring + age * 1.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    ctx.restore();
  });
}
