"use client";

import { useCallback, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import type { DocTab } from "@/components/kit/Story";
import { holdTheHillManifest } from "@/lib/hold-the-hill/manifest";
import { useProgress } from "@/lib/hold-the-hill/progress";
import { Backdrop } from "./Backdrop";
import { ClassicGame } from "./ClassicGame";
import { ClassicSetup } from "./ClassicSetup";
import { DailyBriefing, DailyGame } from "./DailyGame";
import { LongWar } from "./LongWar";
import { Menu } from "./Menu";
import { Screen1982 } from "./play/Screen1982";
import { Records } from "./Records";
import { Settings } from "./Settings";
import styles from "./HoldTheHill.module.css";
import ui from "./ui.module.css";

/*
 * Hold the Hill: the game menu and the screens it leads to. Classic is the
 * 1982 duel, one battle or a series, against a computer commander or a
 * friend; the Long War carries a company's losses through three seasons;
 * the Daily Hill is the same battle for everyone today; the 1982 mode is
 * the program's own screen.
 */

type Screen =
  | { kind: "menu" }
  | { kind: "classic-setup" }
  | { kind: "classic"; seed: string; key: number }
  | { kind: "war" }
  | { kind: "daily-briefing" }
  | { kind: "daily"; key: number }
  | { kind: "1982"; seed: number; key: number }
  | { kind: "records" }
  | { kind: "settings" };

const SHORTCUTS = [
  { keys: "↑ ↓", does: "Raise or lower the barrel (Shift: five degrees)" },
  { keys: "← →", does: "Less or more powder (Shift: ten)" },
  { keys: "0–9", does: "Type the angle and the speed" },
  { keys: "Enter", does: "Fire" },
  { keys: "Drag", does: "Pull back from the gun and let go to fire" },
  { keys: "Gamepad", does: "Stick or D-pad to lay the gun, A to fire" },
];

const freshSeed = () => Math.random().toString(36).slice(2, 10);
/** The 1982 program seeded from the clock's seconds, and only fifteen seeds could come of it. */
const seed1982 = () => 96 + (new Date().getSeconds() % 10) + Math.floor(new Date().getSeconds() / 10);

export function HoldTheHill({ docs }: { docs: DocTab[] }) {
  const progress = useProgress();
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const go = (next: Screen) => () => setScreen(next);
  const playing = screen.kind === "classic" || screen.kind === "daily" || screen.kind === "1982" || screen.kind === "war";

  return (
    <GameShell game={holdTheHillManifest} docs={docs} className={styles.app} shortcuts={SHORTCUTS}>
      <main className={styles.main}>
        {screen.kind === "classic" && <ClassicGame key={screen.key} seed={screen.seed} settings={progress.settings} onMenu={toMenu} />}
        {screen.kind === "daily" && <DailyGame key={screen.key} progress={progress} settings={progress.settings} onMenu={toMenu} onBriefing={go({ kind: "daily-briefing" })} />}
        {screen.kind === "war" && <LongWar progress={progress} onMenu={toMenu} />}
        {screen.kind === "1982" && <Screen1982 key={screen.key} seed={screen.seed} background={progress.settings.background} onMenu={toMenu} />}
        {!playing && (
          <>
            <Backdrop />
            <div className={ui.over}>
              {screen.kind === "classic-setup" ? (
                <ClassicSetup progress={progress} onStart={() => setScreen({ kind: "classic", seed: freshSeed(), key: Date.now() })} onBack={toMenu} />
              ) : screen.kind === "daily-briefing" ? (
                <DailyBriefing progress={progress} onStart={() => setScreen({ kind: "daily", key: Date.now() })} onBack={toMenu} />
              ) : screen.kind === "records" ? (
                <Records progress={progress} onBack={toMenu} />
              ) : screen.kind === "settings" ? (
                <Settings progress={progress} onBack={toMenu} />
              ) : (
                <Menu
                  progress={progress}
                  onClassic={go({ kind: "classic-setup" })}
                  onWar={go({ kind: "war" })}
                  onDaily={go({ kind: "daily-briefing" })}
                  on1982={() => setScreen({ kind: "1982", seed: seed1982(), key: Date.now() })}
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
