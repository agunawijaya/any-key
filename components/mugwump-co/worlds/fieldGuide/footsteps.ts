import { arc, blob, glow, inkLine, rgba, wash, type Pt } from "./ink";
import { scatter } from "./noise";
import type { FieldPalette } from "./palette";

/*
 * The rootle's footsteps. Stamp on a square and the thumps come back along
 * the tunnels: prints march out north, east, south and west, then stamp
 * their way round every square that many steps away. Steps never cut a
 * corner, so the ring they make is a diamond. Where a square is under the
 * pond, the thump shows as a ripple instead of a print.
 */

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

export function soilInks(palette: FieldPalette) {
  return palette.night ? { print: "#f0cf9a", dust: "#c9a774", line: "#e9c58f", wash: "#c9a06a" } : { print: "#6a4a2e", dust: "#a5805a", line: "#8a5a2b", wash: "#b08a5c" };
}

/** A grid step, in cells: one of the four ways a tunnel can run. */
type Step = { dx: number; dy: number };

/**
 * Every square exactly `steps` away, in the order the prints reach them:
 * out along the four tunnels first, then round the diamond from each tip,
 * meeting halfway along each side. `when` is in stamps from the start.
 */
export function diamondOrder(steps: number): { dx: number; dy: number; when: number; heading: number }[] {
  const out: { dx: number; dy: number; when: number; heading: number }[] = [];
  const tips: Step[] = [
    { dx: 0, dy: 1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: -1 },
    { dx: -1, dy: 0 },
  ];
  // The march out along each tunnel.
  for (const tip of tips) for (let k = 1; k < steps; k++) out.push({ dx: tip.dx * k, dy: tip.dy * k, when: k - 1, heading: Math.atan2(-tip.dy, tip.dx) });
  if (steps === 0) return out;
  // Round the diamond: from each tip towards the next, halfway, and back from the next.
  for (let i = 0; i < 4; i++) {
    const a = tips[i];
    const b = tips[(i + 1) % 4];
    for (let k = 0; k <= steps; k++) {
      const dx = a.dx * (steps - k) + b.dx * k;
      const dy = a.dy * (steps - k) + b.dy * k;
      const fromA = k;
      const fromB = steps - k;
      if (fromA > fromB) continue;
      const heading = Math.atan2(-(b.dy - a.dy), b.dx - a.dx);
      out.push({ dx, dy, when: steps - 1 + fromA, heading });
      if (fromA !== fromB && k > 0) {
        const mx = a.dx * k + b.dx * (steps - k);
        const my = a.dy * k + b.dy * (steps - k);
        out.push({ dx: mx, dy: my, when: steps - 1 + fromA, heading: heading + Math.PI });
      }
    }
  }
  return out;
}

/** A boot print pressed into the soil, its toe along `heading` (radians on the page, y down); `left` shifts it to the left of the line of walk. */
export function drawBootPrint(ctx: CanvasRenderingContext2D, at: Pt, heading: number, size: number, colour: string, alpha: number, left: boolean) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(heading + Math.PI / 2);
  ctx.translate((left ? -1 : 1) * size * 0.16, 0);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = colour;
  // The sole, broad at the toe; the heel, a little apart.
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.5);
  ctx.bezierCurveTo(size * 0.28, -size * 0.5, size * 0.27, -size * 0.12, size * 0.19, size * 0.08);
  ctx.lineTo(-size * 0.17, size * 0.08);
  ctx.bezierCurveTo(-size * 0.27, -size * 0.12, -size * 0.28, -size * 0.5, 0, -size * 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, size * 0.34, size * 0.17, size * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tread across the sole, cut back out of the print.
  ctx.globalCompositeOperation = "destination-out";
  ctx.lineWidth = size * 0.045;
  ctx.strokeStyle = "#000";
  for (const y of [-0.34, -0.2, -0.06]) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.2, y * size);
    ctx.lineTo(size * 0.2, y * size);
    ctx.stroke();
  }
  ctx.restore();
}

