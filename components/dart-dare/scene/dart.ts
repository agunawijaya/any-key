import { add, cross, dot, normalize, scale, sub, vec, type Camera, type Vec3 } from "./camera";
import { shade } from "./effects";

/*
 * A dart in 3D: steel point, knurled barrel, slim shaft and four flights,
 * built along its axis and projected part by part. Drawn a little larger than
 * life so it reads across the booth.
 */

export type DartLook = { barrel: string; flight: string; flightEdge: string };

const SIZE = 2;
const POINT = 0.03 * SIZE;
const BARREL = 0.05 * SIZE;
const SHAFT = 0.035 * SIZE;
const FLIGHT = 0.045 * SIZE;
const FLIGHT_SPAN = 0.022 * SIZE;

/** Overall length from point to the back of the flights. */
export const DART_LENGTH = POINT + BARREL + SHAFT + FLIGHT;

type Section = { from: number; to: number; r0: number; r1: number; fill: string; ridges?: boolean };

/**
 * Paint a dart whose point is at `tip`, its body running back along `back`
 * (a unit vector from the point towards the flights), turned by `spin`.
 */
export function paintDart(ctx: CanvasRenderingContext2D, camera: Camera, tip: Vec3, back: Vec3, spin: number, look: DartLook, dark: boolean) {
  const axis = normalize(back);
  const side = normalize(Math.abs(axis.y) < 0.9 ? cross(axis, vec(0, 1, 0)) : cross(axis, vec(1, 0, 0)));
  const up = cross(side, axis);
  const at = (d: number) => add(tip, scale(axis, d));

  const sections: Section[] = [
    { from: 0, to: POINT, r0: 0.0006 * SIZE, r1: 0.0022 * SIZE, fill: dark ? "#c9ced8" : "#b8bec9" },
    { from: POINT, to: POINT + BARREL, r0: 0.0062 * SIZE, r1: 0.0068 * SIZE, fill: look.barrel, ridges: true },
    { from: POINT + BARREL, to: POINT + BARREL + SHAFT, r0: 0.0034 * SIZE, r1: 0.0034 * SIZE, fill: dark ? "#2b2a33" : "#33313b" },
  ];

  const flights = paintFlightsBehind(ctx, camera, at, axis, side, up, spin, look, dark);
  for (const s of sections) paintSection(ctx, camera, at(s.from), at(s.to), s.r0, s.r1, s.fill, s.ridges ?? false);
  flights();
}

function paintSection(ctx: CanvasRenderingContext2D, camera: Camera, a: Vec3, b: Vec3, r0: number, r1: number, fill: string, ridges: boolean) {
  const pa = camera.project(a);
  const pb = camera.project(b);
  if (pa.depth <= camera.near || pb.depth <= camera.near) return;
  let dx = pb.x - pa.x;
  let dy = pb.y - pa.y;
  const len = Math.hypot(dx, dy);
  // Seen end-on the section is just a disc.
  if (len < 0.5) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(pa.x, pa.y, Math.max(r0 * pa.scale, 0.6), 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  dx /= len;
  dy /= len;
  const w0 = Math.max(0.5, r0 * pa.scale);
  const w1 = Math.max(0.5, r1 * pb.scale);
  ctx.beginPath();
  ctx.moveTo(pa.x - dy * w0, pa.y + dx * w0);
  ctx.lineTo(pb.x - dy * w1, pb.y + dx * w1);
  ctx.lineTo(pb.x + dy * w1, pb.y - dx * w1);
  ctx.lineTo(pa.x + dy * w0, pa.y - dx * w0);
  ctx.closePath();
  // Round bodies: light along one edge, dark along the other.
  const w = Math.max(w0, w1);
  const mx = (pa.x + pb.x) / 2;
  const my = (pa.y + pb.y) / 2;
  const g = ctx.createLinearGradient(mx - dy * w, my + dx * w, mx + dy * w, my - dx * w);
  g.addColorStop(0, shade(toHex(fill), -0.45));
  g.addColorStop(0.35, fill);
  g.addColorStop(0.6, shade(toHex(fill), 0.45));
  g.addColorStop(1, shade(toHex(fill), -0.3));
  ctx.fillStyle = g;
  ctx.fill();
  if (ridges && len > 6) {
    // The knurled grip: little rings across the barrel.
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = Math.max(0.5, w * 0.18);
    const count = Math.min(9, Math.floor(len / 3));
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const x = pa.x + (pb.x - pa.x) * t;
      const y = pa.y + (pb.y - pa.y) * t;
      const ww = w0 + (w1 - w0) * t;
      ctx.beginPath();
      ctx.moveTo(x - dy * ww, y + dx * ww);
      ctx.lineTo(x + dy * ww, y - dx * ww);
      ctx.stroke();
    }
  }
}

