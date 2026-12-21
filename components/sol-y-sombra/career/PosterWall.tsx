"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useHydrated } from "@/components/kit/hooks";
import type { Poster } from "@/lib/sol-y-sombra/career";
import type { Progress } from "@/lib/sol-y-sombra/progress";
import { SEASON } from "@/lib/sol-y-sombra/season";
import { TRADITIONS } from "@/lib/sol-y-sombra/traditions";
import panel from "../panel.module.css";
import { MOMENT_RIBBON, printPoster } from "./posterArt";
import styles from "./Career.module.css";

/*
 * The poster wall: a frame for every event of the season, filled with the
 * poster of your best moment there, printed in the Vintage Poster look
 * whatever the style in the ring. Empty frames say what the event was.
 */

const readDark = () => document.documentElement.dataset.theme === "dark";

export function PosterWall({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const hydrated = useHydrated();
  const posters = progress.career.posters;
  const count = Object.keys(posters).length;
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    onBack();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onEscape(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  return (
    <section className={`${panel.panel} ${styles.wall}`} aria-labelledby="sys-wall">
      <div className={styles.head}>
        <div>
          <p className={panel.kicker}>Career · the season&apos;s best moments</p>
          <h2 id="sys-wall" className={panel.heading}>
            The poster wall
          </h2>
        </div>
        <p className={styles.reputation}>
          <strong>{hydrated ? count : "—"}</strong>
          <span>of {SEASON.length} posters</span>
        </p>
      </div>
      <ul className={styles.posters}>
        {SEASON.map((event) => {
          const poster = hydrated ? posters[event.id] : undefined;
          return (
            <li key={event.id} className={styles.frame} data-empty={!poster || undefined}>
              {poster ? (
                <PosterPrint poster={poster} />
              ) : (
                <div className={styles.emptyFrame}>
                  <span className={styles.number}>{event.number}</span>
                  <span>{event.name}</span>
                </div>
              )}
              <p className={styles.caption}>
                {event.number}. {event.name}
                {poster ? ` · ${MOMENT_RIBBON[poster.moment].toLowerCase()}, ${TRADITIONS[poster.tradition].tiers[poster.tier].name.toLowerCase()}` : ""}
              </p>
            </li>
          );
        })}
      </ul>
      <div className={panel.row}>
        <button type="button" className={panel.quiet} onClick={onBack} data-autofocus>
          Back to the season <kbd className={panel.key}>Esc</kbd>
        </button>
      </div>
    </section>
  );
}

/** One poster, printed when it scrolls into view and again when the theme changes. */
function PosterPrint({ poster }: { poster: Poster }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [printed, setPrinted] = useState(false);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let seen = false;
    const print = () => {
      if (seen) void printPoster(el, poster, readDark()).then(() => setPrinted(true));
    };
    const view = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !seen) {
        seen = true;
        print();
      }
    });
    view.observe(el);
    const theme = new MutationObserver(print);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      view.disconnect();
      theme.disconnect();
    };
  }, [poster]);
  return (
    <canvas
      ref={canvas}
      className={styles.print}
      data-printed={printed || undefined}
      role="img"
      aria-label={`Poster: ${MOMENT_RIBBON[poster.moment].toLowerCase()} with ${poster.bull}, ${poster.date}`}
    />
  );
}
