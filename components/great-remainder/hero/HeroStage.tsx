"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { variantById } from "../art/magician/variants";
import { FONT_CLASSES } from "../fonts";
import { SHOTS } from "./shots";
import styles from "./HeroStage.module.css";

/*
 * The hero frames, live. `?shot=` picks one (05a: magician, lineup,
 * boomerang, curtain; 05b: mindcards, undo, deal, twentyone, deck; 05c:
 * envelope, calendar), `?variant=vesper|orlando|marigold` the magician, and
 * `?t=` freezes it at a moment (`t=still` for the shot's own still).
 */

const noSubscription = () => () => {};

function useDark() {
  return useSyncExternalStore(
    (notify) => {
      const watcher = new MutationObserver(notify);
      watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => watcher.disconnect();
    },
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );
}

export function HeroStage() {
  const search = useSyncExternalStore(
    noSubscription,
    () => window.location.search,
    () => "",
  );
  const params = new URLSearchParams(search);
  const shot = SHOTS[params.get("shot") ?? "magician"] ?? SHOTS.magician;
  const variant = variantById(params.get("variant"));
  const frozen = params.get("t");
  const stillAt = frozen === null ? null : frozen === "still" ? shot.still : Number(frozen);
  const dark = useDark();
  const [time, setTime] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    if (stillAt !== null) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setTime(((now - start) / 1000) % shot.loop);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shot, stillAt]);

  return (
    <div className={`${styles.stage} ${FONT_CLASSES}`} data-ready={fontsReady ? "true" : undefined}>
      {fontsReady && shot.draw({ dark, time: stillAt ?? time, variant })}
    </div>
  );
}
