import { add, cross, dot, normalize, scale, sub, vec, type Camera, type Vec3 } from "../../scene/camera";
import { EYE, LOOK } from "../../scene/layout";
import { glow, hash, offscreen, rgbOf, type Ctx } from "../paint";
import type { StationPalette } from "./palette";

/*
 * The Earth below the station: 420 km down, so far that only the camera's
 * turn moves it, never its travel. It is a real sphere seen from orbit: the
 * limb is the circle where sight lines graze the surface, and continents,
 * clouds and city lights are laid on a map that slides under the station.
 * Day is the lit side, blue and white; night the dark side, with cities,
 * lightning in the storms and the thin green line of airglow.
 */

const RADIUS = 6371;
const ALTITUDE = 420;
const DISTANCE = RADIUS + ALTITUDE;
/** How far the map slides under the station each second, in km (the real thing does about 7.7). */
const GROUND_SPEED = 6;
/** The map repeats every this many km across, so it can slide for ever. */
const TILE = 3800;

const FORWARD = normalize(sub(LOOK, EYE));
const UP = normalize(cross(FORWARD, cross(vec(0, 1, 0), FORWARD)));

/** From the station towards the Earth's centre: well below the view, and tipped a little, so the limb arcs across the upper windows. */
const NADIR = (() => {
  const down = normalize(add(scale(FORWARD, Math.cos(1.0)), scale(UP, -Math.sin(1.0))));
  const tip = 0.08;
  return normalize(add(scale(down, Math.cos(tip)), scale(cross(FORWARD, down), Math.sin(tip))));
})();
/** Map axes at the point straight below: east slides across the view, north runs away towards the horizon. */
const NORTH = normalize(sub(FORWARD, scale(NADIR, dot(FORWARD, NADIR))));
const EAST = normalize(cross(NORTH, NADIR));

const HORIZON_COS = RADIUS / DISTANCE;

type MapPoint = { x: number; y: number };

/** Where a map point is seen from the station, as a direction; null when it is over the horizon. */
function sight(p: MapPoint): Vec3 | null {
  const onPlane = add(scale(NADIR, -RADIUS), add(scale(EAST, p.x), scale(NORTH, p.y)));
  const u = normalize(onPlane);
  if (dot(u, scale(NADIR, -1)) < HORIZON_COS) return null;
  return normalize(add(scale(NADIR, DISTANCE), scale(u, RADIUS)));
}

/** Project a direction (something infinitely far) through the camera. */
const projectFar = (camera: Camera, dir: Vec3) => camera.project(add(camera.eye, scale(dir, 1000)));

/* ---------- The map ---------- */

type Land = { x: number; y: number; r: number; wobble: number[]; colour: number };
type Cloud = { x: number; y: number; puffs: { dx: number; dy: number; r: number }[]; storm: boolean; phase: number };

/** How far a cloud's puffs reach from its centre, in km. */
const reachOf = (c: Cloud) => Math.max(...c.puffs.map((p) => Math.hypot(p.dx, p.dy) + p.r));

/**
 * Whether something round, this big at this map point, could be on screen. Most of the map is out of the
 * windows at any moment; skipping it keeps the clouds and the dark side's lights cheap.
 */
function inView(camera: Camera, at: MapPoint, reach: number) {
  const centre = sight(at);
  const edge = sight({ x: at.x + reach, y: at.y });
  if (!centre || !edge) return true;
  const o = projectFar(camera, centre);
  const e = projectFar(camera, edge);
  const r = Math.hypot(e.x - o.x, e.y - o.y) * 1.6 + 40;
  return o.x + r > 0 && o.x - r < camera.width && o.y + r > 0 && o.y - r < camera.height;
}

/*
 * Seen from 420 km, most of the view is ground within a thousand kilometres
 * of the station; the last thousand and more are squeezed into a band under
 * the limb. The map is laid out for that: small coasts, smaller clouds.
 */
