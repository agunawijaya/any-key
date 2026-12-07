"use client";

import { useHydrated } from "@/components/kit/hooks";
import { JOURNAL } from "@/lib/mugwump-co/journal";
import { mugwumpCoManifest } from "@/lib/mugwump-co/manifest";
import { dailyDate } from "@/lib/kit/daily";
import { creatureRecord, type Progress } from "@/lib/mugwump-co/progress";
import panel from "./panel.module.css";

/*
 * The game menu, over the marsh hunting by itself: hunt one kind of
 * creature, go on a Mixed Safari, take the day's Daily Hunt, sit at the
 * 1970s terminals, open the journal, or look at the records and settings.
 */

type Props = { progress: Progress; onHunt: () => void; onSafari: () => void; onDaily: () => void; onSeventies: () => void; onJournal: () => void; onRecords: () => void; onSettings: () => void };

export function Menu({ progress, onHunt, onSafari, onDaily, onSeventies, onJournal, onRecords, onSettings }: Props) {
  const hydrated = useHydrated();
  const today = dailyDate(new Date(), mugwumpCoManifest.daily?.epoch);
  const done = hydrated ? progress.daily[today.key] : undefined;
  const ready = JOURNAL.filter((e) => e.ready);
  const met = hydrated ? ready.filter((e) => creatureRecord(progress, e.creature).found > 0).length : 0;
  const found = hydrated ? ready.reduce((n, e) => n + creatureRecord(progress, e.creature).found, 0) : 0;

  return (
    <section className={panel.panel} aria-labelledby="mc-title">
      <p className={panel.kicker}>A naturalist&apos;s field guide</p>
      <h1 id="mc-title" className={panel.title}>
        Mugwump <em>&amp;</em> Co.
      </h1>
      <p className={panel.lede}>{mugwumpCoManifest.tagline} Pebbles, a weathervane, a lantern, a thermometer and your own two feet.</p>

      <div className={panel.actions}>
        <button type="button" className={panel.primary} onClick={onHunt} data-autofocus>
          <span className={panel.label}>
            Go hunting
            <small>One kind of creature, its own tool</small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className={panel.secondary} onClick={onSafari}>
          <span className={panel.label}>
            Mixed Safari
            <small>Several kinds at once, one budget</small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className={panel.secondary} onClick={onDaily}>
          <span className={panel.label}>
            Daily Hunt #{today.number}
            <small>{done ? `Done today: ${done.found} of ${done.total} in ${done.used}` : "The same four creatures for everyone today"}</small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className={panel.secondary} onClick={onJournal}>
          <span className={panel.label}>
            Field Journal
            <small>{found ? `${met} of ${ready.length} creatures drawn · ${found} found in all` : "Blank pages, waiting for your first find"}</small>
          </span>
          <kbd aria-hidden="true">J</kbd>
        </button>
      </div>

      <div className={panel.row}>
        <button type="button" className={panel.quiet} onClick={onSeventies}>
          1970s mode
        </button>
        <button type="button" className={panel.quiet} onClick={onRecords}>
          Records
        </button>
        <button type="button" className={panel.quiet} onClick={onSettings}>
          Game settings
        </button>
      </div>
    </section>
  );
}
