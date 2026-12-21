import { rgb, type Rgb } from "@/components/over-short/scene/color";

/*
 * The two lights the hill is painted in. Day is the last golden hour before
 * the sun goes behind the left-hand ridge: long warm light from the left,
 * violet shadow on the slopes that face away. Night is a clear sky with a
 * moon over the right shoulder, the colour drained out of everything but
 * the fires.
 */

export type Theme = "light" | "dark";

export type Palette = {
  sky: [Rgb, Rgb, Rgb, Rgb];
  /** The low sun or the moon: where it hangs, as a share of the view, and its colour. */
  orb: { x: number; y: number; radius: number; color: Rgb; glow: Rgb };
  stars: number;
  cloud: { lit: Rgb; shade: Rgb; rim: Rgb };
  farHills: [Rgb, Rgb];
  /** The strata from the top down: turf, topsoil, clay, weathered rock, bedrock. */
  strata: [Rgb, Rgb, Rgb, Rgb, Rgb];
  grass: [Rgb, Rgb, Rgb];
  scorch: Rgb;
  /** Direction the main light comes from along x: -1 from the left, 1 from the right. */
  lightFrom: number;
  lit: Rgb;
  shadow: Rgb;
  foliage: [Rgb, Rgb, Rgb];
  bark: Rgb;
  /** The companies' coats and flags. */
  sides: [{ coat: Rgb; flag: Rgb; mark: Rgb }, { coat: Rgb; flag: Rgb; mark: Rgb }];
  canvas: Rgb;
  metal: Rgb;
  wood: Rgb;
  /** How much the night darkens painted things: 0 by day. */
  night: number;
};

export const PALETTES: Record<Theme, Palette> = {
  light: {
    sky: [rgb("#3c4c8c"), rgb("#8f78a8"), rgb("#e9a77a"), rgb("#f8d796")],
    orb: { x: 0.1, y: 0.56, radius: 0.032, color: rgb("#fff3c4"), glow: rgb("#ffcf7a") },
    stars: 0,
    cloud: { lit: rgb("#ffe0b0"), shade: rgb("#9a7f9c"), rim: rgb("#fff4d6") },
    farHills: [rgb("#a98aa6"), rgb("#7f6d8f")],
    strata: [rgb("#7d9640"), rgb("#6e4b2d"), rgb("#a8673b"), rgb("#857a6e"), rgb("#5f5751")],
    grass: [rgb("#a5b04a"), rgb("#6f8b36"), rgb("#d2c063")],
    scorch: rgb("#2a1e17"),
    lightFrom: -1,
    lit: rgb("#ffd98f"),
    shadow: rgb("#4a3c66"),
    foliage: [rgb("#4f6b2c"), rgb("#7c8f3a"), rgb("#c3b45a")],
    bark: rgb("#4a3424"),
    sides: [
      { coat: rgb("#30486f"), flag: rgb("#26457a"), mark: rgb("#f2ead8") },
      { coat: rgb("#8e3a2c"), flag: rgb("#a3302a"), mark: rgb("#f0c84a") },
    ],
    canvas: rgb("#e6d6b2"),
    metal: rgb("#5c6345"),
    wood: rgb("#7a5634"),
    night: 0,
  },
  dark: {
    sky: [rgb("#040716"), rgb("#0b1330"), rgb("#18244a"), rgb("#2b3560")],
    orb: { x: 0.84, y: 0.16, radius: 0.028, color: rgb("#f4f0de"), glow: rgb("#8fa2d6") },
    stars: 260,
    cloud: { lit: rgb("#6f7aa6"), shade: rgb("#1a2142"), rim: rgb("#c9d2f0") },
    farHills: [rgb("#1d2547"), rgb("#141a36")],
    strata: [rgb("#2f4033"), rgb("#2c2219"), rgb("#43302a"), rgb("#34313b"), rgb("#24222b")],
    grass: [rgb("#4a6150"), rgb("#2c3d34"), rgb("#6d8478")],
    scorch: rgb("#0c0908"),
    lightFrom: 1,
    lit: rgb("#b9c6ee"),
    shadow: rgb("#0b0f22"),
    foliage: [rgb("#1d2b25"), rgb("#2c3d33"), rgb("#4b5f5a")],
    bark: rgb("#1c1614"),
    sides: [
      { coat: rgb("#25365a"), flag: rgb("#22396a"), mark: rgb("#d8d6ce") },
      { coat: rgb("#5e2a24"), flag: rgb("#7a2622"), mark: rgb("#c9a640") },
    ],
    canvas: rgb("#8c8578"),
    metal: rgb("#3a3f33"),
    wood: rgb("#3e2e22"),
    night: 1,
  },
};
