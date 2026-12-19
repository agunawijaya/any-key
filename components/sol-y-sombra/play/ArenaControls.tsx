"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ARENA_TICK, gathering, newTruth, stepTruth, truthWindow, type Truth } from "@/lib/sol-y-sombra/arena";
import { FINISHES, type FinishId } from "@/lib/sol-y-sombra/rules";
import panel from "../panel.module.css";
import styles from "./play.module.css";

/*
 * The Arena's controls on screen. During a pass: a pad over the ring to
 * press and hold (the cape held out), and a line saying so; Space does the
 * same. At the moment of truth: a marker swinging across the bull's withers
 * (press in the gold to fix the aim), then the bull gathering itself to drop
 * its head (press on the drop to go in).
 */

/** Press and hold anywhere on the ring to hold the cape out; let go to sweep. Moving while holding counts as a shaky hand. */
export function ArenaPad({ onHold, onSweep, onFidget }: { onHold: () => void; onSweep: () => void; onFidget: (amount: number) => void }) {
  const last = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      className={styles.arenaPad}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = { x: e.clientX, y: e.clientY };
        onHold();
      }}
      onPointerMove={(e) => {
        if (!last.current) return;
        const moved = Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y) / window.innerHeight;
        last.current = { x: e.clientX, y: e.clientY };
        onFidget(moved);
      }}
      onPointerUp={() => {
        last.current = null;
        onSweep();
      }}
      onPointerCancel={() => {
        last.current = null;
        onSweep();
      }}
    />
  );
}

export function ArenaHint({ step, assist }: { step: "cite" | "charge" | "swept"; assist: boolean }) {
  return (
    <div className={styles.arenaHint} aria-live="polite">
      {step === "cite" && <p>Taking up his place. Get ready…</p>}
      {step === "charge" && (
        <p>
          Hold <kbd className={panel.key}>Space</kbd> or press on the ring to hold the cape out. Let go to sweep it as the horns reach the cloth
          {assist ? ", when the ring on the sand turns white" : ""}.
        </p>
      )}
      {step === "swept" && <p>Swept.</p>}
    </div>
  );
}

/**
 * The two presses of the Arena's finish. The marker swings across the gold
 * of the bull's withers; press to fix the aim. Then the bull gathers itself
 * (the bar fills) and drops its head: press on the drop to go in.
 */
export function ArenaTruth({ finish, onDone }: { finish: FinishId; onDone: (timing: number) => void }) {
  const [truth, setTruth] = useState<Truth | null>(null);
  const pressed = useRef(false);
  const done = useRef(false);
  const report = useEffectEvent((timing: number) => onDone(timing));

  useEffect(() => {
    // Every finish gets its own drop: the moment is part of the bull, not of the player's practice.
    const t = newTruth(Math.random);
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      carry += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (carry >= ARENA_TICK && t.step !== "done") {
        carry -= ARENA_TICK;
        stepTruth(t, pressed.current);
        pressed.current = false;
      }
      setTruth({ ...t });
      if (t.step === "done" && !done.current) {
        done.current = true;
        cancelAnimationFrame(raf);
        window.setTimeout(() => report(t.timing ?? 0.5), 350);
      }
    };
    raf = requestAnimationFrame(tick);
    const key = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== " " && e.key !== "Enter")) return;
      e.preventDefault();
      pressed.current = true;
    };
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", key);
    };
  }, []);

  if (!truth) return null;
  const aiming = truth.step === "aim";
  const gather = gathering(truth);
  const dropped = truth.step === "go" && truth.time >= truth.dropAt;
  const markerAt = ((aiming ? truth.marker : (truth.aim ?? 0)) + 1) * 50;
  const gold = truthWindow.aim * 50;
  return (
    <div className={styles.arenaTruth} role="group" aria-label={`${FINISHES[finish].name}: the moment of truth`}>
      <p className={styles.cardTitle}>{FINISHES[finish].name}</p>
      <p className={styles.cardLine} aria-live="polite">
        {aiming ? "Press as the marker crosses the gold: that is where you aim." : truth.step === "go" ? "Now wait. Press as he drops his head." : "In!"}
      </p>
      <button type="button" className={styles.arenaGauge} onPointerDown={() => (pressed.current = true)} aria-label={aiming ? "Fix the aim" : "Go in"}>
        <span className={styles.arenaGold} style={{ left: `${50 - gold}%`, width: `${gold * 2}%` }} />
        <span className={styles.arenaMarker} style={{ left: `${markerAt}%` }} data-fixed={!aiming || undefined} />
      </button>
      {!aiming && (
        <div className={styles.arenaTell} aria-hidden="true" data-dropped={dropped || undefined}>
          <span style={{ width: `${Math.round((dropped ? 1 : gather) * 100)}%` }} />
        </div>
      )}
      <p className={styles.cardNote}>
        <kbd className={panel.key}>Space</kbd> or click the bar
      </p>
    </div>
  );
}
