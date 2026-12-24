"use client";

import { useHydrated } from "@/components/kit/hooks";
import { updateProgress, type Progress } from "@/lib/wombats/progress";
import type { Level } from "@/lib/wombats/types";
import { listOf } from "@/lib/wombats/words";
import { storyThing } from "@/lib/wombats/objects";
import { dailyStory } from "@/lib/wombats/daily";
import { LEVEL_NAMES, readyLevels } from "@/lib/wombats/registry";
import { ALBUM_SIZE } from "./Album";
import { ObjectSprite } from "./art/objects";
import styles from "./Menu.module.css";

/*
 * The game menu is the book's title spread: the title and a wombat on the
 * left, and on the right the ways in, the level, and the words the book will
 * use (with a pen to change them).
 */

type Props = {
  progress: Progress;
  onStoryTime: () => void;
  onPractice: () => void;
  onDaily: () => void;
  onAlbum: () => void;
  onSettings: () => void;
  onWords: () => void;
  on1981: () => void;
  still?: boolean;
};

const LEVEL_NOTES: Record<Level, string> = {
  primary: "Sums, money, time, fractions",
  middle: "Percentages to Pythagoras",
  high: "Quadratics to circuits",
  university: "Calculus, pipes and fins",
};

const ADAPTIVE = { id: "adaptive" as const, name: "Let the book decide", note: "It follows how you do" };

export function Menu({ progress, onStoryTime, onPractice, onDaily, onAlbum, onSettings, onWords, on1981, still }: Props) {
  const hydrated = useHydrated();
  const words = hydrated ? progress.words : null;
  const level = progress.settings.level;
  const setLevel = (id: Level | "adaptive") => updateProgress((p) => ({ ...p, settings: { ...p.settings, level: id } }));
  const today = hydrated ? dailyStory("primary") : null;
  const levelChoices = [...readyLevels().map((id) => ({ id, name: LEVEL_NAMES[id], note: LEVEL_NOTES[id] })), ADAPTIVE];
  const dailyDone = today ? Object.keys(progress.daily[today.key] ?? {}).length > 0 : false;

  return (
    <>
      <div className={styles.titlePage}>
        <p className={styles.kicker}>A storybook that writes its sums with you</p>
        <h1 className={styles.title}>
          Wombats <span>&amp; Other Problems</span>
        </h1>
        <svg viewBox="0 0 300 150" className={styles.hero} aria-hidden>
          <ObjectSprite id="wombat" x={88} y={6} size={150} still={still} />
          <ObjectSprite id="snail" x={6} y={78} size={70} phase={2} still={still} />
          <ObjectSprite id="tractor" x={222} y={64} size={80} phase={4} still={still} />
        </svg>
        <p className={styles.since}>First printed in Creative Computing, October 1981</p>
      </div>

      <div className={styles.contents}>
        <h2 className={styles.contentsHead}>Contents</h2>
        <nav className={styles.modes} aria-label="Ways to play">
          <button type="button" className={styles.mode} data-primary="true" onClick={onStoryTime}>
            <strong>Story Time</strong>
            <span>{level === "adaptive" && hydrated && !progress.placed ? "Eight pages to find your level first" : "Ten problems, then the inventory"}</span>
          </button>
          <button type="button" className={styles.mode} onClick={onPractice}>
            <strong>Practice</strong>
            <span>Endless pages on the topics you choose</span>
          </button>
          <button type="button" className={styles.mode} onClick={onDaily}>
            <strong>{today ? `Daily Story #${today.number}` : "Daily Story"}</strong>
            <span>{dailyDone ? "Played today" : "Five pages, the same for everyone"}</span>
          </button>
          <button type="button" className={styles.mode} onClick={onAlbum}>
            <strong>The Sticker Album</strong>
            <span>{hydrated ? `${progress.stickers.objects.length + progress.stickers.worlds.length} of ${ALBUM_SIZE} stickers` : "Everything you meet"}</span>
          </button>
          <button type="button" className={styles.mode} onClick={on1981}>
            <strong>1981</strong>
            <span>The program as it ran on an IBM PC</span>
          </button>
        </nav>

        <fieldset className={`${styles.levels} ${styles.levelsAll}`} data-count={levelChoices.length}>
          <legend>Level</legend>
          {levelChoices.map((l) => (
            <label key={l.id} className={styles.level} data-on={level === l.id}>
              <input type="radio" name="wb-level" checked={level === l.id} onChange={() => setLevel(l.id)} />
              <strong>{l.name}</strong>
              <span>{l.note}</span>
            </label>
          ))}
        </fieldset>

        <div className={styles.words}>
          <p>
            {words ? (
              <>
                Starring <em>{words.player}</em> and <em>{words.friend.name}</em>, with {listOf(words.things.map((t) => storyThing(t).plural))}.
              </>
            ) : (
              " "
            )}
          </p>
          <button type="button" className={styles.pen} onClick={onWords}>
            Change the words
          </button>{" "}
          <button type="button" className={styles.pen} onClick={onSettings}>
            Settings
          </button>
        </div>
      </div>
    </>
  );
}
