import { rgb, type Rgb } from "../../scene/color";
import type { Appearance, Lighting } from "../../scene/side";

/*
 * The Age of Sail's colours: a marine painter's bright day, cobalt sky and
 * white cumulus over green downs, warm limestone, a slate sea; by night the
 * harbour in deep blue-green, lit by torches and ships' lanterns, and the
 * cold white of a light ball hanging over it.
 */

export type Palette = {
  skyTop: Rgb;
  skyMid: Rgb;
  skyLow: Rgb;
  cloudLight: Rgb;
  cloudMid: Rgb;
  cloudShadow: Rgb;
  sea: Rgb;
  seaDark: Rgb;
  seaLight: Rgb;
  /** The far downs and the headland. */
  far: Rgb;
  farDetail: Rgb;
  /** The country behind the guns: pasture, hedgerows, a town. */
  country: Rgb;
  countryDark: Rgb;
  hedge: Rgb;
  stone: Rgb;
  stoneDark: Rgb;
  roof: Rgb;
  /** The meadow the shot lands on. */
  grass: Rgb;
  grassDark: Rgb;
  grassLight: Rgb;
  earth: Rgb;
  /** The bank just in front and the nearest silhouettes. */
  near: Rgb;
  nearDark: Rgb;
  wicker: Rgb;
  foreground: Rgb;
  rim: Rgb;
  haze: Rgb;
  /** Torchlight and lanterns: only at night, but a colour of the palette all the same. */
  torch: Rgb;
};

const DAY: Palette = {
  skyTop: rgb("#3f6f9e"),
  skyMid: rgb("#7fa6c6"),
  skyLow: rgb("#dfe6e3"),
  cloudLight: rgb("#fffdf6"),
  cloudMid: rgb("#eeeeea"),
  cloudShadow: rgb("#a9b6c4"),
  sea: rgb("#4f7488"),
  seaDark: rgb("#34505f"),
  seaLight: rgb("#a9c3cc"),
  far: rgb("#93a99e"),
  farDetail: rgb("#7b9189"),
  country: rgb("#7d9a5c"),
  countryDark: rgb("#56713f"),
  hedge: rgb("#3f5a31"),
  stone: rgb("#d8cdb2"),
  stoneDark: rgb("#a3967b"),
  roof: rgb("#9a5b3f"),
  grass: rgb("#7e9a4f"),
  grassDark: rgb("#56702f"),
  grassLight: rgb("#b4c27a"),
  earth: rgb("#8c7150"),
  near: rgb("#5a7235"),
  nearDark: rgb("#3b4d24"),
  wicker: rgb("#9a7a4c"),
  foreground: rgb("#253019"),
  rim: rgb("#fff7dc"),
  haze: rgb("#e6ece6"),
  torch: rgb("#ffb35a"),
};

const NIGHT: Palette = {
  skyTop: rgb("#050b17"),
  skyMid: rgb("#0b1828"),
  skyLow: rgb("#18283a"),
  cloudLight: rgb("#2c3d52"),
  cloudMid: rgb("#18263a"),
  cloudShadow: rgb("#09111d"),
  sea: rgb("#12283a"),
  seaDark: rgb("#07111a"),
  seaLight: rgb("#4a6a84"),
  far: rgb("#172a3c"),
  farDetail: rgb("#0e1a27"),
  country: rgb("#16292f"),
  countryDark: rgb("#0e1b20"),
  hedge: rgb("#081114"),
  stone: rgb("#3a4652"),
  stoneDark: rgb("#1a2027"),
  roof: rgb("#1e1d22"),
  grass: rgb("#152624"),
  grassDark: rgb("#0c1716"),
  grassLight: rgb("#22372f"),
  earth: rgb("#16161a"),
  near: rgb("#0f1b19"),
  nearDark: rgb("#070c0b"),
  wicker: rgb("#1c1a18"),
  foreground: rgb("#030605"),
  rim: rgb("#5a7690"),
  haze: rgb("#152436"),
  torch: rgb("#ffa046"),
};

/** The land under a light ball: colour drained out, pale on top, black in the hollows. */
const FLARE: Palette = {
  ...NIGHT,
  far: rgb("#6a7682"),
  farDetail: rgb("#545f6b"),
  country: rgb("#7a857f"),
  countryDark: rgb("#4c5552"),
  hedge: rgb("#2c3331"),
  stone: rgb("#cfd1cf"),
  stoneDark: rgb("#8b8f8e"),
  roof: rgb("#5d5a58"),
  grass: rgb("#7f877c"),
  grassDark: rgb("#4b5249"),
  grassLight: rgb("#b9beb3"),
  earth: rgb("#77736c"),
  near: rgb("#59605a"),
  nearDark: rgb("#2c312d"),
  wicker: rgb("#8a857b"),
  foreground: rgb("#0b0d0c"),
  sea: rgb("#5e7280"),
  seaLight: rgb("#dfe7ec"),
  rim: rgb("#ffffff"),
  haze: rgb("#56616e"),
};

export const paletteFor = (appearance: Appearance, lighting: Lighting = "ambient"): Palette =>
  appearance === "day" ? DAY : lighting === "flare" ? FLARE : NIGHT;

/** The random streams of this era all start with its id. */
export const ERA_ID = "age-of-sail";
