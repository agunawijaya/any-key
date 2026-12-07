import { boardPoint, withAlpha } from "../../scene/board";
import { planeTransform, vec, type Camera, type Vec3 } from "../../scene/camera";
import { BOARD_CENTRE, BOARD_RADIUS, OPENING } from "../../scene/layout";
import { FONT_STACKS } from "../../fonts";
import { mixColour, paintLanternAt, type LanternMood } from "./lanterns";
import type { FestivalPalette } from "./palette";

/*
 * Our booth: red lacquered posts, a candy-striped valance, a painted counter
 * and the hand-lettered sign on top. The back wall is a starry cloth with a
 * ring of bulbs around the target, and at night a spotlight on the beam.
 */

const { halfWidth: HW, top: TOP, front: FRONT, back: BACK, counter: COUNTER } = OPENING;
const POST = 0.18;
const SIGN = { y0: TOP + 0.24, y1: TOP + 0.98, half: 1.45, z: FRONT - 0.04 };

type Ctx = CanvasRenderingContext2D;

function quad(ctx: Ctx, camera: Camera, pts: Vec3[]) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const q = camera.project(p);
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  });
  ctx.closePath();
}

export type BoothMood = LanternMood & { winnerColour: string | null; winAge: number | null; dpr: number };

/* ---------- Behind the board ---------- */

export function paintBackWall(ctx: Ctx, camera: Camera, pal: FestivalPalette, mood: BoothMood) {
  // Side walls first, in shade.
  ctx.fillStyle = mixColour(pal.backWall, "#000000", 0.45);
  quad(ctx, camera, [vec(-HW, 0, FRONT), vec(-HW, 0, BACK), vec(-HW, TOP, BACK), vec(-HW, TOP, FRONT)]);
  ctx.fill();
  quad(ctx, camera, [vec(HW, 0, FRONT), vec(HW, 0, BACK), vec(HW, TOP, BACK), vec(HW, TOP, FRONT)]);
  ctx.fill();

  ctx.save();
  planeTransform(ctx, camera, vec(0, TOP / 2, BACK), vec(1, 0, 0), vec(0, 1, 0), mood.dpr);
  const h = TOP / 2;
  ctx.fillStyle = pal.backWall;
  ctx.fillRect(-HW, -h, HW * 2, TOP);
  // Draped cloth: soft vertical folds.
  for (let x = -HW; x < HW; x += 0.32) {
    const fold = ctx.createLinearGradient(x, 0, x + 0.32, 0);
    fold.addColorStop(0, "rgba(0,0,0,0.18)");
    fold.addColorStop(0.5, "rgba(255,255,255,0.05)");
    fold.addColorStop(1, "rgba(0,0,0,0.18)");
    ctx.fillStyle = fold;
    ctx.fillRect(x, -h, 0.32, TOP);
  }
  // Little painted stars scattered over the cloth.
  ctx.fillStyle = pal.backWallPattern;
  for (let i = 0; i < 60; i++) {
    const x = -HW + ((i * 0.618) % 1) * HW * 2;
    const y = -h + ((i * 0.377 + 0.13) % 1) * TOP;
    star(ctx, x, y, 0.045 + (i % 3) * 0.012);
  }
  ctx.restore();

  // The light on the wall: a warm pool around the board at night, the awning's shade by day.
  const centre = camera.project(BOARD_CENTRE);
  const r = BOARD_RADIUS * 2.6 * centre.scale;
  if (mood.dark) {
    const pool = ctx.createRadialGradient(centre.x, centre.y - r * 0.15, r * 0.2, centre.x, centre.y, r * 1.3);
    pool.addColorStop(0, "rgba(255,214,150,0.32)");
    pool.addColorStop(1, "rgba(255,214,150,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = pool;
    ctx.fillRect(centre.x - r * 1.3, centre.y - r * 1.3, r * 2.6, r * 2.6);
    ctx.globalCompositeOperation = "source-over";
    const dim = ctx.createRadialGradient(centre.x, centre.y, r * 0.8, centre.x, centre.y, r * 2.4);
    dim.addColorStop(0, "rgba(5,4,14,0)");
    dim.addColorStop(1, "rgba(5,4,14,0.55)");
    ctx.fillStyle = dim;
    quad(ctx, camera, [vec(-HW, 0, BACK), vec(HW, 0, BACK), vec(HW, TOP, BACK), vec(-HW, TOP, BACK)]);
    ctx.fill();
  } else {
    const top = camera.project(vec(0, TOP, BACK));
    const shade = ctx.createLinearGradient(0, top.y, 0, top.y + 0.9 * top.scale);
    shade.addColorStop(0, "rgba(10,20,30,0.45)");
    shade.addColorStop(1, "rgba(10,20,30,0)");
    ctx.fillStyle = shade;
    quad(ctx, camera, [vec(-HW, TOP - 0.9, BACK), vec(HW, TOP - 0.9, BACK), vec(HW, TOP, BACK), vec(-HW, TOP, BACK)]);
    ctx.fill();
  }
  paintMarquee(ctx, camera, mood);
}

function star(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.42;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/** A ring of bulbs on the wall around the board; they chase when the crowd is excited. */
function paintMarquee(ctx: Ctx, camera: Camera, mood: BoothMood) {
  const count = 28;
  const chase = mood.excitement > 0.3;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const p = camera.project(boardPoint(BOARD_CENTRE, Math.cos(a) * 1.38, Math.sin(a) * 1.38));
    const r = Math.max(1.2, 0.028 * p.scale);
    const on = chase ? Math.sin(i * 1.1 - mood.time * 14) > 0 : mood.dark ? Math.sin(i * 2.7 + mood.time * 0.8) > -0.85 : false;
    if (mood.dark || on) {
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5);
      g.addColorStop(0, on ? "rgba(255,230,170,0.65)" : "rgba(255,200,130,0.15)");
      g.addColorStop(1, "rgba(255,200,130,0)");
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r * 5, p.y - r * 5, r * 10, r * 10);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.fillStyle = on ? "#fff6dc" : mood.dark ? "#a57a4c" : "#f6ecd8";
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(60,30,10,0.5)";
    ctx.lineWidth = Math.max(0.5, r * 0.25);
    ctx.stroke();
  }
}

