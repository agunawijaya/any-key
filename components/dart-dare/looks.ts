import { shade } from "./scene/effects";
import type { DartLook } from "./scene/dart";
import type { HandLook } from "./scene/hand";

/*
 * What each seat wears: its colour on the sleeve and the dart's flights, so
 * a glance at the board says whose dart is whose. Party colours are chosen
 * to stay apart from each other and from the board's rings, by day and by
 * night.
 */

export const PARTY_COLOURS = ["#2f6fb5", "#e0533d", "#2f9a6a", "#8a5cc7", "#e39a1e", "#d24c8d", "#17a2a8", "#7a8a2a"] as const;

export const PARTY_COLOUR_NAMES: Record<(typeof PARTY_COLOURS)[number], string> = {
  "#2f6fb5": "Blue",
  "#e0533d": "Red",
  "#2f9a6a": "Green",
  "#8a5cc7": "Violet",
  "#e39a1e": "Amber",
  "#d24c8d": "Pink",
  "#17a2a8": "Teal",
  "#7a8a2a": "Olive",
};

/** Names a fresh party starts with; the players type their own. */
export const STARTER_NAMES = ["Rina", "Theo", "Maya", "Kofi", "Ines", "Arlo", "Suki", "Bram"];

const SKINS = [
  { skin: "#c58a5f", skinShadow: "#8f5a3a", skinLight: "#e2ad85" },
  { skin: "#e3b48f", skinShadow: "#b07a58", skinLight: "#f4d2b4" },
  { skin: "#8d5a3b", skinShadow: "#5c3521", skinLight: "#b07a55" },
  { skin: "#f0c8a6", skinShadow: "#c48f6c", skinLight: "#fbe2cc" },
];

/** A seat's arm: its colour on the sleeve, and one of a few skin tones by seat. */
export function handFor(colour: string, seat: number, dark: boolean): HandLook {
  const tone = SKINS[seat % SKINS.length];
  return {
    sleeve: colour,
    cuff: shade(colour, -0.32),
    ...tone,
    rim: dark ? "rgba(255,190,120,0.7)" : null,
  };
}

export function dartFor(colour: string): DartLook {
  return { barrel: "#c99a3c", flight: colour, flightEdge: shade(colour, -0.45) };
}
