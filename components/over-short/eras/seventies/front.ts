import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "../../scene/color";
import type { FrontCamera, FrontProp } from "../../scene/front";
import { fbm2, hash2, smoothstep } from "../../scene/noise";
import type { Ctx } from "../../scene/paint";
import type { Appearance, Lighting } from "../../scene/side";
import { mesa, scrub, telephonePole } from "./features";
import { ERA_ID, paletteFor, type Palette } from "./palette";
import { paintSky } from "./sky";
import { distantRadar, thermalGrey } from "./targets";

/*
 * The plain from the observer's jeep on a rise: dust and sage running out
 * flat to a line of mesas, a dry wash wandering across it, a dirt road and
 * its telephone poles, the ruts of tracked vehicles. Everything is placed
 * in metres (across, away) so a round bursts exactly where it came down.
 *
 * By night the observer looks through a thermal sight, so the ground is
 * painted by its heat, not its colour: bare dust has cooled to dark grey,
 * the road and the rocks still hold some of the day, brush is a shade
 * warmer than the ground it stands on. No light changes that, so the
 * ground looks the same under an illumination round as without one.
 */

/** The dry wash: a pale sandy bed wandering across the view at about this distance. */
const washAway = (across: number) => 1500 + fbm2(across / 600, 3, 5, 3) * 420;
/** The dirt road crosses the view further out; poles stand along it. */
const roadAway = (across: number) => 2500 + fbm2(across / 900, 7, 9, 2) * 260;
const POLE_EVERY = 110;

/**
 * The ground is seen at a shallow angle, so anything round on it is squeezed
 * flat on screen. Texture is therefore laid out long in the direction of
 * sight: `GRAIN` metres away for every metre across, which comes out as
 * mottling in the sight rather than streaks.
 */
const GRAIN = 6;

/** How much brush grows at a spot, 0–1: in drifts, thicker along the wash. */
const brushAt = (across: number, away: number) => smoothstep(0.1, 0.6, fbm2(across / 260, away / 900, 91, 3)) * 0.7 + smoothstep(160, 30, Math.abs(away - washAway(across))) * 0.3;

/** Clumps of sage as a speckle on the ground, 0–1. */
const sageAt = (across: number, away: number) => smoothstep(0.4 - brushAt(across, away) * 0.45, 0.58, fbm2(across / 7, away / (7 * GRAIN), 13, 2));

/** The straight range road running away from the observer, left of the line of sight, and the ruts beside it. */
const rangeRoad = (across: number, away: number) => Math.abs(across + 140 + fbm2(away / 900, 1, 41, 2) * 50);
const rutsAt = (across: number, away: number) => Math.abs(Math.abs(across - (fbm2(away / 700, 1, 43, 2) * 160 + 190)) - 1.6);

export function frontGround(across: number, away: number, appearance: Appearance, lighting: Lighting): Rgb {
  const wash = Math.abs(away - washAway(across));
  const road = Math.min(Math.abs(away - roadAway(across)) * 0.5, rangeRoad(across, away));
  const ruts = rutsAt(across, away);
  if (appearance === "night") return thermalGround(across, away, wash, road, ruts);

  const pal = paletteFor(appearance, lighting);
  const patch = fbm2(across / 300, away / (300 * GRAIN), 5, 3);
  let c: Rgb = mix(pal.dust, patch > 0 ? pal.dustLight : mix(pal.dustDark, pal.country, 0.4), Math.min(1, Math.abs(patch) * 1.6));
  c = shade(c, 0.96 + fbm2(across / 10, away / (10 * GRAIN), 7, 2) * 0.07);
  // A salt pan, pale and bare, lying off to one side.
  c = mix(c, [232, 222, 200], smoothstep(0.26, 0.46, fbm2(across / 520 + 3, away / 2600, 77, 2)) * 0.55);
  c = mix(c, pal.scrub, sageAt(across, away) * 0.7);
  // Cloud shadows drifting over the plain.
  c = shade(c, 0.8 + smoothstep(-0.4, 0.4, fbm2(across / 700, away / 1800, 51, 2)) * 0.3);
  c = mix(c, mix(pal.dustLight, [240, 228, 200], 0.5), smoothstep(34, 8, wash) * 0.6);
  c = mix(c, pal.dustDark, smoothstep(50, 36, wash) * smoothstep(28, 36, wash) * 0.5);
  c = mix(c, mix(pal.track, pal.dustLight, 0.5), smoothstep(4.5, 2.5, road) * 0.85);
  c = mix(c, pal.track, smoothstep(0.9, 0.4, ruts) * 0.6 * smoothstep(2400, 300, away));
  return hazed(c, away, pal);
}

function thermalGround(across: number, away: number, wash: number, road: number, ruts: number): Rgb {
  let heat = 0.1 + fbm2(across / 300, away / (300 * GRAIN), 5, 3) * 0.05 + fbm2(across / 10, away / (10 * GRAIN), 7, 2) * 0.02;
  heat += sageAt(across, away) * 0.06;
  heat -= smoothstep(34, 8, wash) * 0.05;
  heat += smoothstep(4.5, 2.5, road) * 0.1 + smoothstep(0.9, 0.4, ruts) * 0.05 * smoothstep(2400, 300, away);
  // The air itself glows a little, so the far ground lifts towards the horizon.
  heat += (1 - Math.exp(-away / 3800)) * 0.07;
  return thermalGrey(heat);
}

