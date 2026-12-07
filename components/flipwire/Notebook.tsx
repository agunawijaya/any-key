"use client";

/*
 * The notebook: every press written down in pencil, with what it changed,
 * plus the player's own guesses about the wiring. The newest press sits at
 * the top, so the page reads like a lab book being filled in.
 */

import type { Circuit } from "@/lib/flipwire/circuit";
import type { Machine, Press } from "@/lib/flipwire/machine";
import type { PencilMark } from "./styles/style";
import styles from "./Notebook.module.css";

type Props = {
  machine: Machine;
  pencil: readonly PencilMark[];
  /** Erase one guess. */
  onErase?: (mark: PencilMark) => void;
  /** Most entries shown; older ones fold into a count. */
  limit?: number;
  id?: string;
};

const label = (c: Circuit, i: number) => (c.switches[i].ghost ? `ghost ${c.switches[i].label}` : c.switches[i].label);

function others(c: Circuit, entry: Press): string {
  const rest = entry.flipped.filter((l) => l !== entry.switch);
  if (!rest.length) return "only its own lamp";
  const ghost = rest.find((l) => c.switches[l].ghost);
  if (ghost !== undefined && rest.length === 1) return "its own lamp, and a hidden one at the end of the panel";
  return `its own lamp and ${rest.map((l) => label(c, l)).join(" & ")}`;
}

export function Notebook({ machine, pencil, onErase, limit = 9, id }: Props) {
  const c = machine.circuit;
  const entries = [...machine.log].reverse();
  const shown = entries.slice(0, limit);
  return (
    <aside className={styles.pad} aria-label="Notebook" id={id}>
      <div className={styles.binding} aria-hidden="true" />
      <h2 className={styles.title}>Notebook</h2>
      {entries.length === 0 && <p className={styles.empty}>Press a lever and watch which lamps change. Every press is written down here.</p>}
      <ol className={styles.log}>
        {shown.map((entry, k) =>
          entry.kind === "press" ? (
            <li key={entries.length - k} className={styles.entry} data-undone={entry.undone || undefined} data-layer={entry.layer}>
              <span className={styles.number}>{entry.number}</span>
              <span>
                Lever <b>{label(c, entry.switch)}</b>
                {entry.layer === "echo" && <em className={styles.again}> again</em>}: {others(c, entry)}
              </span>
            </li>
          ) : (
            <li key={entries.length - k} className={styles.rule}>
              all lamps back to the start
            </li>
          ),
        )}
      </ol>
      {entries.length > shown.length && <p className={styles.more}>and {entries.length - shown.length} earlier</p>}
      {pencil.length > 0 && (
        <>
          <h3 className={styles.subtitle}>My hunches</h3>
          <ul className={styles.hunches}>
            {pencil.map((mark) => (
              <li key={`${mark.from}-${mark.to}`} data-verdict={mark.verdict}>
                <span>
                  {label(c, mark.from)} lights {label(c, mark.to)}?
                </span>
                {mark.verdict === "wrong" && <span className={styles.verdict}>no</span>}
                {onErase && (
                  <button type="button" className={styles.erase} onClick={() => onErase(mark)} aria-label={`Erase the hunch that ${label(c, mark.from)} lights ${label(c, mark.to)}`}>
                    erase
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