/** A rootle print: a broad palm and five claw marks, pointing along `heading`. */
export function drawPawPrint(ctx: CanvasRenderingContext2D, at: Pt, heading: number, size: number, colour: string, alpha: number) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(heading + Math.PI / 2);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.18, size * 0.5, size * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineCap = "round";
  ctx.lineWidth = size * 0.12;
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.36;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * size * 0.42, size * 0.05 + Math.sin(a) * size * 0.34);
    ctx.lineTo(Math.cos(a) * size * 0.78, size * 0.05 + Math.sin(a) * size * 0.68);
    ctx.stroke();
  }
  ctx.restore();
}

/** A puff of soil thrown up by a thump: specks flying out and settling. */
function drawPuff(ctx: CanvasRenderingContext2D, at: Pt, age: number, cell: number, colour: string, seed: number) {
  if (age <= 0 || age > 0.7) return;
  const rand = scatter(seed);
  ctx.save();
  ctx.fillStyle = colour;
  for (let i = 0; i < 8; i++) {
    const a = rand() * Math.PI * 2;
    const d = cell * (0.12 + 0.28 * easeOut(age / 0.5)) * (0.6 + rand() * 0.6);
    ctx.globalAlpha = 0.8 * (1 - age / 0.7);
    ctx.beginPath();
    ctx.arc(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d * 0.6 - cell * 0.1 * Math.sin(Math.PI * age / 0.7), cell * 0.025 * (0.6 + rand()), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export type StepRing = {
  centre: Pt;
  steps: number;
  /** Seconds since the stamp. */
  age: number;
  /** An earlier count: drawn quietly, all at once. */
  faded: boolean;
  cell: number;
  /** True for squares under water, given as offsets from the centre. */
  wet: (dx: number, dy: number) => boolean;
  /** Squares off the map are skipped. */
  onMap: (dx: number, dy: number) => boolean;
  seed: number;
};

/** Seconds between one stamp and the next: brisk for a small diamond, quicker still for a big one, so every count is stamped out within about a second and a half. */
export const stampGap = (steps: number) => Math.min(0.085, 1.4 / (2 * Math.max(1, steps) + 1));

/** The diamond itself: prints (or ripples) on every square that many steps away, and the straight ink sides that join the tips. */
export function drawStepRing(ctx: CanvasRenderingContext2D, ring: StepRing, palette: FieldPalette, u: number, hand: string) {
  const ink = soilInks(palette);
  const { centre, cell, steps } = ring;
  const t = ring.faded ? 99 : ring.age;
  const at = (dx: number, dy: number) => ({ x: centre.x + dx * cell, y: centre.y - dy * cell });
  // The stamp itself: rings of thump spreading through the ground.
  if (!ring.faded && t < 1.2) {
    for (let k = 0; k < 3; k++) {
      const p = clamp01((t - k * 0.12) / 0.8);
      if (p <= 0 || p >= 1) continue;
      const r = cell * (0.2 + 0.7 * p);
      inkLine(ctx, arc(centre.x, centre.y, r, r * 0.62, 0, Math.PI * 2, 40), { color: ink.line, width: 1.6 * u, wobble: 0.3, seed: ring.seed + k, alpha: 0.7 * (1 - p) });
    }
  }
  // The sides of the diamond, drawn as the prints reach them.
  const tips = [at(0, steps), at(steps, 0), at(0, -steps), at(-steps, 0)];
  const gap = stampGap(steps);
  const sideDrawn = ring.faded ? 1 : clamp01((t / gap - (steps - 1)) / Math.max(1, steps / 2 + 1));
  ctx.save();
  if (palette.night) {
    ctx.shadowColor = rgba(ink.line, 0.8);
    ctx.shadowBlur = 8 * u;
  }
  for (let i = 0; i < 4 && steps > 0; i++) {
    const a = tips[i];
    const b = tips[(i + 1) % 4];
    const half = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    for (const [from, to] of [
      [a, half],
      [b, half],
    ] as const) {
      const end = { x: from.x + (to.x - from.x) * sideDrawn, y: from.y + (to.y - from.y) * sideDrawn };
      dashed(ctx, from, end, ink.line, (ring.faded ? 1.6 : 2.6) * u, 12 * u, ring.seed + i * 10, ring.faded ? 0.5 : 0.95);
    }
  }
  ctx.restore();
  // Prints on every square of the ring, each stamped in turn.
  for (const spot of diamondOrder(steps)) {
    const onRing = Math.abs(spot.dx) + Math.abs(spot.dy) === steps;
    if (!ring.onMap(spot.dx, spot.dy)) continue;
    const since = t - spot.when * gap;
    if (since <= 0) continue;
    const p = at(spot.dx, spot.dy);
    const quiet = ring.faded ? 0.45 : 1;
    if (ring.wet(spot.dx, spot.dy)) {
      const r = cell * (0.12 + 0.14 * easeOut(since / 0.6));
      inkLine(ctx, arc(p.x, p.y, r, r * 0.6, 0, Math.PI * 2, 24), { color: palette.night ? palette.ink : palette.waterDeep, width: 1.4 * u, wobble: 0.2, seed: ring.seed + spot.dx * 7 + spot.dy, alpha: (onRing ? 0.9 : 0.4) * quiet });
      continue;
    }
    if (onRing) {
      if (!ring.faded) glow(ctx, p.x, p.y, cell * 0.5, ink.wash, (palette.night ? 0.35 : 0.25) * easeOut(since / 0.4));
      drawBootPrint(ctx, p, spot.heading, cell * 0.42, ink.print, 0.85 * quiet * easeOut(since / 0.12), (spot.dx + spot.dy) % 2 === 0);
      if (!ring.faded) drawPuff(ctx, p, since, cell, ink.dust, ring.seed + spot.dx * 13 + spot.dy * 5);
    } else {
      // On the way out the prints are lighter: the count, not the answer.
      drawBootPrint(ctx, p, spot.heading, cell * 0.26, ink.print, 0.3 * quiet * easeOut(since / 0.12), (spot.dx + spot.dy) % 2 === 0);
    }
  }
  // The count, written by the northern tip.
  if (ring.faded || t > (steps - 1) * gap + 0.2) {
    const label = `${steps} ${steps === 1 ? "step" : "steps"}`;
    const tip = tips[0];
    ctx.save();
    ctx.font = `${Math.round((ring.faded ? 26 : 32) * u)}px ${hand}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = rgba(palette.paper, 0.85);
    ctx.lineWidth = 6 * u;
    const x = tip.x + cell * 0.32;
    const y = tip.y - cell * 0.12;
    ctx.strokeText(label, x, y);
    ctx.fillStyle = ink.line;
    ctx.fillText(label, x, y);
    ctx.restore();
  }
}

function dashed(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, colour: string, width: number, dash: number, seed: number, alpha: number) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 1) return;
  const d = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
  for (let s = 0; s < length; s += dash * 1.7) {
    const e = Math.min(length, s + dash);
    inkLine(ctx, [{ x: a.x + d.x * s, y: a.y + d.y * s }, { x: a.x + d.x * e, y: a.y + d.y * e }], { color: colour, width, wobble: 0.3, seed: seed + s, taper: true, alpha });
  }
}

/** The boot print where the naturalist stamped. */
export function drawStamp(ctx: CanvasRenderingContext2D, at: Pt, cell: number, palette: FieldPalette, u: number) {
  const ink = soilInks(palette);
  const sole = blob(at.x - cell * 0.06, at.y - cell * 0.05, cell * 0.11, cell * 0.17, 801, 0.08, 20);
  const heel = blob(at.x + cell * 0.02, at.y + cell * 0.2, cell * 0.09, cell * 0.07, 802, 0.08, 16);
  wash(ctx, sole, ink.print, { alpha: 0.85, bleed: 0.4 * u, seed: 803, coats: 2, rim: 0.4 });
  wash(ctx, heel, ink.print, { alpha: 0.85, bleed: 0.4 * u, seed: 804, coats: 2, rim: 0.4 });
}
