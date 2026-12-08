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
  /** One ink per Mind Card, from the 1-card up to the 64-card. */
  suits: readonly string[];
  /** The Undo Machine's liquid, which carries the number through the pipes. */
  elixir: string;
  elixirLight: string;
  elixirShade: string;
  /** A playing card's face, and the small print on it. */
  cardFace: string;
  cardText: string;
  /** Laid over a card the trick has passed by, to push it back into the stage. */
  dimmer: string;
  /** A lamp, or a tumbler, that is off. */
  lampOff: string;
  lampOffText: string;
  /** The sparks that run along a stream of light from a card to the lock. */
  streamSpark: string;
  /** How strongly a lit card's rays show against the backdrop. */
  haloRays: number;
  /** The dark recess behind a lock's tumbler before it has turned. */
  lockWell: string;
  /** The Undo Machine's walnut board, its grain and the words painted on it. */
  walnut: string;
  walnutGrain: string;
  boardText: string;
  /** The glass of a bulb or the riser, and the question mark in an empty bulb. */
  bulbGlass: string;
  bulbEmptyText: string;
  /** The narrow banners that hold the dealt columns of cards. */
  banner: string;
  bannerShade: string;
  /** The 1978 lightning's letters and their glow; the teacup's tea, steam and soot. */
  bolt: string;
  boltGlow: string;
  teaInCup: string;
  steam: string;
  soot: string;
  /** Speed Apprentice's score slate and its chalk. */
  slate: string;
  chalk: string;
  /** Polished steel, for a lock's shackle: light, middle, shadow. */
  steel: [string, string, string];
  /** The calendar machine's inner track, where the doomsday dates are painted. */
  doomsdayTrack: string;
  /** Red chalk on the blackboard, for a slip or a pair that adds up. */
  chalkRed: string;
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
  suits: ["#1f6670", "#2f7a55", "#b0701c", "#7d3c98", "#24346e", "#c0282f", "#a4471f"],
  elixir: "#2aa39b",
  elixirLight: "#8fe3d8",
  elixirShade: "#166660",
  cardFace: "#fbf4e2",
  cardText: "#2a1d17",
  dimmer: "#d6c193",
  lampOff: "#4a3328",
  lampOffText: "#a5845c",
  streamSpark: "#c0282f",
  haloRays: 0.7,
  lockWell: "#2a1a12",
  walnut: "#3b2216",
  walnutGrain: "#5a3a26",
  boardText: "#f3e6c8",
  bulbGlass: "#bcd6d1",
  bulbEmptyText: "#5f817c",
  banner: "#24346e",
  bannerShade: "#16214a",
  bolt: "#ffd23a",
  boltGlow: "#fff3a6",
  teaInCup: "#8a4f22",
  steam: "#ffffff",
  soot: "#5b5560",
  slate: "#2c3a35",
  chalk: "#f2efe4",
  steel: ["#f4f3ee", "#b7bbc1", "#686c75"],
  doomsdayTrack: "#f2d5c2",
  chalkRed: "#ff958a",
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
  suits: ["#2a7f8a", "#3a8f62", "#c98a2a", "#9550b3", "#34488f", "#c8323a", "#b5542a"],
  elixir: "#35c9bb",
  elixirLight: "#b5fff2",
  elixirShade: "#1a6e68",
  cardFace: "#f8efd8",
  cardText: "#2a1d17",
  dimmer: "#0b0810",
  lampOff: "#211a2b",
  lampOffText: "#7d6d92",
  streamSpark: "#fff1c4",
  haloRays: 0.22,
  lockWell: "#120d18",
  walnut: "#24140e",
  walnutGrain: "#3d2618",
  boardText: "#f1dcae",
  bulbGlass: "#2c434a",
  bulbEmptyText: "#7a9aa1",
  banner: "#1f2a55",
  bannerShade: "#121a38",
  bolt: "#ffe14d",
  boltGlow: "#fff6b8",
  teaInCup: "#7a431c",
  steam: "#d9e2f0",
  soot: "#4a4552",
  slate: "#1e2926",
  chalk: "#e8e4d6",
  steel: ["#eceef3", "#9ba1ac", "#474b56"],
  doomsdayTrack: "#f0d4bf",
  chalkRed: "#ff958a",
};

export const inksFor = (dark: boolean) => (dark ? EVENING : MATINEE);
