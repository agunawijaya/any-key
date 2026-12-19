/*
 * Arena's marks in the Storybook: the shadow target that blooms on the floor
 * where the rabbit will land, the smear of a dash, the fur that flies past on
 * a near miss, and the held breath of a slow-motion moment. The target is
 * drawn on the floor in the world, so the camera's perspective lays it down.
 */

import type { PitCamera, ScreenPoint } from "../../scene/camera";
import type { ArenaView, Spot } from "../../scene/view";
import { softEllipse } from "./fx";
import type { Look } from "./look";
import { alpha, noise2, smoothClosed, smoothOpen, type Pt } from "./paint";

const TAU = Math.PI * 2;
const ease = (k: number) => 1 - (1 - k) ** 3;

/** A circle on the floor, projected: `wobble` bends its edge. */
function floorRing(camera: PitCamera, at: Spot, radius: number, segments: number, wobble: (a: number) => number = () => 0): Pt[] {
  const pts: ScreenPoint[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * TAU;
    const r = radius * (1 + wobble(a));
    pts.push(camera.project(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, 0));
  }
  return pts;
}

/**
 * The shadow target. While the rabbit crouches an ink-blot shadow blooms out
 * from the middle like a flower opening, inside a dashed ring that marks how
 * far the landing reaches; the ring closes up solid as the leap begins, and
 * the shadow darkens as the rabbit comes down.
 */
