/*
 * The Dusk Pond's two lights. Golden hour: a peach and lilac sky, the sun low
 * over the far shore and its gold laid down the water. Moonlight: a deep blue
 * night, a pale moon in the same place, its silver path and the stars
 * mirrored in the pond. Each has its own pigments; neither is the other
 * darkened.
 */

export type PondPalette = {
  night: boolean;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  horizon: string;
  /** The sun, or the moon. */
  orb: string;
  orbGlow: string;
  cloudShade: string;
  cloudLit: string;
  hillFar: string;
  hillNear: string;
  treeFar: string;
  treeNear: string;
  /** Light caught on the top edges of things between us and the sun. */
  rim: string;
  waterFar: string;
  waterMid: string;
  waterNear: string;
  /** The darkest water, in the troughs of ripples. */
  trough: string;
  /** The pale catch of light on a ripple's crest. */
  crest: string;
  glitter: string;
  glitterCore: string;
  pad: string;
  padLit: string;
  padShade: string;
  bloom: string;
  bloomCore: string;
  reed: string;
  reedLit: string;
  cattail: string;
  wood: string;
  woodLit: string;
  woodShade: string;
  bank: string;
  bankLit: string;
  grid: string;
  label: string;
  rings: [string, string, string, string];
  dragonfly: string;
  wing: string;
  firefly: string;
  haze: string;
  /** The card the notes sit on. */
  card: string;
  cardEdge: string;
  text: string;
  textSoft: string;
  accent: string;
};

export const GOLDEN: PondPalette = {
  night: false,
  skyTop: "#6d7bb6",
  skyMid: "#c993a8",
  skyLow: "#f4a874",
  horizon: "#ffd68c",
  orb: "#fff6da",
  orbGlow: "#ffbe6a",
  cloudShade: "#9a7a9e",
  cloudLit: "#ffc58a",
  hillFar: "#b9879a",
  hillNear: "#8e6582",
  treeFar: "#7a5672",
  treeNear: "#4b3450",
  rim: "#ffd47a",
  waterFar: "#f3b07c",
  waterMid: "#aa8aa2",
  waterNear: "#46557a",
  trough: "#2b3d58",
  crest: "#ffe9c2",
  glitter: "#ffc969",
  glitterCore: "#fff4d2",
  pad: "#577a3a",
  padLit: "#a8b84f",
  padShade: "#2f4a2c",
  bloom: "#ffb3c1",
  bloomCore: "#ffe28a",
  reed: "#3a2b2e",
  reedLit: "#ffc56b",
  cattail: "#5a3426",
  wood: "#6b4631",
  woodLit: "#e0a361",
  woodShade: "#3a2721",
  bank: "#35291f",
  bankLit: "#8a6a3a",
  grid: "#fff1d6",
  label: "#fff4e0",
  rings: ["#ff6b4a", "#3fc6ff", "#c58bff", "#7fe05a"],
  dragonfly: "#2e6f8e",
  wing: "#ffe6b0",
  firefly: "#ffe27a",
  haze: "#ffd9a0",
  card: "#fff3e2",
  cardEdge: "#ffffff",
  text: "#3b2733",
  textSoft: "#7a5a64",
  accent: "#c0522e",
};

export const MOONLIT: PondPalette = {
  night: true,
  skyTop: "#050a22",
  skyMid: "#0d1d48",
  skyLow: "#1d3a6e",
  horizon: "#36608e",
  orb: "#f4f2e4",
  orbGlow: "#9fc4ff",
  cloudShade: "#0f1c40",
  cloudLit: "#7f9fd6",
  hillFar: "#16264e",
  hillNear: "#0f1b3c",
  treeFar: "#0c1634",
  treeNear: "#060c22",
  rim: "#b9d4ff",
  waterFar: "#2a4c7c",
  waterMid: "#122a55",
  waterNear: "#081634",
  trough: "#040b1f",
  crest: "#cfe2ff",
  glitter: "#bcd6ff",
  glitterCore: "#ffffff",
  pad: "#173f3c",
  padLit: "#3f8a7a",
  padShade: "#0a2026",
  bloom: "#f6d6ff",
  bloomCore: "#fff6c4",
  reed: "#050a1c",
  reedLit: "#8fb4ff",
  cattail: "#0b1028",
  wood: "#1c2546",
  woodLit: "#6f8cc8",
  woodShade: "#0a0f24",
  bank: "#040818",
  bankLit: "#25335e",
  grid: "#c4d8ff",
  label: "#dce8ff",
  rings: ["#ff8f6e", "#6fd6ff", "#d6a6ff", "#a6f07a"],
  dragonfly: "#7fe0ff",
  wing: "#d6ecff",
  firefly: "#f4ff8a",
  haze: "#5f86c8",
  card: "#0c1838",
  cardEdge: "#8fb0ff",
  text: "#e8f0ff",
  textSoft: "#9fb3dc",
  accent: "#ffcf6e",
};

export const pondPalette = (night: boolean) => (night ? MOONLIT : GOLDEN);
