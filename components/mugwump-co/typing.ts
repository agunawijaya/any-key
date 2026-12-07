import type { Cell } from "@/lib/mugwump-co/grid";

/*
 * Typing a square by keyboard: "3" then "7" then Enter, as the 1970s
 * programs asked. A digit joins the number being typed while the number stays
 * on the grid, otherwise it starts the next one; a comma or a space moves on
 * by hand, which the bigger grids need for squares like (1, 2).
 */

export type Entry = { x: string; y: string; onY: boolean };

export const EMPTY_ENTRY: Entry = { x: "", y: "", onY: false };

/** A number still on the grid, and no zero in front of another digit ("0" then "5" is the square 0, 5, never 05). */
const fits = (digits: string, size: number) => digits.length <= 2 && Number(digits) < size && !(digits.length === 2 && digits[0] === "0");

export function typeDigit(entry: Entry, digit: string, size: number): Entry {
  if (!entry.onY) {
    if (fits(entry.x + digit, size)) return { ...entry, x: entry.x + digit };
    if (!entry.x) return entry;
    return { ...entry, onY: true, y: fits(digit, size) ? digit : "" };
  }
  return fits(entry.y + digit, size) ? { ...entry, y: entry.y + digit } : entry;
}

/** A comma or space: from x to y. */
export const nextNumber = (entry: Entry): Entry => (entry.x && !entry.onY ? { ...entry, onY: true } : entry);

export function backspace(entry: Entry): Entry {
  if (entry.onY && entry.y) return { ...entry, y: entry.y.slice(0, -1) };
  if (entry.onY) return { ...entry, onY: false };
  return { ...entry, x: entry.x.slice(0, -1) };
}

export const isTyping = (entry: Entry) => entry.x !== "" || entry.onY;

export const enteredCell = (entry: Entry): Cell | null => (entry.x && entry.y ? { x: Number(entry.x), y: Number(entry.y) } : null);

/** As the margin shows it: "3, _" or "3, 7". */
export const entryText = (entry: Entry) => (isTyping(entry) ? `${entry.x || "_"}, ${entry.y || "_"}` : "");
