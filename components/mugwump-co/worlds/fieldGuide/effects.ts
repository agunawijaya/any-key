import { arc, bezier, blob, glow, inkLine, rgba, scratchLayer, stamp, tracePath, wash, type Pt } from "./ink";
import { noise1, noise2, scatter } from "./noise";
import type { FieldPalette } from "./palette";

/*
 * What the tools do to the page: the pebble's arc and splash, ink rings that
 * spread and stop at a distance, fireflies drawn to where rings cross, the
 * weathervane and the wash that fades the ground it has ruled out.
 */

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/* ---------- The pebble ---------- */

/** A pebble in flight from `from` to `to`; `t` runs 0 to 1 over the flight. Leaves a dotted trail. */
export function drawPebbleFlight(ctx: CanvasRenderingContext2D, from: Pt, to: Pt, t: number, palette: FieldPalette, u: number, trailAlpha = 1) {
  const lift = Math.hypot(to.x - from.x, to.y - from.y) * 0.32;
  const at = (s: number) => ({ x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s - Math.sin(Math.PI * s) * lift });
  ctx.save();
  ctx.fillStyle = palette.inkSoft;
  const shown = Math.min(1, t);
  for (let s = 0; s < shown; s += 0.022) {
    const p = at(s);
    ctx.globalAlpha = trailAlpha * (0.25 + 0.5 * (s / Math.max(0.01, shown)));
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.6 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (t < 1) drawPebble(ctx, at(t), palette, u, 1 + Math.sin(Math.PI * t) * 0.35);
}

export function drawPebble(ctx: CanvasRenderingContext2D, at: Pt, palette: FieldPalette, u: number, size = 1) {
  const shape = blob(at.x, at.y, 9 * u * size, 6.5 * u * size, 77, 0.12, 20);
  wash(ctx, shape, palette.stone, { alpha: 1, bleed: 0.6 * u, seed: 78, coats: 2, rim: 0.4 });
  inkLine(ctx, shape, { color: palette.ink, width: 1.6 * u, wobble: 0.3, seed: 79 });
  inkLine(ctx, arc(at.x - 2 * u * size, at.y - 1.5 * u * size, 3.5 * u * size, 2 * u * size, Math.PI * 1.1, Math.PI * 1.6, 6), { color: palette.night ? "#ffffff" : "#fffaf0", width: 1.4 * u, wobble: 0.1, seed: 80 });
}

/** Ink spattered up and out from the impact; `t` is seconds since the pebble landed. */
export function drawSplash(ctx: CanvasRenderingContext2D, at: Pt, t: number, palette: FieldPalette, cell: number, u: number) {
  if (t < 0 || t > 1.6) return;
  const rand = scatter(91);
  ctx.save();
  ctx.fillStyle = palette.night ? palette.ink : palette.waterDeep;
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 2.6;
    const speed = cell * (0.9 + rand() * 0.9);
    const x = at.x + Math.cos(a) * speed * t;
    const y = at.y + Math.sin(a) * speed * t * 0.8 + cell * 2.2 * t * t;
    const r = (1.2 + rand() * 2.4) * u * (1 - t / 1.6);
    if (y > at.y + cell * 0.15) continue;
    ctx.globalAlpha = 0.85 * (1 - t / 1.6);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The crown of the splash, a quick ink flick that fades.
  const crown = clamp01(1 - t / 0.5);
  if (crown > 0) {
    for (let k = 0; k < 7; k++) {
      const a = Math.PI + (k / 6) * Math.PI;
      const l = cell * 0.28 * easeOut(t / 0.25);
      inkLine(ctx, [{ x: at.x + Math.cos(a) * 6 * u, y: at.y + Math.sin(a) * 3 * u }, { x: at.x + Math.cos(a) * l, y: at.y + Math.sin(a) * l * 0.9 }], {
        color: palette.ink,
        width: 1.6 * u,
        wobble: 0.3,
        seed: 92 + k,
        taper: true,
        alpha: crown,
      });
    }
  }
}

/* ---------- Ripple rings ---------- */

export type RippleRing = {
  centre: Pt;
  /** Current radius in pixels. */
  radius: number;
  colour: string;
  /** 0 while spreading; rises to 1 once the ring has stopped at its distance. */
  settled: number;
  /** The distance written beside the ring once it stops. */
  label: string | null;
  /** Where round the ring the label is written, radians (screen). */
  labelAngle: number;
  /** Older tosses' rings are kept, but quieter. */
  faded?: boolean;
  seed: number;
};

export function drawRippleRing(ctx: CanvasRenderingContext2D, ring: RippleRing, palette: FieldPalette, u: number, hand: string) {
  const { centre, radius, colour } = ring;
  if (radius <= 1) return;
  const quiet = ring.faded ? 0.5 : 1;
  const spreading = 1 - ring.settled;
  ctx.save();
  // A tinted band just inside the ring, like water lifted by the wave.
  const band = Math.min(radius, 18 * u);
  const g = ctx.createRadialGradient(centre.x, centre.y, Math.max(0, radius - band), centre.x, centre.y, radius);
  g.addColorStop(0, rgba(colour, 0));
  g.addColorStop(1, rgba(colour, (0.05 + 0.1 * spreading) * quiet * (palette.night ? 1.4 : 1)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
  ctx.fill();
  if (palette.night) {
    ctx.shadowColor = rgba(colour, 0.9);
    ctx.shadowBlur = 8 * u;
  }
  const circle = arc(centre.x, centre.y, radius, radius, ring.seed, ring.seed + Math.PI * 2, Math.max(40, Math.round(radius / 4)));
  inkLine(ctx, circle, { color: colour, width: (ring.faded ? 1.6 : 2.6 + 0.6 * spreading) * u, wobble: 0.9 * u, seed: ring.seed, alpha: ring.faded ? 0.55 : 0.95 });
  // Echoes trailing the leading ring while it still spreads.
  for (let k = 1; k <= 2 && spreading > 0; k++) {
    const r = radius - k * 15 * u;
    if (r <= 4) continue;
    inkLine(ctx, arc(centre.x, centre.y, r, r, ring.seed + k, ring.seed + k + Math.PI * 2, 48), {
      color: colour,
      width: (1.3 - k * 0.3) * u,
      wobble: 0.7 * u,
      seed: ring.seed + 10 * k,
      alpha: (0.35 / k) * spreading,
    });
  }
  ctx.restore();
  if (ring.label && ring.settled > 0) drawRingLabel(ctx, ring, palette, u, hand);
}

function drawRingLabel(ctx: CanvasRenderingContext2D, ring: RippleRing, palette: FieldPalette, u: number, hand: string) {
  const a = ring.labelAngle;
  const write = easeOut(ring.settled * 1.6);
  const edge = { x: ring.centre.x + Math.cos(a) * ring.radius, y: ring.centre.y + Math.sin(a) * ring.radius };
  const out = 20 * u;
  const at = { x: edge.x + Math.cos(a) * out, y: edge.y + Math.sin(a) * out };
  ctx.save();
  ctx.globalAlpha = ring.faded ? 0.7 : 1;
  inkLine(ctx, [edge, { x: edge.x + Math.cos(a) * out * 0.6 * write, y: edge.y + Math.sin(a) * out * 0.6 * write }], { color: ring.colour, width: 1.4 * u, wobble: 0.2, seed: ring.seed + 3, taper: true });
  ctx.font = `${Math.round((ring.faded ? 26 : 32) * u)}px ${hand}`;
  ctx.textAlign = Math.cos(a) > 0.3 ? "left" : Math.cos(a) < -0.3 ? "right" : "center";
  ctx.textBaseline = "middle";
  const text = ring.label!;
  const shown = text.slice(0, Math.ceil(text.length * write));
  ctx.lineJoin = "round";
  ctx.strokeStyle = rgba(palette.paper, 0.85);
  ctx.lineWidth = 6 * u;
  ctx.strokeText(shown, at.x, at.y);
  if (palette.night) {
    ctx.shadowColor = rgba(ring.colour, 0.8);
    ctx.shadowBlur = 6 * u;
  }
  ctx.fillStyle = ring.colour;
  ctx.fillText(shown, at.x, at.y);
  ctx.restore();
}

/* ---------- Fireflies ---------- */

export type FireflySwarm = {
  /** Where they gather: the centre of a candidate cell. */
  home: Pt;
  /** Seconds since they set off. */
  age: number;
  count: number;
  seed: number;
  /** How far they wander from home when they arrive, in pixels. */
  spread: number;
  /** Where they come from. */
  origin: Pt;
  colour: string;
};

export function drawFireflies(ctx: CanvasRenderingContext2D, swarm: FireflySwarm, palette: FieldPalette, u: number) {
  if (swarm.age <= 0) return;
  const rand = scatter(swarm.seed);
  // The lit cell first, so the flies sit over it.
  const lit = easeOut(swarm.age / 1.0);
  glow(ctx, swarm.home.x, swarm.home.y, swarm.spread * 2.4, swarm.colour, (palette.night ? 0.55 : 0.32) * lit);
  glow(ctx, swarm.home.x, swarm.home.y, swarm.spread * 1.2, palette.firefly, (palette.night ? 0.5 : 0.35) * lit);
  for (let i = 0; i < swarm.count; i++) {
    const delay = rand() * 0.3;
    const start = { x: swarm.origin.x + (rand() - 0.5) * 160 * u, y: swarm.origin.y + (rand() - 0.5) * 160 * u };
    const phase = rand() * Math.PI * 2;
    const orbit = swarm.spread * (0.45 + rand() * 0.6);
    const speed = (0.8 + rand() * 1.2) * (rand() < 0.5 ? -1 : 1);
    const t = swarm.age - delay;
    if (t <= 0) continue;
    const arrive = easeOut(t / 0.9);
    const angle = phase + t * speed;
    const target = { x: swarm.home.x + Math.cos(angle) * orbit, y: swarm.home.y + Math.sin(angle) * orbit * 0.7 };
    const bend = Math.sin(Math.PI * arrive) * 40 * u;
    const p = {
      x: start.x + (target.x - start.x) * arrive + noise1(t * 2 + i, swarm.seed) * 4 * u + bend * Math.cos(phase),
      y: start.y + (target.y - start.y) * arrive + noise1(t * 2.3 + i, swarm.seed + 1) * 4 * u - bend * 0.5,
    };
    const flicker = 0.65 + 0.35 * Math.sin(t * 7 + phase * 3);
    drawFirefly(ctx, p, palette, u, flicker);
  }
}

function drawFirefly(ctx: CanvasRenderingContext2D, p: Pt, palette: FieldPalette, u: number, flicker: number) {
  glow(ctx, p.x, p.y, (palette.night ? 22 : 16) * u, palette.firefly, (palette.night ? 0.9 : 0.75) * flicker);
  ctx.save();
  if (!palette.night) {
    // In daylight a firefly is a small ink bug with a lit tail.
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.ellipse(p.x - 2 * u, p.y - 1 * u, 2.6 * u, 1.7 * u, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.inkSoft;
    ctx.lineWidth = 0.9 * u;
    ctx.beginPath();
    ctx.ellipse(p.x - 3 * u, p.y - 4 * u, 2.4 * u, 1.3 * u, -1.0, 0, Math.PI * 2);
    ctx.ellipse(p.x - 0.5 * u, p.y - 4.5 * u, 2.4 * u, 1.3 * u, -0.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = palette.night ? "#ffffff" : "#ffe58a";
  ctx.globalAlpha = flicker;
  ctx.beginPath();
  ctx.arc(p.x + 1 * u, p.y + 0.5 * u, 1.9 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- The weathervane ---------- */

export type VanePose = {
  /** Where the post meets the ground. */
  base: Pt;
  /** The pointer's heading on the map, radians anticlockwise from east. */
  heading: number;
  /** How fast it is turning, radians per second: drawn as ghost pointers. */
  spin: number;
  cell: number;
};

/** The vane's pointer, seen from a little above: north lies up the page and is foreshortened. */
const project = (heading: number, length: number): Pt => ({ x: Math.cos(heading) * length, y: -Math.sin(heading) * length * 0.42 });

export function drawVane(ctx: CanvasRenderingContext2D, pose: VanePose, palette: FieldPalette, u: number, serif: string, tail: { light: string; band: string }) {
  const { base, cell } = pose;
  const top = { x: base.x, y: base.y - cell * 2.5 };
  const crossAt = { x: base.x, y: base.y - cell * 1.85 };
  ctx.save();
  // Its shadow on the ground, thrown east by the morning sun.
  wash(ctx, blob(base.x + cell * 0.55, base.y + cell * 0.08, cell * 0.65, cell * 0.08, 301, 0.2, 24), palette.night ? "#02040f" : "#4b5a3a", { alpha: 0.35, bleed: 2 * u, seed: 302, coats: 2, rim: 0 });
  // A little mound of turned earth where it was planted.
  const mound = arc(base.x, base.y + 2 * u, cell * 0.28, cell * 0.1, Math.PI, Math.PI * 2, 16);
  wash(ctx, [...mound, { x: base.x + cell * 0.28, y: base.y + 3 * u }], palette.meadowDry, { alpha: 0.9, bleed: 1 * u, seed: 303, coats: 2, rim: 0.4 });
  inkLine(ctx, mound, { color: palette.ink, width: 1.5 * u, wobble: 0.4, seed: 304, taper: true });
  // The post.
  const postL = [{ x: base.x - 4.5 * u, y: base.y }, { x: top.x - 2.5 * u, y: top.y }];
  const postR = [{ x: base.x + 4.5 * u, y: base.y }, { x: top.x + 2.5 * u, y: top.y }];
  wash(ctx, [...postL, ...postR.slice().reverse()], palette.bark, { alpha: 0.9, bleed: 0.5 * u, seed: 305, coats: 1, rim: 0.3 });
  if (palette.inkGlow) {
    ctx.shadowColor = rgba(palette.inkGlow, 0.7);
    ctx.shadowBlur = 6 * u;
  }
  inkLine(ctx, postL, { color: palette.ink, width: 1.6 * u, wobble: 0.4, seed: 306 });
  inkLine(ctx, postR, { color: palette.ink, width: 1.6 * u, wobble: 0.4, seed: 307 });
  // The fixed compass cross with its letters.
  const arms: { heading: number; letter: string }[] = [
    { heading: 0, letter: "E" },
    { heading: Math.PI / 2, letter: "N" },
    { heading: Math.PI, letter: "W" },
    { heading: -Math.PI / 2, letter: "S" },
  ];
  ctx.font = `${Math.round(30 * u)}px ${serif}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const arm of arms) {
    const d = project(arm.heading, cell * 0.7);
    inkLine(ctx, [crossAt, { x: crossAt.x + d.x, y: crossAt.y + d.y }], { color: palette.ink, width: 1.8 * u, wobble: 0.3, seed: 310 + arm.letter.charCodeAt(0) });
    const l = project(arm.heading, cell * 0.9);
    // N and S sit off to one side so the post doesn't cross them.
    const nudge = arm.letter === "N" || arm.letter === "S" ? 16 * u : 0;
    ctx.fillStyle = palette.ink;
    ctx.fillText(arm.letter, crossAt.x + l.x + nudge, crossAt.y + l.y + (arm.letter === "S" ? 6 * u : -4 * u));
  }
  ctx.restore();

  // Ghosts of the pointer while it still turns fast.
  const blur = Math.min(1, Math.abs(pose.spin) / 4);
  for (let k = 4; k >= 1 && blur > 0.05; k--) {
    drawPointer(ctx, top, pose.heading - pose.spin * 0.035 * k, cell, palette, u, tail, blur * (0.4 - k * 0.07), true);
  }
  drawPointer(ctx, top, pose.heading, cell, palette, u, tail, 1, false);
  // The cap on the pivot.
  ctx.save();
  ctx.fillStyle = palette.night ? palette.ink : palette.inkSoft;
  ctx.beginPath();
  ctx.arc(top.x, top.y, 6 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The pointer: an arrowhead in front, a striped tail fin behind, like a hurkle's own tail. */
function drawPointer(ctx: CanvasRenderingContext2D, pivot: Pt, heading: number, cell: number, palette: FieldPalette, u: number, tail: { light: string; band: string }, alpha: number, ghost: boolean) {
  const fwd = project(heading, 1);
  const side = project(heading + Math.PI / 2, 1);
  const reach = cell * 1.45;
  const P = (along: number, across: number): Pt => ({ x: pivot.x + fwd.x * along * reach + side.x * across * reach, y: pivot.y + fwd.y * along * reach + side.y * across * reach });
  const lift = (p: Pt, h: number): Pt => ({ x: p.x, y: p.y - h * reach });
  ctx.save();
  ctx.globalAlpha = alpha;
  const shaft = [P(-0.62, 0), P(0.62, 0)];
  // The head is an upright flat plate, so its height shows whichever way it points.
  const head = [P(0.62, 0), lift(P(0.48, 0), 0.1), P(0.82, 0), lift(P(0.48, 0), -0.1), P(0.62, 0)];
  const fin = [
    P(-0.3, 0),
    lift(P(-0.36, 0), 0.08),
    lift(P(-0.55, 0), 0.2),
    lift(P(-0.72, 0), 0.24),
    lift(P(-0.8, 0), 0.12),
    lift(P(-0.74, 0), -0.06),
    P(-0.62, 0),
  ];
  const finPath = bezier(fin[0], fin[2], fin[4], fin[6], 20);
  const finShape = [...bezier(fin[0], lift(P(-0.45, 0), 0.24), lift(P(-0.78, 0), 0.3), fin[4], 14), ...bezier(fin[4], lift(P(-0.8, 0), 0.0), P(-0.7, 0), fin[6], 8).slice(1), fin[0]];
  if (!ghost) {
    wash(ctx, finShape, tail.light, { alpha: 0.95, bleed: 0.6 * u, seed: 331, coats: 1, rim: 0.3 });
    // Stripes across the fin.
    for (let k = 0; k < 3; k++) {
      const a0 = -0.38 - k * 0.14;
      const a1 = a0 - 0.06;
      const stripe = [P(a0, 0), lift(P(a0 - 0.02, 0), 0.26), lift(P(a1 - 0.02, 0), 0.27), P(a1, 0)];
      wash(ctx, stripe, tail.band, { alpha: 0.85, bleed: 0.4 * u, seed: 335 + k, coats: 1, rim: 0 });
    }
    wash(ctx, head, palette.night ? "#ffd66b" : "#b98a2c", { alpha: 0.95, bleed: 0.4 * u, seed: 339, coats: 1, rim: 0.4 });
  }
  if (palette.inkGlow) {
    ctx.shadowColor = rgba(palette.inkGlow, 0.7);
    ctx.shadowBlur = 6 * u;
  }
  inkLine(ctx, shaft, { color: palette.ink, width: 3 * u, wobble: 0.3, seed: 340 });
  inkLine(ctx, head, { color: palette.ink, width: 1.8 * u, wobble: 0.3, seed: 341 });
  inkLine(ctx, finShape, { color: palette.ink, width: 1.6 * u, wobble: 0.3, seed: 342 });
  if (ghost) inkLine(ctx, finPath, { color: palette.inkSoft, width: 1 * u, wobble: 0.3, seed: 343 });
  ctx.restore();
}

/** A long dashed arrow on the ground from the vane, the way the hurkle went. */
export function drawGroundArrow(ctx: CanvasRenderingContext2D, from: Pt, heading: number, length: number, drawn: number, palette: FieldPalette, u: number, colour: string) {
  if (drawn <= 0) return;
  const d = { x: Math.cos(heading), y: -Math.sin(heading) };
  const start = { x: from.x + d.x * 24 * u, y: from.y + d.y * 24 * u };
  const end = { x: start.x + d.x * length * drawn, y: start.y + d.y * length * drawn };
  const dash = 14 * u;
  const total = Math.hypot(end.x - start.x, end.y - start.y);
  ctx.save();
  if (palette.night) {
    ctx.shadowColor = rgba(colour, 0.9);
    ctx.shadowBlur = 8 * u;
  }
  for (let s = 0; s < total; s += dash * 1.7) {
    const a = { x: start.x + d.x * s, y: start.y + d.y * s };
    const e = Math.min(total, s + dash);
    inkLine(ctx, [a, { x: start.x + d.x * e, y: start.y + d.y * e }], { color: colour, width: 4 * u, wobble: 0.4, seed: 350 + s, taper: true });
  }
  if (drawn > 0.9) {
    const n = { x: -d.y, y: d.x };
    const barb = 16 * u;
    inkLine(ctx, [{ x: end.x - d.x * barb + n.x * barb * 0.6, y: end.y - d.y * barb + n.y * barb * 0.6 }, end, { x: end.x - d.x * barb - n.x * barb * 0.6, y: end.y - d.y * barb - n.y * barb * 0.6 }], {
      color: colour,
      width: 3.2 * u,
      wobble: 0.3,
      seed: 359,
    });
  }
  ctx.restore();
}

/* ---------- Fading what the vane rules out ---------- */

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Lays pale wash over the ground outside `keep`, as if erased: fully over
 * `alreadyOut` (ruled out earlier), and spreading out from `from` over the
 * rest as `progress` runs 0 to 1.
 */
export function drawFade(ctx: CanvasRenderingContext2D, map: Rect, keepBefore: Rect, keep: Rect, from: Pt, progress: number, palette: FieldPalette, u: number) {
  const sctx = scratchLayer("fade", ctx);
  const outside = (inner: Rect) => {
    sctx.beginPath();
    sctx.rect(map.x - 6 * u, map.y - 6 * u, map.w + 12 * u, map.h + 12 * u);
    sctx.rect(inner.x, inner.y, inner.w, inner.h);
  };
  // Earlier readings: already faded.
  sctx.fillStyle = palette.erased;
  sctx.globalAlpha = 0.66;
  outside(keepBefore);
  sctx.fill("evenodd");
  // This reading: the fade spreads out from the vane with a ragged front.
  const reach = Math.hypot(map.w, map.h) * 0.32 * progress + map.w * 0.04 * Math.min(1, progress * 8);
  if (reach > 0) {
    const lctx = scratchLayer("fade-front", ctx);
    lctx.fillStyle = palette.erased;
    lctx.beginPath();
    lctx.rect(keepBefore.x, keepBefore.y, keepBefore.w, keepBefore.h);
    lctx.rect(keep.x, keep.y, keep.w, keep.h);
    lctx.globalAlpha = 0.66;
    lctx.fill("evenodd");
    if (progress < 1) {
      lctx.globalCompositeOperation = "destination-in";
      lctx.globalAlpha = 1;
      const front = blob(from.x, from.y, reach, reach, 371, 0.12, 60);
      lctx.filter = `blur(${Math.round(14 * u)}px)`;
      tracePath(lctx, front);
      lctx.fill();
      lctx.filter = "none";
    }
    stamp(sctx, lctx);
  }
  // Eraser streaks so the fade looks rubbed, not painted.
  sctx.globalCompositeOperation = "destination-out";
  const rand = scatter(380);
  sctx.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const x = map.x + rand() * map.w;
    const y = map.y + rand() * map.h;
    const l = (20 + rand() * 50) * u;
    sctx.globalAlpha = 0.05 + rand() * 0.08;
    sctx.lineWidth = (3 + rand() * 6) * u;
    sctx.beginPath();
    sctx.moveTo(x, y);
    sctx.lineTo(x + l * 0.9, y - l * 0.35 + noise2(x, y, 3) * 4 * u);
    sctx.stroke();
  }
  stamp(ctx, sctx);
}

/** A pencilled dashed outline round the ground still in play. */
export function drawKeepOutline(ctx: CanvasRenderingContext2D, keep: Rect, palette: FieldPalette, u: number, colour: string, alpha: number) {
  if (alpha <= 0) return;
  const corners = [
    { x: keep.x, y: keep.y },
    { x: keep.x + keep.w, y: keep.y },
    { x: keep.x + keep.w, y: keep.y + keep.h },
    { x: keep.x, y: keep.y + keep.h },
    { x: keep.x, y: keep.y },
  ];
  ctx.save();
  if (palette.night) {
    ctx.shadowColor = rgba(colour, 0.9);
    ctx.shadowBlur = 8 * u;
  }
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const dash = 12 * u;
    for (let s = 0; s < len; s += dash * 1.8) {
      const t0 = s / len;
      const t1 = Math.min(1, (s + dash) / len);
      inkLine(ctx, [{ x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0 }, { x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1 }], {
        color: colour,
        width: 2.4 * u,
        wobble: 0.3,
        seed: 390 + i * 50 + s,
        taper: true,
        alpha,
      });
    }
  }
  ctx.restore();
}
