"use client";

import { useCallback, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import type { DocTab } from "@/components/kit/Story";
import type { ActId } from "@/lib/great-remainder/acts";
import { greatRemainderManifest } from "@/lib/great-remainder/manifest";
import { MAGICIANS, updateProgress, useProgress, type MagicianId } from "@/lib/great-remainder/progress";
import { ActPlayer } from "./acts/ActPlayer";
import type { ActPart } from "./acts/types";
import { Book } from "./Book";
import { DailyRiddle } from "./DailyRiddle";
import { FONT_CLASSES } from "./fonts";
import styles from "./GreatRemainder.module.css";
import { Menu } from "./Menu";
import { MindDuel } from "./MindDuel";
import { Perform } from "./Perform";
import { Records } from "./Records";
import { SpeedApprentice } from "./SpeedApprentice";
import { StageDoor } from "./StageDoor";
import { Teletype1978 } from "./Teletype1978";

/*
 * The Great Remainder: the game menu and the screens it leads to. On a first
 * visit the stage door comes first, to pick tonight's magician.
 */

type Screen =
  | { kind: "menu" }
  | { kind: "cast" }
  | { kind: "book" }
  | { kind: "act"; id: ActId; part: ActPart }
  | { kind: "duel" }
  | { kind: "daily" }
  | { kind: "terminal" }
  | { kind: "speed" }
  | { kind: "perform" }
  | { kind: "records" };

const SHORTCUTS = [
  { keys: "Space", does: "Move the show on; a second press skips a flourish" },
  { keys: "Enter", does: "Confirm the dials or an answer" },
  { keys: "↑ ↓ / digits", does: "Turn a focused dial, or type its remainder" },
  { keys: "← →  (hold)", does: "Turn the gear machine's crank" },
  { keys: "2–9", does: "Mind Duel: ask by that divisor" },
  { keys: "N", does: "Mind Duel: name the number" },
  { keys: "Y / N", does: "Mind Cards: yes or no for the card shown" },
  { keys: "1 2 3", does: "21 Cards: the column the card is in" },
  { keys: "T M U", does: "21 Cards apprentice: the column on top, in the middle or underneath" },
  { keys: "Shift (hold)", does: "Perform: your crib" },
];

export function GreatRemainder({ docs }: { docs: DocTab[] }) {
  const progress = useProgress();
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const go = (kind: "cast" | "book" | "duel" | "daily" | "terminal" | "speed" | "perform" | "records") => setScreen({ kind });

  const choose = (id: string) => {
    if (!MAGICIANS.includes(id as MagicianId)) return;
    updateProgress((p) => ({ ...p, magicianChosen: true, settings: { ...p.settings, magician: id as MagicianId } }));
    setScreen({ kind: "menu" });
  };

  const atDoor = !progress.magicianChosen && screen.kind === "menu";

  return (
    <GameShell game={greatRemainderManifest} docs={docs} className={`${styles.app} ${FONT_CLASSES}`} shortcuts={SHORTCUTS}>
      <main className={styles.main}>
        {atDoor || screen.kind === "cast" ? (
          <StageDoor chosen={progress.settings.magician} first={atDoor} onChoose={choose} onBack={atDoor ? undefined : toMenu} />
        ) : screen.kind === "book" ? (
          <Book progress={progress} onAct={(id) => setScreen({ kind: "act", id, part: "show" })} onMenu={toMenu} />
        ) : screen.kind === "act" ? (
          <ActPlayer key={screen.id} id={screen.id} start={screen.part} onBook={() => go("book")} onMenu={toMenu} />
        ) : screen.kind === "duel" ? (
          <MindDuel onMenu={toMenu} />
        ) : screen.kind === "daily" ? (
          <DailyRiddle onMenu={toMenu} />
        ) : screen.kind === "terminal" ? (
          <Teletype1978 onExit={toMenu} />
        ) : screen.kind === "speed" ? (
          <SpeedApprentice onMenu={toMenu} onBook={() => go("book")} />
        ) : screen.kind === "perform" ? (
          <Perform onMenu={toMenu} />
        ) : screen.kind === "records" ? (
          <Records progress={progress} onBack={toMenu} onCast={() => go("cast")} />
        ) : (
          <Menu
            progress={progress}
            howTo={docs.find((d) => d.id === "howtoplay")}
            onBook={() => go("book")}
            onDuel={() => go("duel")}
            onDaily={() => go("daily")}
            onTerminal={() => go("terminal")}
            onSpeed={() => go("speed")}
            onPerform={() => go("perform")}
            onRecords={() => go("records")}
            onCast={() => go("cast")}
          />
        )}
      </main>
    </GameShell>
  );
}
