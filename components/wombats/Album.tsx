"use client";

import { useEffect, useState } from "react";
import { unlock } from "@/lib/kit/achievements";
import { wombatsManifest } from "@/lib/wombats/manifest";
import { OBJECTS, OBJECTS_1981 } from "@/lib/wombats/objects";
import type { Progress } from "@/lib/wombats/progress";
import { WORLD_IDS, WORLDS, type WorldId } from "@/lib/wombats/worlds";
import { ObjectSprite } from "./art/objects";
import { Backdrop, BACKDROP_W, SKY_TOP, BACKDROP_H } from "./art/backdrops";
import styles from "./Album.module.css";

/*
 * The Sticker Album: every story world and every thing met in a story becomes
 * a sticker. A spread holds two pages; each world has a page with its
 * postcard and its things, and the first page holds the 1981 program's own
 * cast. Stickers not yet found are waiting outlines. Filling the album earns
 * the Wombat Whisperer.
 */

type Page = { title: string; world?: WorldId; objects: string[] };

const PAGES: Page[] = [
  { title: "From 1981", objects: [...OBJECTS_1981.map((o) => o.id), ...OBJECTS.filter((o) => o.from1981 === "default").map((o) => o.id)] },
  ...WORLD_IDS.map((w) => ({ title: WORLDS[w].name, world: w, objects: OBJECTS.filter((o) => o.worlds[0] === w && !o.from1981).map((o) => o.id) })),
  { title: "Odds and ends", objects: OBJECTS.filter((o) => o.worlds.length === 0).map((o) => o.id) },
];

/** Every sticker the album can hold: each world once, each thing once. */
export const ALBUM_SIZE = WORLD_IDS.length + OBJECTS.length;

export function Album({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const [spread, setSpread] = useState(0);
  const have = new Set(progress.stickers.objects);
  const worlds = new Set(progress.stickers.worlds);
  const count = progress.stickers.objects.filter((id) => OBJECTS.some((o) => o.id === id)).length + worlds.size;
  const spreads = Math.ceil(PAGES.length / 2);

  useEffect(() => {
    if (count >= ALBUM_SIZE) unlock(wombatsManifest.id, ["wombat-whisperer"]);
  }, [count]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "ArrowRight") setSpread((s) => Math.min(spreads - 1, s + 1));
      else if (event.key === "ArrowLeft") setSpread((s) => Math.max(0, s - 1));
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spreads]);

  return (
    <>
      {PAGES.slice(spread * 2, spread * 2 + 2).map((page, side) => (
        <section key={page.title} className={styles.page} aria-label={page.title}>
          <header className={styles.head}>
            <h2>{page.title}</h2>
            <span>
              {page.objects.filter((id) => have.has(id)).length + (page.world && worlds.has(page.world) ? 1 : 0)} of {page.objects.length + (page.world ? 1 : 0)}
            </span>
          </header>
          {page.world && (
            <div className={styles.postcard} data-have={worlds.has(page.world)}>
              <svg viewBox={`0 ${SKY_TOP + 60} ${BACKDROP_W} ${BACKDROP_H - SKY_TOP - 60}`} aria-hidden>
                <Backdrop world={page.world} />
              </svg>
            </div>
          )}
          <ul className={styles.stickers}>
            {page.objects.map((id, i) => {
              const found = have.has(id);
              const name = OBJECTS.find((o) => o.id === id)?.name ?? id;
              return (
                <li key={id} data-have={found} aria-label={found ? name : `${name}, not found yet`}>
                  <svg viewBox="0 0 100 100" aria-hidden>
                    <ObjectSprite id={id} x={0} y={0} size={100} phase={i} still={!found} />
                  </svg>
                  <span>{found ? name : "?"}</span>
                </li>
              );
            })}
          </ul>
          {side === 0 && spread === 0 && (
            <p className={styles.total}>
              {count} of {ALBUM_SIZE} stickers
            </p>
          )}
        </section>
      ))}
      <nav className={styles.nav} aria-label="Album pages">
        <button type="button" onClick={() => setSpread((s) => Math.max(0, s - 1))} disabled={spread === 0} aria-label="Previous pages">
          ←
        </button>
        <span>
          {spread + 1} / {spreads}
        </span>
        <button type="button" onClick={() => setSpread((s) => Math.min(spreads - 1, s + 1))} disabled={spread === spreads - 1} aria-label="Next pages">
          →
        </button>
        <button type="button" className={styles.back} onClick={onBack}>
          Back to the contents
        </button>
      </nav>
    </>
  );
}
