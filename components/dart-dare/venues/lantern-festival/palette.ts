/*
 * The festival's colours. Day is a bright fair under a high sun: candy
 * awnings, paper in full colour, dust in the air. Night is the same fair lit
 * by its own lanterns: deep indigo above, everything warm below.
 */

export type FestivalPalette = {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  haze: string;
  ground: string;
  groundFar: string;
  /** Lantern paper colours. */
  lanterns: string[];
  bunting: string[];
  awningA: string;
  awningB: string;
  post: string;
  postShade: string;
  trim: string;
  backWall: string;
  backWallPattern: string;
  counter: string;
  counterPanel: string;
  signBoard: string;
  signInk: string;
  signShadow: string;
  stallFronts: string[];
  crowd: string[];
  wheel: string;
  confetti: string[];
};

export const DAY: FestivalPalette = {
  skyTop: "#4fa3dc",
  skyMid: "#8cc9ec",
  skyLow: "#fde7c2",
  haze: "rgba(255,236,205,0.55)",
  ground: "#d9b98f",
  groundFar: "#e8d2b0",
  lanterns: ["#e0402f", "#f07a2b", "#f4b62f", "#e8607a", "#f5e1b0", "#2f9c8f"],
  bunting: ["#e0402f", "#f4b62f", "#2f9c8f", "#f5e8cf", "#e8607a", "#3c6fb6"],
  awningA: "#d9382c",
  awningB: "#fbf2df",
  post: "#b8321f",
  postShade: "#6d1a0e",
  trim: "#e9b54a",
  backWall: "#1d5e63",
  backWallPattern: "rgba(255,226,160,0.22)",
  counter: "#9b4a22",
  counterPanel: "#1f6a6c",
  signBoard: "#1a4f5a",
  signInk: "#fff1d4",
  signShadow: "#b8321f",
  stallFronts: ["#3c6fb6", "#2f9c8f", "#e8607a", "#f0a63a", "#7a5cab"],
  crowd: ["#b2524a", "#4f7a9e", "#d39a3f", "#5f8f6e", "#8a5f9c"],
  wheel: "#f4f0ea",
  confetti: ["#e0402f", "#f4b62f", "#2f9c8f", "#3c6fb6", "#e8607a", "#ffffff"],
};

export const NIGHT: FestivalPalette = {
  skyTop: "#080a22",
  skyMid: "#1a1640",
  skyLow: "#4a2443",
  haze: "rgba(255,150,80,0.22)",
  ground: "#2a1c1c",
  groundFar: "#3a2427",
  lanterns: ["#ff4a2e", "#ff7a2a", "#ffb52e", "#ff6a7e", "#ffe2a8", "#ff8f3a"],
  bunting: ["#c8362a", "#d99a2a", "#25786e", "#d9cdb4", "#c45168", "#34588f"],
  awningA: "#a3271d",
  awningB: "#e6d6b8",
  post: "#8e2416",
  postShade: "#3e0c05",
  trim: "#e6b24a",
  backWall: "#122a3b",
  backWallPattern: "rgba(255,210,140,0.16)",
  counter: "#6e3216",
  counterPanel: "#144a4f",
  signBoard: "#123a44",
  signInk: "#fff1d4",
  signShadow: "#a3271d",
  stallFronts: ["#25467a", "#1c5f58", "#8a3748", "#9a6420", "#4d3a72"],
  crowd: ["#120c18", "#170f1c", "#1a1220", "#140d14", "#100b16"],
  wheel: "#2a2240",
  confetti: ["#ff5a3c", "#ffc43d", "#3ed1bd", "#6f9cff", "#ff7aa2", "#fff4d8"],
};
