"use client";

import { useHydrated } from "@/components/kit/hooks";
import { dailyDate } from "@/lib/kit/daily";
import { campaignBoards } from "@/lib/flipwire/campaign";
import { LIGHT_BOARD_SPECS } from "@/lib/flipwire/lightBoards";
import { flipwireManifest } from "@/lib/flipwire/manifest";
import type { Progress } from "@/lib/flipwire/progress";
import panel from "./panel.module.css";

/*
 * The game menu, over a switchboard working itself out: the four ways in,
 * then the records and the settings.
 */

type Props = {
  progress: Progress;
  onClassic: () => void;
  onLight: () => void;
  onCampaign: () => void;
  onDaily: () => void;
  onTerminal: () => void;
  onRecords: () => void;
  onSettings: () => void;
};

export function Menu({ progress, onClassic, onLight, onCampaign, onDaily, onTerminal, onRecords, onSettings }: Props) {
  const hydrated = useHydrated();
  const today = hydrated ? dailyDate(new Date(), flipwireManifest.daily?.epoch) : null;
  const done = today ? progress.daily[today.key] : undefined;
  const lit = LIGHT_BOARD_SPECS.filter((b) => progress.light[b.id]?.solved).length;
  const classic = progress.classic;
  const circuits = campaignBoards().filter((b) => progress.campaign[b.id]?.solved).length;

  return (
    <section className={panel.panel} aria-labelledby="fw-title">
      <p className={panel.kicker}>Ten switches, hidden wires</p>
      <h1 id="fw-title" className={panel.title}>
        Flipwire
      </h1>
      <p className={panel.lede}>{flipwireManifest.tagline} Press a lever, watch which lamps change, and work out what is behind the glass.</p>

      <div className={panel.actions}>
        <button type="button" className={panel.primary} onClick={onClassic} data-autofocus>
          <span className={panel.label}>
            Classic Wiring
            <small>{hydrated && classic.solved ? `Lit ${classic.solved}, ${classic.underStandard} within twelve presses` : "Ten levers, one ghost, beat twelve presses"}</small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className={panel.secondary} onClick={onCampaign}>
          <span className={panel.label}>
            Hidden Circuits
            <small>{hydrated && circuits ? `${circuits} of 30 boards lit` : "Six chapters, each hiding a new idea"}</small>
          </span>
        </button>
        <button type="button" className={panel.secondary} onClick={onLight}>
          <span className={panel.label}>
            Light Boards
            <small>{hydrated ? `${lit} of ${LIGHT_BOARD_SPECS.length} boards lit` : `${LIGHT_BOARD_SPECS.length} boards with their wiring in plain sight`}</small>
          </span>
        </button>
        <button type="button" className={panel.secondary} onClick={onDaily}>
          <span className={panel.label}>
            Daily Wiring{today ? ` #${today.number}` : ""}
            <small>{done ? `Lit today in ${done.presses} presses · play it again for fun` : "One hidden circuit, the same for everyone"}</small>
          </span>
        </button>
        <button type="button" className={panel.secondary} onClick={onTerminal}>
          <span className={panel.label}>
            1970s mode
            <small>The original on a terminal, every quirk intact</small>
          </span>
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
