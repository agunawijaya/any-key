import type { BoardSkin } from "../venue";

/*
 * The station's colours. Day: the module in hard sunlight, white padding
 * and brushed frames, the Earth blue and white below. Night: the Earth's
 * dark side under the windows, the module lit only by its own panels, cool
 * blue with a few warm status lights.
 */

export type StationPalette = {
  space: [string, string];
  ocean: [string, string, string];
  land: string[];
  cloud: string;
  cloudShade: string;
  limb: string;
  frame: string;
  frameShade: string;
  frameEdge: string;
  module: string;
  moduleShade: string;
  padding: string;
  paddingSeam: string;
  velcro: string;
  rail: string;
  railShade: string;
  label: string;
  labelInk: string;
};

export const DAY: StationPalette = {
  space: ["#02040c", "#0b1430"],
  ocean: ["#7fc4ee", "#2c74c0", "#153f86"],
  land: ["#c2a267", "#7c9450", "#a88c58", "#5d7d45"],
  cloud: "#ffffff",
  cloudShade: "#c9d8ea",
  limb: "#bfe7ff",
  frame: "#dfe3e8",
  frameShade: "#9aa3ae",
  frameEdge: "#5e6773",
  module: "#c3c9d1",
  moduleShade: "#7d8794",
  padding: "#e4e2da",
  paddingSeam: "#b9b5aa",
  velcro: "#3a3d44",
  rail: "#f0b43a",
  railShade: "#9a6c12",
  label: "#f4f4f0",
  labelInk: "#2a2f3a",
};

export const NIGHT: StationPalette = {
  space: ["#000106", "#020615"],
  ocean: ["#1a3a6a", "#0c1e3e", "#061226"],
  land: ["#0e1a30", "#111e34", "#0c172b", "#0f1b31"],
  cloud: "#4a5c80",
  cloudShade: "#141c2e",
  limb: "#4f95e8",
  frame: "#2a3342",
  frameShade: "#171d28",
  frameEdge: "#0b0f16",
  module: "#151b27",
  moduleShade: "#0a0e16",
  padding: "#3a4150",
  paddingSeam: "#232937",
  velcro: "#15181f",
  rail: "#8a6a2a",
  railShade: "#3e2e0e",
  label: "#59616e",
  labelInk: "#151922",
};

/** Mission colours: gold, safety orange, white and a deep blue. */
export const STATION_DAY: BoardSkin = {
  rings: ["#ffc93d", "#ff7a33", "#eef2f6", "#2c5c9a"],
  numbers: ["#7a3d00", "#fff4e6", "#b04a1c", "#eef2f6"],
  wire: "#c9ced6",
  rim: "#4a5260",
  rimEdge: "#1c2029",
};

export const STATION_NIGHT: BoardSkin = {
  rings: ["#ffd04a", "#ff8240", "#e6ecf4", "#2a5896"],
  numbers: ["#7a3d00", "#fff4e6", "#b04a1c", "#e6ecf4"],
  wire: "#dfe6ee",
  rim: "#3e4654",
  rimEdge: "#141820",
};
