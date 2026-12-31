"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import { useReducedMotion } from "@/components/kit/hooks";
import type { DocTab } from "@/components/kit/Story";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { paneAndSimpleManifest } from "@/lib/pane-and-simple/manifest";
import { useProgress } from "@/lib/pane-and-simple/progress";
import { federo } from "./fonts";
import { DuelGame } from "./play/DuelGame";
import { DailyGame, PuzzleGame } from "./play/PuzzleGame";
import { TimedGame } from "./play/TimedGame";
import { ClassicSetup, DuelSetup, Menu, PuzzleMap, Records, Settings } from "./Screens";
import type { Stage } from "./stage";
import styles from "./PaneAndSimple.module.css";

/*
 * Pane & Simple: one table that never leaves the screen, and what lies over
 * it. The 3D is fetched when the page opens, not with the rest of the
 * collection, and the menu is there before it arrives.
 */

type Screen =
  | { kind: "menu" | "classic-setup" | "duel-setup" | "map" | "records" | "settings" }
  | { kind: "classic" | "endless" | "duel" | "daily" }
  | { kind: "puzzle"; number: number };

const PLAYED = new Set<Screen["kind"]>(["classic", "endless", "duel", "daily", "puzzle"]);

const SHORTCUTS = [
  { keys: "/  or  ←", does: "Stand a pane that leans like a slash in front of the marble" },
  { keys: "\\  or  →", does: "Stand one that leans like a backslash" },
  { keys: "Space", does: "Hold to slow time; in a puzzle, hold to hurry the marble" },
  { keys: "Z and X", does: "The left player's / and \\ in a Duel for two" },
  { keys: "Arrows, Space, Enter", does: "Puzzles: choose a cell, stand or turn a pane, roll the marble" },
  { keys: "1 2 3", does: "Puzzles: choose the colour of glass" },
];

export function PaneAndSimple({ docs }: { docs: DocTab[] }) {
  const progress = useProgress();
  const dark = useDarkAppearance();
  const calm = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [failed, setFailed] = useState(false);
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const go = useCallback((next: Screen) => () => setScreen(next), []);
  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const toMap = useCallback(() => setScreen({ kind: "map" }), []);
  const toPuzzle = useCallback((number: number) => setScreen({ kind: "puzzle", number }), []);
  const playing = PLAYED.has(screen.kind);

  useEffect(() => {
    let made: Stage | null = null;
    let left = false;
    void import("./stage").then(({ Stage }) => {
      if (left || !canvas.current) return;
      try {
        made = new Stage(canvas.current);
        setStage(made);
      } catch {
        setFailed(true);
      }
    });
    return () => {
      left = true;
      made?.dispose();
      setStage(null);
    };
  }, []);

  // The first look comes at once; later changes of appearance are a sunset or a sunrise.
  const settled = useRef<Stage | null>(null);
  useEffect(() => {
    if (!stage) return;
    stage.scene.setNight(dark, settled.current !== stage);
    settled.current = stage;
  }, [stage, dark]);
  useEffect(() => {
    stage?.setCalm(calm);
  }, [stage, calm]);
  useEffect(() => {
    stage?.setGuides(progress.settings.guides);
  }, [stage, progress.settings.guides]);
  useEffect(() => {
    if (!playing) stage?.rest();
  }, [stage, playing]);

  return (
    <GameShell game={paneAndSimpleManifest} docs={docs} className={`${styles.app} ${federo.variable}`} shortcuts={SHORTCUTS}>
      <main className={styles.main}>
        <canvas ref={canvas} className={styles.canvas} role="img" aria-label="A stone table with standing panes of stained glass, a rolling marble, and a glass flower to light" />
        {failed && playing && (
          <p className={styles.sorry} role="alert">
            This game is drawn in 3D and your browser wouldn&rsquo;t start it. Turning on hardware acceleration usually helps.
          </p>
        )}
        {stage && (screen.kind === "classic" || screen.kind === "endless") && <TimedGame key={screen.kind} mode={screen.kind} stage={stage} settings={progress.settings} onMenu={toMenu} />}
        {stage && screen.kind === "duel" && <DuelGame stage={stage} settings={progress.settings} onMenu={toMenu} />}
        {stage && screen.kind === "puzzle" && <PuzzleGame key={screen.number} number={screen.number} stage={stage} onMenu={toMenu} onMap={toMap} onNext={toPuzzle} />}
        {stage && screen.kind === "daily" && <DailyGame stage={stage} progress={progress} onMenu={toMenu} />}
        {!playing && (
          <div className={styles.over} data-menu={screen.kind === "menu" || undefined}>
            {screen.kind === "classic-setup" ? (
              <ClassicSetup progress={progress} onStart={go({ kind: "classic" })} onBack={toMenu} />
            ) : screen.kind === "duel-setup" ? (
              <DuelSetup progress={progress} onStart={go({ kind: "duel" })} onBack={toMenu} />
            ) : screen.kind === "map" ? (
              <PuzzleMap progress={progress} onPlay={toPuzzle} onBack={toMenu} />
            ) : screen.kind === "records" ? (
              <Records progress={progress} onBack={toMenu} />
            ) : screen.kind === "settings" ? (
              <Settings progress={progress} onBack={toMenu} />
            ) : (
              <Menu
                progress={progress}
                onClassic={go({ kind: "classic-setup" })}
                onEndless={go({ kind: "endless" })}
                onPuzzles={toMap}
                onDuel={go({ kind: "duel-setup" })}
                onDaily={go({ kind: "daily" })}
                onRecords={go({ kind: "records" })}
                onSettings={go({ kind: "settings" })}
              />
            )}
          </div>
        )}
      </main>
    </GameShell>
  );
}
