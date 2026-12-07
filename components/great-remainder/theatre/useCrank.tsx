"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { CRANK } from "../art/GearMachine";
import { sfx } from "../sound";
import { ease } from "./motion";

/*
 * The gear machine's crank, in the player's hands: drag the handle round,
 * hold → or ←, or let the magician spin it to a number. Turns are fractional
 * while moving and settle on a whole turn when let go, with a tick for every
 * numeral that passes under the pointers.
 */

export type Crank = {
  turns: number;
  /** Whole turns the machine now shows. */
  shown: number;
  moving: boolean;
  /** Spins to `target` turns over a time that grows with the distance. */
  spinTo: (target: number) => void;
  setTurns: (turns: number) => void;
  /** The SVG hot spot that lets the player drag the handle; place it in the machine's transform. */
  handle: (machine: { x: number; y: number; scale: number }) => React.ReactNode;
};

const MAX_TURNS = 999;
const clampTurns = (t: number) => Math.max(0, Math.min(MAX_TURNS, t));

export function useCrank({ start = 0, keys = true, onSettle }: { start?: number; keys?: boolean; onSettle?: (turns: number) => void } = {}): Crank {
  const reduced = useReducedMotion();
  const [turns, setTurnsState] = useState(start);
  const [moving, setMoving] = useState(false);
  const live = useRef(start);
  const anim = useRef(0);
  const settle = useRef(onSettle);
  useEffect(() => {
    settle.current = onSettle;
  });

  const show = useCallback((t: number) => {
    const before = Math.round(live.current);
    live.current = t;
    setTurnsState(t);
    if (Math.round(t) !== before) sfx.tick(7);
  }, []);

  const animate = useCallback(
    (target: number, seconds: number) => {
      cancelAnimationFrame(anim.current);
      const from = live.current;
      const to = clampTurns(target);
      if (reduced || seconds <= 0 || from === to) {
        show(to);
        setMoving(false);
        settle.current?.(to);
        return;
      }
      setMoving(true);
      const begin = performance.now();
      const frame = (now: number) => {
        const k = Math.min(1, (now - begin) / 1000 / seconds);
        show(from + (to - from) * ease(k));
        if (k < 1) anim.current = requestAnimationFrame(frame);
        else {
          setMoving(false);
          settle.current?.(to);
        }
      };
      anim.current = requestAnimationFrame(frame);
    },
    [reduced, show],
  );

  const spinTo = useCallback((target: number) => animate(target, Math.min(3.2, 0.5 + Math.abs(target - live.current) * 0.03)), [animate]);
  const snap = useCallback(() => animate(Math.round(live.current), 0.18), [animate]);
  const setTurns = useCallback((t: number) => animate(t, 0), [animate]);

  useEffect(() => () => cancelAnimationFrame(anim.current), []);

  // Holding an arrow key turns the crank, faster the longer it is held.
  useEffect(() => {
    if (!keys) return;
    let direction = 0;
    let held = 0;
    let last = 0;
    let raf = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      held += dt;
      const rate = Math.min(14, 3 + held * 5);
      show(clampTurns(live.current + direction * rate * dt));
      raf = requestAnimationFrame(loop);
    };
    const down = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.getAttribute("role") === "spinbutton" || target.getAttribute("role") === "tab")) return;
      event.preventDefault();
      if (direction) return;
      cancelAnimationFrame(anim.current);
      direction = event.key === "ArrowRight" ? 1 : -1;
      held = 0;
      last = performance.now();
      setMoving(true);
      raf = requestAnimationFrame(loop);
    };
    const up = (event: KeyboardEvent) => {
      if ((event.key === "ArrowRight" && direction === 1) || (event.key === "ArrowLeft" && direction === -1)) {
        direction = 0;
        cancelAnimationFrame(raf);
        snap();
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      cancelAnimationFrame(raf);
    };
  }, [keys, show, snap]);

  const handle = (machine: { x: number; y: number; scale: number }) => (
    <CrankHandle
      machine={machine}
      onDrag={(by) => show(clampTurns(live.current + by))}
      onStart={() => {
        cancelAnimationFrame(anim.current);
        setMoving(true);
      }}
      onEnd={snap}
    />
  );

  return { turns, shown: Math.round(turns), moving, spinTo, setTurns, handle };
}

/** A transparent disc over the crank's gear: drag round it to turn the crank. */
function CrankHandle({ machine, onDrag, onStart, onEnd }: { machine: { x: number; y: number; scale: number }; onDrag: (turns: number) => void; onStart: () => void; onEnd: () => void }) {
  const last = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const cx = machine.x + CRANK.centre.x * machine.scale;
  const cy = machine.y + CRANK.centre.y * machine.scale;
  const angleOf = (event: React.PointerEvent<SVGCircleElement>) => {
    const svg = event.currentTarget.ownerSVGElement;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return 0;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return Math.atan2(p.y - cy, p.x - cx);
  };
  return (
    <circle
      cx={cx}
      cy={cy}
      r={CRANK.reach * machine.scale}
      fill="transparent"
      style={{ cursor: dragging ? "grabbing" : "grab", touchAction: "none" }}
      aria-hidden
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = angleOf(event);
        setDragging(true);
        onStart();
      }}
      onPointerMove={(event) => {
        if (last.current === null) return;
        const angle = angleOf(event);
        let delta = angle - last.current;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        last.current = angle;
        onDrag(delta / CRANK.radiansPerTurn);
      }}
      onPointerUp={() => {
        last.current = null;
        setDragging(false);
        onEnd();
      }}
      onPointerCancel={() => {
        last.current = null;
        setDragging(false);
        onEnd();
      }}
    />
  );
}
