/*
 * The model battlefield's paints. The ground is painted once for both
 * appearances; night is the same table with the room lights off, a blue
 * darkness laid over it and the tanks' headlamps and the fires cutting
 * through. The table it stands on changes with the room.
 */

export type Theme = "light" | "dark";

export const GROUND = {
  sand: "#d6c08f",
  sandLight: "#e4d3a8",
  sandDark: "#bfa572",
  grain: ["#f1e4c2", "#a88d5c", "#c9b07c"],
  grass: "#8ba156",
  grassLight: "#a7bd6c",
  grassDark: "#647d36",
  tuft: "#56702c",
  pebble: "#a59b8a",
  pebbleLight: "#d4cbbb",
  bank: "#a98e5c",
  wetSand: "#b89f6c",
  water: "#4a95ba",
  waterDeep: "#2f6f96",
  waterLight: "#9fd3e6",
  crater: "#8a7448",
  craterDark: "#5c4a2c",
} as const;

export const WALL = {
  brick: ["#b3503a", "#a8472f", "#bd5a40", "#9e432d"],
  brickTop: "#cf7458",
  brickEdge: "#7c3221",
  mortar: "#dcc6a2",
  crack: "#3b1a10",
  shadow: "rgba(58, 38, 18, 0.42)",
} as const;

export const BUSH = {
  dark: "#33561f",
  mid: "#4b7a2e",
  light: "#76a446",
  spark: "#a3c96a",
  shadow: "rgba(40, 50, 20, 0.38)",
} as const;

export type Livery = { body: string; light: string; dark: string; track: string; trackLight: string; stripe: string };

export const LIVERY: [Livery, Livery] = [
  { body: "#6c7d34", light: "#93a656", dark: "#45531d", track: "#2f2d24", trackLight: "#58554a", stripe: "#f2d14a" },
  { body: "#ae5730", light: "#d27f50", dark: "#77361a", track: "#2f2a25", trackLight: "#5a524a", stripe: "#f8f1e2" },
];

export const WRECK = { hull: "#3a332c", light: "#5a5048", dark: "#1d1915", ember: "#ff7a2a" };

export const TABLE: Record<Theme, { wood: string; grain: string; edge: string; lip: string }> = {
  light: { wood: "#7a5a40", grain: "#6a4c35", edge: "#4a3423", lip: "#b89766" },
  dark: { wood: "#1c1a26", grain: "#16141f", edge: "#0c0b12", lip: "#3a3446" },
};

export const NIGHT = { dark: "rgba(8, 14, 38, 0.8)", moon: "rgba(120, 150, 210, 0.10)" };

/** Shadows fall down and to the right, as from a lamp over the top-left of the table. */
export const SHADOW_OFFSET = { x: 5, y: 7 };
