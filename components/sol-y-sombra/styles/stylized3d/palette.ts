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
  sun: { color: "#ffc970", intensity: 4.2 },
  // A lilac sky in the shade, so the gold sand turns the poster's cool violet there rather than olive.
  hemisphere: { sky: "#8b8af6", ground: "#9a7a5c", intensity: 1.0 },
  rim: { color: "#fff0d0", intensity: 1.1 },
  lamps: null,
  stars: false,
  exposure: 1.0,
  motes: "#fff0c0",
};

export const EVENING: Lighting = {
  sky: { top: "#070b26", horizon: "#3d2c58" },
  fog: { color: "#1c1a36", near: 55, far: 170 },
  // A high moon: cool light and soft shadows, against which the lamps' warm pools read.
  sun: { color: "#9aaeff", intensity: 0.8 },
  hemisphere: { sky: "#33447e", ground: "#3a3028", intensity: 0.7 },
  rim: { color: "#ffcf8a", intensity: 0.7 },
  // Floodlights from the roof, in candela as three measures spotlights (with a gentle falloff over the 25 m down to the sand).
  lamps: { color: "#ffcf90", intensity: 60 },
  stars: true,
  exposure: 1.3,
  motes: "#ffd28a",
};

export const lightingFor = (dark: boolean) => (dark ? EVENING : AFTERNOON);
export const paletteFor = (dark: boolean): PosterPalette => (dark ? POSTER_DARK : POSTER_LIGHT);
