"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { useDarkAppearance } from "@/components/flipwire/hooks";
import { DemoBoard } from "@/components/flipwire/play/DemoBoard";
import styles from "./FlipwirePreview.module.css";

/** The switchboard working itself out, silently: levers flip, wires melt through the frost. It rests while off screen. */
export function FlipwirePreview() {
  const dark = useDarkAppearance();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const watch = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.preview} role="img" aria-label="Animated preview: brass levers flip on a walnut switchboard and copper wires light up behind frosted glass">
      <div className={styles.board}>
        <DemoBoard seed="hall" style="brass" dark={dark} reducedMotion={reduced} paused={!visible} />
      </div>
    </div>
  );
}
