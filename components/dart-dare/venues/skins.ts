import type { BoardSkin } from "./venue";

/*
 * The festival paint: gold, coral, cream and teal, from the gold outwards.
 * By day it is the paint in sunlight; by night it is a touch deeper, because
 * the spotlight, not the sky, has to bring it up.
 */

export const FESTIVAL_DAY: BoardSkin = {
  rings: ["#f4b72f", "#e0533d", "#f3e3c3", "#1c7774"],
  numbers: ["#7a3d00", "#fff1dc", "#8b3a22", "#f3e3c3"],
  wire: "#c9a24a",
  rim: "#8a3a1e",
  rimEdge: "#3e170a",
};

export const FESTIVAL_NIGHT: BoardSkin = {
  rings: ["#ffc23d", "#e04b38", "#f0dcb4", "#17686a"],
  numbers: ["#7a3d00", "#ffeedd", "#8b3a22", "#f0dcb4"],
  wire: "#e0b860",
  rim: "#7a311a",
  rimEdge: "#2c0f06",
};
