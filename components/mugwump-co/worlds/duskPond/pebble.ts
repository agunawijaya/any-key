import type { Cell } from "@/lib/mugwump-co/grid";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { arrivesAt, clamp01, FLIGHT, rippleReach, wavefront } from "../shared/motion";
import { drawTag } from "../shared/tag";
import { scatter } from "../fieldGuide/noise";
import type { ProbeMark, Scene } from "../world";
import { cellGround, cellPoint, project, scaleAt, squashAt, type PondCamera } from "./camera";
import type { PondPalette } from "./palette";
import { pathHalfWidth, type Water } from "./water";

/*
 * The pebble on the pond. It arcs in from the pouch on the card, its shadow
 * racing it across the water, and goes in with a crown of lit droplets. Then
 * real ripples spread: a dark trough and a pale crest, one ring for each
 * mugwump still hiding, slowing as they spread and stopping at its distance,
 * where the ring keeps its colour and a tag with the number. Where a ring
 * crosses the orb's path on the water it breaks the gold into rings of gold.
 * Older throws leave a cork float bobbing where they went in, and their rings
 * as faint threads.
 */

const reachOf = rippleReach;

export type Box = { x: number; y: number; w: number; h: number };

/** `tags` collects the number tags placed so far this frame, so later ones find a clear spot. */
/** `labels`, when given, takes the number tags, so they can be laid over everything drawn later. */
export type PondStage = { ctx: CanvasRenderingContext2D; cam: PondCamera; pal: PondPalette; u: number; water: Water; fonts: { body: string; title: string }; tags?: Box[]; labels?: CanvasRenderingContext2D };

type Ring = { centre: { sx: number; sy: number }; radius: number; colour: string; settled: number; spreading: number; label: string; individual: number };

/** A circle on the water stroked in short arcs, each as wide as its depth allows. */
export function strokeGroundRing(ctx: CanvasRenderingContext2D, cam: PondCamera, sx: number, sy: number, r: number, width: number, colour: string, segments = 24) {
  if (r <= 0.001) return;
  ctx.strokeStyle = colour;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const mid = sy + Math.sin((a0 + a1) / 2) * r;
    ctx.lineWidth = Math.max(0.6, (width * scaleAt(cam, mid)) / cam.across);
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = a0 + ((a1 - a0) * k) / 6;
      const p = project(cam, sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      if (k) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    ctx.stroke();
  }
}

function ringsOf(stage: PondStage, probe: ProbeMark, since: number, scene: Scene, colours: (i: number) => string): Ring[] {
  const { cam } = stage;
  const reach = reachOf(probe);
  const centre = cellGround(cam, probe.at);
  const unit = 10 / cam.size;
  return probe.marks
    .filter((m) => m.kind === "clue")
    .map((m) => {
      const d = m.value as number;
      const arrived = scene.reduced || since >= arrivesAt(reach, d);
      return {
        centre,
        radius: (scene.reduced ? d : Math.min(wavefront(reach, since), d)) * unit,
        colour: colours(m.individual),
        settled: scene.reduced ? clamp01(since / 0.4) : clamp01((since - arrivesAt(reach, d)) / 0.7),
        spreading: arrived ? 0 : 1,
        label: m.text,
        individual: m.individual,
      };
    });
}

/** The latest throw, live. `from` is where the pebble leaves the card. */
export function drawLivePebble(stage: PondStage, probe: ProbeMark, scene: Scene, from: Pt, colours: (i: number) => string) {
  const { cam } = stage;
  const t = scene.now - probe.time;
  const flight = scene.reduced ? 0 : FLIGHT;
  const since = t - flight;
  const target = cellPoint(cam, probe.at);
  if (since <= 0) {
    drawFlight(stage, from, probe.at, clamp01(t / FLIGHT));
    return;
  }
  const rings = ringsOf(stage, probe, since, scene, colours);
  const reach = reachOf(probe);
  const unit = 10 / cam.size;
  const front = scene.reduced ? 0 : wavefront(reach, since) * unit;
  // The front is a train of crests, the first the strongest, fading as it travels.
  const train: { centre: { sx: number; sy: number }; radius: number; strength: number }[] = [];
  if (!scene.reduced && since < 4.8) {
    // Longer waves run ahead, so the crests crowd together towards the back; the packet swells in its middle.
    const fade = clamp01(1 - since / 4.8);
    const crests = 6;
    let r = front;
    for (let k = 0; k < crests; k++) {
      r -= (0.22 - 0.022 * k) * unit;
      const swell = Math.pow(Math.sin((Math.PI * (k + 1)) / (crests + 1)), 1.1);
      if (r > 0) train.push({ centre: cellGround(cam, probe.at), radius: r, strength: fade * swell });
    }
    train.forEach((crest) => ripple(stage, crest.centre, crest.radius, 0.6 * crest.strength));
  }
  // A ring that has stopped calms down to its coloured thread and a faint crest.
  rings.forEach((ring) => ripple(stage, ring.centre, ring.radius, ring.spreading ? 1 : 0.25 + 0.75 * (1 - ring.settled)));
  goldInPath(stage, [...rings.map((r) => ({ centre: r.centre, radius: r.radius, strength: r.spreading ? 1 : 1 - 0.55 * r.settled })), ...train]);
  rings.forEach((ring) => colourThread(stage, ring.centre, ring.radius, ring.colour, ring.spreading ? 0.45 : 0.45 + 0.5 * ring.settled));
  rings.forEach((ring) => {
    if (ring.settled > 0) tag(stage, ring, ring.settled);
  });
  if (!scene.reduced) {
    splash(stage, target, since, scaleAt(cam, cellGround(cam, probe.at).sy));
    drawFlightTrail(stage, from, probe.at, clamp01(1 - since / 2) * 0.6);
  }
  drawFloat(stage, probe.at, probe.number, scene.now, scene.reduced, clamp01(since / 0.6));
}

