import type { BoardSkin } from "../venue";

/*
 * The rec room's colours: walnut panelling, harvest gold, avocado and burnt
 * orange. By day the room is warm and dusty in the afternoon sun; by night
 * it is nearly dark, and the lamps, the screen and the lava lamp do the
 * lighting (they are added on top, so the night colours here stay deep).
 */

export type RoomPalette = {
  ceiling: string;
  beam: string;
  beamSide: string;
  plankLight: string;
  plankDark: string;
  groove: string;
  sideWall: string;
  cork: string;
  corkSpeck: string;
  frame: string;
  frameShade: string;
  paper: string[];
  ink: string;
  pins: string[];
  cabinet: string;
  cabinetTop: string;
  grille: string;
  beanbag: string;
  shag: string[];
  sky: [string, string];
  grass: string;
  windowFrame: string;
  curtain: string;
  machine: string;
  machineShade: string;
};

export const DAY: RoomPalette = {
  ceiling: "#b8946a",
  beam: "#6e4426",
  beamSide: "#4e2e19",
  plankLight: "#a8693a",
  plankDark: "#8a5230",
  groove: "#3d2210",
  sideWall: "#7a4a29",
  cork: "#c9955c",
  corkSpeck: "#8a5a2e",
  frame: "#d6a86a",
  frameShade: "#8f6236",
  paper: ["#fbf6e8", "#f6edc8", "#eef4f0", "#fff3d6"],
  ink: "#27325e",
  pins: ["#d8402c", "#f0b429", "#2e7d5b", "#2f5fa8", "#f5f1e6"],
  cabinet: "#5c3519",
  cabinetTop: "#7a4a24",
  grille: "#a37e4c",
  beanbag: "#c8961e",
  shag: ["#e07a2e", "#f2b33d", "#8c4a1e", "#f3e4c0", "#7a8a2e"],
  sky: ["#bfe3f5", "#f5f0dc"],
  grass: "#6f9a3a",
  windowFrame: "#f2ead8",
  curtain: "#e89a3c",
  machine: "#e9dcc0",
  machineShade: "#b3a283",
};

export const NIGHT: RoomPalette = {
  ceiling: "#2a2019",
  beam: "#1d130c",
  beamSide: "#140c07",
  plankLight: "#4a2c18",
  plankDark: "#3b2212",
  groove: "#160b05",
  sideWall: "#2e1a0e",
  cork: "#6e4c2c",
  corkSpeck: "#3e2714",
  frame: "#7a5a36",
  frameShade: "#3f2a16",
  paper: ["#c9bfa6", "#c4b890", "#b9c0b8", "#cdbf9c"],
  ink: "#1c2246",
  pins: ["#b0321f", "#c8921d", "#22604a", "#264b85", "#cfc8b6"],
  cabinet: "#2b170a",
  cabinetTop: "#3c2210",
  grille: "#55402a",
  beanbag: "#6a4e12",
  shag: ["#8a4418", "#9a6e22", "#4a240d", "#8c7e60", "#3e4a1a"],
  sky: ["#0c1430", "#1c2546"],
  grass: "#13200e",
  windowFrame: "#6b6658",
  curtain: "#7a4a1a",
  machine: "#8c826c",
  machineShade: "#5a5242",
};

/** Harvest gold, burnt orange, cream and avocado, from the gold outwards: the paint on a 1978 board. */
export const REC_ROOM_DAY: BoardSkin = {
  rings: ["#f2b33d", "#d9592b", "#f3e6c8", "#5f7a2e"],
  numbers: ["#7a3d00", "#fff1dc", "#8b3a22", "#f3e6c8"],
  wire: "#c8a050",
  rim: "#3e2412",
  rimEdge: "#1a0d05",
};

export const REC_ROOM_NIGHT: BoardSkin = {
  rings: ["#ffc04a", "#e0612e", "#f0ddb8", "#5a7430"],
  numbers: ["#7a3d00", "#ffeedd", "#8b3a22", "#f0ddb8"],
  wire: "#e0b860",
  rim: "#34200f",
  rimEdge: "#150a03",
};