/* ---------- In front of the board ---------- */

export function paintBoothFront(ctx: Ctx, camera: Camera, pal: FestivalPalette, mood: BoothMood) {
  if (mood.dark) paintSpotBeam(ctx, camera);
  paintCounter(ctx, camera, pal, mood);
  for (const side of [-1, 1]) paintPost(ctx, camera, pal, side);
  paintValance(ctx, camera, pal, mood);
  paintSign(ctx, camera, pal, mood);
  for (const side of [-1, 1]) paintLanternAt(ctx, camera, vec(side * (HW + 0.05), TOP - 0.05, FRONT - 0.18), pal.lanterns[side < 0 ? 0 : 2], 1.25, mood, side * 1.7);
}

function paintPost(ctx: Ctx, camera: Camera, pal: FestivalPalette, side: number) {
  const inner = side * HW;
  const outer = side * (HW + POST);
  // The inner face, which we see at an angle.
  ctx.fillStyle = pal.postShade;
  quad(ctx, camera, [vec(inner, 0, FRONT), vec(inner, 0, FRONT + POST), vec(inner, TOP + 0.24, FRONT + POST), vec(inner, TOP + 0.24, FRONT)]);
  ctx.fill();
  const a = camera.project(vec(Math.min(inner, outer), 0, FRONT));
  const b = camera.project(vec(Math.max(inner, outer), TOP + 0.24, FRONT));
  const g = ctx.createLinearGradient(a.x, 0, b.x, 0);
  g.addColorStop(0, side < 0 ? pal.postShade : pal.post);
  g.addColorStop(0.45, mixColour(pal.post, "#ffffff", 0.18));
  g.addColorStop(1, side < 0 ? pal.post : pal.postShade);
  ctx.fillStyle = g;
  ctx.fillRect(a.x, b.y, b.x - a.x, a.y - b.y);
  // Gold bands.
  ctx.fillStyle = pal.trim;
  for (const y of [0.25, 0.32, TOP - 0.18, TOP - 0.11]) {
    const p = camera.project(vec(0, y, FRONT));
    ctx.fillRect(a.x, p.y, b.x - a.x, Math.max(1, 0.03 * p.scale));
  }
}

