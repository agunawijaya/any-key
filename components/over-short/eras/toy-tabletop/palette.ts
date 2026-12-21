import { mix, rgb, shade, type Rgb } from "../../scene/color";
import type { Appearance, Lighting } from "../../scene/side";

/*
 * The Toy Tabletop's colours: a playroom on a sunny afternoon, cream
 * wallpaper, honey-coloured wood, a felt play mat in meadow green with
 * coral and cream in its pattern, and toys in poster-paint primaries. In
 * the evening the room goes plum-dark and one desk lamp pools warm light
 * over the table; the night-light's glow is cooler and reaches everywhere.
 */

export type Palette = {
  wallTop: Rgb;
  wallLow: Rgb;
  wallStripe: Rgb;
  trim: Rgb;
  /** What the window shows: afternoon sky, or the moonlit garden. */
  windowHigh: Rgb;
  windowLow: Rgb;
  curtain: Rgb;
  /** The play mat. */
  rug: Rgb;
  rugLight: Rgb;
  rugDark: Rgb;
  rugCoral: Rgb;
  rugCream: Rgb;
  road: Rgb;
  /** The table under the mat. */
  wood: Rgb;
  woodLight: Rgb;
  woodDark: Rgb;
  /** Where things at the back of the table fade to. */
  haze: Rgb;
  /** Soft shadow under and behind things. */
  shadow: Rgb;
  /** Out-of-focus things at the table's near edge. */
  foreground: Rgb;
  rim: Rgb;
  lamp: Rgb;
};

const DAY: Palette = {
  wallTop: rgb("#f4e6c8"),
  wallLow: rgb("#f8eed8"),
  wallStripe: rgb("#e9d5ae"),
  trim: rgb("#fbf6ea"),
  windowHigh: rgb("#9cc8e6"),
  windowLow: rgb("#e4f1ee"),
  curtain: rgb("#e2725b"),
  rug: rgb("#7fb685"),
  rugLight: rgb("#a6cf9c"),
  rugDark: rgb("#5d9569"),
  rugCoral: rgb("#ee8a6c"),
  rugCream: rgb("#f7ecd0"),
  road: rgb("#8f8e96"),
  wood: rgb("#d29b5d"),
  woodLight: rgb("#ecc288"),
  woodDark: rgb("#a36f3c"),
  haze: rgb("#f3e6cd"),
  shadow: rgb("#4a3a52"),
  foreground: rgb("#7a4f2b"),
  rim: rgb("#fff3cf"),
  lamp: rgb("#ffd88a"),
};

/** The table as the desk lamp lights it: every colour warmed and a little dimmed. */
const lamplit = (c: Rgb) => shade(mix(c, [255, 196, 120], 0.22), 0.74);

const NIGHT: Palette = {
  wallTop: rgb("#100c20"),
  wallLow: rgb("#1b152d"),
  wallStripe: rgb("#161127"),
  trim: rgb("#241d38"),
  windowHigh: rgb("#182448"),
  windowLow: rgb("#34497a"),
  curtain: rgb("#3a2238"),
  rug: lamplit(DAY.rug),
  rugLight: lamplit(DAY.rugLight),
  rugDark: lamplit(DAY.rugDark),
  rugCoral: lamplit(DAY.rugCoral),
  rugCream: lamplit(DAY.rugCream),
  road: lamplit(DAY.road),
  wood: lamplit(DAY.wood),
  woodLight: lamplit(DAY.woodLight),
  woodDark: lamplit(DAY.woodDark),
  haze: rgb("#1c1530"),
  shadow: rgb("#0b0714"),
  foreground: rgb("#0d0915"),
  rim: rgb("#ffd9a0"),
  lamp: rgb("#ffd28a"),
};

/** Under the night-light's glow: cool, even and bright enough to see the whole table. */
const glowing = (c: Rgb) => shade(mix(c, [206, 226, 255], 0.3), 0.92);

const FLARE: Palette = {
  ...NIGHT,
  rug: glowing(DAY.rug),
  rugLight: glowing(DAY.rugLight),
  rugDark: glowing(DAY.rugDark),
  rugCoral: glowing(DAY.rugCoral),
  rugCream: glowing(DAY.rugCream),
  road: glowing(DAY.road),
  wood: glowing(DAY.wood),
  woodLight: glowing(DAY.woodLight),
  woodDark: glowing(DAY.woodDark),
  rim: rgb("#f4f8ff"),
};

export const paletteFor = (appearance: Appearance, lighting: Lighting = "ambient"): Palette =>
  appearance === "day" ? DAY : lighting === "flare" ? FLARE : NIGHT;

/** The dark of the room, laid over whatever the lamp does not reach. */
export const ROOM_DARK: Rgb = [16, 11, 28];

/** Poster-paint colours for blocks, soldiers and wheels. */
export const PAINT = {
  red: rgb("#e2503f"),
  blue: rgb("#3f7fd0"),
  yellow: rgb("#f4c53d"),
  green: rgb("#4fae62"),
  orange: rgb("#f08a35"),
  purple: rgb("#8d67c4"),
  cream: rgb("#f6ead2"),
  pink: rgb("#f4a6b8"),
  plain: rgb("#dfb57c"),
  black: rgb("#33303a"),
} as const;

export const BLOCK_PAINTS: readonly Rgb[] = [PAINT.red, PAINT.blue, PAINT.yellow, PAINT.green, PAINT.orange, PAINT.plain, PAINT.purple];

/** How a toy is lit: its brightness, and how much of the lamp's (or the night-light's) colour is on it. */
export type ToyLight = { k: number; tint: Rgb; tinted: number; night: boolean };

export function toyLight(appearance: Appearance, lighting: Lighting = "ambient", k = 1): ToyLight {
  if (appearance === "day") return { k, tint: [255, 244, 214], tinted: 0.06, night: false };
  if (lighting === "flare") return { k: 0.92 * k, tint: [206, 226, 255], tinted: 0.3, night: true };
  return { k: 0.74 * k, tint: [255, 196, 120], tinted: 0.22, night: true };
}

/** A toy's paint as this light shows it. */
export const lit = (c: Rgb, light: ToyLight, k = 1): Rgb => shade(mix(c, light.tint, light.tinted), light.k * k);

/** The random streams of this era all start with its id. */
export const ERA_ID = "toy-tabletop";
