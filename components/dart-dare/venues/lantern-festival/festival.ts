import { createRng } from "@/lib/kit/rng";
import { BOARD_CENTRE } from "../../scene/layout";
import { vec, type Camera } from "../../scene/camera";
import { FESTIVAL_DAY, FESTIVAL_NIGHT } from "../skins";
import type { Venue, VenueFrame } from "../venue";
import { paintBackWall, paintBoothFront, type BoothMood } from "./booth";
import { paintFarLanterns, paintNearLanterns } from "./lanterns";
import { DAY, NIGHT, type FestivalPalette } from "./palette";
import { paintSky, paintWheel, sunPosition } from "./sky";
import { festivalSounds } from "./sound";
import { paintCrowd, paintGround, paintStalls } from "./street";

/*
 * The Lantern Festival. By day a bright fair: striped awnings, bunting, a
 * crowd drifting past, the sun glaring off the lacquer. By night the same fair
 * under hundreds of paper lanterns, the booth in its own spotlight.
 */

const palette = (dark: boolean): FestivalPalette => (dark ? NIGHT : DAY);

const moodOf = (frame: VenueFrame): BoothMood => ({
  time: frame.time,
  dark: frame.dark,
  excitement: frame.excitement,
  reducedMotion: frame.reducedMotion,
  winnerColour: frame.winnerColour,
  winAge: frame.winAge,
  dpr: frame.dpr,
});

const BUNTING = (() => {
  const rng = createRng("festival/bunting");
  return [
    { a: vec(-3.4, 3.35, 2.5), b: vec(3.4, 3.4, 2.7), dip: 0.6, flags: 26 },
    { a: vec(-5.5, 4.6, 3.4), b: vec(-2.2, 3.5, 3.6), dip: 0.25, flags: 12 },
    { a: vec(2.2, 3.5, 3.6), b: vec(5.5, 4.6, 3.4), dip: 0.25, flags: 12 },
  ].map((s) => ({ ...s, colours: Array.from({ length: s.flags }, () => rng.int(0, 5)), phases: Array.from({ length: s.flags }, () => rng.float() * 6) }));
})();

function paintBunting(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, frame: VenueFrame) {
  const point = (s: (typeof BUNTING)[number], t: number) =>
    vec(s.a.x + (s.b.x - s.a.x) * t, s.a.y + (s.b.y - s.a.y) * t - s.dip * 4 * t * (1 - t), s.a.z + (s.b.z - s.a.z) * t);
  for (const s of BUNTING) {
    ctx.strokeStyle = frame.dark ? "rgba(255,210,160,0.35)" : "rgba(70,50,40,0.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const q = camera.project(point(s, i / 24));
      if (i === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();
    for (let i = 0; i < s.flags; i++) {
      const t0 = (i + 0.1) / s.flags;
      const t1 = (i + 0.9) / s.flags;
      const a = camera.project(point(s, t0));
      const b = camera.project(point(s, t1));
      const flutter = frame.reducedMotion ? 0 : Math.sin(frame.time * (2 + frame.excitement * 4) + s.phases[i]) * 0.25;
      const len = 0.2 * ((a.scale + b.scale) / 2);
      const mx = (a.x + b.x) / 2 + flutter * len;
      const my = (a.y + b.y) / 2 + len;
      ctx.fillStyle = pal.bunting[s.colours[i]];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(mx, my);
      ctx.closePath();
      ctx.fill();
      if (frame.dark) {
        ctx.fillStyle = "rgba(8,6,20,0.45)";
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo((a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.lineTo(mx, my);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

function paintDayLight(ctx: CanvasRenderingContext2D, camera: Camera) {
  const { width, height } = camera;
  const sun = sunPosition(camera);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Sun glare washing in from the top left.
  const wash = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, height * 1.4);
  wash.addColorStop(0, "rgba(255,240,200,0.28)");
  wash.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  const cx = width / 2;
  const cy = height / 2;
  ctx.restore();
  const vignette = ctx.createRadialGradient(cx, cy, height * 0.5, cx, cy, height * 1.15);
  vignette.addColorStop(0, "rgba(60,30,10,0)");
  vignette.addColorStop(1, "rgba(60,30,10,0.18)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function paintNightLight(ctx: CanvasRenderingContext2D, camera: Camera) {
  const { width, height } = camera;
  const cx = width / 2;
  const cy = height * 0.45;
  const vignette = ctx.createRadialGradient(cx, cy, height * 0.35, cx, cy, height * 1.1);
  vignette.addColorStop(0, "rgba(4,3,14,0)");
  vignette.addColorStop(1, "rgba(4,3,14,0.6)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

export const lanternFestival: Venue = {
  id: "lantern-festival",
  name: "Lantern Festival",
  blurb: "A booth at the fair: bunting and a crowd by day, a thousand paper lanterns by night.",
  sounds: festivalSounds,
  skin: (dark) => (dark ? FESTIVAL_NIGHT : FESTIVAL_DAY),
  boardLight: (frame) =>
    frame.dark
      ? { spot: 1, sun: 0, ambient: 0.62, tint: "#ffe3b0" }
      : { spot: 0, sun: 0.85, ambient: 0.96, tint: "#fff4dc" },

  paintBehind(frame) {
    const { ctx, camera, dark, time } = frame;
    const pal = palette(dark);
    paintSky(ctx, camera, pal, dark, time);
    frame.paintSkyEffects();
    paintWheel(ctx, camera, pal, dark, time);
    paintGround(ctx, camera, pal, dark);
    paintStalls(ctx, camera, pal, dark, time);
    paintCrowd(ctx, camera, pal, dark, time, frame.excitement);
    paintFarLanterns(ctx, camera, pal, moodOf(frame));
    paintBackWall(ctx, camera, pal, moodOf(frame));
  },

  paintBooth(frame) {
    paintBoothFront(frame.ctx, frame.camera, palette(frame.dark), moodOf(frame));
  },

  paintFront(frame) {
    const { ctx, camera, dark } = frame;
    const pal = palette(dark);
    paintBunting(ctx, camera, pal, frame);
    paintNearLanterns(ctx, camera, pal, moodOf(frame));
    if (dark) paintNightLight(ctx, camera);
    else paintDayLight(ctx, camera);
  },

  react(event, effects, rng, dark) {
    const pal = palette(dark);
    if (event.kind === "bullseye") {
      effects.confettiBurst(event.at, rng, pal.confetti, 170, 1);
    } else if (event.kind === "win") {
      if (dark) {
        const colours = ["#ff5a3c", "#ffc43d", "#6fd8ff", "#ff7ad0", "#9dff8a", event.colour];
        // Over the open sky either side of the sign, alternating, the first ones quickly.
        for (let i = 0; i < 12; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const x = side * (19 + rng.float() * 12);
          const z = 32 + rng.float() * 8;
          effects.launch(vec(x * 0.8, 2, z), vec(x, 15 + rng.float() * 8, z), rng, rng.pick(colours), rng.pick(colours), i * 0.2);
        }
      } else {
        const above = vec(BOARD_CENTRE.x, 3.6, 3.2);
        effects.streamerFall(above, 6, rng, [...pal.bunting, event.colour], 30);
        effects.balloonRelease(vec(0, 0.4, 3.2), 6.5, rng, ["#e0402f", "#f4b62f", "#2f9c8f", "#3c6fb6", "#e8607a", event.colour], 16);
        effects.confettiRain(vec(0, 3.8, 3.2), 6, rng, pal.confetti, 140);
      }
    }
  },
};