const LANDS: Land[] = [
  { x: -330, y: 300, r: 120, colour: 0 },
  { x: 260, y: 420, r: 95, colour: 3 },
  { x: -560, y: 760, r: 170, colour: 1 },
  { x: 420, y: 900, r: 210, colour: 2 },
  { x: -120, y: 1350, r: 260, colour: 0 },
  { x: 900, y: 1600, r: 300, colour: 1 },
  { x: -1100, y: 1500, r: 280, colour: 3 },
  { x: 300, y: 2200, r: 380, colour: 2 },
  { x: -1500, y: 2300, r: 330, colour: 1 },
  { x: 1500, y: 600, r: 200, colour: 0 },
  { x: -1500, y: 500, r: 160, colour: 2 },
].map((l, i) => ({ ...l, wobble: [hash(i * 3.1) * 6, hash(i * 5.7) * 6, hash(i * 7.3) * 6] }));

const SCATTERED: Cloud[] = Array.from({ length: 110 }, (_, i) => {
  const x = (hash(i * 2.13) - 0.5) * TILE;
  const y = 120 + hash(i * 4.71) ** 1.2 * 2500;
  const stretch = hash(i * 9.3) < 0.35 ? 2.4 : 1;
  // Nearer the station clouds are seen from above and look bigger; keep them small so the windows show weather, not fog.
  const size = (0.45 + hash(i * 3.9) * 0.9) * (0.5 + y / 2500);
  const puffs = Array.from({ length: 6 + Math.floor(hash(i * 1.9) * 11) }, (_, k) => ({
    dx: (hash(i * 31 + k) - 0.5) * 150 * stretch * size,
    dy: (hash(i * 17 + k * 3) - 0.5) * 80 * size,
    r: (12 + hash(i * 13 + k * 7) * 34) * size,
  }));
  return { x, y, puffs, storm: hash(i * 6.6) < 0.22, phase: hash(i * 8.8) * 20 };
});

/** One cyclone, its arms wound round a clear eye, off to the left where the side windows look. */
function cyclone(x: number, y: number, size: number): Cloud {
  const puffs = [];
  for (let arm = 0; arm < 3; arm++)
    for (let k = 0; k < 26; k++) {
      const t = k / 26;
      const a = arm * ((Math.PI * 2) / 3) + t * 5.2;
      const r = (0.12 + t * 0.95) * size;
      puffs.push({ dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.9, r: size * (0.16 - t * 0.08) });
    }
  return { x, y, puffs, storm: true, phase: 0.22 };
}

const CLOUDS: Cloud[] = [...SCATTERED, cyclone(-720, 1050, 210)];
const CLOUD_REACH = new Map(CLOUDS.map((c) => [c, reachOf(c)]));

function landRadius(l: Land, a: number) {
  return l.r * (1 + 0.24 * Math.sin(3 * a + l.wobble[0]) + 0.13 * Math.sin(5 * a + l.wobble[1]) + 0.07 * Math.sin(11 * a + l.wobble[2]));
}

/**
 * City lights: a few cities on each land, each a bright knot with suburbs
 * spilling round it, and villages strung along the coast between them.
 */
const CITIES = LANDS.flatMap((l, li) => {
  const lights: { land: number; dx: number; dy: number; size: number }[] = [];
  const hubs = 2 + Math.floor(l.r / 120);
  for (let h = 0; h < hubs; h++) {
    const a = hash(li * 101 + h * 1.7) * Math.PI * 2;
    const d = Math.sqrt(hash(li * 53 + h * 2.3)) * landRadius(l, a) * 0.8;
    const hub = { x: Math.cos(a) * d, y: Math.sin(a) * d };
    const spread = 18 + hash(li + h * 9) * 30;
    lights.push({ land: li, dx: hub.x, dy: hub.y, size: 2.2 });
    for (let k = 0; k < 26; k++) {
      const r = spread * Math.sqrt(hash(li * 31 + h * 7 + k * 1.3)) * 1.6;
      const t = hash(li * 17 + h * 5 + k * 2.9) * Math.PI * 2;
      lights.push({ land: li, dx: hub.x + Math.cos(t) * r, dy: hub.y + Math.sin(t) * r, size: 0.5 + hash(k * 3.3 + li + h) * 0.7 });
    }
  }
  for (let k = 0; k < 30; k++) {
    const a = hash(li * 71 + k * 4.1) * Math.PI * 2;
    const d = landRadius(l, a) * (0.86 + hash(li * 3 + k) * 0.1);
    lights.push({ land: li, dx: Math.cos(a) * d, dy: Math.sin(a) * d, size: 0.45 + hash(k + li * 2.2) * 0.4 });
  }
  return lights;
});

