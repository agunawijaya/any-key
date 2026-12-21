"use client";

import type { Progress } from "@/lib/hold-the-hill/progress";
import { COMMANDERS } from "./ClassicSetup";
import ui from "./ui.module.css";

/* What the player has done on the hill: battles and series, each commander, the Long War, the Daily Hill, the 1982 screen. */

type Props = { progress: Progress; onBack: () => void };

export function Records({ progress, onBack }: Props) {
  const { classic, war, original } = progress;
  const dailies = Object.values(progress.daily);
  const dailyWins = dailies.filter((d) => d.won).length;
  return (
    <section className={`${ui.panel} ${ui.wide}`} aria-labelledby="hh-records">
      <p className={ui.kicker}>Records</p>
      <h2 id="hh-records" className={ui.title}>
        On the hill so far
      </h2>
      <p className={ui.lede}>Kept in this browser only.</p>

      <dl className={ui.facts}>
        <Fact label="Classic battles" value={classic.battles ? `${classic.won} of ${classic.battles}` : "none yet"} />
        <Fact label="Series won" value={classic.series ? `${classic.seriesWon} of ${classic.series}` : "none yet"} />
        <Fact label="Long Wars won" value={war.fought ? `${war.won} of ${war.fought}` : "none yet"} />
        <Fact label="Daily Hills held" value={dailies.length ? `${dailyWins} of ${dailies.length}` : "none yet"} />
        <Fact label="1982 battles" value={original.battles ? String(original.battles) : "none yet"} />
      </dl>

      <h3 className={ui.kicker}>The commanders</h3>
      <dl className={ui.facts}>
        {COMMANDERS.map((c) => {
          const record = progress.commanders[c.id];
          return <Fact key={c.id} label={c.name} value={record ? `beaten ${record.beaten} of ${record.fought}` : "not met"} />;
        })}
      </dl>

      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className={ui.fact}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