/** An earlier throw: its float, its rings as quiet coloured threads, tagged if it is the one before last. */
export function drawOldPebble(stage: PondStage, probe: ProbeMark, quiet: boolean, scene: Scene, colours: (i: number) => string) {
  const rings = ringsOf(stage, probe, 99, scene, colours);
  stage.ctx.save();
  if (quiet) stage.ctx.globalAlpha *= 0.4;
  rings.forEach((ring) => {
    ripple(stage, ring.centre, ring.radius, 0.2);
    colourThread(stage, ring.centre, ring.radius, ring.colour, 0.75);
  });
  if (!quiet) rings.forEach((ring) => tag(stage, ring, 1));
  stage.ctx.restore();
}

/** A ripple: the dark trough just inside, the pale crest on the line. */
function ripple(stage: PondStage, centre: { sx: number; sy: number }, r: number, strength: number) {
  const { ctx, cam, pal, u } = stage;
  ctx.save();
  ctx.lineCap = "round";
  strokeGroundRing(ctx, cam, centre.sx, centre.sy, Math.max(0, r - 0.06), 3.6 * u, rgba(pal.trough, 0.22 * strength));
  strokeGroundRing(ctx, cam, centre.sx, centre.sy, r, 1.8 * u, rgba(pal.crest, 0.6 * strength));
  ctx.restore();
}

/** A mugwump's colour along its ring: the thread that stays. */
function colourThread(stage: PondStage, centre: { sx: number; sy: number }, r: number, colour: string, alpha: number) {
  const { ctx, cam, pal, u } = stage;
  ctx.save();
  ctx.lineCap = "round";
  // By night a wide faint stroke under the thread makes its glow (cheaper than a blurred shadow).
  if (pal.night) strokeGroundRing(ctx, cam, centre.sx, centre.sy, r, 9 * u, rgba(colour, alpha * 0.22));
  strokeGroundRing(ctx, cam, centre.sx, centre.sy, r, 2.6 * u, rgba(colour, alpha));
  ctx.restore();
}

/**
 * Where rings cross the orb's path: the troughs darken the gold and the crests
 * pick it up and carry it round, so the path breaks into rings of gold.
 */
function goldInPath(stage: PondStage, all: { centre: { sx: number; sy: number }; radius: number; strength: number }[]) {
  const { ctx, cam, pal, u, water } = stage;
  if (!all.length) return;
  // Darken the path inside each crest, so the old gold seems pushed aside.
  ctx.save();
  clipToPath(stage);
  ctx.lineCap = "round";
  all.forEach((ring) => strokeGroundRing(ctx, cam, ring.centre.sx, ring.centre.sy, Math.max(0, ring.radius - 0.075), 6 * u, rgba(pal.trough, 0.26 * ring.strength)));
  ctx.restore();
  // The crests, masked by the path's brightness and laid on as light: a wide warm band and a hot core.
  // Worked on a sheet the size of the path's box only.
  const layer = goldSheet(water, ctx.getTransform().a || 1);
  layer.lineCap = "round";
  all.forEach((ring) => strokeGroundRing(layer, cam, ring.centre.sx, ring.centre.sy, ring.radius, 9 * u, rgba(pal.night ? pal.glitter : "#ffae2e", 0.8 * ring.strength)));
  all.forEach((ring) => strokeGroundRing(layer, cam, ring.centre.sx, ring.centre.sy, ring.radius, 2.6 * u, rgba(pal.night ? pal.glitterCore : "#ffe7a0", ring.strength)));
  layer.save();
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.globalCompositeOperation = "destination-in";
  layer.drawImage(water.mask.canvas, 0, 0);
  layer.restore();
  const { box } = water;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = pal.night ? 1 : 0.9;
  ctx.drawImage(layer.canvas, box.x, box.y, box.w, box.h);
  if (pal.night) {
    ctx.globalAlpha = 0.5;
    ctx.drawImage(layer.canvas, box.x, box.y, box.w, box.h);
  }
  ctx.restore();
}

