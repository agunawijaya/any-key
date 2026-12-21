"use client";

import { useHydrated } from "@/components/kit/hooks";
import { reputationOf } from "@/lib/sol-y-sombra/career";
import { dailyFor } from "@/lib/sol-y-sombra/daily";
import { PLAY_STYLES } from "@/lib/sol-y-sombra/playStyles";
import type { Progress } from "@/lib/sol-y-sombra/progress";
import { TRADITIONS } from "@/lib/sol-y-sombra/traditions";
import panel from "./panel.module.css";
import styles from "./Menu.module.css";

/*
 * The game menu: the ring plays itself behind, and on the left the ways
 * in. A free afternoon in the tradition the settings name comes first,
 * then the Career's season and the day's Daily.
 */

type Props = {
  progress: Progress;
  onPlay: () => void;
  onCareer: () => void;
  onDaily: () => void;
  onTerminal: () => void;
  onRecords: () => void;
  onSettings: () => void;
};

export function Menu({ progress, onPlay, onCareer, onDaily, onTerminal, onRecords, onSettings }: Props) {
  const hydrated = useHydrated();
  const { playStyle, tradition } = progress.settings;
  const records = progress.records[playStyle];
  const afternoons = records ? records.corridas + records.course.courses + records.recortes.turns : 0;
  const honours = records ? records.tiers[2] + records.tiers[3] + records.course.tiers[2] + records.course.tiers[3] + records.recortes.tiers[2] + records.recortes.tiers[3] : 0;
  const daily = hydrated ? dailyFor() : null;
  const doneToday = daily ? progress.dailies[daily.key] : undefined;
  const rep = reputationOf(progress.career);

  return (
    <section className={`${panel.panel} ${styles.menu}`} aria-labelledby="sys-title">
      <p className={panel.kicker}>A cape, a bull and a crowd · after a program of 1978</p>
      <h1 id="sys-title" className={styles.wordmark}>
        Sol <span>y</span> Sombra
      </h1>
      <p className={panel.lede}>
        Stand in the ring with a red cape, a raseteur&apos;s hook or nothing but your nerve, and half a tonne of bull coming at you. Read the crowd, and earn
        your place on the poster.
      </p>

      <div className={styles.actions}>
        <button type="button" className={panel.primary} onClick={onPlay} data-autofocus>
          <span className={panel.label}>
            Enter the ring
            <small>
              {PLAY_STYLES[playStyle].name} · {TRADITIONS[tradition].name} · {TRADITIONS[tradition].length}
            </small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className={panel.secondary} onClick={onCareer}>
          <span className={panel.label}>
            Career
            <small>{hydrated && rep > 0 ? `The season · ${rep} reputation` : "A season of fifteen events, from village rings to the great plazas"}</small>
          </span>
        </button>
        <button type="button" className={panel.secondary} onClick={onDaily}>
          <span className={panel.label}>
            {daily ? `Daily #${daily.number}` : "Daily"}
            <small>{daily ? (doneToday ? `Done today · ${doneToday.line}` : `${TRADITIONS[daily.tradition].name} · ${daily.bull.name} · the same for everyone`) : "One afternoon a day, the same for everyone"}</small>
          </span>
        </button>
        <button type="button" className={panel.secondary} onClick={onTerminal}>
          <span className={panel.label}>
            1970s mode
            <small>The 1978 program, question for question</small>
          </span>
        </button>
      </div>

      <div className={styles.footer}>
        <p className={styles.tally}>
          {hydrated && afternoons > 0 ? `${afternoons} ${afternoons === 1 ? "afternoon" : "afternoons"} · ${honours} honoured by the crowd` : " "}
        </p>
        <div className={panel.row}>
          <button type="button" className={panel.quiet} onClick={onRecords}>
            Records
          </button>
          <button type="button" className={panel.quiet} onClick={onSettings}>
            Game settings
          </button>
        </div>
      </div>
    </section>
  );
}
