"use client";

import { useHydrated } from "@/components/kit/hooks";
import { safariRecord, type Progress } from "@/lib/mugwump-co/progress";
import { SAFARI_LEVELS, type SafariLevelId } from "@/lib/mugwump-co/safari";
import { CreatureSketch } from "./CreatureSketch";
import panel from "./panel.module.css";
import pick from "./CreaturePick.module.css";
import styles from "./SafariPick.module.css";

/*
 * How big a safari: two creatures to all five, each of a different kind,
 * on the classic grid, with a shared budget of actions and medals against
 * a par.
 */

const SHOWN: Record<SafariLevelId, string[]> = { stroll: ["hurkle", "rootle"], marsh: ["mugwump", "snark", "muffle"], wetlands: ["mugwump", "hurkle", "snark", "rootle"], full: ["mugwump", "hurkle", "snark", "muffle", "rootle"] };

export function SafariPick({ progress, onPick, onBack }: { progress: Progress; onPick: (level: SafariLevelId) => void; onBack: () => void }) {
  const hydrated = useHydrated();
  return (
    <section className={`${panel.panel} ${panel.wide} ${pick.pick}`} aria-labelledby="mc-safari">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <h2 id="mc-safari" className={panel.title}>
        Mixed Safari
      </h2>
      <p className={panel.lede}>Several kinds on one map, one knapsack of tools, one budget. Each tool hears only its own creature; any tool set down right on one finds it.</p>
      <ul className={`${pick.cards} ${styles.levels}`}>
        {SAFARI_LEVELS.map((level, i) => {
          const record = hydrated ? safariRecord(progress, level.id) : null;
          return (
            <li key={level.id}>
              <button type="button" className={pick.card} onClick={() => onPick(level.id)} data-autofocus={i === 2 ? true : undefined}>
                <span className={styles.party} aria-hidden="true">
                  {SHOWN[level.id].map((kind) => (
                    <CreatureSketch key={kind} creature={kind} width={52} height={40} label="" />
                  ))}
                </span>
                <span className={pick.name}>{level.name}</span>
                <span className={pick.line}>{level.blurb}, each of a different kind</span>
                <span className={pick.meta}>
                  {level.budget} actions · par {level.par}
                  {record?.bestActions ? ` · best ${record.bestActions}` : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
