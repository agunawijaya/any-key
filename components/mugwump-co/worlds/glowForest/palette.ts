/*
 * The Glow Forest's two lights. Dawn: a misty forest floor in pale green
 * light that falls in shafts between the trees, dew on the moss. Night:
 * the same floor gone dark, and everything that can glow glowing: moss,
 * mushrooms, the veins in the roots, fireflies. Neither is the other
 * darkened; each has its own pigments.
 */

export type ForestPalette = {
  night: boolean;
  floor: string;
  floorDeep: string;
  floorLight: string;
  moss: string;
  mossLit: string;
  mossDeep: string;
  /** The glow moss gives off, and where the player has searched. */
  mossGlow: string;
  leaf: string[];
  bark: string;
  barkLit: string;
  barkShade: string;
  /** Glowing veins in the roots at night; none by day. */
  vein: string | null;
  fern: string;
  fernLit: string;
  stone: string;
  stoneLit: string;
  /** Mushroom caps, and their glow. */
  caps: string[];
  capGlow: string[];
  spot: string;
  mist: string;
  shaft: string;
  firefly: string;
  fireflyCore: string;
  grid: string;
  label: string;
  rings: [string, string, string, string];
  /** The find's wave of light. */
  wave: string;
  /** Ground the tools have ruled out sinks under this veil. */
  veil: string;
  card: string;
  cardEdge: string;
  text: string;
  textSoft: string;
  accent: string;
};

export const DAWN: ForestPalette = {
  night: false,
  floor: "#7d9163",
  floorDeep: "#3f5236",
  floorLight: "#c9d8a2",
  moss: "#5d8f3c",
  mossLit: "#a9d36a",
  mossDeep: "#2f5a2c",
  mossGlow: "#e9ffb8",
  leaf: ["#c58a3e", "#a5642f", "#d9b35a", "#8a8f3f", "#b86f45"],
  bark: "#7b6550",
  barkLit: "#b59e7d",
  barkShade: "#4a3a2e",
  vein: null,
  fern: "#5f9a48",
  fernLit: "#a9d77a",
  stone: "#9d9d8e",
  stoneLit: "#dcdcca",
  caps: ["#f2e2c2", "#e0884a", "#cf5a43", "#e9c98a"],
  capGlow: ["#fff6d8", "#ffcf9a", "#ffb09a", "#fff0c0"],
  spot: "#fff8ea",
  mist: "#f2f8ea",
  shaft: "#fbffd8",
  firefly: "#e8ff9a",
  fireflyCore: "#ffffff",
  grid: "#24402c",
  label: "#24402c",
  rings: ["#d2452a", "#1f78c8", "#8a3fc0", "#b37a00"],
  wave: "#ffe48a",
  veil: "#1f3a2a",
  card: "#f4f8ee",
  cardEdge: "#ffffff",
  text: "#1f3326",
  textSoft: "#56705c",
  accent: "#167a64",
};

export const NIGHT_GLOW: ForestPalette = {
  night: true,
  floor: "#06140f",
  floorDeep: "#020907",
  floorLight: "#0f2a22",
  moss: "#0e2e23",
  mossLit: "#1f5e47",
  mossDeep: "#071a14",
  mossGlow: "#3dffb4",
  leaf: ["#122a22", "#18301f", "#0f2420", "#1c2e22", "#14281f"],
  bark: "#0f1d1c",
  barkLit: "#24403d",
  barkShade: "#050c0c",
  vein: "#4aa6ff",
  fern: "#0f3a2c",
  fernLit: "#2fbf8a",
  stone: "#16241f",
  stoneLit: "#2c4a40",
  caps: ["#1a4a5e", "#4a1a4e", "#4e3a14", "#173e3a"],
  capGlow: ["#58e6ff", "#ff5ad8", "#ffc35a", "#5dffc8"],
  spot: "#e8fff6",
  mist: "#3a7a7a",
  shaft: "#7fd6c0",
  firefly: "#eaff7a",
  fireflyCore: "#ffffff",
  grid: "#7fffd8",
  label: "#a8ffe2",
  rings: ["#ff6f8f", "#45d8ff", "#c98bff", "#ffd34a"],
  wave: "#7dffd8",
  veil: "#010605",
  card: "#06161a",
  cardEdge: "#5dffc8",
  text: "#e4fff4",
  textSoft: "#8fc7b5",
  accent: "#5dffc8",
};

export const forestPalette = (night: boolean) => (night ? NIGHT_GLOW : DAWN);