export function shadowTarget(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, target: NonNullable<ArenaView["target"]>, time: number, still: boolean) {
  const { at, radius } = target;
  const bloom = ease(Math.min(1, target.bloom));
  const fall = Math.min(1, target.fall);
  const centre = camera.project(at.x, at.y, 0);
  const spin = still ? 0 : time * 0.8;

  if (fall === 0) pounceArc(ctx, look, camera, target.from, at, radius, bloom, time, still);

  // The glow of danger under everything, so the ring reads on the dark floor at night.
  softEllipse(ctx, centre, centre.scale * radius * 1.35, centre.scale * radius * 1.35 * 0.6, 0, look.rabbit.rage, (look.night ? 0.2 : 0.12) * (0.4 + bloom * 0.6), 0.7);

  // The blot: petals pushing out as it blooms, settling round as the rabbit falls.
  const petals = 7;
  const size = radius * (0.3 + 0.62 * bloom) * (1 - fall * 0.08);
  const blot = floorRing(camera, at, size, 96, (a) => 0.26 * (1 - fall * 0.7) * Math.max(0, Math.cos(petals * a + spin * 0.3)) ** 2 - 0.06 + (noise2(a * 3, 1, 9) - 0.5) * 0.08);
  const g = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, centre.scale * size * 1.1);
  const depth = (look.night ? 0.75 : 0.6) * (0.45 + bloom * 0.55) + fall * 0.25;
  g.addColorStop(0, alpha(look.shadow, Math.min(0.95, depth)));
  g.addColorStop(0.7, alpha(look.shadow, Math.min(0.95, depth * 0.85)));
  g.addColorStop(1, alpha(look.shadow, depth * 0.3));
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  smoothClosed(ctx, blot);
  ctx.fill();
  ctx.strokeStyle = alpha(look.ink, 0.35 * bloom);
  ctx.lineWidth = Math.max(1, centre.scale * 0.03);
  ctx.stroke();
  ctx.restore();

  // The ring: dashed and turning while the rabbit makes up its mind, solid once it is in the air.
  const ring = floorRing(camera, at, radius * (1 - fall * 0.06), 96);
  const red = look.rabbit.rage;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = alpha(look.night ? "#fff1e0" : look.ink, 0.55 + 0.35 * bloom);
  ctx.lineWidth = Math.max(2, centre.scale * 0.12);
  ctx.beginPath();
  smoothClosed(ctx, ring);
  ctx.stroke();
  ctx.strokeStyle = alpha(red, 0.75 + 0.25 * bloom);
  ctx.lineWidth = Math.max(1.5, centre.scale * 0.075);
  const dash = centre.scale * 0.5;
  ctx.setLineDash(fall > 0 ? [] : [dash * (0.6 + bloom * 1.4), dash * (0.9 - bloom * 0.75)]);
  ctx.lineDashOffset = -spin * dash * 2;
  ctx.beginPath();
  smoothClosed(ctx, ring);
  ctx.stroke();
  ctx.setLineDash([]);

  // Four inked ticks pointing in, like a sight closing on its mark.
  const reach = radius * (1.32 - 0.22 * bloom - fall * 0.1);
  ctx.strokeStyle = alpha(look.night ? "#fff1e0" : look.ink, 0.5 + 0.5 * bloom);
  ctx.lineWidth = Math.max(1.5, centre.scale * 0.07);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4 + (still ? 0 : time * 0.25);
    const outer = camera.project(at.x + Math.cos(a) * reach, at.y + Math.sin(a) * reach, 0);
    const inner = camera.project(at.x + Math.cos(a) * (reach - radius * 0.28), at.y + Math.sin(a) * (reach - radius * 0.28), 0);
    ctx.beginPath();
    ctx.moveTo(outer.x, outer.y);
    ctx.lineTo(inner.x, inner.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** While the rabbit crouches, a dotted arc from it to the ring: the leap to come, drawn as it gathers. */
function pounceArc(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, from: Spot, to: Spot, radius: number, bloom: number, time: number, still: boolean) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length < radius * 1.2) return;
  // It leaves from the rabbit's shoulders, grows along the leap as the crouch gathers, and comes down in the ring.
  const start = 0.1;
  const rise = 1.1 + 0.3 * length;
  const dots = Math.max(8, Math.round(length * 3.4));
  const drift = still ? 0 : (time * 2.5) % 1;
  const reach = start + (1 - start) * Math.min(1, bloom * 1.25);
  ctx.save();
  for (let i = 0; i < dots; i++) {
    const u = start + ((i + drift) / dots) * (1 - start);
    if (u > reach) break;
    const p = camera.project(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u, 1.1 * (1 - u) + rise * Math.sin(Math.PI * u));
    // Inside the ring the dots fade into the shadow.
    const inside = Math.max(0, Math.min(1, ((1 - u) * length) / radius));
    const r = Math.max(1.5, p.scale * 0.055);
    ctx.globalAlpha = 0.25 + 0.75 * inside;
    ctx.fillStyle = alpha(look.rabbit.rage, 0.85);
    ctx.strokeStyle = alpha(look.night ? "#fff1e0" : look.ink, 0.7);
    ctx.lineWidth = Math.max(1, r * 0.4);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** A dash: inked speed strokes along the floor from where it began, and a skid of dust at the start. */
export function dashTrail(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, dash: NonNullable<ArenaView["dash"]>, height: number) {
  const k = Math.max(0, Math.min(1, dash.strength));
  if (k <= 0) return;
  const dx = dash.to.x - dash.from.x;
  const dy = dash.to.y - dash.from.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.2) return;
  const across = { x: -dy / length, y: dx / length };
  const ink = look.night ? "#dfe8ff" : look.ink;
  ctx.save();
  ctx.lineCap = "round";
  // Short strokes trailing the kid, fading towards where the dash began.
  for (const [i, side] of [-0.3, -0.08, 0.14, 0.32].entries()) {
    const lift = height * (0.12 + i * 0.14);
    const tail = Math.min(length - 0.4, 1.3 + (i % 2) * 0.5);
    const a = camera.project(dash.to.x - (dx / length) * (0.45 + tail) + across.x * side, dash.to.y - (dy / length) * (0.45 + tail) + across.y * side, lift);
    const b = camera.project(dash.to.x - (dx / length) * 0.45 + across.x * side * 0.7, dash.to.y - (dy / length) * 0.45 + across.y * side * 0.7, lift);
    const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, alpha(ink, 0));
    g.addColorStop(1, alpha(ink, 0.6 * k));
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(1.5, a.scale * 0.06);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
  const skid = camera.project(dash.from.x, dash.from.y, 0);
  softEllipse(ctx, skid, skid.scale * 0.9, skid.scale * 0.35, 0, look.dust.fill, 0.5 * k, 0.6);
}

