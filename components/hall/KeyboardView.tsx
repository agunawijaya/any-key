"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { games } from "@/lib/catalog";
import { hasModifier, isTypingTarget } from "@/lib/kit/keys";
import { inspiredByLine, isPlayable } from "@/lib/kit/manifest";
import { usePrefs, useReducedMotion } from "@/components/kit/hooks";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { pressAnyKey } from "./AnyKeyToy";
import { GAME_KEYS, inKeyOrder } from "./keyboard/layout";
import type { KeyboardScene } from "./keyboard/scene";
import styles from "./KeyboardView.module.css";

const listed = inKeyOrder(games.filter(isPlayable));
const byId = new Map(listed.map(({ game }) => [game.id, game]));

/**
 * The Hall as a mechanical keyboard on a desk, a game living on top of each
 * of its keys. Press the letter, or click it, to fly in; Enter plays. The 3D
 * is fetched only when this style is on, and the list of keys below works
 * without it.
 */
export function KeyboardView() {
  const on = usePrefs().hall === "keyboard";
  const dark = useDarkAppearance();
  const calm = useReducedMotion();
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [scene, setScene] = useState<KeyboardScene | null>(null);
  const [progress, setProgress] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  // What the card says stays put while it slides away.
  const [shown, setShown] = useState(listed[0].game.id);

  const pick = useCallback((id: string | null) => {
    setPicked(id);
    if (id) setShown(id);
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!on || !element) return;
    let made: KeyboardScene | null = null;
    let left = false;
    void (async () => {
      const { KeyboardScene } = await import("./keyboard/scene");
      // The legends are drawn with the Hall's own face, so it has to be there first.
      await document.fonts.ready;
      if (left) return;
      try {
        made = new KeyboardScene(element, [...byId.values()], {
          onPick: pick,
          onTap: pressAnyKey,
          onHover: (id, x, y) => {
            const tag = label.current;
            if (!tag) return;
            tag.hidden = !id;
            tag.textContent = (id && byId.get(id)?.title) || "";
            tag.style.translate = `${x}px ${y}px`;
          },
        });
      } catch {
        // No WebGL here. The list of keys still opens every game.
        return;
      }
      setScene(made);
      await made.furnish(setProgress);
    })();
    return () => {
      left = true;
      made?.dispose();
      setScene(null);
      setProgress(0);
      setPicked(null);
    };
  }, [on, pick]);

  useEffect(() => scene?.setNight(dark), [scene, dark]);
  useEffect(() => scene?.setCalm(calm), [scene, calm]);
  useEffect(() => scene?.pick(picked), [scene, picked]);

  // It draws only while it can be seen.
  useEffect(() => {
    if (!scene || !canvas.current) return;
    const watcher = new IntersectionObserver(([entry]) => (entry.isIntersecting ? scene.start() : scene.stop()));
    watcher.observe(canvas.current);
    return () => watcher.disconnect();
  }, [scene]);

  useEffect(() => {
    if (!on) return;
    const down = (event: KeyboardEvent) => {
      if (hasModifier(event) || isTypingTarget(event.target) || event.defaultPrevented) return;
      const focused = event.target instanceof Element && event.target.closest("a, button:not([aria-current]), [role=menu]");
      if (event.key === "Escape") pick(null);
      if (event.key === "Enter" && picked && !focused) {
        // Otherwise the list's own button, if that is where the focus is, would be clicked again.
        event.preventDefault();
        router.push(byId.get(picked)!.route);
      }
      const key = scene?.press(event.code, true);
      // Firefox opens its quick find on a slash.
      if (event.key === "/") event.preventDefault();
      if (event.repeat || !key?.game) return;
      pick(key.game.id);
      // Focus left on another game in the list would make Enter open that one instead.
      if (list.current?.contains(document.activeElement)) list.current.querySelector<HTMLElement>(`[data-game="${key.game.id}"]`)?.focus({ preventScroll: true });
    };
    const up = (event: KeyboardEvent) => scene?.press(event.code, false);
    const lost = () => scene?.releaseAll();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", lost);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", lost);
    };
  }, [on, scene, picked, pick, router]);

  const game = byId.get(shown)!;
  return (
    <section data-view="keyboard" aria-label="Keyboard" className={styles.view} data-close={picked ? "" : undefined}>
      <div className={styles.stage}>
        <canvas ref={canvas} className={styles.canvas} role="img" aria-label={`A mechanical keyboard on a desk. ${listed.length} of its keys carry a game; they are listed below.`} />
        <div className={styles.lens} aria-hidden />
        <div className={styles.hello}>
          <h2 className={styles.headline}>Press any key.</h2>
          <p className={styles.lede}>{listed.length} of them have a game living on top. Type its letter, or click it.</p>
        </div>

        <article className={styles.card} inert={!picked} aria-live="polite" style={{ "--accent": game.accent } as React.CSSProperties}>
          <p className={styles.top}>
            <kbd className={styles.cap}>{GAME_KEYS[game.id]}</kbd>
            <span>{game.kind}</span>
            <span className={styles.hint}>Enter to play, Esc to go back</span>
          </p>
          <h3 className={styles.title}>{game.title}</h3>
          <p className={styles.tagline}>{game.tagline}</p>
          <dl className={styles.stats}>
            {game.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.actions}>
            <Link className={styles.play} href={game.route}>
              Play
            </Link>
            <Link className={styles.button} href={`${game.route}#story`} aria-label={`Read the story of ${game.title}`}>
              Story
            </Link>
            <button type="button" className={styles.button} onClick={() => pick(null)}>
              Back
            </button>
          </div>
          <p className={styles.source}>{inspiredByLine(game)}</p>
        </article>
        <div className={styles.setting} data-done={progress === 1 || undefined} aria-hidden>
          <span style={{ scale: `${progress} 1` }} />
        </div>
      </div>

      <ul ref={list} className={styles.index} aria-label="Every game and its key">
        {listed.map(({ game: g, label: letter }) => (
          <li key={g.id}>
            {scene ? (
              <button
                type="button"
                data-game={g.id}
                aria-current={picked === g.id || undefined}
                onClick={() => {
                  scene.tap(g.id);
                  pick(g.id);
                }}
                style={{ "--accent": g.accent } as React.CSSProperties}
              >
                <kbd>{letter}</kbd>
                {g.title}
              </button>
            ) : (
              <Link href={g.route} style={{ "--accent": g.accent } as React.CSSProperties}>
                <kbd>{letter}</kbd>
                {g.title}
              </Link>
            )}
          </li>
        ))}
      </ul>
      <div ref={label} className={styles.name} aria-hidden hidden />
    </section>
  );
}
