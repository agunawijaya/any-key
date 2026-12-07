"use client";

import { useEffect, useMemo, useState } from "react";
import { useDarkAppearance } from "../hooks";
import { Notebook } from "../Notebook";
import { bookFont, brushFont, engravedFont, neonFont, pencilFont, seaFont } from "../fonts";
import { styleEntry } from "../styles";
import type { StyleId } from "../styles/style";
import { HERO_SHOTS } from "./heroShots";
import styles from "./BoardHero.module.css";

/*
 * A stage for the hero frames: one shot at a time, drawn live by the real
 * chosen style. `?shot=` picks the moment, `?t=` freezes it that many ms
 * after it, `?night=1` or `?night=0` sets the look and `?style=` the style.
 */

export function BoardHero({ shot, frozen, night, style = "brass" }: { shot: string; frozen: number | null; night: boolean | null; style?: StyleId }) {
  const { Board, Backdrop } = styleEntry(style);
  const hero = HERO_SHOTS[shot] ?? HERO_SHOTS.reveal;
  const built = useMemo(() => hero.build(), [hero]);
  const dark = useDarkAppearance();
  const [now, setNow] = useState(built.moment + (frozen ?? 0));

  useEffect(() => {
    if (night !== null) document.documentElement.dataset.theme = night ? "dark" : "light";
  }, [night]);

  useEffect(() => {
    if (frozen !== null) return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      setNow(built.moment - 400 + (performance.now() - start));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [built, frozen]);

  const lit = built.scene.lamps.filter(Boolean).length / built.scene.lamps.length;
  return (
    <div className={`${styles.stage} ${engravedFont.variable} ${pencilFont.variable} ${bookFont.variable} ${neonFont.variable} ${brushFont.variable} ${seaFont.variable}`} data-ready="true">
      <Backdrop warmth={lit} />
      <div className={styles.board}>
        <Board scene={built.scene} time={now} dark={night ?? dark} reducedMotion={false} inert />
      </div>
      <div className={styles.notebook}>
        <Notebook machine={built.machine} pencil={built.scene.pencil} />
      </div>
    </div>
  );
}
