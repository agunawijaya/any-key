/*
 * The Gladiator Arena's two pictures: a blazing noon with gold dust in the
 * air and banners hanging still, and a torchlit night with the crowd's eyes
 * catching the flames. The figures keep the Storybook's ink and shapes; the
 * challenger wears a tunic and a leather cap, and the champion a helmet.
 */

import { MOONLIT, SUNNY, type Look } from "../storybook/look";

const norm = (x: number, y: number) => {
  const l = Math.hypot(x, y);
  return { x: x / l, y: y / l };
};

/** What the arena itself is made of, beyond the Storybook's look. */
export type ArenaStone = {
  stone: string;
  stoneLit: string;
  stoneShade: string;
  mortar: string;
  coping: string;
  sand: { base: string; light: string; dark: string; rake: string };
  seat: string;
  seatShade: string;
  crowd: string[];
  crowdLit: string;
  banners: { cloth: string; trim: string; emblem: string }[];
  sky: { top: string; bottom: string; sun: string };
  awning: [string, string];
  torch: { flame: string; glow: string };
  eyes: string;
};

export const NOON_STONE: ArenaStone = {
  stone: "#c9b394",
  stoneLit: "#eadbbd",
  stoneShade: "#9a7f5e",
  mortar: "#6f5436",
  coping: "#ecd3a3",
  sand: { base: "#e6c88d", light: "#f6e2b2", dark: "#c9a466", rake: "#b48e55" },
  seat: "#dcc29a",
  seatShade: "#b49a73",
  crowd: ["#5a3d34", "#6e4a3a", "#4c3630", "#7b5a44", "#3f2d2a"],
  crowdLit: "#c99a6a",
  banners: [
    { cloth: "#b8322a", trim: "#f0c24a", emblem: "#f6e0a6" },
    { cloth: "#5a3a8a", trim: "#f0c24a", emblem: "#f6e0a6" },
  ],
  sky: { top: "#5fa6dc", bottom: "#f8e2a6", sun: "#fff6d2" },
  awning: ["#c8442f", "#f2deb0"],
  torch: { flame: "#ffcf5a", glow: "#ff9a3a" },
  eyes: "#ffe9a8",
};

export const NIGHT_STONE: ArenaStone = {
  stone: "#5a4a5a",
  stoneLit: "#9a7460",
  stoneShade: "#2f2638",
  mortar: "#211a2a",
  coping: "#7a6070",
  sand: { base: "#6a5866", light: "#9a7a6e", dark: "#4a3e50", rake: "#3a3044" },
  seat: "#3a3048",
  seatShade: "#231c30",
  crowd: ["#120e1c", "#1a1426", "#0d0a16", "#20182c", "#160f20"],
  crowdLit: "#d9864a",
  banners: [
    { cloth: "#8a2a2a", trim: "#d9a84a", emblem: "#e8c98a" },
    { cloth: "#40306a", trim: "#d9a84a", emblem: "#e8c98a" },
  ],
  sky: { top: "#05060f", bottom: "#24183a", sun: "#f3ecd6" },
  awning: ["#5a2a2a", "#4a4050"],
  torch: { flame: "#ffd27a", glow: "#ff8a2a" },
  eyes: "#ffe2a0",
};

export const NOON: Look = {
  ...SUNNY,
  lightGround: norm(-0.4, 0.5),
  lightElevation: (68 * Math.PI) / 180,
  lightScreen: norm(-0.3, -0.95),
  paper: { tint: "#f8e8c6", grain: 0.3, vignette: "#7a4a1c" },
  floor: { base: "#e6c88d", light: "#f6e2b2", dark: "#c9a466", speck: "#b48e55", spot: "#9a7646" },
  shadow: "#6a3f2a",
  kid: {
    ...SUNNY.kid,
    hat: "#8a5a34",
    hatShade: "#6a4224",
    coat: "#c9573a",
    coatShade: "#9c3f28",
    scarf: "#f0c24a",
    scarfStripe: "#fff2c8",
    trousers: "#e0a87e",
    boots: "#7a4a2a",
    pack: "#8a5a3b",
  },
  dust: { fill: "#f6dfa8", shade: "#d6b276" },
  critters: ["#ffe9a0", "#fff4c8", "#f6d27a"],
  lettering: { fill: "#ffd23f", shade: "#d86a28", ink: "#3a2112" },
};

export const TORCHLIT: Look = {
  ...MOONLIT,
  lightGround: norm(-0.3, -0.8),
  lightElevation: (40 * Math.PI) / 180,
  lightScreen: norm(-0.3, -0.95),
  paper: { tint: "#22182a", grain: 0.36, vignette: "#05030a" },
  floor: { base: "#6a5866", light: "#9a7a6e", dark: "#4a3e50", speck: "#3a3044", spot: "#2a2236" },
  shadow: "#0a0612",
  rabbit: { ...MOONLIT.rabbit, fur: "#f4ece6", shade: "#b0a0a8", deep: "#7a6a7a", rim: "#ffd9a0" },
  kid: {
    ...MOONLIT.kid,
    hat: "#6a4a32",
    hatShade: "#4a3022",
    coat: "#a84a34",
    coatShade: "#6e3024",
    scarf: "#d9a84a",
    scarfStripe: "#f0dca8",
    trousers: "#b98a6e",
    boots: "#4a2e22",
    rim: "#ffd9a0",
  },
  dust: { fill: "#8a7080", shade: "#5a4a5e" },
  critters: ["#ffb54a", "#ffd27a", "#ff8a3a"],
  lettering: { fill: "#ffd27a", shade: "#e0702a", ink: "#120a14" },
};

export const gladiatorLook = (night: boolean): Look => (night ? TORCHLIT : NOON);
export const stoneFor = (look: Look): ArenaStone => (look.night ? NIGHT_STONE : NOON_STONE);
