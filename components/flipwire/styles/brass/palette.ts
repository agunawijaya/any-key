/*
 * The Brass Switchboard's two looks. By day: a bright workshop, honey walnut,
 * polished brass. By night: a dark room, the walnut almost black, the brass
 * catching only the filaments' amber, and the proven wires glowing.
 */

export type BrassPalette = {
  wallTop: string;
  wallBottom: string;
  wallLight: string;
  wallLightAlpha: number;
  wainscot: string;
  shadow: string;
  shadowAlpha: number;
  walnut: [string, string, string];
  grainTint: string;
  grainAlpha: number;
  frame: string;
  brass: [string, string, string, string, string];
  brassEdge: string;
  engraveInk: string;
  engraveLight: string;
  porcelain: [string, string, string];
  backing: [string, string];
  frost: string;
  frostAlpha: number;
  frostSheen: string;
  /** The tint of the frost's thicker clouds, as 0..1 RGB. */
  frostCloud: [number, number, number];
  copper: [string, string];
  copperGlow: string;
  echo: [string, string];
  echoGlow: string;
  spark: string;
  glassOff: [string, string];
  filamentOff: string;
  filamentOn: string;
  glowOn: string;
  glowAlpha: number;
  ghostGlow: string;
  pencil: string;
  counterFace: string;
  counterInk: string;
  /** The keyboard cursor's ring. */
  focus: string;
};

export const DAY: BrassPalette = {
  wallTop: "#efe6d4",
  wallBottom: "#e1d2b6",
  wallLight: "#fff8e6",
  wallLightAlpha: 0.85,
  wainscot: "#b99a72",
  shadow: "#3b2412",
  shadowAlpha: 0.35,
  walnut: ["#8c5a34", "#6c4024", "#4a2914"],
  grainTint: "#2a1407",
  grainAlpha: 0.42,
  frame: "#3d2210",
  brass: ["#fff4c4", "#f0cd6c", "#c9952f", "#8a5d17", "#e6bb55"],
  brassEdge: "#6e4a12",
  engraveInk: "#3a2508",
  engraveLight: "#fff6cf",
  porcelain: ["#ffffff", "#f1ede4", "#b9b0a0"],
  backing: ["#6a4428", "#3a2213"],
  frost: "#eef1ec",
  frostAlpha: 0.9,
  frostSheen: "#ffffff",
  frostCloud: [0.62, 0.66, 0.64],
  copper: ["#d9793a", "#ffc08a"],
  copperGlow: "#ff9b4d",
  echo: ["#2f9c8a", "#9ff0dc"],
  echoGlow: "#47d6b8",
  spark: "#fffbe8",
  glassOff: ["#f4f6f4", "#c9cfcc"],
  filamentOff: "#6b5338",
  filamentOn: "#fff6c8",
  glowOn: "#ffc24d",
  glowAlpha: 0.75,
  ghostGlow: "#bfe0ff",
  pencil: "#4a4f57",
  counterFace: "#1b1612",
  counterInk: "#f3ead6",
  focus: "#1f5fd1",
};

export const NIGHT: BrassPalette = {
  wallTop: "#1a120d",
  wallBottom: "#0b0705",
  wallLight: "#ff9f45",
  wallLightAlpha: 0.22,
  wainscot: "#2a1a10",
  shadow: "#000000",
  shadowAlpha: 0.7,
  walnut: ["#4a2c19", "#341d0f", "#1d0f06"],
  grainTint: "#000000",
  grainAlpha: 0.55,
  frame: "#140a04",
  brass: ["#ffe1a0", "#c99a45", "#8a6424", "#4a320c", "#a97b30"],
  brassEdge: "#2f1f06",
  engraveInk: "#1b1003",
  engraveLight: "#e7c27a",
  porcelain: ["#f4ead8", "#c9bba3", "#6d6153"],
  backing: ["#120f0d", "#060504"],
  frost: "#2c302f",
  frostAlpha: 0.86,
  frostSheen: "#8a8f89",
  frostCloud: [0.42, 0.46, 0.45],
  copper: ["#ff8a3d", "#ffd3a1"],
  copperGlow: "#ff7a1f",
  echo: ["#35c7aa", "#b6fff0"],
  echoGlow: "#2fe0bd",
  spark: "#fff4d6",
  glassOff: ["#3a3835", "#1b1a18"],
  filamentOff: "#4a3826",
  filamentOn: "#fff0b8",
  glowOn: "#ffa63a",
  glowAlpha: 0.9,
  ghostGlow: "#9fc8ff",
  pencil: "#e8e4da",
  counterFace: "#0c0a08",
  counterInk: "#ffcf86",
  focus: "#8fd0ff",
};
