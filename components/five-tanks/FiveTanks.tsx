"use client";

import { useCallback, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import type { DocTab } from "@/components/kit/Story";
import { fiveTanksManifest } from "@/lib/five-tanks/manifest";
import { useProgress } from "@/lib/five-tanks/progress";
import { Backdrop } from "./Backdrop";
import { CampaignGame, DailyGame, SkirmishGame } from "./Games";
import { OriginalScreen } from "./original/OriginalScreen";
import { CampaignMap, DailyBriefing, Menu, Records, Settings, SkirmishSetup } from "./Screens";
import styles from "./FiveTanks.module.css";
import ui from "./ui.module.css";

/*
 * Five Tanks: the game menu over a live battlefield, and the screens it
 * leads to. Classic is the open field of the original with modern driving;
 * Arena any field of brick, water and hedge; the Campaign twelve fields
 * against the commanders; the Daily Battle the same field for everyone
 * today; the original its own 80-column screen.
 */

type Screen =
  | { kind: "menu" }
  | { kind: "setup"; mode: "classic" | "arena" }
  | { kind: "skirmish"; mode: "classic" | "arena" }
  | { kind: "campaign-map" }
  | { kind: "campaign"; index: number }
  | { kind: "daily-briefing" }
  | { kind: "daily"; key: number }
  | { kind: "original" }
  | { kind: "records" }
  | { kind: "settings" };

const SHORTCUTS = [
  { keys: "W A X D", does: "Drive the left tank (Settings: W A S D)" },
  { keys: "S", does: "Left tank fires (Settings: Space)" },
  { keys: "Arrows · 8 4 2 6", does: "Drive the right tank, or yours when you play alone" },
  { keys: "Enter · 0 · 5", does: "Right tank fires" },
  { keys: "Two keys", does: "Hold two directions to drive on the diagonal" },
  { keys: "Gamepad", does: "Stick or D-pad drives, A fires; the second pad drives the right tank" },
];

export function FiveTanks({ docs }: { docs: DocTab[] }) {
  const progress = useProgress();
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const toMap = useCallback(() => setScreen({ kind: "campaign-map" }), []);
  const toBriefing = useCallback(() => setScreen({ kind: "daily-briefing" }), []);
  const toStage = useCallback((index: number) => setScreen({ kind: "campaign", index }), []);
  const go = (next: Screen) => () => setScreen(next);
  const playing = screen.kind === "skirmish" || screen.kind === "campaign" || screen.kind === "daily" || screen.kind === "original";

  return (
    <GameShell game={fiveTanksManifest} docs={docs} className={styles.app} shortcuts={SHORTCUTS}>
      <main className={styles.main}>
        {screen.kind === "skirmish" && <SkirmishGame kind={screen.mode} settings={progress.settings} onMenu={toMenu} />}
        {screen.kind === "campaign" && <CampaignGame key={screen.index} index={screen.index} settings={progress.settings} onMenu={toMenu} onNext={toStage} onMap={toMap} />}
        {screen.kind === "daily" && <DailyGame key={screen.key} progress={progress} settings={progress.settings} onMenu={toMenu} onBriefing={toBriefing} />}
        {screen.kind === "original" && <OriginalScreen onMenu={toMenu} />}
        {!playing && (
          <>
            <Backdrop miniature={progress.settings.miniature} />
            <div className={ui.over}>
              {screen.kind === "setup" ? (
                <SkirmishSetup kind={screen.mode} progress={progress} onStart={go({ kind: "skirmish", mode: screen.mode })} onBack={toMenu} />
              ) : screen.kind === "campaign-map" ? (
                <CampaignMap progress={progress} onPlay={toStage} onBack={toMenu} />
              ) : screen.kind === "daily-briefing" ? (
                <DailyBriefing progress={progress} onStart={() => setScreen({ kind: "daily", key: Date.now() })} onBack={toMenu} />
              ) : screen.kind === "records" ? (
                <Records progress={progress} onBack={toMenu} />
              ) : screen.kind === "settings" ? (
                <Settings progress={progress} onBack={toMenu} />
              ) : (
                <Menu
                  progress={progress}
                  onClassic={go({ kind: "setup", mode: "classic" })}
                  onArena={go({ kind: "setup", mode: "arena" })}
                  onCampaign={toMap}
                  onDaily={toBriefing}
                  onOriginal={go({ kind: "original" })}
                  onRecords={go({ kind: "records" })}
                  onSettings={go({ kind: "settings" })}
                />
              )}
            </div>
          </>
        )}
      </main>
    </GameShell>
  );
}
