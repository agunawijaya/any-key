"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import type { Arm, Leg, Pose } from "../art/magician/rig";

/*
 * Time and movement for the live stage: a clock that ticks while the stage
 * is on screen, and pose-to-pose blending for the magician. Angles ease from
 * one pose to the next; a hand changes shape and the mouth its expression
 * halfway through, as an animator would swap drawings on the in-between.
 */

export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const blendArm = (a: Arm, b: Arm, t: number): Arm => ({
  shoulder: lerp(a.shoulder, b.shoulder, t),
  elbow: lerp(a.elbow, b.elbow, t),
  wrist: lerp(a.wrist, b.wrist, t),
  hand: t < 0.5 ? a.hand : b.hand,
});

const blendLeg = (a: Leg, b: Leg, t: number): Leg => ({ hip: lerp(a.hip, b.hip, t), knee: lerp(a.knee, b.knee, t) });

export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const half = t < 0.5;
  return {
    lean: lerp(a.lean, b.lean, t),
    head: lerp(a.head, b.head, t),
    right: blendArm(a.right, b.right, t),
    left: blendArm(a.left, b.left, t),
    rightLeg: blendLeg(a.rightLeg, b.rightLeg, t),
    leftLeg: blendLeg(a.leftLeg, b.leftLeg, t),
    face: {
      brows: lerp(a.face.brows, b.face.brows, t),
      look: { x: lerp(a.face.look.x, b.face.look.x, t), y: lerp(a.face.look.y, b.face.look.y, t) },
      // A blink on the in-between hides the swap of expression.
      lids: Math.min(lerp(a.face.lids, b.face.lids, t), 1 - Math.sin(t * Math.PI) * 0.7),
      mouth: half ? a.face.mouth : b.face.mouth,
    },
  };
}

/** A breath for a figure standing still: the head and arms drift a little. */
export function breathe(pose: Pose, time: number): Pose {
  const b = Math.sin(time * 2.1);
  return {
    ...pose,
    head: pose.head + b * 1.2,
    right: { ...pose.right, shoulder: pose.right.shoulder + b * 1.5 },
    left: { ...pose.left, shoulder: pose.left.shoulder - b * 1.5 },
  };
}

/**
 * Seconds since the stage appeared, ticking once a frame while `running`.
 * With reduced motion it stands still at zero, so nothing drifts or spins
 * unless the player moves it.
 */
export function useStageClock(running = true): number {
  const reduced = useReducedMotion();
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (!running || reduced) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      // When the tab is hidden the browser stops calling back; nothing to do then.
      setTime((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, reduced]);
  return reduced ? 0 : time;
}

/**
 * The magician's pose, easing to `target` over `duration` seconds whenever it
 * changes. A change mid-move starts from wherever the figure is. Reduced
 * motion jumps straight there.
 */
export function usePoseTween(target: Pose, duration = 0.45): Pose {
  const reduced = useReducedMotion();
  const [tween, setTween] = useState({ from: target, to: target, t: 1 });

  if (tween.to !== target) {
    setTween({ from: tween.t >= 1 ? tween.to : blendPose(tween.from, tween.to, ease(tween.t)), to: target, t: reduced ? 1 : 0 });
  }

  const { from, to } = tween;
  useEffect(() => {
    if (from === to) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1000 / duration);
      setTween((s) => (s.to === to && s.from === from ? { ...s, t } : s));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, duration]);

  return tween.t >= 1 ? tween.to : blendPose(tween.from, tween.to, ease(tween.t));
}

/** A timeline: seconds since `key` last changed, for one-off flourishes (a flight, a curtain). */
export function useMoment(key: unknown, running = true): number {
  const reduced = useReducedMotion();
  const [moment, setMoment] = useState({ key, time: 0 });
  if (moment.key !== key) setMoment({ key, time: 0 });
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setMoment((m) => (m.key === key ? { key, time: (now - start) / 1000 } : m));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, running]);
  // Reduced motion: every flourish is over the moment it starts.
  return reduced ? 1000 : moment.time;
}

/**
 * Runs `action` once, `seconds` after `key` takes a value that is not null:
 * how a flourish hands over to the next moment when it is done. Reduced
 * motion cuts the wait to almost nothing.
 */
export function useAfter(key: string | null, seconds: number, action: () => void) {
  const reduced = useReducedMotion();
  const latest = useRef(action);
  useEffect(() => {
    latest.current = action;
  });
  useEffect(() => {
    if (key === null) return;
    const timer = window.setTimeout(() => latest.current(), (reduced ? 0.05 : seconds) * 1000);
    return () => window.clearTimeout(timer);
  }, [key, seconds, reduced]);
}
