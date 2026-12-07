"use client";

import { chapterOpen } from "@/lib/flipwire/awards";
import { boardsOf, CHAPTERS, type ChapterId } from "@/lib/flipwire/campaign";
import type { Progress } from "@/lib/flipwire/progress";
import { MedalIcon } from "./icons";
import panel from "./panel.module.css";
import styles from "./CampaignMap.module.css";

/*
 * Hidden Circuits' six chapters. Chapter one is open from the start; a
 * locked chapter says what opens it. Each chapter has its Circuit Diagram
 * page, which fills in as boards are lit.
 */

type Props = {
  progress: Progress;
  onPick: (boardId: string) => void;
  onDiagram: (chapter: ChapterId) => void;
  onBack: () => void;
};

export function CampaignMap({ progress, onPick, onDiagram, onBack }: Props) {
  return (
    <section className={`${panel.panel} ${panel.wide}`} aria-labelledby="fw-campaign">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <p className={panel.kicker}>Hidden Circuits</p>
      <h2 id="fw-campaign" className={panel.title}>
        Six chapters, thirty boards
      </h2>
      <p className={panel.lede}>Each chapter hides one new idea in its wiring. The title is the only clue; the lamps tell you the rest.</p>
      <ol className={styles.chapters}>
        {CHAPTERS.map((chapter, c) => {
          const open = chapterOpen(progress, chapter.id);
          const boards = boardsOf(chapter.id);
          const lit = boards.filter((b) => progress.campaign[b.id]?.solved).length;
          return (
            <li key={chapter.id} className={styles.chapter} data-open={open}>
              <div className={styles.head}>
                <span className={styles.number}>{chapter.number}</span>
                <h3 className={styles.title}>{chapter.title}</h3>
                <span className={styles.count}>{open ? `${lit} of ${boards.length} lit` : `Light the last board of chapter ${c} to open`}</span>
                {open && (
                  <button type="button" className={panel.quiet} onClick={() => onDiagram(chapter.id)} disabled={lit === 0}>
                    Circuit diagram
                  </button>
                )}
              </div>
              <ol className={styles.boards}>
                {boards.map((b, i) => {
                  const record = progress.campaign[b.id];
                  return (
                    <li key={b.id}>
                      <button type="button" className={styles.board} disabled={!open} onClick={() => onPick(b.id)} data-autofocus={c === 0 && i === 0 ? true : undefined}>
                        <span className={styles.boardName}>
                          {chapter.number}.{i + 1} {b.name}
                        </span>
                        <span className={styles.meta}>
                          par {b.par}
                          {record?.best != null && ` · best ${record.best}`}
                        </span>
                        {record?.medal ? <MedalIcon medal={record.medal} size={24} /> : <span className={styles.slot} aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
