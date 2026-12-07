import { add, vec, type Camera, type Vec3 } from "../../scene/camera";
import { mixHex, type Ctx } from "../paint";
import { BULKHEAD_Z } from "./layout";
import type { StationPalette } from "./palette";
import type { ModuleMood } from "./cupola";

/*
 * Things that float: the handrails' brackets hold still, but cables loop
 * loose off the bulkhead and drift on slow clocks, and the thrower's own
 * tether comes up from below the view to a carabiner on the lower rail,
 * swaying as they move.
 */

/** A cubic curve through the camera, sampled into a polyline. */
function traceCurve(ctx: Ctx, camera: Camera, a: Vec3, b: Vec3, c: Vec3, d: Vec3, steps = 28) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const p = vec(
      u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
      u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
      u * u * u * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t * t * t * d.z,
    );
    const q = camera.project(p);
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  }
}

const drift = (mood: ModuleMood, rate: number, phase: number, amount: number) => (mood.reducedMotion ? 0 : Math.sin(mood.time * rate + phase) * amount);

const RAILS = [
  { x: -1.12, y0: 1.38, y1: 2.6 },
  { x: 1.12, y0: 1.38, y1: 2.6 },
  { x: -0.72, y0: 0.68, y1: 0.68, across: 0.62 },
];

/** Handrails standing off the padding on brackets, with their shadows. */
export function paintRails(ctx: Ctx, camera: Camera, pal: StationPalette, mood: ModuleMood) {
  const z = BULKHEAD_Z - 0.08;
  ctx.lineCap = "round";
  for (const rail of RAILS) {
    const a = vec(rail.x, rail.y0, z);
    const b = rail.across ? vec(rail.x + rail.across, rail.y1, z) : vec(rail.x, rail.y1, z);
    const scale = camera.project(a).scale;
    const width = Math.max(3, scale * 0.032);
    // Shadow on the padding, then the two brackets, then the bar.
    const shadow = (p: Vec3) => camera.project(vec(p.x + 0.04, p.y - 0.05, BULKHEAD_Z));
    const sa = shadow(a);
    const sb = shadow(b);
    ctx.strokeStyle = mood.dark ? "rgba(0,0,0,0.35)" : "rgba(30,30,40,0.22)";
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(sa.x, sa.y);
    ctx.lineTo(sb.x, sb.y);
    ctx.stroke();
    for (const end of [a, b]) {
      const w = camera.project(vec(end.x, end.y, BULKHEAD_Z));
      const e = camera.project(end);
      ctx.strokeStyle = mixHex(pal.frameShade, "#000000", 0.2);
      ctx.lineWidth = width * 0.8;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
    }
    const pa = camera.project(a);
    const pb = camera.project(b);
    ctx.strokeStyle = pal.railShade;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
    ctx.strokeStyle = pal.rail;
    ctx.lineWidth = width * 0.55;
    ctx.beginPath();
    ctx.moveTo(pa.x - width * 0.12, pa.y - width * 0.12);
    ctx.lineTo(pb.x - width * 0.12, pb.y - width * 0.12);
    ctx.stroke();
  }
}

type Cable = { from: Vec3; to: Vec3; bend1: Vec3; bend2: Vec3; colour: string; width: number; phase: number; plug: boolean };

const CABLES: Cable[] = [
  { from: vec(-1.3, 2.95, 4.32), to: vec(-1.42, 2.2, 4.3), bend1: vec(-1.95, 3.5, 3.9), bend2: vec(-2.1, 2.3, 3.8), colour: "#8d949e", width: 0.022, phase: 0, plug: false },
  { from: vec(1.25, 0.92, 4.32), to: vec(1.75, 1.45, 3.75), bend1: vec(1.5, 0.45, 4.1), bend2: vec(2.05, 0.9, 3.9), colour: "#f07a2e", width: 0.016, phase: 1.7, plug: true },
  { from: vec(0.62, 3.32, 4.32), to: vec(1.3, 3.0, 4.3), bend1: vec(0.7, 3.85, 3.95), bend2: vec(1.45, 3.75, 3.9), colour: "#30343c", width: 0.026, phase: 3.1, plug: false },
];

/** Cables looped off the bulkhead, drifting in the air currents of the fans. */
export function paintCables(ctx: Ctx, camera: Camera, mood: ModuleMood) {
  ctx.lineCap = "round";
  for (const c of CABLES) {
    const sway1 = vec(drift(mood, 0.31, c.phase, 0.08), drift(mood, 0.23, c.phase + 1, 0.1), 0);
    const sway2 = vec(drift(mood, 0.27, c.phase + 2, 0.12), drift(mood, 0.19, c.phase + 3, 0.08), 0);
    const end = c.plug ? add(c.to, vec(drift(mood, 0.35, c.phase, 0.1), drift(mood, 0.29, c.phase + 0.5, 0.12), 0)) : c.to;
    const scale = camera.project(c.from).scale;
    const colour = mood.dark ? mixHex(c.colour, "#0a0e18", 0.55) : c.colour;
    traceCurve(ctx, camera, c.from, add(c.bend1, sway1), add(c.bend2, sway2), end);
    ctx.strokeStyle = mixHex(colour, "#000000", 0.35);
    ctx.lineWidth = Math.max(2, scale * c.width);
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(1, scale * c.width * 0.55);
    ctx.stroke();
    if (c.plug) {
      const p = camera.project(end);
      ctx.fillStyle = mood.dark ? "#2a2e38" : "#4a505c";
      ctx.fillRect(p.x - p.scale * 0.025, p.y - p.scale * 0.018, p.scale * 0.05, p.scale * 0.036);
      ctx.fillStyle = mood.dark ? "#6a6e78" : "#d8dce2";
      ctx.fillRect(p.x - p.scale * 0.012, p.y - p.scale * 0.03, p.scale * 0.024, p.scale * 0.014);
    }
  }
}

/** The thrower's tether: up from below the view to a carabiner on the low rail, yellow webbing with a black stripe. */
export function paintTether(ctx: Ctx, camera: Camera, mood: ModuleMood) {
  const from = vec(-0.5, 0.2, 1.4);
  const to = vec(-0.66, 0.66, BULKHEAD_Z - 0.1);
  const b1 = vec(-0.9 + drift(mood, 0.5, 0, 0.12), 0.5 + drift(mood, 0.37, 1, 0.1), 2.4);
  const b2 = vec(-0.95 + drift(mood, 0.43, 2, 0.14), 0.95 + drift(mood, 0.33, 3, 0.12), 3.5);
  ctx.lineCap = "round";
  traceCurve(ctx, camera, from, b1, b2, to, 40);
  const scale = camera.project(to).scale;
  ctx.strokeStyle = mood.dark ? "#4a3e14" : "#c99a1e";
  ctx.lineWidth = Math.max(3, scale * 0.05);
  ctx.stroke();
  ctx.strokeStyle = mood.dark ? "#7a6420" : "#f2c230";
  ctx.lineWidth = Math.max(2, scale * 0.036);
  ctx.stroke();
  ctx.strokeStyle = mood.dark ? "#0c0d10" : "#26282e";
  ctx.lineWidth = Math.max(0.8, scale * 0.008);
  ctx.stroke();
  // The carabiner: a steel loop round the rail.
  const p = camera.project(to);
  ctx.strokeStyle = mood.dark ? "#7a8090" : "#d8dde4";
  ctx.lineWidth = Math.max(2, scale * 0.012);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, scale * 0.035, scale * 0.055, 0.3, 0, Math.PI * 2);
  ctx.stroke();
}
