import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "../../scene/color";
import type { FrontCamera, FrontProp } from "../../scene/front";
import { fbm2, hash2, smoothstep } from "../../scene/noise";
import type { Ctx } from "../../scene/paint";
import type { Appearance, Lighting } from "../../scene/side";
import { churchTower, cottage, roundTree, torchGlow } from "./features";
import { ERA_ID, paletteFor, type Palette } from "./palette";
import { paintSky } from "./sky";
import { turningMill } from "./targets";

/*
 * The coast from the church tower where the signaller stands: pasture in
 * hedged fields running down to a bay, the sea filling the far distance,
 * a headland and the town on the skyline. Everything is placed in metres
 * (across, away) so a ball lands exactly where it came down.
 */

/** Where the land gives way to the bay, in metres out, wandering a little across the view. */
const shoreAway = (across: number) => 2700 + fbm2(across / 700, 2, 5, 3) * 500;

/** The hedges between the fields run across the view at these distances, give or take. */
const HEDGE_EVERY = 180;

function hedgeDistance(across: number, away: number) {
  const row = Math.round(away / HEDGE_EVERY);
  const at = row * HEDGE_EVERY + fbm2(across / 160, row, 23, 2) * 30;
  return Math.abs(away - at);
}

export function frontGround(across: number, away: number, appearance: Appearance, lighting: Lighting): Rgb {
  const pal = paletteFor(appearance, lighting);
  const day = appearance === "day";
  const shore = shoreAway(across);
  if (away > shore) {
    const glint = fbm2(across / 30, away / 6, 13, 2);
    const sea = mix(pal.sea, pal.seaLight, smoothstep(0.35, 0.8, glint) * (day ? 0.5 : 0.3));
    return hazed(mix(sea, pal.seaLight, smoothstep(shore + 40, shore, away) * 0.5), away, appearance, pal);
  }
  // Fields of hay and pasture, each its own shade, with the grass's grain.
  const field = Math.floor(away / HEDGE_EVERY) * 31 + Math.floor((across + 2000) / 260);
  const tone = hash2(field, 7, 3);
  let c: Rgb = mix(pal.grass, tone < 0.35 ? pal.grassLight : pal.grassDark, tone < 0.35 ? 0.5 : (tone - 0.35) * 0.6);
  c = shade(c, 0.94 + fbm2(across / 14, away / 10, 7, 2) * 0.1);
  if (tone > 0.8) c = mix(c, [200, 186, 120], day ? 0.35 : 0.1);
  // Mown stripes in the hay fields.
  if (tone < 0.35 && day) c = shade(c, 1 + Math.sin(across / 3.5) * 0.04 * smoothstep(1500, 400, away));
  if (lighting === "ambient") c = shade(c, (day ? 0.8 : 0.92) + smoothstep(-0.45, 0.45, fbm2(across / 420, away / 260, 51, 2)) * (day ? 0.32 : 0.08));
  // The hedges: dark lines with their shadow on the near side.
  const hedge = hedgeDistance(across, away);
  c = mix(c, pal.hedge, smoothstep(4.5, 2.2, hedge) * 0.9);
  // A lane winding down to the shore.
  const lane = Math.abs(across - (fbm2(away / 600, 1, 41, 2) * 260 - 120));
  c = mix(c, mix(pal.earth, pal.stone, 0.3), smoothstep(5, 3, lane) * 0.7);
  // The beach.
  c = mix(c, mix(pal.stone, [226, 208, 170], 0.4), smoothstep(shore - 60, shore - 10, away) * 0.8);
  return hazed(c, away, appearance, pal);
}