/** The map slides east under the station; everything wraps round the tile. */
const slide = (x: number, time: number) => {
  const shifted = x + time * GROUND_SPEED + TILE / 2;
  return (((shifted % TILE) + TILE) % TILE) - TILE / 2;
};

/* ---------- Painting ---------- */

export type EarthMood = { dark: boolean; time: number; dpr: number; reducedMotion: boolean };

const puffSprites = new Map<string, HTMLCanvasElement>();

/** A soft round puff of cloud in one colour, drawn once. */
function puff(colour: string): HTMLCanvasElement {
  const cached = puffSprites.get(colour);
  if (cached) return cached;
  const [canvas, t] = offscreen(128, 128);
  const rgb = rgbOf(colour);
  const g = t.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.45, `rgba(${rgb},0.85)`);
  g.addColorStop(0.8, `rgba(${rgb},0.25)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  t.fillStyle = g;
  t.fillRect(0, 0, 128, 128);
  puffSprites.set(colour, canvas);
  return canvas;
}

/** Everything outside the windows: stars, the Earth, its air. The caller clips to the glass. */
export function paintOutside(ctx: Ctx, camera: Camera, pal: StationPalette, mood: EarthMood) {
  const { width, height } = camera;
  const time = mood.reducedMotion ? 0 : mood.time;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, pal.space[0]);
  sky.addColorStop(1, pal.space[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  paintStars(ctx, camera, mood);
  const limb = limbPoints(camera);
  if (limb.length < 2) return;
  ctx.save();
  traceEarth(ctx, camera, limb);
  ctx.clip();
  paintOcean(ctx, camera, pal, limb);
  paintLands(ctx, camera, pal, mood.dark, time);
  paintClouds(ctx, camera, pal, time, mood);
  if (mood.dark) {
    paintCities(ctx, camera, time);
    paintLightning(ctx, camera, mood);
  } else paintGlint(ctx, camera);
  paintHaze(ctx, limb, mood.dark);
  ctx.restore();
  paintAir(ctx, limb, pal, mood.dark);
}

/** The limb seen on screen, left to right. */
function limbPoints(camera: Camera) {
  const a = normalize(cross(NADIR, vec(0, 0, 1)));
  const b = cross(NADIR, a);
  const sin = Math.sqrt(1 - HORIZON_COS * HORIZON_COS);
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i < 180; i++) {
    const t = (i / 180) * Math.PI * 2;
    const dir = add(scale(NADIR, sin), scale(add(scale(a, Math.cos(t)), scale(b, Math.sin(t))), HORIZON_COS));
    const p = projectFar(camera, normalize(dir));
    if (p.depth > 0.2 && Math.abs(p.x - camera.width / 2) < camera.width * 3) points.push({ x: p.x, y: p.y });
  }
  return points.sort((p, q) => p.x - q.x);
}

function traceEarth(ctx: Ctx, camera: Camera, limb: { x: number; y: number }[]) {
  ctx.beginPath();
  limb.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.lineTo(limb[limb.length - 1].x, camera.height * 4);
  ctx.lineTo(limb[0].x, camera.height * 4);
  ctx.closePath();
}

/** The middle of the limb on screen and the way "down" into the Earth from it. */
function limbFrame(limb: { x: number; y: number }[]) {
  const mid = limb[Math.floor(limb.length / 2)];
  const before = limb[Math.max(0, Math.floor(limb.length / 2) - 4)];
  const after = limb[Math.min(limb.length - 1, Math.floor(limb.length / 2) + 4)];
  const tx = after.x - before.x;
  const ty = after.y - before.y;
  const len = Math.hypot(tx, ty) || 1;
  return { mid, down: { x: -ty / len, y: tx / len } };
}

function paintOcean(ctx: Ctx, camera: Camera, pal: StationPalette, limb: { x: number; y: number }[]) {
  const { mid, down } = limbFrame(limb);
  const depth = camera.height * 1.1;
  const g = ctx.createLinearGradient(mid.x, mid.y, mid.x + down.x * depth, mid.y + down.y * depth);
  g.addColorStop(0, pal.ocean[0]);
  g.addColorStop(0.18, pal.ocean[1]);
  g.addColorStop(1, pal.ocean[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, camera.width, camera.height);
}

/** Trace a coastline (or a patch inside one, at `shrink` of its size) on the ground; false if none of it is in sight. */
function traceLand(ctx: Ctx, camera: Camera, l: Land, cx: number, shrink = 1, offset = { x: 0, y: 0 }) {
  ctx.beginPath();
  let drawn = 0;
  for (let k = 0; k <= 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const r = landRadius(l, a + shrink * 2) * shrink;
    const dir = sight({ x: cx + offset.x + Math.cos(a) * r, y: l.y + offset.y + Math.sin(a) * r });
    // Points past the horizon are dropped: what is left is hidden behind the limb anyway.
    if (!dir) continue;
    const p = projectFar(camera, dir);
    if (drawn++ === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  return drawn >= 3;
}

function paintLands(ctx: Ctx, camera: Camera, pal: StationPalette, dark: boolean, time: number) {
  ctx.lineJoin = "round";
  for (const l of LANDS) {
    const cx = slide(l.x, time);
    if (!traceLand(ctx, camera, l, cx)) continue;
    // Shallow sea round every coast, a paler blue fading out.
    if (!dark) {
      ctx.strokeStyle = "rgba(120,220,230,0.35)";
      ctx.lineWidth = 10 * (camera.height / 1080);
      ctx.stroke();
      ctx.strokeStyle = "rgba(150,235,235,0.5)";
      ctx.lineWidth = 4 * (camera.height / 1080);
      ctx.stroke();
    }
    ctx.fillStyle = pal.land[l.colour];
    ctx.fill();
    // Forest, desert and mountains: two patches of another colour inside each land.
    for (const [k, shrink, ox, oy] of [
      [1, 0.45, 0.25, -0.1],
      [2, 0.3, -0.3, 0.25],
    ]) {
      if (!traceLand(ctx, camera, l, cx, shrink, { x: l.r * ox, y: l.r * oy })) continue;
      ctx.fillStyle = pal.land[(l.colour + k) % pal.land.length];
      ctx.globalAlpha = dark ? 0.5 : 0.75;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

/** Each puff is laid flat on the ground, so near the limb it squashes into a thin streak. */
function paintClouds(ctx: Ctx, camera: Camera, pal: StationPalette, time: number, mood: EarthMood) {
  const sprite = puff(pal.cloud);
  const drift = time * 1.5;
  ctx.save();
  for (const c of CLOUDS) {
    const cx = slide(c.x + drift, time);
    if (!inView(camera, { x: cx, y: c.y }, CLOUD_REACH.get(c)!)) continue;
    for (const p of c.puffs) {
      const at = { x: cx + p.dx, y: c.y + p.dy };
      const centre = sight(at);
      const across = sight({ x: at.x + p.r, y: at.y });
      const along = sight({ x: at.x, y: at.y + p.r });
      if (!centre || !across || !along) continue;
      const o = projectFar(camera, centre);
      const ax = projectFar(camera, across);
      const ay = projectFar(camera, along);
      ctx.setTransform((ax.x - o.x) * mood.dpr, (ax.y - o.y) * mood.dpr, (ay.x - o.x) * mood.dpr, (ay.y - o.y) * mood.dpr, o.x * mood.dpr, o.y * mood.dpr);
      ctx.globalAlpha = mood.dark ? 0.75 : 0.92;
      ctx.drawImage(sprite, -1, -1, 2, 2);
    }
  }
  ctx.restore();
}

function paintCities(ctx: Ctx, camera: Camera, time: number) {
  const unit = camera.height / 1080;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "rgba(255,220,150,1)";
  ctx.beginPath();
  const shown = LANDS.map((l) => inView(camera, { x: slide(l.x, time), y: l.y }, l.r * 1.3));
  for (const c of CITIES) {
    if (!shown[c.land]) continue;
    const l = LANDS[c.land];
    const dir = sight({ x: slide(l.x, time) + c.dx, y: l.y + c.dy });
    if (!dir) continue;
    const p = projectFar(camera, dir);
    // The city centres glow; everything else is a pinprick.
    if (c.size > 2) glow(ctx, p.x, p.y, 26 * unit, "255,170,80", 0.42);
    const r = Math.min(2.6, c.size * 1.5) * unit;
    ctx.rect(p.x - r / 2, p.y - r / 2, r, r);
  }
  ctx.fill();
  ctx.restore();
}

/** Storms flicker: now and then a cloud lights from inside, twice in quick succession. */
function paintLightning(ctx: Ctx, camera: Camera, mood: EarthMood) {
  if (mood.reducedMotion) return;
  for (const c of CLOUDS) {
    if (!c.storm) continue;
    const cycle = (mood.time + c.phase) % 2.7;
    const flash = cycle < 0.07 ? 1 : cycle > 0.15 && cycle < 0.22 ? 0.7 : 0;
    if (!flash) continue;
    const dir = sight({ x: slide(c.x + mood.time * 1.5, mood.time), y: c.y });
    if (!dir) continue;
    const p = projectFar(camera, dir);
    const edge = sight({ x: slide(c.x + mood.time * 1.5, mood.time) + 260, y: c.y });
    const r = edge ? Math.max(12, Math.abs(projectFar(camera, edge).x - p.x)) : 20;
    glow(ctx, p.x, p.y, r * 2.2, "190,215,255", 0.6 * flash);
    glow(ctx, p.x, p.y, r * 0.6, "240,248,255", 0.9 * flash);
  }
}

/** The sun's reflection on the sea, low in the view. */
function paintGlint(ctx: Ctx, camera: Camera) {
  const dir = sight({ x: -230, y: 300 });
  if (!dir) return;
  const p = projectFar(camera, dir);
  glow(ctx, p.x, p.y, camera.height * 0.28, "255,250,235", 0.35);
}

/** Near the limb the ground fades into the thickness of the air. */
function paintHaze(ctx: Ctx, limb: { x: number; y: number }[], dark: boolean) {
  const { down } = limbFrame(limb);
  ctx.save();
  ctx.lineJoin = "round";
  for (const [width, alpha] of [
    [90, 0.18],
    [40, 0.26],
    [14, 0.32],
  ]) {
    ctx.beginPath();
    limb.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + down.x * width * 0.4, p.y + down.y * width * 0.4) : ctx.lineTo(p.x + down.x * width * 0.4, p.y + down.y * width * 0.4)));
    ctx.strokeStyle = dark ? `rgba(40,80,150,${alpha * 0.6})` : `rgba(220,240,255,${alpha})`;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.restore();
}

/** The atmosphere seen edge-on: a bright thin blue line by day; by night a faint blue rim and the green airglow just above it. */
function paintAir(ctx: Ctx, limb: { x: number; y: number }[], pal: StationPalette, dark: boolean) {
  const { down } = limbFrame(limb);
  const line = (offset: number, colour: string, alpha: number, width: number) => {
    ctx.beginPath();
    limb.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x - down.x * offset, p.y - down.y * offset) : ctx.lineTo(p.x - down.x * offset, p.y - down.y * offset)));
    ctx.strokeStyle = `rgba(${rgbOf(colour)},${alpha})`;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  if (dark) {
    line(6, pal.limb, 0.22, 16);
    line(3, pal.limb, 0.45, 4);
    line(12, "#7dffb0", 0.32, 3);
  } else {
    line(14, "#4aa8ff", 0.16, 40);
    line(6, pal.limb, 0.45, 14);
    line(2, "#ffffff", 0.8, 4);
  }
  ctx.restore();
}

/* ---------- Stars ---------- */

const STARS = Array.from({ length: 420 }, (_, i) => {
  // Scattered over the half of the sky the view can reach.
  const az = (hash(i * 1.31) - 0.5) * 2.2;
  const el = (hash(i * 2.77) - 0.15) * 1.3;
  const dir = normalize(add(add(FORWARD, scale(normalize(cross(vec(0, 1, 0), FORWARD)), Math.tan(az))), scale(UP, Math.tan(el))));
  return { dir, size: 0.5 + hash(i * 5.5) ** 3 * 1.8, twinkle: hash(i * 9.9) * 6 };
});

function paintStars(ctx: Ctx, camera: Camera, mood: EarthMood) {
  // Against the sunlit Earth only the brightest stars show.
  const minimum = mood.dark ? 0 : 1.6;
  ctx.fillStyle = "#ffffff";
  for (const s of STARS) {
    if (s.size < minimum) continue;
    const p = projectFar(camera, s.dir);
    if (p.depth <= 0.2) continue;
    const flicker = mood.reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(mood.time * 1.7 + s.twinkle);
    ctx.globalAlpha = (mood.dark ? 0.85 : 0.35) * flicker;
    const r = s.size * (camera.height / 1080);
    ctx.fillRect(p.x - r / 2, p.y - r / 2, r, r);
  }
  ctx.globalAlpha = 1;
}
