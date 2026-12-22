"use client";

import { useState } from "react";
import { readyTopics } from "@/lib/wombats/registry";
import type { Progress } from "@/lib/wombats/progress";
import type { Level } from "@/lib/wombats/types";
import styles from "./Menu.module.css";

/*
 * Practice: pick a level and the topics to practise, as the 1981 program let
 * you pick the operations. Nothing ticked means every topic. Pages go on
 * until the player closes the book; the walk is always on offer.
 */

type Props = { progress: Progress; onStart: (level: Level, topics: string[]) => void; onBack: () => void };

export function PracticePage({ progress, onStart, onBack }: Props) {
  const startLevel: Level = progress.settings.level === "middle" ? "middle" : "primary";
  const [level, setLevel] = useState<Level>(startLevel);
  const [topics, setTopics] = useState<string[]>(progress.settings.topics);
  const offered = readyTopics(level);
  const chosen = topics.filter((t) => offered.some((o) => o.id === t));
  const toggle = (id: string) => setTopics((list) => (list.includes(id) ? list.filter((t) => t !== id) : [...list, id]));

  return (
    <>
      <div className={styles.titlePage}>
        <p className={styles.kicker}>As many pages as you like</p>
        <h1 className={styles.titleSmall}>Practice</h1>
        <p className={styles.lede}>Choose what to practise. The book keeps writing problems on those topics, and the guided walk is always there.</p>
        <fieldset className={styles.levels}>
          <legend>Level</legend>
          {(["primary", "middle"] as Level[]).map((l) => (
            <label key={l} className={styles.level} data-on={level === l}>
              <input type="radio" name="wb-practice-level" checked={level === l} onChange={() => setLevel(l)} />
              <strong>{l === "primary" ? "Primary" : "Middle School"}</strong>
            </label>
          ))}
        </fieldset>
      </div>
      <div className={styles.contents}>
        <h2 className={styles.contentsHead}>Topics {chosen.length ? `· ${chosen.length} chosen` : "· all of them"}</h2>
        <div className={styles.topics} role="group" aria-label="Topics to practise">
          {offered.map((t) => {
            const tally = progress.topics[t.id];
            return (
              <label key={t.id} className={styles.topic} data-on={chosen.includes(t.id)}>
                <input type="checkbox" checked={chosen.includes(t.id)} onChange={() => toggle(t.id)} />
                <strong>{t.title}</strong>
                <span>
                  {t.blurb}
                  {tally?.seen ? ` · ${tally.right} of ${tally.seen} right` : ""}
                </span>
              </label>
            );
          })}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.write} onClick={() => onStart(level, chosen)}>
            Start practising
          </button>
          <button type="button" className={styles.pen} onClick={onBack}>
            Back to the contents
          </button>
        </div>
      </div>
    </>
  );
}
