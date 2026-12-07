"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Cell } from "@/lib/mugwump-co/grid";
import { backspace, EMPTY_ENTRY, enteredCell, isTyping, nextNumber, typeDigit, type Entry } from "./typing";

/*
 * Turning the player's hands into uses of a tool on the map. Arrows move a
 * pencilled square; digits type a square's two numbers; Enter uses the tool
 * there; Space skips an effect; J opens the journal; F (held) calls the
 * fireflies when the assist waits to be asked. A click uses the tool.
 *
 * The lantern needs a ring as well as a square. Click a square to set the
 * lantern down (a second click on it lights it), or press on a square and
 * drag the ring out to the size wanted and let go to light it; by keyboard,
 * [ and ] (or - and +) size the ring and Enter lights it.
 */

/** A square on the screen: its centre and side, and how many squares away from it a point lies on the ground. */
export type SquareOnScreen = { x: number; y: number; side: number; reachTo: (clientX: number, clientY: number) => number };

type Args = {
  size: number;
  /** Whether the current tool is the lantern. */
  lantern: boolean;
  /** The largest ring that can be drawn on this grid. */
  maxReach: number;
  /** Keys and clicks are taken only while the map is in play. */
  enabled: boolean;
  /** Uses the tool on a square; the lantern passes its ring. */
  act: (cell: Cell, reach?: number) => void;
  /** A second press; true if it skipped something. */
  skip: () => boolean;
  onJournal: () => void;
  assistOnRequest: boolean;
  setHeld: (held: boolean) => void;
  setHover: (cell: Cell | null) => void;
  cellAt: (x: number, y: number) => Cell | null;
  centreOf: (cell: Cell) => SquareOnScreen | null;
  /** A screen's own keys (the safari's Tab), offered first; return true to claim the key. */
  extraKey?: (event: KeyboardEvent) => boolean;
};

type Drag = { at: Cell; from: { x: number; y: number }; moved: boolean; wasPlanned: boolean };

export function useMapInput({ size, lantern, maxReach, enabled, act, skip, onJournal, assistOnRequest, setHeld, setHover, cellAt, centreOf, extraKey }: Args) {
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [entry, setEntry] = useState<Entry>(EMPTY_ENTRY);
  const [ring, setRing] = useState(3);
  const [planAt, setPlanAt] = useState<Cell | null>(null);
  const drag = useRef<Drag | null>(null);

  const ringFits = Math.min(ring, maxReach);
  // The lantern stands wherever the pencilled square is, or where it was set down by mouse.
  const where = lantern ? (enteredCell(entry) ?? planAt ?? cursor) : null;
  const plan = lantern && where ? { at: where, reach: ringFits } : null;

  const apply = useCallback(
    (cell: Cell, reach?: number) => {
      setEntry(EMPTY_ENTRY);
      setPlanAt(null);
      act(cell, reach);
    },
    [act],
  );

  const sizeRing = useCallback((by: number) => setRing((r) => Math.max(0, Math.min(maxReach, Math.min(r, maxReach) + by))), [maxReach]);

  useEffect(() => {
    if (!enabled) return;
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (extraKey?.(event)) return;
      const key = event.key;
      const claim = () => event.preventDefault();
      if (key.startsWith("Arrow")) {
        claim();
        setEntry(EMPTY_ENTRY);
        setPlanAt(null);
        setCursor((c) => {
          const from = c ?? { x: Math.floor(size / 2), y: Math.floor(size / 2) };
          if (!c) return from;
          const dx = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
          const dy = key === "ArrowUp" ? 1 : key === "ArrowDown" ? -1 : 0;
          return { x: Math.max(0, Math.min(size - 1, from.x + dx)), y: Math.max(0, Math.min(size - 1, from.y + dy)) };
        });
      } else if (/^[0-9]$/.test(key)) {
        claim();
        setEntry((e) => typeDigit(e, key, size));
      } else if ((key === "," || key === " ") && isTyping(entry) && !entry.onY) {
        claim();
        setEntry(nextNumber);
      } else if (key === "Backspace" && isTyping(entry)) {
        claim();
        setEntry(backspace);
      } else if (lantern && (key === "[" || key === "-" || key === "PageDown")) {
        claim();
        sizeRing(-1);
      } else if (lantern && (key === "]" || key === "=" || key === "+" || key === "PageUp")) {
        claim();
        sizeRing(1);
      } else if (key === "Enter") {
        if (event.repeat) return;
        claim();
        if (skip()) return;
        const typed = enteredCell(entry);
        const at = typed ?? planAt ?? cursor;
        if (at) apply(at, lantern ? ringFits : undefined);
        else setCursor({ x: Math.floor(size / 2), y: Math.floor(size / 2) });
      } else if (key === " ") {
        claim();
        skip();
      } else if (key === "j" || key === "J") {
        claim();
        onJournal();
      } else if ((key === "f" || key === "F") && assistOnRequest) {
        claim();
        setHeld(true);
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key === "f" || event.key === "F") setHeld(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [enabled, size, entry, cursor, planAt, lantern, ringFits, apply, skip, onJournal, assistOnRequest, setHeld, sizeRing, extraKey]);

  /* ---------- Pointer ---------- */

  const onPointerDown = (event: React.PointerEvent) => {
    if (!enabled || !lantern || event.button !== 0) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (!cell) return;
    if (skip()) return;
    const wasPlanned = !!planAt && planAt.x === cell.x && planAt.y === cell.y;
    drag.current = { at: cell, from: { x: event.clientX, y: event.clientY }, moved: false, wasPlanned };
    setPlanAt(cell);
    setEntry(EMPTY_ENTRY);
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    setHover(cellAt(event.clientX, event.clientY));
    const d = drag.current;
    if (!d) return;
    const centre = centreOf(d.at);
    if (!centre) return;
    if (Math.hypot(event.clientX - d.from.x, event.clientY - d.from.y) > 6) d.moved = true;
    if (!d.moved) return;
    const reach = Math.round(centre.reachTo(event.clientX, event.clientY));
    setRing(Math.max(0, Math.min(maxReach, reach)));
  };

  const onPointerUp = (event: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
    // A drag lights the lantern when let go; a click lights one already set down there.
    if (d.moved || d.wasPlanned) apply(d.at, ringFits);
  };

  const onPointerLeave = () => setHover(null);

  /** Clicks for every tool but the lantern (which works by press and release). */
  const onClick = (event: React.MouseEvent) => {
    if (!enabled || lantern) return;
    if (skip()) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (cell) apply(cell);
  };

  return { cursor, entry, plan, ring: ringFits, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerLeave, onClick } };
}
