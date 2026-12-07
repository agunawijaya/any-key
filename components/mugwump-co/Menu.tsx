"use client";

import { useHydrated } from "@/components/kit/hooks";
import { JOURNAL } from "@/lib/mugwump-co/journal";
import { mugwumpCoManifest } from "@/lib/mugwump-co/manifest";
import { creatureRecord, type Progress } from "@/lib/mugwump-co/progress";
import panel from "./panel.module.css";

/*
 * The game menu, over the marsh hunting by itself: go hunting, open the
 * journal, or look at the records and the settings.
 */

type Props = { progress: Progress; onHunt: () => void; onJournal: () => void; onRecords: () => void; onSettings: () => void };

export function Menu({ progress, onHunt, onJournal, onRecords, onSettings }: Props) {
  const hydrated = useHydrated();
  const ready = JOURNAL.filter((e) => e.ready);
  const met = hydrated ? ready.filter((e) => creatureRecord(progress, e.creature).found > 0).length : 0;
  const found = hydrated ? ready.reduce((n, e) => n + creatureRecord(progress, e.creature).found, 0) : 0;

  return (
    <section className={panel.panel} aria-labelledby="mc-title">
      <p className={panel.kicker}>A naturalist&apos;s field guide</p>
      <h1 id="mc-title" className={panel.title}>
        Mugwump <em>&amp;</em> Co.
      </h1>
      <p className={panel.lede}>{mugwumpCoManifest.tagline} Toss pebbles, plant a weathervane, and draw every one you find.</p>

      <div className={panel.actions}>
        <button type="button" className={panel.primary} onClick={onHunt} data-autofocus>
          <span className={panel.label}>
            Go hunting
            <small>Mugwumps by their ripples, the hurkle by the vane</small>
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
