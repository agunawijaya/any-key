/*
 * The Stylized 3D style's two lightings and the colours of its diorama. The
 * surfaces take the poster's colours for the sun side (the light does the
 * shading here, so the shade colours aren't needed); the light itself is
 * new: a blazing gold sun and a cool blue sky filling the shade, or an
 * evening ring under warm lamps with stars above the stands.
 */

import { POSTER_DARK, POSTER_LIGHT, type PosterPalette } from "../poster/palette";

export type Lighting = {
  sky: { top: string; horizon: string };
  fog: { color: string; near: number; far: number };
  sun: { color: string; intensity: number };
  /** Light from the sky into the shade, and bounced up off the sand. */
  hemisphere: { sky: string; ground: string; intensity: number };
  /** A thin light from behind the camera's side, to pick out silhouettes. */
  rim: { color: string; intensity: number };
  /** Evening lamps round the top of the stands. */
  lamps: { color: string; intensity: number } | null;
  stars: boolean;
  exposure: number;
  /** Motes in the sunbeams. */
  motes: string;
};

export const AFTERNOON: Lighting = {
  sky: { top: "#5f9fc4", horizon: "#f4dfae" },
  fog: { color: "#efd9a8", near: 60, far: 190 },
  sun: { color: "#ffc970", intensity: 3.6 },
  hemisphere: { sky: "#7fa8f0", ground: "#d9a45a", intensity: 1.7 },
  rim: { color: "#fff0d0", intensity: 0.6 },
  lamps: null,
  stars: false,
  exposure: 1.0,
  motes: "#fff0c0",
};

export const EVENING: Lighting = {
  sky: { top: "#070b26", horizon: "#3d2c58" },
  fog: { color: "#1c1a36", near: 55, far: 170 },
  sun: { color: "#9fb0ff", intensity: 0.35 },
  hemisphere: { sky: "#2a3a7a", ground: "#5a3a2a", intensity: 0.45 },
  rim: { color: "#ffcf8a", intensity: 0.5 },
  lamps: { color: "#ffc77a", intensity: 140 },
  stars: true,
  exposure: 1.15,
  motes: "#ffd28a",
};

export const lightingFor = (dark: boolean) => (dark ? EVENING : AFTERNOON);
export const paletteFor = (dark: boolean): PosterPalette => (dark ? POSTER_DARK : POSTER_LIGHT);
