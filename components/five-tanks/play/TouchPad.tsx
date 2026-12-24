"use client";

import { useRef } from "react";
import type { Input } from "./controls";
import styles from "./Battle.module.css";

/*
 * Controls for a touch screen, shown only where the pointer is coarse: a
 * pad on the left that drives the tank in eight directions, and a fire
 * button on the right.
 */

const DEAD_PX = 12;

export function TouchPad({ input }: { input: Input }) {
  const centre = useRef<{ x: number; y: number; id: number } | null>(null);
  const knob = useRef<HTMLSpanElement>(null);

  const steer = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = centre.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const distance = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    const step = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
    input.steerByTouch(distance > DEAD_PX ? Math.round(Math.cos(step)) : 0, distance > DEAD_PX ? Math.round(Math.sin(step)) : 0);
    const reach = Math.min(distance, 36);
    if (knob.current) knob.current.style.transform = `translate(${Math.cos(a) * reach}px, ${Math.sin(a) * reach}px)`;
  };

  const letGo = () => {
    centre.current = null;
    input.steerByTouch(0, 0);
    if (knob.current) knob.current.style.transform = "";
  };

  return (
    <div className={styles.touch}>
      <div
        className={styles.stick}
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          centre.current = { x: box.left + box.width / 2, y: box.top + box.height / 2, id: event.pointerId };
          event.currentTarget.setPointerCapture(event.pointerId);
          steer(event);
        }}
        onPointerMove={steer}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        aria-hidden="true"
      >
        <span ref={knob} className={styles.knob} />
      </div>
      <button
        type="button"
        className={styles.fireButton}
        onPointerDown={() => input.fireByTouch(true)}
        onPointerUp={() => input.fireByTouch(false)}
        onPointerCancel={() => input.fireByTouch(false)}
        tabIndex={-1}
      >
        Fire
      </button>
    </div>
  );
}
