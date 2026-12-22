"use client";

import { useId, useState } from "react";
import { storyThing, suggest } from "@/lib/wombats/objects";
import { updateProgress, type Progress } from "@/lib/wombats/progress";
import type { Pronoun } from "@/lib/wombats/types";
import { checkName, checkThing, singular, type PlayerWords } from "@/lib/wombats/words";
import { ObjectSprite } from "./art/objects";
import styles from "./Menu.module.css";

/*
 * The words the book borrows, filled in like the blanks on a bookplate. The
 * 1981 program asked for them one at a time and refused what it took for
 * nonsense; this page asks for all of them at once, fixes a missing capital
 * itself, suggests things from the library as you type (an unknown thing is
 * still welcome: it arrives gift-wrapped), and explains kindly what it can't
 * use.
 */

type Props = { progress: Progress; onDone: () => void };

type Draft = { player: string; friend: string; pronoun: Pronoun; things: [string, string, string] };

export function CastPage({ progress, onDone }: Props) {
  const saved = progress.words;
  const [draft, setDraft] = useState<Draft>({ player: saved.player, friend: saved.friend.name, pronoun: saved.friend.pronoun, things: [saved.things[0] ?? "", saved.things[1] ?? "", saved.things[2] ?? ""] });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const ids = useId();

  const save = () => {
    const found: Record<string, string> = {};
    const player = checkName(draft.player);
    const friend = checkName(draft.friend);
    if (!player.ok) found.player = player.reason;
    if (!friend.ok) found.friend = friend.reason;
    const things = draft.things.map((t, i) => {
      if (!t.trim()) return null;
      const v = checkThing(t);
      if (!v.ok) found[`thing${i}`] = v.reason;
      return v.ok ? singular(v.word) : null;
    });
    setNotes(found);
    if (Object.keys(found).length || !player.ok || !friend.ok) return;
    const words: PlayerWords = {
      player: player.word,
      friend: { name: friend.word, pronoun: draft.pronoun },
      things: things.filter((t): t is string => !!t).slice(0, 3),
    };
    if (!words.things.length) words.things = ["wombat"];
    updateProgress((p) => ({ ...p, words }));
    onDone();
  };

  const setThing = (i: number, value: string) => setDraft((d) => ({ ...d, things: d.things.map((t, j) => (j === i ? value : t)) as Draft["things"] }));

  return (
    <>
      <div className={styles.titlePage}>
        <p className={styles.kicker}>Before we begin</p>
        <h1 className={styles.titleSmall}>Lend the book some words</h1>
        <p className={styles.lede}>It will write them into every story it tells: a name for you, a friend, and three things to count.</p>
        <svg viewBox="0 0 300 120" className={styles.hero} aria-hidden>
          {draft.things.map((t, i) => (t.trim() ? <ObjectSprite key={i} id={storyThing(singular(t.trim())).id} label={t.trim()} x={10 + i * 98} y={10} size={96} phase={i} /> : null))}
        </svg>
      </div>

      <form
        className={styles.contents}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className={styles.plate}>
          <label className={styles.blank}>
            <span>This book belongs to</span>
            <input value={draft.player} onChange={(e) => setDraft({ ...draft, player: e.target.value })} maxLength={30} autoComplete="off" />
          </label>
          {notes.player && <p className={styles.note}>{notes.player}</p>}
          <label className={styles.blank}>
            <span>and my friend</span>
            <input value={draft.friend} onChange={(e) => setDraft({ ...draft, friend: e.target.value })} maxLength={30} autoComplete="off" />
          </label>
          {notes.friend && <p className={styles.note}>{notes.friend}</p>}
          <fieldset className={styles.pronouns}>
            <legend>who is a</legend>
            {(["he", "she", "they"] as Pronoun[]).map((p) => (
              <label key={p} data-on={draft.pronoun === p}>
                <input type="radio" name={`${ids}-pronoun`} checked={draft.pronoun === p} onChange={() => setDraft({ ...draft, pronoun: p })} />
                {p}
              </label>
            ))}
          </fieldset>
          <p className={styles.blankLead}>Three things to count:</p>
          {draft.things.map((t, i) => (
            <div key={i} className={styles.thingRow}>
              <input className={styles.thingInput} value={t} onChange={(e) => setThing(i, e.target.value)} list={`${ids}-things-${i}`} maxLength={30} aria-label={`Thing ${i + 1}`} autoComplete="off" />
              <datalist id={`${ids}-things-${i}`}>
                {suggest(t).map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              {t.trim() && !storyThing(singular(t.trim())).known && <span className={styles.giftNote}>new to the book: it comes gift-wrapped</span>}
              {notes[`thing${i}`] && <p className={styles.note}>{notes[`thing${i}`]}</p>}
            </div>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="submit" className={styles.write}>
            Write them in <kbd>Enter</kbd>
          </button>
          <button type="button" className={styles.pen} onClick={onDone}>
            Keep the old words
          </button>
        </div>
      </form>
    </>
  );
}
