"use client";

import { useEffect, useRef } from "react";
import type { Circuit } from "@/lib/flipwire/circuit";
import { hasModifier, isTypingTarget } from "@/lib/kit/keys";

/*
 * The board's keys. Number keys press a row's switches directly (0 is the
 * tenth); arrows move a cursor between switches and Enter presses it. M starts
 * a pencil line: two switches, by number or by cursor, and the line is drawn
 * (G names a ghost as the far end). The rest are one-letter commands.
 */

export type BoardKeyActions = {
  press(index: number): void;
  moveCursor(dx: number, dy: number): void;
  pressCursor(): void;
  /** M, or the next end of the pencil line in progress. */
  pencilKey(): void;
  pencilPick(index: number): void;
  undo?: () => void;
  reset(): void;
  fresh?: () => void;
  hint?: () => void;
  toggleNotebook(): void;
  /** Esc while a pencil line is half drawn. */
  cancel(): boolean;
};

/** The switch a number key names on a row board, or null. */
export function switchForDigit(c: Circuit, key: string): number | null {
  if (!/^[0-9]$/.test(key)) return null;
  const panel = c.switches.flatMap((s, i) => (s.ghost ? [] : [i]));
  if (panel.length > 10) return null;
  const n = key === "0" ? 10 : Number(key);
  return panel[n - 1] ?? null;
}

export function useBoardKeys(circuit: Circuit, active: boolean, marking: boolean, actions: BoardKeyActions) {
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || hasModifier(event) || isTypingTarget(event.target)) return;
      const a = latest.current;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const claim = (run: () => void) => {
        event.preventDefault();
        if (!event.repeat || key.startsWith("Arrow")) run();
      };
      const digit = switchForDigit(circuit, key);
      if (digit !== null) return claim(() => (marking ? a.pencilPick(digit) : a.press(digit)));
      if (marking && key === "g") {
        const ghost = circuit.switches.findIndex((s) => s.ghost);
        if (ghost >= 0) claim(() => a.pencilPick(ghost));
        return;
      }
      switch (key) {
        case "ArrowLeft":
          return claim(() => a.moveCursor(-1, 0));
        case "ArrowRight":
          return claim(() => a.moveCursor(1, 0));
        case "ArrowUp":
          return claim(() => a.moveCursor(0, -1));
        case "ArrowDown":
          return claim(() => a.moveCursor(0, 1));
        case "Enter":
        case " ":
          return claim(() => (marking ? a.pencilKey() : a.pressCursor()));
        case "m":
          return claim(a.pencilKey);
        case "z":
          if (a.undo) claim(a.undo);
          return;
        case "r":
          return claim(a.reset);
        case "n":
          if (a.fresh) claim(a.fresh);
          return;
        case "i":
          if (a.hint) claim(a.hint);
          return;
        case "j":
          return claim(a.toggleNotebook);
        case "Escape":
          if (a.cancel()) event.preventDefault();
          return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, circuit, marking]);
}

/** The nearest switch from `from` in a direction, by board position; ghosts are skipped. */
export function nextInDirection(c: Circuit, from: number, dx: number, dy: number): number {
  const here = c.switches[from];
  let best = from;
  let bestScore = Infinity;
  c.switches.forEach((s, i) => {
    if (i === from || s.ghost) return;
    const vx = s.x - here.x;
    const vy = s.y - here.y;
    const along = vx * dx + vy * dy;
    if (along <= 0.01) return;
    const across = Math.abs(vx * dy - vy * dx);
    const score = along + across * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}
