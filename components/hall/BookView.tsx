"use client";

import { useEffect, useRef, useState } from "react";
import { games } from "@/lib/catalog";
import { inspiredByLine, isPlayable, yearLabel, type GameManifest } from "@/lib/kit/manifest";
import { ProgramPreview } from "@/components/previews/ProgramPreview";
import { Sticker } from "@/components/ui/Sticker";
import { ChevronIcon } from "@/components/kit/icons";
import styles from "./BookView.module.css";

/** How long a page takes to turn, matching the CSS animation. */
const TURN_MS = 520;
/** Pointer travel before a press becomes a drag, and the drag that turns a page. */
const DRAG_START = 8;
const DRAG_TURN = 40;
/** Below this much room under the Today strip, the book takes a full screen instead (one short scroll down). */
const MIN_STAGE = 540;

/**
 * The Hall as an open book: one program per spread, its story on the left
 * page and a framed plate of it playing on the right. Turn with the arrows
 * beside the book, the dots under it, the arrow keys, or by dragging.
 */
export function BookView() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<0 | 1 | -1>(0);
  const dragRef = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stageHeight = useStageHeight(stageRef);

  const program = games[index];
  const n = games.length;

  useEffect(() => {
    if (direction === 0) return;
    const timer = setTimeout(() => setDirection(0), TURN_MS);
    return () => clearTimeout(timer);
  }, [direction]);

  function go(next: number) {
    const clamped = Math.max(0, Math.min(n - 1, next));
    if (clamped === index) return;
    setDirection(clamped > index ? 1 : -1);
    setIndex(clamped);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowRight" || event.key === "PageDown") go(index + 1);
    else if (event.key === "ArrowLeft" || event.key === "PageUp") go(index - 1);
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(n - 1);
    else return;
    event.preventDefault();
  }

  function onPointerDown(event: React.PointerEvent) {
    // Buttons and links keep their own clicks; only a press on the paper can become a drag.
    if ((event.target as HTMLElement).closest("button, a")) return;
    dragRef.current = { x: event.clientX, id: event.pointerId, moved: false };
  }

  function onPointerMove(event: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag || drag.moved || Math.abs(event.clientX - drag.x) < DRAG_START) return;
    drag.moved = true;
    stageRef.current?.setPointerCapture(drag.id);
  }

  function onPointerUp(event: React.PointerEvent) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.moved) return;
    const dx = event.clientX - drag.x;
    if (dx < -DRAG_TURN) go(index + 1);
    else if (dx > DRAG_TURN) go(index - 1);
  }

  return (
    <section data-view="book" aria-label="Book" className={styles.book}>
      <div
        ref={stageRef}
        className={styles.stage}
        style={stageHeight ? { height: stageHeight } : undefined}
        role="group"
        aria-roledescription="book"
        aria-label="Programs as an open book. Use the left and right arrow keys to turn the page."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className={styles.desk} aria-hidden />

        <div className={styles.row}>
          <button type="button" className={styles.turn} onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous page">
            <ChevronIcon dir="left" size={22} />
          </button>

          <BookSpread key={program.id} program={program} index={index} direction={direction} />

          <button type="button" className={styles.turn} onClick={() => go(index + 1)} disabled={index === n - 1} aria-label="Next page">
            <ChevronIcon dir="right" size={22} />
          </button>
        </div>

        <nav className={styles.pager} aria-label="Pages">
          <ol className={styles.dots}>
            {games.map((game, k) => (
              <li key={game.id}>
                <button
                  type="button"
                  className={styles.dot}
                  onClick={() => go(k)}
                  aria-label={`Page ${k + 1}: ${game.title}`}
                  aria-current={k === index ? "page" : undefined}
                  style={{ "--dot": game.accent } as React.CSSProperties}
                />
              </li>
            ))}
          </ol>
          <span className={styles.count} aria-live="polite">
            <strong>{program.title}</strong>
            <span>
              {index + 1} of {n}
            </span>
          </span>
        </nav>
      </div>
    </section>
  );
}

