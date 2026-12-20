/*
 * The Sci-Fi Lab's two pictures: a clean white test chamber under soft
 * ceiling panels, watched from behind a window; and the same chamber on
 * emergency power, lit red, with the escaped specimen's markings glowing.
 * The figures keep the Storybook's ink and shapes: the kid wears a lab coat
 * and a cap with goggles, and the rabbit carries its glowing markings.
 */

import { MOONLIT, SUNNY, type Look } from "../storybook/look";

const norm = (x: number, y: number) => {
  const l = Math.hypot(x, y);
  return { x: x / l, y: y / l };
};

/** What the chamber is made of. */
export type Chamber = {
  panel: string;
  panelLit: string;
  panelShade: string;
  seam: string;
  floor: { base: string; light: string; dark: string; line: string };
  deck: string;
  deckLine: string;
  strip: string;
  stripGlow: string;
  hazard: [string, string];
  glass: string;
  glassGlint: string;
  watchers: string;
  screen: string;
  marking: string;
  markingGlow: string;
  accent: string;
  beacon: string;
};

export const CLEAN: Chamber = {
  panel: "#e9eef2",
  panelLit: "#f8fbfc",
  panelShade: "#c3ccd4",
  seam: "#9aa7b2",
  floor: { base: "#e4e9ec", light: "#f6f9fa", dark: "#cdd5db", line: "#aab6c0" },
  deck: "#cfd7de",
  deckLine: "#9aa7b2",
  strip: "#bff3ff",
  stripGlow: "#7fe3ff",
  hazard: ["#f2c230", "#2a2f36"],
  glass: "#3a5a70",
  glassGlint: "#cfe9f6",
  watchers: "#1e2a36",
  screen: "#4fd2c8",
  marking: "#2fd6c8",
  markingGlow: "#7ff6ea",
  accent: "#2f8fd8",
  beacon: "#ff4a3a",
};

export const EMERGENCY: Chamber = {
  panel: "#3a3f4c",
  panelLit: "#5a4650",
  panelShade: "#22252f",
  seam: "#14161d",
  floor: { base: "#33363f", light: "#4a3e46", dark: "#24262e", line: "#1a1c22" },
  deck: "#2a2d36",
  deckLine: "#16181e",
  strip: "#ff5a4a",
  stripGlow: "#ff2a1a",
  hazard: ["#c8962a", "#16181c"],
  glass: "#14202a",
  glassGlint: "#ff8a7a",
  watchers: "#05070a",
  screen: "#3ad2a0",
  marking: "#3affd6",
  markingGlow: "#7affe6",
  accent: "#ff5a4a",
  beacon: "#ff3a2a",
};

export const LAB_DAY: Look = {
  ...SUNNY,
  lightGround: norm(-0.2, 0.3),
  lightElevation: (78 * Math.PI) / 180,
  lightScreen: norm(-0.2, -0.98),
  ink: "#26303a",
  inkSoft: "#4a5866",
  paper: { tint: "#eef3f6", grain: 0.12, vignette: "#34485a" },
  floor: { base: "#e4e9ec", light: "#f6f9fa", dark: "#cdd5db", speck: "#aab6c0", spot: "#8a98a4" },
  shadow: "#3a4a5e",
  kid: {
    ...SUNNY.kid,
    hat: "#7ec4e8",
    hatShade: "#4f96bf",
    coat: "#f6f8f9",
    coatShade: "#c9d3db",
    scarf: "#2f8fd8",
    scarfStripe: "#d8eefc",
    trousers: "#3a4560",
    boots: "#2a2f3a",
    pack: "#5a6676",
  },
  dust: { fill: "#e8eef2", shade: "#b8c4ce" },
  critters: ["#7fe3ff", "#bff3ff", "#ffffff"],
  lettering: { fill: "#7fe3ff", shade: "#2f8fd8", ink: "#16202a" },
};

export const LAB_NIGHT: Look = {
  ...MOONLIT,
  lightGround: norm(0.3, 0.6),
  lightElevation: (60 * Math.PI) / 180,
  lightScreen: norm(0.3, -0.95),
  ink: "#0b0d12",
  inkSoft: "#22262e",
  paper: { tint: "#1a1418", grain: 0.2, vignette: "#050203" },
  floor: { base: "#33363f", light: "#4a3e46", dark: "#24262e", speck: "#1a1c22", spot: "#121318" },
  shadow: "#050608",
  rabbit: { ...MOONLIT.rabbit, fur: "#e8eaf0", shade: "#9aa0b0", deep: "#666c7e", rim: "#ff8a7a" },
  kid: {
    ...MOONLIT.kid,
    hat: "#5a8aa8",
    hatShade: "#3a6280",
    coat: "#c8ccd2",
    coatShade: "#80868f",
    scarf: "#2a6aa8",
    scarfStripe: "#b8cce0",
    trousers: "#252a3a",
    boots: "#16181e",
    rim: "#ff8a7a",
  },
  dust: { fill: "#6a6a78", shade: "#3a3a48" },
  critters: ["#ff5a4a", "#ff8a6a", "#3affd6"],
  lettering: { fill: "#3affd6", shade: "#ff5a4a", ink: "#050608" },
};

export const labLook = (night: boolean): Look => (night ? LAB_NIGHT : LAB_DAY);
export const chamberFor = (look: Look): Chamber => (look.night ? EMERGENCY : CLEAN);