/** A near miss: tufts of white fur blown past, with the curls of the wind that carried them. */
export function furWhoosh(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, whoosh: NonNullable<ArenaView["whoosh"]>, height: number) {
  const t = Math.max(0, Math.min(1, whoosh.age));
  const fade = (1 - t) ** 1.2;
  const along = whoosh.away;
  const al = Math.hypot(along.x, along.y) || 1;
  const dir = { x: along.x / al, y: along.y / al };
  const across = { x: -dir.y, y: dir.x };
  const travel = 0.4 + ease(t) * 2.2;

  // The wind: two curls sweeping out along the miss, either side of the gap.
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i += 2) {
    const side = (i - 1) * 0.75;
    const pts: ScreenPoint[] = [];
    for (let j = 0; j <= 10; j++) {
      const u = j / 10;
      const swirl = Math.sin(u * Math.PI * 1.3 + i) * 0.35;
      const x = whoosh.at.x + dir.x * (u * travel * 1.4 - 0.5) + across.x * (side + swirl * u);
      const y = whoosh.at.y + dir.y * (u * travel * 1.4 - 0.5) + across.y * (side + swirl * u);
      pts.push(camera.project(x, y, height * (0.35 + i * 0.22 + u * 0.15)));
    }
    ctx.strokeStyle = alpha(look.night ? "#e8efff" : look.ink, 0.5 * fade);
    ctx.lineWidth = Math.max(1.5, pts[0].scale * 0.05);
    ctx.beginPath();
    smoothOpen(ctx, pts.slice(Math.floor(t * 4)));
    ctx.stroke();
  }
  ctx.restore();

  // The tufts: little curled wisps of fur tumbling away and settling.
  for (let i = 0; i < 12; i++) {
    const spread = (noise2(i, 3, 11) - 0.5) * 2.8;
    const out = travel * (0.12 + noise2(i, 5, 13) * 0.75);
    const rise = height * (0.3 + noise2(i, 7, 17) * 1.3) * (1 - t * 0.6);
    const p = camera.project(whoosh.at.x + dir.x * out + across.x * spread, whoosh.at.y + dir.y * out + across.y * spread, rise);
    tuft(ctx, look, p, p.scale * (0.16 + noise2(i, 9, 19) * 0.12), t * 7 + i * 1.7, fade);
  }
}

/** A wisp of fur: a soft body that splits into three curled points, inked. */
function tuft(ctx: CanvasRenderingContext2D, look: Look, at: Pt, size: number, spin: number, opacity: number) {
  if (opacity <= 0.02) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(spin);
  ctx.scale(size, size);
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.moveTo(-1, 0.1);
  ctx.bezierCurveTo(-0.7, -0.5, -0.1, -0.55, 0.35, -0.6);
  ctx.quadraticCurveTo(0.95, -0.75, 1.1, -0.45);
  ctx.quadraticCurveTo(0.6, -0.4, 0.45, -0.22);
  ctx.quadraticCurveTo(1.05, -0.15, 1.15, 0.12);
  ctx.quadraticCurveTo(0.65, 0.02, 0.4, 0.12);
  ctx.quadraticCurveTo(0.85, 0.35, 0.8, 0.55);
  ctx.quadraticCurveTo(0.2, 0.3, -0.3, 0.38);
  ctx.quadraticCurveTo(-0.75, 0.4, -1, 0.1);
  ctx.closePath();
  ctx.fillStyle = look.rabbit.fur;
  ctx.fill();
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = 0.11;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.strokeStyle = alpha(look.rabbit.deep, 0.8);
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  ctx.moveTo(-0.55, 0.05);
  ctx.quadraticCurveTo(-0.1, -0.15, 0.4, -0.3);
  ctx.stroke();
  ctx.restore();
}

/**
 * The held breath of a slow-motion moment: the colour drains from the page's edges and they darken, so all the
 * colour left is round the kid.
 */
export function heldBreath(ctx: CanvasRenderingContext2D, look: Look, width: number, height: number, amount: number, focus: Pt) {
  if (amount <= 0) return;
  const k = Math.min(1, amount);
  const near = Math.min(width, height) * 0.2;
  const far = Math.hypot(width, height) * 0.6;
  const drain = ctx.createRadialGradient(focus.x, focus.y, near, focus.x, focus.y, far);
  drain.addColorStop(0, "rgb(128 128 128 / 0)");
  drain.addColorStop(0.5, `rgb(128 128 128 / ${0.75 * k})`);
  drain.addColorStop(1, `rgb(128 128 128 / ${k})`);
  ctx.save();
  ctx.globalCompositeOperation = "saturation";
  ctx.fillStyle = drain;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";
  const dusk = ctx.createRadialGradient(focus.x, focus.y, near * 1.4, focus.x, focus.y, far);
  dusk.addColorStop(0, alpha(look.paper.vignette, 0));
  dusk.addColorStop(1, alpha(look.paper.vignette, (look.night ? 0.5 : 0.35) * k));
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
