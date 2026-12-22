"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { ObjectSprite } from "@/components/wombats/art/objects";
import { FONT_CLASSES } from "@/components/wombats/fonts";
import theme from "@/components/wombats/theme.module.css";
import styles from "./WombatsPreview.module.css";

/*
 * The Hall card: an open storybook page where wombats are counted out one by
 * one, the sum growing beneath them, then the page starts over. Light on the
 * card wall: nothing animates between counts (the sprites are drawn still),
 * the count steps once a second and a half, and it rests while off screen.
 */

const MOST = 7;
const STEP_MS = 1500;

export function WombatsPreview() {
  const box = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [count, setCount] = useState(3);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || reduced) return;
    const timer = window.setInterval(() => setCount((n) => (n >= MOST ? 1 : n + 1)), STEP_MS);
    return () => window.clearInterval(timer);
  }, [visible, reduced]);

  const shown = reduced ? 5 : count;
  return (
    <div ref={box} className={`${styles.preview} ${theme.book} ${FONT_CLASSES}`}>
      <svg viewBox="0 0 400 175" className={styles.page} role="img" aria-label={`Animated preview: a storybook page counting wombats, ${shown} so far`}>
        <rect x={14} y={10} width={372} height={155} rx={6} className={styles.paper} />
        <line x1={200} y1={12} x2={200} y2={163} className={styles.gutter} />
        <text x={34} y={42} className={styles.story}>
          Sienna&apos;s machine makes
        </text>
        <text x={34} y={64} className={styles.story}>
          wombats. How many now?
        </text>
        {Array.from({ length: shown }, (_, i) => (
          <ObjectSprite key={i} id="wombat" x={26 + (i % 4) * 40} y={80 + Math.floor(i / 4) * 36} size={46} still />
        ))}
        <text x={300} y={70} textAnchor="middle" className={styles.sum}>
          {shown > 1 ? `${shown - 1} and 1 more is` : "1 is"}
        </text>
        <text x={300} y={118} textAnchor="middle" className={styles.answer}>
          {shown}
        </text>
        <ObjectSprite id="snail" x={334} y={118} size={42} still />
      </svg>
    </div>
  );
}
