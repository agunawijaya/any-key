"use client";

import panel from "./panel.module.css";
import styles from "./ChapterMap.module.css";

/*
 * A campaign as chapters of pits, for Tactics and for Lifeline alike. A pit
 * opens once the one before it is done; each shows what is in it and its
 * three medals.
 */

export type MapChapter = { number: number; title: string; idea: string };

export type MapPit = {
  id: string;
  chapter: number;
  title: string;
  note: string;
  /** Icons for what is in the pit, and its length. */
  facts: React.ReactNode;
  medals: { label: string; on: boolean; icon?: React.ReactNode }[];
  /** Done well enough to open the next pit. */
  done: boolean;
};

type Props = {
  kicker: string;
  title: string;
  chapters: MapChapter[];
  pits: MapPit[];
  /** What a locked pit says, and the word for a finished one, in this campaign's terms. */
  locked: string;
  doneWord: string;
  onPick: (index: number) => void;
  onBack: () => void;
};

export function ChapterMap({ kicker, title, chapters, pits, locked, doneWord, onPick, onBack }: Props) {
  const open = (index: number) => index === 0 || pits[index - 1].done;
  return (
    <section className={`${panel.panel} ${panel.wide} ${styles.map}`} aria-labelledby="tt-chapters">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <p className={panel.kicker}>{kicker}</p>
      <h2 id="tt-chapters" className={panel.title}>
        {title}
      </h2>
      <ol className={styles.chapters}>
        {chapters.map((chapter) => (
          <li key={chapter.number} className={styles.chapter}>
            <h3 className={styles.chapterTitle}>
              <span className={styles.chapterNumber}>{chapter.number}</span> {chapter.title}
              <small>{chapter.idea}</small>
            </h3>
            <ul className={styles.pits}>
              {pits.map((pit, index) => {
                if (pit.chapter !== chapter.number) return null;
                const unlocked = open(index);
                return (
                  <li key={pit.id}>
                    <button
                      type="button"
                      className={styles.pit}
                      disabled={!unlocked}
                      data-survived={pit.done}
                      onClick={() => onPick(index)}
                      aria-label={`${pit.title}${unlocked ? "" : `, locked: ${locked.toLowerCase()}`}${pit.done ? `, ${doneWord}` : ""}`}
                    >
                      <span className={styles.pitTitle}>{pit.title}</span>
                      <span className={styles.pitNote}>{unlocked ? pit.note : locked}</span>
                      <span className={styles.pitFacts} aria-hidden="true">
                        {pit.facts}
                      </span>
                      <span className={styles.medals}>
                        {pit.medals.map((m) => (
                          <Dot key={m.label} on={m.on} label={m.label} icon={m.icon} />
                        ))}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Dot({ on, label, icon }: { on: boolean; label: string; icon?: React.ReactNode }) {
  return (
    <span className={styles.dot} data-on={on} title={`${label}${on ? "" : " (not yet)"}`}>
      {icon ?? <span className={styles.coin} />}
      <span className={styles.srOnly}>
        {label}: {on ? "earned" : "not yet"}
      </span>
    </span>
  );
}

export const turnsFact = (turns: number) => <span className={styles.turns}>{turns} turns</span>;