function paintCounter(ctx: Ctx, camera: Camera, pal: FestivalPalette, mood: BoothMood) {
  // The ledge's top, seen from above, then the painted front panel.
  ctx.fillStyle = mixColour(pal.counter, "#ffffff", mood.dark ? 0.05 : 0.2);
  quad(ctx, camera, [vec(-HW - POST, COUNTER, FRONT - 0.12), vec(HW + POST, COUNTER, FRONT - 0.12), vec(HW, COUNTER, FRONT + 0.2), vec(-HW, COUNTER, FRONT + 0.2)]);
  ctx.fill();
  ctx.fillStyle = mixColour(pal.counter, "#000000", 0.25);
  quad(ctx, camera, [vec(-HW - POST, COUNTER, FRONT - 0.12), vec(HW + POST, COUNTER, FRONT - 0.12), vec(HW + POST, COUNTER - 0.07, FRONT - 0.12), vec(-HW - POST, COUNTER - 0.07, FRONT - 0.12)]);
  ctx.fill();

  ctx.save();
  planeTransform(ctx, camera, vec(0, (COUNTER - 0.07) / 2, FRONT - 0.1), vec(1, 0, 0), vec(0, 1, 0), mood.dpr);
  const h = (COUNTER - 0.07) / 2;
  ctx.fillStyle = pal.counterPanel;
  ctx.fillRect(-HW, -h, HW * 2, h * 2);
  // A gold zigzag border and a row of painted rings, our booth's own pattern.
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 0.025;
  ctx.strokeRect(-HW + 0.08, -h + 0.08, HW * 2 - 0.16, h * 2 - 0.16);
  ctx.beginPath();
  for (let x = -HW + 0.14, i = 0; x <= HW - 0.14; x += 0.12, i++) {
    const y = -h + 0.2 + (i % 2 ? 0.07 : 0);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const rings = ["#f4b72f", "#e0533d", "#f3e3c3", "#1c7774"];
  for (let i = 0; i < 7; i++) {
    const x = -HW + 0.4 + i * ((HW * 2 - 0.8) / 6);
    for (let r = 3; r >= 0; r--) {
      ctx.fillStyle = rings[r];
      ctx.beginPath();
      ctx.arc(x, 0.12, 0.05 + r * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (mood.dark) {
    ctx.fillStyle = "rgba(4,3,12,0.45)";
    ctx.fillRect(-HW, -h, HW * 2, h * 2);
  }
  ctx.restore();
}

function paintValance(ctx: Ctx, camera: Camera, pal: FestivalPalette, mood: BoothMood) {
  const stripes = 14;
  const hemY = TOP - 0.36;
  const z0 = FRONT - 0.02;
  const z1 = FRONT - 0.32;
  // The beam behind it.
  ctx.fillStyle = pal.post;
  quad(ctx, camera, [vec(-HW - POST, TOP, z0), vec(HW + POST, TOP, z0), vec(HW + POST, TOP + 0.24, z0), vec(-HW - POST, TOP + 0.24, z0)]);
  ctx.fill();
  for (let i = 0; i < stripes; i++) {
    const x0 = -HW - POST + ((HW + POST) * 2 * i) / stripes;
    const x1 = -HW - POST + ((HW + POST) * 2 * (i + 1)) / stripes;
    const a = camera.project(vec(x0, TOP + 0.12, z0));
    const b = camera.project(vec(x1, TOP + 0.12, z0));
    const c = camera.project(vec(x1, hemY, z1));
    const d = camera.project(vec(x0, hemY, z1));
    const mid = camera.project(vec((x0 + x1) / 2, hemY - 0.14, z1));
    ctx.fillStyle = i % 2 === 0 ? pal.awningA : pal.awningB;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.quadraticCurveTo(mid.x, mid.y + (mid.y - c.y) * 0.4, d.x, d.y);
    ctx.closePath();
    ctx.fill();
    // Shading: the cloth bellies out, lighter at the top.
    const g = ctx.createLinearGradient(0, a.y, 0, mid.y);
    g.addColorStop(0, "rgba(255,255,255,0.1)");
    g.addColorStop(1, mood.dark ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.12)");
    ctx.fillStyle = g;
    ctx.fill();
    // A gold tassel at each scallop's point.
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = Math.max(1, 0.012 * mid.scale);
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y + (mid.y - c.y) * 0.25);
    ctx.lineTo(mid.x, mid.y + 0.1 * mid.scale);
    ctx.stroke();
    ctx.fillStyle = pal.trim;
    ctx.beginPath();
    ctx.arc(mid.x, mid.y + 0.11 * mid.scale, Math.max(1, 0.018 * mid.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  if (mood.dark) {
    // A string of small bulbs under the hem.
    for (let i = 0; i <= 20; i++) {
      const x = -HW + (HW * 2 * i) / 20;
      const p = camera.project(vec(x, hemY - 0.2 - Math.sin((i / 20) * Math.PI) * 0.05, z1 + 0.02));
      const r = Math.max(1, 0.022 * p.scale);
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 6);
      g.addColorStop(0, "rgba(255,220,150,0.5)");
      g.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r * 6, p.y - r * 6, r * 12, r * 12);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#fff3d0";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintSign(ctx: Ctx, camera: Camera, pal: FestivalPalette, mood: BoothMood) {
  const cy = (SIGN.y0 + SIGN.y1) / 2;
  const h = (SIGN.y1 - SIGN.y0) / 2;
  const flood = mood.winnerColour && mood.winAge !== null ? Math.min(1, mood.winAge / 0.5) : 0;
  ctx.save();
  planeTransform(ctx, camera, vec(0, cy, SIGN.z), vec(1, 0, 0), vec(0, 1, 0), mood.dpr);
  // Board with a scalloped top and a gold frame.
  const board = flood > 0 && mood.winnerColour ? mixColour(pal.signBoard, mood.winnerColour, flood * 0.85) : pal.signBoard;
  ctx.fillStyle = board;
  ctx.beginPath();
  ctx.moveTo(-SIGN.half, h);
  ctx.lineTo(-SIGN.half, -h * 0.55);
  ctx.quadraticCurveTo(-SIGN.half * 0.5, -h * 1.05, 0, -h * 1.25);
  ctx.quadraticCurveTo(SIGN.half * 0.5, -h * 1.05, SIGN.half, -h * 0.55);
  ctx.lineTo(SIGN.half, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 0.05;
  ctx.stroke();
  ctx.strokeStyle = withAlpha("#ffffff", 0.25);
  ctx.lineWidth = 0.012;
  ctx.stroke();

  // Bulbs along the frame.
  const bulbs: [number, number][] = [];
  for (let i = 0; i <= 12; i++) bulbs.push([-SIGN.half + (SIGN.half * 2 * i) / 12, h - 0.03]);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = -SIGN.half + t * SIGN.half * 2;
    const y = t < 0.5 ? -h * 0.55 - (h * 0.7) * Math.sin(t * Math.PI) : -h * 0.55 - (h * 0.7) * Math.sin(t * Math.PI);
    bulbs.push([x, y + 0.02]);
  }
  bulbs.forEach(([x, y], i) => {
    const on = mood.dark || flood > 0 ? (flood > 0 ? Math.sin(i * 0.9 - mood.time * 12) > -0.3 : true) : false;
    if (on) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 0.12);
      g.addColorStop(0, "rgba(255,236,180,0.75)");
      g.addColorStop(1, "rgba(255,210,140,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 0.12, y - 0.12, 0.24, 0.24);
    }
    ctx.fillStyle = on ? "#fff7de" : "#f1e2c4";
    ctx.beginPath();
    ctx.arc(x, y, 0.028, 0, Math.PI * 2);
    ctx.fill();
  });

  // The lettering, hand-painted with a drop shadow.
  ctx.scale(0.01, 0.01);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.round(h * 120)}px ${FONT_STACKS.sign}`;
  ctx.fillStyle = flood > 0 ? "rgba(20,10,10,0.5)" : pal.signShadow;
  ctx.fillText("Dart Dare", 3.5, -h * 12 + 4);
  ctx.fillStyle = pal.signInk;
  if (mood.dark) {
    ctx.shadowColor = "rgba(255,220,150,0.7)";
    ctx.shadowBlur = 14 * mood.dpr;
  }
  ctx.fillText("Dart Dare", 0, -h * 12);
  ctx.restore();
}

/** The spotlight's beam from the lamp on the beam down to the board, with dust in it. */
function paintSpotBeam(ctx: Ctx, camera: Camera) {
  const lamp = camera.project(vec(0, TOP - 0.05, FRONT + 0.05));
  const board = camera.project(BOARD_CENTRE);
  const r = BOARD_RADIUS * 1.35 * board.scale;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(lamp.x, lamp.y, board.x, board.y + r);
  g.addColorStop(0, "rgba(255,236,190,0.09)");
  g.addColorStop(1, "rgba(255,236,190,0.01)");
  ctx.fillStyle = g;
  // Nested cones, each a little wider and fainter, so the beam has soft edges.
  for (let k = 0; k < 5; k++) {
    const spread = 0.55 + k * 0.14;
    ctx.beginPath();
    ctx.moveTo(lamp.x - 0.05 * lamp.scale * (1 + k * 0.3), lamp.y);
    ctx.lineTo(lamp.x + 0.05 * lamp.scale * (1 + k * 0.3), lamp.y);
    ctx.lineTo(board.x + r * spread, board.y + r * 0.35);
    ctx.lineTo(board.x - r * spread, board.y + r * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // The lamp itself.
  ctx.fillStyle = "#1d1a22";
  ctx.beginPath();
  ctx.ellipse(lamp.x, lamp.y, 0.1 * lamp.scale, 0.06 * lamp.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6dc";
  ctx.beginPath();
  ctx.ellipse(lamp.x, lamp.y + 0.03 * lamp.scale, 0.07 * lamp.scale, 0.025 * lamp.scale, 0, 0, Math.PI * 2);
  ctx.fill();
}
