/*
 * The 1970s Graph Paper's two sheets: cream graph paper under a blue pen with
 * a red pen for the rabbit, and a green phosphor screen glowing in the dark.
 */

export type Sheet = {
  night: boolean;
  /** The paper or the screen. */
  ground: string;
  /** Faint lines every cell, stronger every five. */
  minor: string;
  major: string;
  /** The pens. */
  ink: string;
  rabbit: string;
  /** Pencil notes and the teletype's type. */
  note: string;
  /** Anything that must stand out: a squish, a crunch, the target cross. */
  alarm: string;
  /** A glow round every line, the phosphor's bloom; none on paper. */
  glow: number;
  margin: string;
};

export const PAPER: Sheet = {
  night: false,
  ground: "#f4ecd6",
  minor: "rgb(90 140 190 / 0.18)",
  major: "rgb(70 120 180 / 0.35)",
  ink: "#1f3f8a",
  rabbit: "#c8262a",
  note: "#3a3a44",
  alarm: "#c8262a",
  glow: 0,
  margin: "rgb(200 40 40 / 0.45)",
};

export const PHOSPHOR: Sheet = {
  night: true,
  ground: "#031208",
  minor: "rgb(60 255 120 / 0.06)",
  major: "rgb(60 255 120 / 0.14)",
  ink: "#5dff8a",
  rabbit: "#b8ff5a",
  note: "#3fd870",
  alarm: "#d8ffb0",
  glow: 1,
  margin: "rgb(60 255 120 / 0.25)",
};

export const sheetFor = (night: boolean) => (night ? PHOSPHOR : PAPER);

export const MONO = "ui-monospace, Consolas, 'Courier New', monospace";
