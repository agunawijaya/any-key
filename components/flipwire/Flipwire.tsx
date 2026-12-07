"use client";

import { useCallback, useEffect, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import { useReducedMotion } from "@/components/kit/hooks";
import { useShell } from "@/components/kit/shell-context";
import type { DocTab } from "@/components/kit/Story";
import { campaignBoardById, campaignBoards, type ChapterId } from "@/lib/flipwire/campaign";
import { dailyWiringFor } from "@/lib/flipwire/daily";
import { lightBoards } from "@/lib/flipwire/lightBoards";
import { flipwireManifest } from "@/lib/flipwire/manifest";
import { useProgress } from "@/lib/flipwire/progress";
import { classicCircuit } from "@/lib/flipwire/wiring";
import { BoardScreen, type BoardGame } from "./BoardScreen";
import { CampaignMap } from "./CampaignMap";
import { CircuitDiagram } from "./CircuitDiagram";
import { bookFont, brushFont, engravedFont, neonFont, pencilFont, seaFont } from "./fonts";
import { GameSettings } from "./GameSettings";
import { useDarkAppearance } from "./hooks";
import { LightSelect } from "./LightSelect";
import { Menu } from "./Menu";
import { DemoBoard } from "./play/DemoBoard";
import { Records } from "./Records";
import { switchboardSound } from "./sound";
import { styleEntry } from "./styles";
import { Terminal1970s } from "./Terminal1970s";
import styles from "./Flipwire.module.css";

/*
 * Flipwire: a switchboard behind every screen. The menu and the board select
 * sit over one that works itself out; a game takes the whole stage; the
 * 1970s terminal, the records and the settings cover it.
 */

type Screen =
  | { kind: "menu" }
  | { kind: "light-select" }
  | { kind: "campaign" }
  | { kind: "diagram"; chapter: ChapterId }
  | { kind: "board"; game: BoardGame; key: number }
  | { kind: "terminal" }
  | { kind: "records" }
  | { kind: "settings" };

const SHORTCUTS = [
  { keys: "1–9, 0", does: "Press a lever on a row board (0 is the tenth)" },
  { keys: "Arrows, Enter", does: "Move between levers and press one" },
  { keys: "M", does: "Pencil a guessed wire: then pick two levers (G picks the ghost)" },
  { keys: "Z / R / N", does: "Undo · reset the lamps · new board (Classic)" },
  { keys: "I", does: "Light Boards: show a hint" },
  { keys: "G", does: "While pencilling: the ghost as the far end" },
  { keys: "J", does: "Show or hide the notebook" },
];

/** A Classic board number from its seed: four digits for the nameplate. */
const boardNumber = (seed: number) => 1000 + (seed % 9000);

export function Flipwire({ docs }: { docs: DocTab[] }) {
  return (
    <GameShell game={flipwireManifest} docs={docs} className={`${styles.app} ${engravedFont.variable} ${pencilFont.variable} ${bookFont.variable} ${neonFont.variable} ${brushFont.variable} ${seaFont.variable}`} shortcuts={SHORTCUTS}>
      <Game />
    </GameShell>
  );
}

function Game() {
  const shell = useShell();
  const dark = useDarkAppearance();
  const reduced = useReducedMotion();
  const progress = useProgress();
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const [sound] = useState(() => switchboardSound());
  const [demoSeed] = useState(() => Date.now());
  useEffect(() => () => sound.stop(), [sound]);

  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const play = useCallback((game: BoardGame) => setScreen({ kind: "board", game, key: Date.now() }), []);
  const newClassic = useCallback(() => {
    const seed = Math.floor(Math.random() * 1e9);
    play({ kind: "classic", circuit: classicCircuit(String(seed)), number: boardNumber(seed) });
  }, [play]);
  const playLight = useCallback((index: number) => {
    const boards = lightBoards();
    play({ kind: "light", board: boards[index], last: index === boards.length - 1 });
  }, [play]);

  const playCircuit = useCallback(
    (id: string) => {
      const boards = campaignBoards();
      play({ kind: "circuit", board: campaignBoardById(id)!, last: boards[boards.length - 1].id === id });
    },
    [play],
  );

  const covered = screen.kind === "terminal" || screen.kind === "records" || screen.kind === "settings" || screen.kind === "diagram";
  const backdrop = screen.kind !== "board";
  const Backdrop = styleEntry(progress.settings.style).Backdrop;

  return (
    <main className={styles.stage} data-screen={screen.kind}>
      {backdrop && (
        <>
          <Backdrop warmth={0.4} />
          <div className={styles.backdropBoard} aria-hidden="true">
            <DemoBoard seed={demoSeed} style={progress.settings.style} dark={dark} reducedMotion={reduced} paused={shell.tab !== "play" || covered} />
          </div>
        </>
      )}
      {covered && <div className={styles.veil} aria-hidden="true" />}
      {screen.kind === "menu" && (
        <Menu
          progress={progress}
          onClassic={newClassic}
          onLight={() => setScreen({ kind: "light-select" })}
          onCampaign={() => setScreen({ kind: "campaign" })}
          onDaily={() => play({ kind: "daily", daily: dailyWiringFor() })}
          onTerminal={() => setScreen({ kind: "terminal" })}
          onRecords={() => setScreen({ kind: "records" })}
          onSettings={() => setScreen({ kind: "settings" })}
        />
      )}
      {screen.kind === "campaign" && <CampaignMap progress={progress} onPick={playCircuit} onDiagram={(chapter) => setScreen({ kind: "diagram", chapter })} onBack={toMenu} />}
      {screen.kind === "diagram" && <CircuitDiagram progress={progress} chapter={screen.chapter} onBack={() => setScreen({ kind: "campaign" })} />}
      {screen.kind === "light-select" && <LightSelect progress={progress} onPick={playLight} onBack={toMenu} />}
      {screen.kind === "board" && (
        <BoardScreen
          key={screen.key}
          game={screen.game}
          settings={progress.settings}
          dark={dark}
          reducedMotion={reduced}
          sound={sound}
          onMenu={toMenu}
          onAgain={() => play(screen.game)}
          onNext={nextFor(screen.game, newClassic, playLight, playCircuit)}
        />
      )}
      {screen.kind === "terminal" && <Terminal1970s onMenu={toMenu} />}
      {screen.kind === "records" && <Records progress={progress} onBack={toMenu} />}
      {screen.kind === "settings" && <GameSettings progress={progress} onBack={toMenu} />}
    </main>
  );
}

function nextFor(game: BoardGame, newClassic: () => void, playLight: (i: number) => void, playCircuit: (id: string) => void): (() => void) | undefined {
  if (game.kind === "classic") return newClassic;
  if (game.kind === "circuit") {
    const boards = campaignBoards();
    const next = boards[boards.findIndex((b) => b.id === game.board.id) + 1];
    return next ? () => playCircuit(next.id) : undefined;
  }
  if (game.kind === "light") {
    const index = lightBoards().findIndex((b) => b.id === game.board.id);
    return index < lightBoards().length - 1 ? () => playLight(index + 1) : undefined;
  }
  return undefined;
}
