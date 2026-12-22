"use client";

import { useState } from "react";
import { ShareText } from "@/components/kit/ShareText";
import { useHydrated } from "@/components/kit/hooks";
import { dailyStory, DAILY_LENGTH } from "@/lib/wombats/daily";
import type { Progress } from "@/lib/wombats/progress";
import type { Level } from "@/lib/wombats/types";
import { ObjectSprite } from "./art/objects";
import styles from "./Menu.module.css";

/*
 * The Daily Story's title page: today's number, five pages, the same for
 * everyone at each level, and today's result once it's played (with its
 * share card). Each level has its own daily.
 */

type Props = { progress: Progress; onStart: (level: Level) => void; onBack: () => void };

const LEVELS: { id: Level; name: string }[] = [
  { id: "primary", name: "Primary" },
  { id: "middle", name: "Middle School" },
];

export function DailyPage({ progress, onStart, onBack }: Props) {
  const hydrated = useHydrated();
  const [level, setLevel] = useState<Level>(progress.settings.level === "middle" ? "middle" : "primary");
  const today = hydrated ? dailyStory(level) : null;
  const done = today ? progress.daily[today.key]?.[level] : undefined;
  const days = Object.keys(progress.daily).length;

  return (
    <>
      <div className={styles.titlePage}>
        <p className={styles.kicker}>{today ? `Daily Story #${today.number}` : "Daily Story"}</p>
        <h1 className={styles.titleSmall}>Five pages, the same for everyone today</h1>
        <svg viewBox="0 0 300 110" className={styles.hero} aria-hidden>
          {["wombat", "snail", "tractor"].map((id, i) => (
            <ObjectSprite key={id} id={id} x={20 + i * 92} y={8} size={96} phase={i} />
          ))}
        </svg>
        <p className={styles.lede}>Your names go in; the numbers and the things are everybody&apos;s, so you can compare.</p>
        <p className={styles.since}>{days ? `${days} ${days === 1 ? "day" : "days"} of Daily Stories so far` : "A new one every day"}</p>
      </div>
      <div className={styles.contents}>
        <fieldset className={styles.levels}>
          <legend>Level</legend>
          {LEVELS.map((l) => (
            <label key={l.id} className={styles.level} data-on={level === l.id}>
              <input type="radio" name="wb-daily-level" checked={level === l.id} onChange={() => setLevel(l.id)} />
              <strong>{l.name}</strong>
              <span>{today && progress.daily[today.key]?.[l.id] ? "Played today" : `${DAILY_LENGTH} pages`}</span>
            </label>
          ))}
        </fieldset>
        {done ? (
          <div className={styles.words}>
            <p>
              Played today: <strong>{done.right}</strong> of {done.pages} right{done.hints ? `, with ${done.hints} ${done.hints === 1 ? "hint" : "hints"}` : ", no hints"}.
            </p>
            <ShareText text={done.share} />
          </div>
        ) : (
          <p className={styles.lede}>Today&apos;s story is waiting. It counts once; play it again any time for fun.</p>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.write} onClick={() => onStart(level)}>
            {done ? "Read it again" : "Open today's story"}
          </button>
          <button type="button" className={styles.pen} onClick={onBack}>
            Back to the contents
          </button>
        </div>
      </div>
    </>
  );
}
