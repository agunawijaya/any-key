/*
 * The poster's inks. A lithograph printed a handful of flat colours, so the
 * whole stage is drawn from this short list. The matinee is printed on cream
 * stock in daylight; the evening show is the same poster under one spotlight,
 * with its own darker inks rather than the matinee dimmed.
 */

export type Inks = {
  paper: string;
  paperShade: string;
  ink: string;
  /** Ink lines drawn on dark fields, where pure black would vanish. */
  inkOnDark: string;
  red: string;
  redShade: string;
  gold: string;
  goldShade: string;
  goldLight: string;
  velvet: string;
  velvetShade: string;
  velvetLight: string;
  rayA: string;
  rayB: string;
  backdrop: string;
  floor: string;
  floorShade: string;
  floorLight: string;
  plaster: string;
  plasterShade: string;
  brass: [string, string, string];
  glass: string;
  lamp: string;
  /** How much of the stage the darkness swallows outside the light. */
  gloom: number;
  printText: string;
  /** A gear that agrees with what it was told: verdigris green. */
  good: string;
};

export const MATINEE: Inks = {
  paper: "#f3e6c8",
  paperShade: "#e2cfa4",
  ink: "#1d1411",
  inkOnDark: "#1d1411",
  red: "#c0282f",
  redShade: "#7f161f",
  gold: "#e6aa3c",
  goldShade: "#a8702a",
  goldLight: "#f8d886",
  velvet: "#a31f2a",
  velvetShade: "#62101a",
  velvetLight: "#cf3c3f",
  rayA: "#f6dc98",
  rayB: "#efc56c",
  backdrop: "#2a4d5a",
  floor: "#9a6138",
  floorShade: "#6a3e22",
  floorLight: "#bd8452",
  plaster: "#e9c779",
  plasterShade: "#b78838",
  brass: ["#fbe3a0", "#d49a3e", "#7c5220"],
  glass: "rgba(220, 238, 236, 0.18)",
  lamp: "#fff1c4",
  gloom: 0,
  printText: "#1d1411",
  good: "#2f7a55",
};

export const EVENING: Inks = {
  paper: "#1a1626",
  paperShade: "#120f1c",
  ink: "#0b0810",
  inkOnDark: "#0b0810",
  red: "#c8323a",
  redShade: "#6e1420",
  gold: "#e9b04a",
  goldShade: "#8d5d22",
  goldLight: "#ffe199",
  velvet: "#7c1622",
  velvetShade: "#3c0a12",
  velvetLight: "#ab2a33",
  rayA: "#2b2f5e",
  rayB: "#232650",
  backdrop: "#141836",
  floor: "#6b4127",
  floorShade: "#3b2213",
  floorLight: "#94603a",
  plaster: "#c99a4a",
  plasterShade: "#7a5422",
  brass: ["#ffe7a6", "#c98e33", "#5e3c14"],
  glass: "rgba(170, 200, 230, 0.12)",
  lamp: "#ffe7a8",
  gloom: 0.62,
  printText: "#f1dcae",
  good: "#3f9a6c",
};

export const inksFor = (dark: boolean) => (dark ? EVENING : MATINEE);
