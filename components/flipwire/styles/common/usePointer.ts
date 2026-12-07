"use client";

import { useState } from "react";
import type { BoardScene } from "../style";

/*
 * Pointer input every style shares: a click on a switch presses it; a drag
 * from one switch to another pencils a guessed wire between them. Each style
 * says what lies under a point (`hit`), in its own drawing's units.
 */

/** A pointer that moves this far (drawing units) from where it went down is drawing, not pressing. */
const DRAG_START = 14;

type Point = { x: number; y: number };

export function useBoardPointer(
  svgRef: React.RefObject<SVGSVGElement | null>,
  hit: (at: Point) => number | null,
  scene: BoardScene,
  inert: boolean | undefined,
  onPress?: (i: number) => void,
  onMark?: (from: number, to: number) => void,
) {
  const [start, setStart] = useState<{ from: number; at: Point } | null>(null);
  const [draft, setDraft] = useState<BoardScene["drafting"]>();
  const [hover, setHover] = useState<number | null>(null);

  const toDrawing = (event: React.PointerEvent): Point | null => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: pt.x, y: pt.y };
  };
  const pressable = (i: number | null): i is number => i !== null && !scene.circuit.switches[i].ghost;

  return {
    draft,
    hover,
    down(event: React.PointerEvent) {
      if (inert || event.button !== 0) return;
      const at = toDrawing(event);
      const from = at && hit(at);
      if (!at || !pressable(from)) return;
      setStart({ from, at });
      svgRef.current?.setPointerCapture(event.pointerId);
    },
    move(event: React.PointerEvent) {
      if (inert) return;
      const at = toDrawing(event);
      if (!at) return;
      const over = hit(at);
      setHover(pressable(over) ? over : null);
      if (!start || !onMark) return;
      if (!draft && Math.hypot(at.x - start.at.x, at.y - start.at.y) < DRAG_START) return;
      setDraft({ from: start.from, to: over !== null && over !== start.from ? over : null, point: at });
    },
    up() {
      const begun = start;
      setStart(null);
      if (!begun) return;
      if (draft) {
        if (draft.to !== null && draft.to !== undefined) onMark?.(draft.from, draft.to);
        setDraft(undefined);
      } else onPress?.(begun.from);
    },
    cancel() {
      setStart(null);
      setDraft(undefined);
    },
  };
}