export function frontSky(ctx: Ctx, width: number, height: number, horizonY: number, appearance: Appearance) {
  paintSky(ctx, width, height, appearance, horizonY / height);
  const pal = paletteFor(appearance);
  const r = createRng(`${ERA_ID}/front-skyline/${appearance}`).float;
  const haze = appearance === "day" ? pal.haze : pal.skyLow;
  const unit = height * 0.012;
  // A headland across the bay, and the far shore.
  const land = mix(pal.far, haze, 0.35);
  ctx.fillStyle = css(land);
  ctx.beginPath();
  ctx.moveTo(width * 0.55, horizonY + 1);
  ctx.quadraticCurveTo(width * 0.7, horizonY - unit * 3.4, width * 0.86, horizonY - unit * 2.6);
  ctx.lineTo(width * 0.9, horizonY - unit * 0.4);
  ctx.lineTo(width + 10, horizonY + 1);
  ctx.closePath();
  ctx.fill();
  for (let k = 0; k < 6; k++) cottage(ctx, width * (0.64 + k * 0.025), horizonY - unit * (1.6 + Math.sin(k) * 0.4), unit * 1.1, pal, r, mix(pal.stone, haze, 0.4));
  churchTower(ctx, width * 0.7, horizonY - unit * 2.4, unit * 4.4, pal, r, mix(pal.stone, haze, 0.3));
  if (appearance === "night") for (let k = 0; k < 7; k++) torchGlow(ctx, width * (0.62 + r() * 0.2), horizonY - unit * (1 + r()), unit * 0.25, pal.torch, 0.7);
}

/** Hedgerow trees, the odd windmill and, at night, torches, for this camera's view. */
export function frontProps(camera: FrontCamera, aspect: number): FrontProp[] {
  const props: FrontProp[] = [];
  const halfWidth = aspect / 2 / camera.focal;
  const nearest = (camera.height / (1 - camera.horizon)) * camera.focal * 0.95;
  for (let j = Math.floor(nearest / 45); j < 2600 / 45; j++) {
    for (let i = -60; i <= 60; i++) {
      const away = (j + hash2(i, j, 81)) * 45;
      const across = (i + hash2(i, j, 82)) * 40;
      if (Math.abs(across) > away * halfWidth + 30 || away > shoreAway(across) - 60) continue;
      // The target always stands straight down the line of sight: keep that view open, and nothing huge right under the tower.
      if (Math.abs(across) < 130 || away < 260) continue;
      // Trees stand in the hedgerows, and in clumps here and there.
      const inHedge = hedgeDistance(across, away) < 12;
      const clump = smoothstep(0.25, 0.6, fbm2(across / 300, away / 260, 91, 2));
      if (hash2(i, j, 83) > (inHedge ? 0.35 : 0.03 + clump * 0.25)) continue;
      const seed = i * 1000 + j;
      const height = 7 + hash2(i, j, 84) * 8;
      props.push({ across, away, draw: (ctx, x, y, scale, appearance, lighting) => treeProp(ctx, x, y, scale, height, seed, away, appearance, lighting) });
    }
  }
  for (const [across, away] of [
    [-420, 1900],
    [380, 2300],
  ] as const) {
    props.push({ across, away, draw: (ctx, x, y, scale, appearance, lighting) => turningMill(ctx, x, y, scale * 1.3, appearance, lighting, across) });
  }
  for (let k = 0; k < 14; k++) {
    const away = 600 + hash2(k, 1, 61) * 1800;
    const across = (hash2(k, 2, 61) - 0.5) * away * halfWidth * 2;
    props.push({
      across,
      away,
      draw: (ctx, x, y, scale, appearance, lighting) => {
        if (appearance === "night" && lighting === "ambient") torchGlow(ctx, x, y - scale * 2, Math.max(1.2, scale * 0.6), paletteFor(appearance).torch, 0.9);
      },
    });
  }
  return props;
}

/** A colour seen through `away` metres of sea air. */
export function hazed(color: Rgb, away: number, appearance: Appearance, pal: Palette): Rgb {
  const fog = 1 - Math.exp(-away / 3200);
  return mix(color, appearance === "day" ? pal.haze : pal.skyLow, fog * (appearance === "day" ? 0.55 : 0.7));
}

function treeProp(ctx: Ctx, x: number, y: number, scale: number, height: number, seed: number, away: number, appearance: Appearance, lighting: Lighting) {
  const pal = paletteFor(appearance, lighting);
  const r = createRng(`${ERA_ID}/front-tree/${seed}`).float;
  roundTree(ctx, x, y, height * scale, pal, r, hazed(mix(pal.hedge, pal.grassDark, r() * 0.3), away, appearance, pal));
}
