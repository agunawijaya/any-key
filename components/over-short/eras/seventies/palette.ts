import { rgb, type Rgb } from "../../scene/color";
import type { Appearance, Lighting } from "../../scene/side";

/*
 * The 1970s' colours: a wide dusty plain under a high, hazy sky, ochre and
 * sage, olive-drab vehicles and the brown of churned tracks; by night a
 * blue-black plain under a scatter of stars, and the cold white of an
 * illumination round hanging over it.
 */

export type Palette = {
  skyTop: Rgb;
  skyMid: Rgb;
  skyLow: Rgb;
  cloudLight: Rgb;
  cloudShadow: Rgb;
  /** The far mesas and their haze. */
  far: Rgb;
  farDetail: Rgb;
  /** Rolling range country: dry grass, scrub. */
  country: Rgb;
  countryDark: Rgb;
  scrub: Rgb;
  /** The plain the rounds land on. */
  dust: Rgb;
  dustLight: Rgb;
  dustDark: Rgb;
  track: Rgb;
  /** The berm in front and the nearest silhouettes. */
  near: Rgb;
  nearDark: Rgb;
  olive: Rgb;
  oliveDark: Rgb;
  metal: Rgb;
  concrete: Rgb;
  foreground: Rgb;
  rim: Rgb;
  haze: Rgb;
};

const DAY: Palette = {
  skyTop: rgb("#5d8db8"),
  skyMid: rgb("#a2bfd2"),
  skyLow: rgb("#ece2cc"),
  cloudLight: rgb("#fbf7ee"),
  cloudShadow: rgb("#b9c0c4"),
  far: rgb("#b89c80"),
  farDetail: rgb("#a3876d"),
  country: rgb("#b59f6e"),
  countryDark: rgb("#8c7a52"),
  scrub: rgb("#6c7048"),
  dust: rgb("#c2a476"),
  dustLight: rgb("#e0c99c"),
  dustDark: rgb("#8f7451"),
  track: rgb("#7b6246"),
  near: rgb("#9b8058"),
  nearDark: rgb("#6c573b"),
  olive: rgb("#5e623c"),
  oliveDark: rgb("#3d4027"),
  metal: rgb("#7c7f80"),
  concrete: rgb("#c9c3b4"),
  foreground: rgb("#3a2f22"),
  rim: rgb("#fff4dc"),
  haze: rgb("#efe3c8"),
};

/*
 * Night on the plain is a moonlit one: the dust is the lightest thing in
 * the picture after the sky's foot, so pylons, fences, the gun and the
 * targets stand dark against it and read at a glance.
 */
const NIGHT: Palette = {
  skyTop: rgb("#081222"),
  skyMid: rgb("#13233b"),
  skyLow: rgb("#3a506a"),
  cloudLight: rgb("#4a5d78"),
  cloudShadow: rgb("#0c1422"),
  far: rgb("#273850"),
  farDetail: rgb("#1c2a3e"),
  country: rgb("#34465a"),
  countryDark: rgb("#222f40"),
  scrub: rgb("#16202c"),
  dust: rgb("#4b5a6c"),
  dustLight: rgb("#70839a"),
  dustDark: rgb("#2c3848"),
  track: rgb("#1f2835"),
  near: rgb("#38465a"),
  nearDark: rgb("#1e2836"),
  olive: rgb("#2c3836"),
  oliveDark: rgb("#161d20"),
  metal: rgb("#2a3442"),
  concrete: rgb("#66768a"),
  foreground: rgb("#070b12"),
  rim: rgb("#a9bedb"),
  haze: rgb("#3b516c"),
};

/** The plain under an illumination round: colour drained, pale dust, black shadows. */
const FLARE: Palette = {
  ...NIGHT,
  far: rgb("#6e737c"),
  farDetail: rgb("#5a5f68"),
  country: rgb("#8a8a86"),
  countryDark: rgb("#5a5a58"),
  scrub: rgb("#3a3c3a"),
  dust: rgb("#a6a39c"),
  dustLight: rgb("#d2d0ca"),
  dustDark: rgb("#5e5c58"),
  track: rgb("#4a4846"),
  near: rgb("#706e6a"),
  nearDark: rgb("#353432"),
  olive: rgb("#6a6c64"),
  oliveDark: rgb("#3a3c36"),
  metal: rgb("#9a9ca0"),
  concrete: rgb("#c8c8c6"),
  foreground: rgb("#0b0b0c"),
  rim: rgb("#ffffff"),
  haze: rgb("#5a606c"),
};

export const paletteFor = (appearance: Appearance, lighting: Lighting = "ambient"): Palette =>
  appearance === "day" ? DAY : lighting === "flare" ? FLARE : NIGHT;

export const ERA_ID = "seventies";