/** Paints the flights that face away now and returns a painter for the ones in front of the shaft. */
function paintFlightsBehind(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  at: (d: number) => Vec3,
  axis: Vec3,
  side: Vec3,
  up: Vec3,
  spin: number,
  look: DartLook,
  dark: boolean,
) {
  const root = POINT + BARREL + SHAFT * 0.55;
  const end = DART_LENGTH;
  const toEye = normalize(sub(camera.eye, at(end)));
  const vanes = [0, 1, 2, 3].map((k) => {
    const a = spin + (k * Math.PI) / 2;
    const out = add(scale(side, Math.cos(a)), scale(up, Math.sin(a)));
    // A notched kite: rising from the shaft, square at the back, with a bite out of the trailing edge.
    const corners = [
      at(root),
      add(at(root + FLIGHT * 0.5), scale(out, FLIGHT_SPAN)),
      add(at(end), scale(out, FLIGHT_SPAN * 0.92)),
      add(at(end - FLIGHT * 0.14), scale(out, FLIGHT_SPAN * 0.45)),
      at(end),
    ];
    const stripe = [add(at(root + FLIGHT * 0.32), scale(out, FLIGHT_SPAN * 0.55)), add(at(root + FLIGHT * 0.52), scale(out, FLIGHT_SPAN * 0.95)), add(at(root + FLIGHT * 0.66), scale(out, FLIGHT_SPAN * 0.95)), add(at(root + FLIGHT * 0.46), scale(out, FLIGHT_SPAN * 0.5))];
    const facing = Math.abs(dot(cross(axis, out), toEye));
    return { corners, stripe, nearness: dot(out, toEye), facing };
  });
  const paint = (v: (typeof vanes)[number]) => {
    const pts = v.corners.map((c) => camera.project(c));
    if (pts.some((p) => p.depth <= camera.near)) return;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = v.facing > 0.4 ? look.flight : shade(toHex(look.flight), dark ? -0.45 : -0.3);
    ctx.fill();
    ctx.strokeStyle = look.flightEdge;
    ctx.lineWidth = Math.max(0.6, pts[0].scale * 0.0012);
    ctx.stroke();
    const band = v.stripe.map((c) => camera.project(c));
    ctx.beginPath();
    band.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = dark ? "rgba(255,240,220,0.55)" : "rgba(255,255,255,0.75)";
    ctx.fill();
  };
  const back = vanes.filter((v) => v.nearness < 0);
  const front = vanes.filter((v) => v.nearness >= 0).sort((a, b) => a.nearness - b.nearness);
  back.forEach(paint);
  return () => front.forEach(paint);
}

/** `shade` wants #rrggbb; accept rgb() too by passing it through untouched where possible. */
function toHex(colour: string): string {
  if (colour.startsWith("#") && colour.length === 7) return colour;
  const m = colour.match(/\d+/g);
  if (!m) return "#808080";
  return `#${m
    .slice(0, 3)
    .map((n) => Number(n).toString(16).padStart(2, "0"))
    .join("")}`;
}
