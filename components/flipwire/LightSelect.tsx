"use client";

import { lightBoards } from "@/lib/flipwire/lightBoards";
import type { Progress } from "@/lib/flipwire/progress";
import { MedalIcon } from "./icons";
import panel from "./panel.module.css";
import styles from "./LightSelect.module.css";

/*
 * The Light Boards, all open at once: each card shows the board's shape in
 * miniature, its par and the best medal so far.
 */

export function LightSelect({ progress, onPick, onBack }: { progress: Progress; onPick: (index: number) => void; onBack: () => void }) {
  const boards = lightBoards();
  return (
    <section className={`${panel.panel} ${panel.wide}`} aria-labelledby="fw-light">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <p className={panel.kicker}>Light Boards</p>
      <h2 id="fw-light" className={panel.title}>
        Wiring in plain sight
      </h2>
      <p className={panel.lede}>Every lever flips its own lamp and its neighbours&rsquo;. Light the whole board in as few presses as you can.</p>
      <ol className={styles.grid}>
        {boards.map((b, i) => {
          const record = progress.light[b.id];
          return (
            <li key={b.id}>
              <button type="button" className={styles.card} onClick={() => onPick(i)} data-autofocus={i === 0 || undefined}>
                <Miniature board={b} />
                <span className={styles.name}>
                  {i + 1}. {b.name}
                </span>
                <span className={styles.note}>{b.spec.note}</span>
                <span className={styles.meta}>
                  Par {b.par}
                  {record?.best != null && <> · best {record.best}</>}
                  {record?.medal ? <MedalIcon medal={record.medal} size={26} /> : <span className={styles.noMedal}>not lit yet</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The board's switches as dots, lit where the board starts lit. */
function Miniature({ board }: { board: ReturnType<typeof lightBoards>[number] }) {
  const xs = board.switches.map((s) => s.x);
  const ys = board.switches.map((s) => s.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY, 1);
  const size = 64;
  const unit = (size - 12) / span;
  const lit = new Set(board.start);
  return (
    <svg className={styles.mini} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {board.switches.map((s, i) => (
        <circle key={i} cx={6 + (s.x - minX) * unit + ((span - (Math.max(...xs) - minX)) * unit) / 2} cy={6 + (s.y - minY) * unit + ((span - (Math.max(...ys) - minY)) * unit) / 2} r={Math.min(5, unit * 0.36)} className={lit.has(i) ? styles.on : styles.off} />
      ))}
    </svg>
  );
}
