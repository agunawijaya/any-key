/*
 * Where everything sits on the Hall's keyboard: five rows, thirteen units
 * wide, each letter where it is on a real one, so the finger that knows the
 * key finds the game.
 */

/** The key each game lives on: its first letter where that was free, or another that suits it. */
export const GAME_KEYS: Record<string, string> = {
  "two-humps": "2",
  "five-tanks": "5",
  wombats: "W",
  "ten-turns": "R",
  "long-memory": "K",
  "sol-y-sombra": "Y",
  escape: "O",
  "23mtch": "S",
  "dart-dare": "D",
  flipwire: "F",
  "great-remainder": "G",
  "hold-the-hill": "H",
  lander: "C",
  music: "B",
  "pane-and-simple": "P",
  "mugwump-co": "M",
  "over-short": "/",
};

/** `code` is the key's place on a real keyboard (`event.code`), `units` its width. */
export type KeySpec = { code: string; label: string; units: number };

const letters = (row: string): KeySpec[] => [...row].map((c) => ({ code: /[0-9]/.test(c) ? `Digit${c}` : `Key${c}`, label: c, units: 1 }));
const key = (code: string, label: string, units: number): KeySpec => ({ code, label, units });

export const ROWS: KeySpec[][] = [
  [key("Escape", "esc", 1), ...letters("1234567890"), key("Backspace", "back", 2)],
  [key("Tab", "tab", 1.5), ...letters("QWERTYUIOP"), key("Backslash", "\\", 1.5)],
  [key("CapsLock", "caps", 1.75), ...letters("ASDFGHJKL"), key("Enter", "enter", 2.25)],
  [key("ShiftLeft", "shift", 2.25), ...letters("ZXCVBNM"), key("Comma", ",", 1), key("Period", ".", 1), key("Slash", "/", 1), key("ArrowUp", "", 0.75)],
  [key("ControlLeft", "ctrl", 1.25), key("MetaLeft", "fn", 1), key("AltLeft", "alt", 1.25), key("Space", "", 6), key("AltRight", "alt", 1.25), key("ControlRight", "ctrl", 1.25), key("Delete", "del", 1)],
];

export const WIDTH = 13;

const LABELS = ROWS.flat().map((spec) => spec.label);

/** The games in the order their keys come on the keyboard, row by row. */
export function inKeyOrder<T extends { id: string }>(games: readonly T[]): { game: T; label: string }[] {
  return games
    .filter((game) => game.id in GAME_KEYS)
    .map((game) => ({ game, label: GAME_KEYS[game.id] }))
    .sort((a, b) => LABELS.indexOf(a.label) - LABELS.indexOf(b.label));
}