/**
 * The height left for the book under the header and the Today strip, which
 * wraps to more rows as the dailies grow, so it is measured rather than assumed.
 */
function useStageHeight(stageRef: React.RefObject<HTMLDivElement | null>) {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const top = stage.getBoundingClientRect().top + window.scrollY;
      const below = window.innerHeight - top;
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 76;
      setHeight(Math.round(below >= MIN_STAGE ? below : window.innerHeight - header));
    };
    measure();
    // The Today strip can change height after the first paint (dailies load, fonts settle).
    const strip = stage.closest("main")?.previousElementSibling;
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    if (strip) observer.observe(strip);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stageRef]);
  return height;
}

function BookSpread({ program, index, direction }: { program: GameManifest; index: number; direction: number }) {
  const [c1, c2, c3] = program.palette;
  const paletteVars = { "--c1": c1, "--c2": c2, "--c3": c3, "--accent": program.accent } as React.CSSProperties;
  const turnClass = direction > 0 ? styles.turnNext : direction < 0 ? styles.turnPrev : "";

  return (
    <article className={`${styles.spread} ${turnClass}`} style={paletteVars} aria-label={program.title}>
      <div className={styles.cover} aria-hidden />

      <div className={`${styles.page} ${styles.pageLeft}`}>
        <div className={styles.leftContent}>
          <p className={styles.kind}>{program.kind}</p>
          <h2 className={styles.title}>{program.title}</h2>
          <p className={styles.tagline}>{program.tagline}</p>
          <p className={styles.blurb}>{program.blurb}</p>

          <dl className={styles.stats}>
            {program.stats.map((stat) => (
              <div key={stat.label}>
                <dd>{stat.value}</dd>
                <dt>{stat.label}</dt>
              </div>
            ))}
          </dl>

          <div className={styles.pageFoot}>
            {isPlayable(program) ? (
              <span className={styles.ctas}>
                <a className={styles.cta} href={program.route}>
                  Open this world
                </a>
                <a className={styles.ctaStory} href={`${program.route}#story`} aria-label={`Read the story of ${program.title}`}>
                  Story
                </a>
              </span>
            ) : (
              <span className={styles.cta} aria-disabled>
                Coming soon
              </span>
            )}
            <Sticker color="var(--lime)" tilt={-4} className={styles.year}>
              Est. {yearLabel(program)}
            </Sticker>
          </div>
        </div>
        <span className={`${styles.folio} ${styles.folioLeft}`} aria-hidden>
          {index * 2 + 1}
        </span>
      </div>

      <div className={`${styles.page} ${styles.pageRight}`}>
        <div className={styles.rightContent}>
          <figure className={styles.plate}>
            <div className={styles.mat}>
              <svg className={styles.emblem} viewBox="0 0 24 24" aria-hidden>
                <path d={program.emblem} fill="currentColor" />
              </svg>
              <div className={styles.previewFrame}>
                <ProgramPreview id={program.id} />
              </div>
            </div>
            <figcaption className={styles.caption}>
              <span className={styles.plateNo}>Plate {index + 1}</span> {inspiredByLine(program)}
            </figcaption>
          </figure>

          {program.modes.length > 0 && (
            <section className={styles.list}>
              <h3>Ways to play</h3>
              <ul className={styles.chips}>
                {program.modes.map((mode) => (
                  <li key={mode}>{mode}</li>
                ))}
              </ul>
            </section>
          )}

          {program.moons.length > 0 && (
            <section className={styles.list}>
              <h3>
                {program.moons.length} {program.moonsName}
              </h3>
              <ul className={styles.chips}>
                {program.moons.map((moon) => (
                  <li key={moon} className={styles.moon}>
                    {moon}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <span className={`${styles.folio} ${styles.folioRight}`} aria-hidden>
          {index * 2 + 2}
        </span>
      </div>

      <div className={styles.gutter} aria-hidden />
      <div className={styles.sheet} aria-hidden />
    </article>
  );
}
