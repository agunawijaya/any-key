"use client";

import { boardsOf, CHAPTERS } from "@/lib/flipwire/campaign";
import { lightBoards } from "@/lib/flipwire/lightBoards";
import type { Progress } from "@/lib/flipwire/progress";
import { MedalIcon } from "./icons";
import panel from "./panel.module.css";
import styles from "./Records.module.css";

/** What this browser remembers: Classic Wiring's record, each Light Board's best, the Dailies and the 1970s terminal. */
export function Records({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const c = progress.classic;
  const dailies = Object.entries(progress.daily).sort(([a], [b]) => b.localeCompare(a));
  return (
    <section className={`${panel.panel} ${panel.wide}`} aria-labelledby="fw-records">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <h2 id="fw-records" className={panel.title}>
        Records
      </h2>
      <div className={styles.columns}>
        <div>
          <h3 className={styles.heading}>Classic Wiring</h3>
          <dl className={styles.facts}>
            <dt>Boards lit</dt>
            <dd>{c.solved}</dd>
            <dt>Within twelve presses</dt>
            <dd>{c.underStandard}</dd>
            <dt>In the fewest possible</dt>
            <dd>{c.atPar}</dd>
            <dt>Best</dt>
            <dd>{c.best ?? "–"}</dd>
            <dt>Ghosts caught</dt>
            <dd>{c.ghostsCaught}</dd>
          </dl>
          <h3 className={styles.heading}>1970s terminal</h3>
          <dl className={styles.facts}>
            <dt>Lines lit</dt>
            <dd>{progress.terminal.solved}</dd>
            <dt>Within the mark</dt>
            <dd>{progress.terminal.praised}</dd>
          </dl>
        </div>
        <div>
          <h3 className={styles.heading}>Light Boards</h3>
          <ul className={styles.boards}>
            {lightBoards().map((b) => {
              const r = progress.light[b.id];
              return (
                <li key={b.id}>
                  <span>{b.name}</span>
                  <span className={styles.best}>{r?.best != null ? `${r.best} / par ${b.par}` : `par ${b.par}`}</span>
                  {r?.medal ? <MedalIcon medal={r.medal} size={24} /> : <span className={styles.none} aria-label="no medal yet" />}
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h3 className={styles.heading}>Hidden Circuits</h3>
          <ul className={styles.boards}>
            {CHAPTERS.map((chapter) => {
              const boards = boardsOf(chapter.id);
              const lit = boards.filter((b) => progress.campaign[b.id]?.solved).length;
              const gold = boards.filter((b) => progress.campaign[b.id]?.medal === "gold").length;
              return (
                <li key={chapter.id}>
                  <span>
                    {chapter.number}. {chapter.title}
                  </span>
                  <span className={styles.best}>
                    {lit} of {boards.length} lit · {gold} gold
                  </span>
                  <span />
                </li>
              );
            })}
          </ul>
          <h3 className={styles.heading}>Daily Wiring</h3>
          {dailies.length === 0 ? (
            <p className={styles.empty}>No Daily lit yet.</p>
          ) : (
            <ul className={styles.boards}>
              {dailies.slice(0, 14).map(([key, d]) => (
                <li key={key}>
                  <span>#{d.number}</span>
                  <span className={styles.best}>
                    {d.presses} / par {d.par}
                    {d.ghost ? " · ghost" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