let gold: HTMLCanvasElement | null = null;

/** A cleared sheet the size of the path's box, drawing in page units. */
function goldSheet(water: Water, dpr: number): CanvasRenderingContext2D {
  gold ??= document.createElement("canvas");
  const { width, height } = water.mask.canvas;
  if (gold.width !== width || gold.height !== height) {
    gold.width = width;
    gold.height = height;
  }
  const layer = gold.getContext("2d")!;
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.globalAlpha = 1;
  layer.globalCompositeOperation = "source-over";
  layer.clearRect(0, 0, width, height);
  layer.setTransform(dpr, 0, 0, dpr, -water.box.x * dpr, -water.box.y * dpr);
  return layer;
}

function clipToPath(stage: PondStage) {
  const { ctx, cam, pal } = stage;
  const bottom = ctx.canvas.height;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let y = cam.shoreY; y <= bottom; y += 12) {
    const hw = pathHalfWidth({ cam, pal }, y) * 1.15;
    left.push({ x: cam.orb.x - hw, y });
    right.push({ x: cam.orb.x + hw, y });
  }
  ctx.beginPath();
  [...left, ...right.reverse()].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
}

/** The number for a ring, on a small tag at a spot round it that stays on the hunting ground and clear of other tags. */
function tag(stage: PondStage, ring: Ring, shown: number) {
  const { ctx, cam, pal, u, fonts } = stage;
  const taken = stage.tags ?? [];
  const preferred = [1.9, 1.25, 2.5, 0.6, -0.6, -1.9, 3.1, -2.6][ring.individual % 8];
  const place = (a: number) => {
    const sx = ring.centre.sx + Math.cos(a) * ring.radius;
    const sy = ring.centre.sy + Math.sin(a) * ring.radius;
    const p = project(cam, sx, sy);
    const s = scaleAt(cam, sy) / cam.across;
    const size = 19 * u * (0.75 + 0.25 * s);
    ctx.font = `700 ${Math.round(size)}px ${fonts.body}`;
    const w = ctx.measureText(ring.label).width + size * 0.9;
    const h = size * 1.35;
    const y = p.y - h * 0.5 - 6 * u * s;
    return { sx, sy, size, box: { x: p.x - w / 2, y: y - h / 2, w, h }, centre: { x: p.x, y } };
  };
  const clear = (box: Box) => taken.every((t) => box.x > t.x + t.w + 3 * u || box.x + box.w < t.x - 3 * u || box.y > t.y + t.h + 3 * u || box.y + box.h < t.y - 3 * u);
  ctx.save();
  let spot = place(preferred);
  let fallback: typeof spot | null = null;
  for (let step = 0; step < 32; step++) {
    const a = preferred + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 0.2;
    const candidate = place(a);
    const inside = candidate.sx > 0.35 && candidate.sx < 9.65 && candidate.sy > 0.3 && candidate.sy < 9.7;
    if (!inside) continue;
    fallback ??= candidate;
    if (clear(candidate.box)) {
      spot = candidate;
      fallback = null;
      break;
    }
  }
  if (fallback) spot = fallback;
  taken.push(spot.box);
  drawTag(stage.labels ?? ctx, { night: pal.night, u, font: fonts.body }, ring.label, { x: spot.centre.x, y: spot.centre.y - (1 - shown) * 6 * u }, ring.colour, spot.size / u, shown);
  ctx.restore();
}

/* ---------- Flight, splash and float ---------- */

function arcPoint(from: Pt, to: Pt, s: number): Pt {
  const lift = Math.hypot(to.x - from.x, to.y - from.y) * 0.35;
  return { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s - Math.sin(Math.PI * s) * lift };
}

