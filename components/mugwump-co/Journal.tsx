"use client";

import { useEffect, useRef, useState } from "react";
import { useHydrated, useModalFocus } from "@/components/kit/hooks";
import { CREATURES } from "@/lib/mugwump-co/creatures";
import { JOURNAL, sketchShare, type JournalEntry } from "@/lib/mugwump-co/journal";
import { creatureRecord, huntKey, recordOf, type Progress } from "@/lib/mugwump-co/progress";
import { GRID_SIZES } from "@/lib/mugwump-co/sizes";
import { CreatureSketch } from "./CreatureSketch";
import styles from "./Journal.module.css";

/*
 * The Field Journal: the game's collection, the same book in every world.
 * One spread per creature (field notes on the left, its sketch on the right,
 * filling in with every find), and one for the hunts. Ribbons along the edge
 * pick the page; arrows turn them; Esc closes the book.
 */

type Page = { id: string; tab: string; entry?: JournalEntry };

const PAGES: Page[] = [...JOURNAL.map((entry) => ({ id: entry.creature, tab: entry.ready ? entry.name.replace("The ", "") : `${entry.name.replace("The ", "")}?`, entry })), { id: "hunts", tab: "The hunts" }];

export function Journal({ progress, onClose }: { progress: Progress; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref, true);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape" || event.key === "j" || event.key === "J") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        setPage((p) => Math.min(PAGES.length - 1, p + 1));
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        setPage((p) => Math.max(0, p - 1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const current = PAGES[page];
  return (
    <div className={styles.backdrop} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={styles.book} role="dialog" aria-modal="true" aria-labelledby="mc-journal-title">
        <h2 id="mc-journal-title" className={styles.srOnly}>
          Field Journal
        </h2>
        <nav className={styles.ribbons} aria-label="Journal pages">
          {PAGES.map((p, i) => (
            <button key={p.id} type="button" className={styles.ribbon} aria-current={i === page ? "page" : undefined} onClick={() => setPage(i)} data-autofocus={i === page ? true : undefined}>
              {p.tab}
            </button>
          ))}
        </nav>
        {current.entry ? <CreatureSpread entry={current.entry} progress={progress} /> : <HuntsSpread progress={progress} />}
        <div className={styles.foot}>
          <button type="button" className={styles.turn} onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
            ← Previous
          </button>
          <span className={styles.folio}>
            {page + 1} of {PAGES.length}
          </span>
          <button type="button" className={styles.turn} onClick={() => setPage((p) => Math.min(PAGES.length - 1, p + 1))} disabled={page === PAGES.length - 1}>
            Next →
          </button>
          <button type="button" className={styles.close} onClick={onClose}>
            Close the journal <kbd>Esc</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}

function CreatureSpread({ entry, progress }: { entry: JournalEntry; progress: Progress }) {
  const hydrated = useHydrated();
  const record = hydrated ? creatureRecord(progress, entry.creature) : { found: 0, firstFound: null };
  const share = sketchShare(entry, record.found);
  const classic = hydrated ? recordOf(progress, huntKey(entry.creature, 10, false)) : null;
  const complete = share >= 1;
  return (
    <div className={styles.spread}>
      <section className={styles.left}>
        <p className={styles.plate}>Field Journal · {entry.plate}</p>
        <h3 className={styles.name}>{entry.name}</h3>
        <p className={styles.latin}>{entry.latin}</p>
        <hr className={styles.rule} />
        {entry.notes.map((n) => (
          <p key={n} className={styles.note}>
            {n}
          </p>
        ))}
        {entry.ready && (
          <>
            <p className={styles.note}>
              <strong>Where:</strong> {entry.habitat}
            </p>
            <p className={styles.note}>
              <strong>How:</strong> {entry.method}
            </p>
            <dl className={styles.stats}>
              <div>
                <dt>Found</dt>
                <dd>{record.found}</dd>
              </div>
              <div>
                <dt>First seen</dt>
                <dd>{record.firstFound ?? "not yet"}</dd>
              </div>
              <div>
                <dt>Fewest tries, classic</dt>
                <dd>{classic?.bestTries ?? "–"}</dd>
              </div>
              <div>
                <dt>Quickest, classic</dt>
                <dd>{classic?.bestSeconds != null ? `${classic.bestSeconds} s` : "–"}</dd>
              </div>
            </dl>
          </>
        )}
      </section>
      <section className={styles.right}>
        <p className={styles.fig}>Fig. {entry.plate.replace("Plate ", "")}</p>
        <CreatureSketch
          creature={entry.ready && record.found ? entry.creature : "unknown"}
          width={440}
          height={320}
          ink={share}
          washes={complete ? 1 : share * 0.5}
          label={record.found ? `The sketch of the ${entry.name.replace("The ", "").toLowerCase()}, ${Math.round(share * 100)}% drawn` : "A blank space for a sketch"}
          className={styles.sketch}
        />
        <p className={styles.caption}>
          {!entry.ready
            ? "Nobody has drawn one yet."
            : complete
              ? `Drawn from life, from ${record.found} finds. Complete.`
              : record.found
                ? `Drawn from ${record.found} ${record.found === 1 ? "find" : "finds"}; ${entry.sketchAfter - record.found} more to finish it.`
                : "Find one to start the sketch."}
        </p>
      </section>
    </div>
  );
}

function HuntsSpread({ progress }: { progress: Progress }) {
  const hydrated = useHydrated();
  return (
    <div className={styles.spread}>
      {CREATURES.map((creature, i) => (
        <section key={creature.id} className={i === 0 ? styles.left : styles.right}>
          <p className={styles.plate}>The hunts</p>
          <h3 className={styles.name}>The {creature.name} Hunt</h3>
          <p className={styles.latin}>
            {creature.count(10) > 1 ? `${creature.count(10)} ${creature.plural}` : `One ${creature.name.toLowerCase()}`}, {creature.tries(10)} tries on the classic grid
          </p>
          <hr className={styles.rule} />
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Grid</th>
                <th scope="col">Won</th>
                <th scope="col">Best</th>
              </tr>
            </thead>
            <tbody>
              {GRID_SIZES.map((g) => {
                const r = hydrated ? recordOf(progress, huntKey(creature.id, g.size, false)) : null;
                const s = hydrated ? recordOf(progress, huntKey(creature.id, g.size, true)) : null;
                return (
                  <tr key={g.size}>
                    <th scope="row">{g.name}</th>
                    <td>
                      {(r?.won ?? 0) + (s?.won ?? 0)} of {(r?.played ?? 0) + (s?.played ?? 0)}
                    </td>
                    <td>{r?.bestTries ?? s?.bestTries ?? "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