export function frontSky(ctx: Ctx, width: number, height: number, horizonY: number, appearance: Appearance) {
  const unit = height * 0.012;
  const r = createRng(`${ERA_ID}/front-skyline`).float;
  if (appearance === "night") {
    // The sky is the coldest thing a thermal sight ever sees.
    const g = ctx.createLinearGradient(0, 0, 0, horizonY);
    g.addColorStop(0, "rgb(6 6 6)");
    g.addColorStop(1, "rgb(40 40 40)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    for (let k = 0; k < 5; k++) mesa(ctx, width * (0.08 + k * 0.21 + r() * 0.06), horizonY + 1, unit * (10 + r() * 14), unit * (1.6 + r() * 2), paletteFor("night"), r, thermalGrey(0.2));
    return;
  }
  paintSky(ctx, width, height, appearance, horizonY / height);
  const pal = paletteFor(appearance);
  for (let k = 0; k < 5; k++) mesa(ctx, width * (0.08 + k * 0.21 + r() * 0.06), horizonY + 1, unit * (10 + r() * 14), unit * (1.6 + r() * 2), pal, r, mix(pal.far, pal.haze, 0.45));
}

/** Brush, rocks, the road's poles and a far radar for this camera's view. */
export function frontProps(camera: FrontCamera, aspect: number): FrontProp[] {
  const props: FrontProp[] = [];
  const halfWidth = aspect / 2 / camera.focal;
  const nearest = (camera.height / (1 - camera.horizon)) * camera.focal * 0.95;
  for (let j = Math.floor(nearest / 40); j < 3200 / 40; j++) {
    for (let i = -70; i <= 70; i++) {
      const away = (j + hash2(i, j, 81)) * 40;
      const across = (i + hash2(i, j, 82)) * 36;
      if (Math.abs(across) > away * halfWidth + 30) continue;
      // The target stands straight down the line of sight: keep that view open.
      if (Math.abs(across) < 90 || away < 220 || rangeRoad(across, away) < 12) continue;
      if (hash2(i, j, 83) > 0.05 + brushAt(across, away) * 0.3) continue;
      const seed = i * 1000 + j;
      const rock = hash2(i, j, 85) < 0.14;
      const height = rock ? 1 + hash2(i, j, 84) * 1.6 : 1.4 + hash2(i, j, 84) * 2.4;
      props.push({ across, away, draw: (ctx, x, y, scale, appearance) => (rock ? rockProp(ctx, x, y, scale * height, seed, away, appearance) : brushProp(ctx, x, y, scale * height, seed, away, appearance)) });
    }
  }
  for (let k = -24; k <= 24; k++) {
    const across = k * POLE_EVERY;
    const away = roadAway(across) + 8;
    if (Math.abs(across) > away * halfWidth + 30) continue;
    props.push({ across, away, draw: (ctx, x, y, scale, appearance) => telephonePole(ctx, x, y, scale * 9, appearance === "night" ? thermalGrey(0.2) : shade(paletteFor(appearance).track, 0.75)) });
  }
  props.push({ across: -560, away: 3000, draw: (ctx, x, y, scale, appearance, lighting) => distantRadar(ctx, x, y, scale * 1.6, appearance, lighting, 0.6) });
  return props;
}

/** A colour seen through `away` metres of dusty air. */
function hazed(color: Rgb, away: number, pal: Palette): Rgb {
  return mix(color, pal.haze, (1 - Math.exp(-away / 3600)) * 0.6);
}

function brushProp(ctx: Ctx, x: number, y: number, h: number, seed: number, away: number, appearance: Appearance) {
  const pal = paletteFor(appearance);
  const r = createRng(`${ERA_ID}/front-brush/${seed}`).float;
  const leaf = appearance === "night" ? thermalGrey(0.2 + r() * 0.05) : hazed(mix(pal.scrub, pal.country, r() * 0.35), away, pal);
  scrub(ctx, x, y, h, appearance === "night" ? { ...pal, rim: thermalGrey(0.3) } : pal, r, leaf);
}

/** A boulder: by night still warm from the day's sun, so one of the brighter things on the plain. */
function rockProp(ctx: Ctx, x: number, y: number, h: number, seed: number, away: number, appearance: Appearance) {
  const pal = paletteFor(appearance);
  const r = createRng(`${ERA_ID}/front-rock/${seed}`).float;
  const stone = appearance === "night" ? thermalGrey(0.3 + r() * 0.08) : hazed(mix(pal.dustDark, pal.far, r() * 0.6), away, pal);
  const w = h * (1.2 + r() * 0.8);
  ctx.fillStyle = css(shade(stone, 0.8));
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y);
  ctx.lineTo(x - w * 0.35, y - h * 0.7);
  ctx.lineTo(x + w * 0.05, y - h);
  ctx.lineTo(x + w * 0.45, y - h * 0.55);
  ctx.lineTo(x + w * 0.5, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(stone, 1.12));
  ctx.beginPath();
  ctx.moveTo(x - w * 0.35, y - h * 0.7);
  ctx.lineTo(x + w * 0.05, y - h);
  ctx.lineTo(x + w * 0.45, y - h * 0.55);
  ctx.lineTo(x, y - h * 0.5);
  ctx.closePath();
  ctx.fill();
}
