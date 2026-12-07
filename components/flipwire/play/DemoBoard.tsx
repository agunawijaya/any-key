"use client";

import { useEffect, useMemo, useState } from "react";
import { botMove } from "@/lib/flipwire/bot";
import { isSolved } from "@/lib/flipwire/circuit";
import { type Machine, press, startMachine } from "@/lib/flipwire/machine";
import { CLASSIC_STANDARD, classicCircuit } from "@/lib/flipwire/wiring";
import { styleEntry } from "../styles";
import type { StyleId } from "../styles/style";
import { sceneOf } from "./scene";
import { useClock } from "./useClock";

/*
 * A board that plays itself: the sensible player works through a Classic
 * board, one press every so often, wires melting through the frost as it
 * learns them; when every lamp is lit it starts on a fresh board. Silent.
 * Used behind the game menu and as the Hall's moving preview (`demo`).
 */

const PRESS_EVERY_MS = 1300;
const REST_AFTER_SOLVE_MS = 3600;

export function DemoBoard({ seed, style, dark, reducedMotion, paused = false }: { seed: string | number; style: StyleId; dark: boolean; reducedMotion: boolean; paused?: boolean }) {
  const [round, setRound] = useState(0);
  const circuit = useMemo(() => classicCircuit(`demo-${seed}-${round}`), [seed, round]);
  const [state, setState] = useState<{ machine: Machine; times: number[] }>(() => ({ machine: startMachine(circuit), times: [] }));
  // A new round's board starts fresh even before the state catches up with it.
  const { machine, times } = useMemo(() => (state.machine.circuit === circuit ? state : { machine: startMachine(circuit), times: [] as number[] }), [state, circuit]);

  useEffect(() => {
    if (paused) return;
    const solved = isSolved(circuit, machine.lamps);
    const timer = window.setTimeout(
      () => {
        if (solved) {
          setRound((r) => r + 1);
          return;
        }
        const move = botMove(machine);
        if (move === null) return setRound((r) => r + 1);
        const next = press(machine, move);
        setState({ machine: next, times: [...times, performance.now()] });
      },
      solved ? REST_AFTER_SOLVE_MS : machine.presses === 0 ? 700 : PRESS_EVERY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [circuit, machine, paused, times]);

  const scene = useMemo(
    () => sceneOf(machine, times, { title: "FLIPWIRE", subtitle: "CLASSIC WIRING", target: CLASSIC_STANDARD, targetLabel: "STANDARD", autoMark: "proven" }),
    [machine, times],
  );
  const entry = styleEntry(style);
  const animating = entry.animating;
  const now = useClock((t) => !paused && !!animating?.(scene, t, dark, reducedMotion), scene);
  const Board = entry.Board;
  return <Board scene={scene} time={now} dark={dark} reducedMotion={reducedMotion} inert />;
}