function drawFlight(stage: PondStage, from: Pt, at: Cell, t: number) {
  const { ctx, cam, pal, u } = stage;
  const to = cellPoint(cam, at);
  drawFlightTrail(stage, from, at, 1, t);
  const p = arcPoint(from, to, t);
  // Its shadow on the water, catching up from the near side.
  const shadow = { x: from.x + (to.x - from.x) * t, y: Math.max(cam.shoreY, from.y + (to.y - from.y) * Math.pow(t, 0.7)) };
  if (shadow.y > cam.shoreY + 10 * u) {
    ctx.save();
    ctx.fillStyle = rgba(pal.trough, 0.35 * t);
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, 10 * u, 3.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawStone(ctx, pal, p, u * (1 + Math.sin(Math.PI * t) * 0.3));
}

function drawFlightTrail(stage: PondStage, from: Pt, at: Cell, alpha: number, upTo = 1) {
  const { ctx, cam, pal, u } = stage;
  if (alpha <= 0) return;
  const to = cellPoint(cam, at);
  ctx.save();
  ctx.fillStyle = pal.night ? pal.crest : "#fff4dc";
  for (let s = 0; s < upTo; s += 0.025) {
    const p = arcPoint(from, to, s);
    ctx.globalAlpha = alpha * (0.15 + 0.55 * (s / Math.max(0.01, upTo)));
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.7 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A smooth grey pebble, lit on top. */
export function drawStone(ctx: CanvasRenderingContext2D, pal: PondPalette, at: Pt, u: number) {
  const g = ctx.createRadialGradient(at.x - 3 * u, at.y - 3 * u, 0, at.x, at.y, 11 * u);
  g.addColorStop(0, pal.night ? "#c7d2ea" : "#d9cfc4");
  g.addColorStop(0.6, pal.night ? "#5d6a8c" : "#8c8079");
  g.addColorStop(1, pal.night ? "#2a3150" : "#4c4244");
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, 10 * u, 7.5 * u, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(pal.rim, 0.9);
  ctx.lineWidth = 1.6 * u;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, 9 * u, 6.5 * u, -0.25, Math.PI * 1.05, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

/** The crown of water thrown up where the pebble went in, each drop lit by the orb. */
function splash(stage: PondStage, at: Pt, since: number, scale: number) {
  const { ctx, pal, u } = stage;
  if (since > 1.4) return;
  const rand = scatter(6101);
  const k = scale / 90;
  if (since < 0.25) glow(ctx, at.x, at.y - 6 * u, 46 * u * k * (1 - since * 3), pal.glitterCore, 0.8);
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 2.4;
    const speed = (60 + rand() * 90) * u * k;
    const x = at.x + Math.cos(a) * speed * since * 0.8;
    const y = at.y + Math.sin(a) * speed * since + 260 * u * k * since * since;
    if (y > at.y + 2 * u) continue;
    const r = (1.3 + rand() * 2.4) * u * k * (1 - since / 1.4);
    ctx.fillStyle = rgba(rand() < 0.5 ? pal.glitterCore : pal.crest, 0.95 * (1 - since / 1.4));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The column that jumps up in the middle and falls back.
  const column = Math.sin(Math.min(1, since / 0.5) * Math.PI) * 30 * u * k;
  if (column > 0.5) {
    const g = ctx.createLinearGradient(at.x, at.y - column, at.x, at.y);
    g.addColorStop(0, rgba(pal.glitterCore, 0.95));
    g.addColorStop(1, rgba(pal.crest, 0.3));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(at.x, at.y - column / 2, 3.2 * u * k, column / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A cork float where a pebble went in, bobbing, with the throw's number. */
export function drawFloat(stage: Pick<PondStage, "ctx" | "cam" | "pal" | "u" | "fonts">, at: Cell, number: number, now: number, reduced: boolean, shown = 1) {
  const { ctx, cam, pal, u, fonts } = stage;
  const g = cellGround(cam, at);
  const s = scaleAt(cam, g.sy) / cam.across;
  const base = project(cam, g.sx, g.sy);
  const bob = reduced ? 0 : Math.sin(now * 2.2 + number) * 1.6 * u * s;
  const r = 7 * u * s * shown;
  if (r <= 0.3) return;
  ctx.save();
  // Its little ring on the water.
  ctx.strokeStyle = rgba(pal.crest, 0.6);
  ctx.lineWidth = 1.2 * u;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, r * 1.7, r * 1.7 * squashAt(cam, g.sy) * 0.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  const c = { x: base.x, y: base.y - r * 0.7 + bob };
  ctx.fillStyle = pal.night ? "#e8eef8" : "#fff8ee";
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = pal.night ? "#ff7d63" : "#e04a2e";
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.night ? "#ffd9a8" : "#5a2b1d";
  ctx.fillRect(c.x - 0.9 * u * s, c.y - r * 2.1, 1.8 * u * s, r * 1.2);
  ctx.strokeStyle = rgba(pal.rim, 0.85);
  ctx.lineWidth = 1.2 * u * s;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.92, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
  ctx.font = `700 ${Math.round(15 * u * (0.7 + 0.3 * s))}px ${fonts.body}`;
  ctx.lineJoin = "round";
  ctx.strokeStyle = rgba(pal.night ? "#000010" : "#2a1420", 0.85);
  ctx.lineWidth = 3.5 * u;
  ctx.strokeText(String(number), c.x + r * 1.6, c.y + r * 0.6);
  ctx.fillStyle = pal.label;
  ctx.fillText(String(number), c.x + r * 1.6, c.y + r * 0.6);
  ctx.restore();
}
