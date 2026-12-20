"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import { useReducedMotion } from "@/components/kit/hooks";
import { useShell } from "@/components/kit/shell-context";
import type { DocTab } from "@/components/kit/Story";
import { dailyDate } from "@/lib/kit/daily";
import type { ArenaPlan } from "@/lib/ten-turns/arena";
import { dailyArenaPlan, endlessPlan, survivalPlan } from "@/lib/ten-turns/arenaPlans";
import { recordArena, recordGame, recordLifeline, type ArenaSummary, type GameSummary, type LifelineSummary } from "@/lib/ten-turns/awards";
import { LIFELINE_CHAPTERS, LIFELINE_PITS } from "@/lib/ten-turns/lifelinePits";
import { tenTurnsManifest } from "@/lib/ten-turns/manifest";
import { CHAPTERS, PITS } from "@/lib/ten-turns/pits";
import { updateProgress, useProgress } from "@/lib/ten-turns/progress";
import type { PitPlan } from "@/lib/ten-turns/tactics";
import { ArenaScreen } from "./ArenaScreen";
import { lifelinePits, tacticsPits } from "./campaigns";
import { ChapterMap } from "./ChapterMap";
import { bookFont, shoutFont } from "./fonts";
import { GameSettings } from "./GameSettings";
import { useDarkAppearance } from "./hooks";
import { LifelineScreen } from "./LifelineScreen";
import { Menu } from "./Menu";
import { createDemo } from "./play/demo";
import { PitScreen, type PitGame } from "./PitScreen";
import { Records } from "./Records";
import { pitSound } from "./sound";
import { Terminal1970s } from "./Terminal1970s";
import { useDailyPit } from "./useDailyPit";
import { usePitCanvas } from "./usePitCanvas";
import styles from "./TenTurns.module.css";

/*
 * Ten Turns in the Pit: one canvas behind every screen, drawn by the chosen
 * style. The menu and the chapter maps let the pit play itself; a game takes
 * it over; the 1970s terminal, the records and the settings cover it.
 */

type Screen =
  | { kind: "menu" }
  | { kind: "chapters" }
  | { kind: "ropes" }
  | { kind: "pit"; game: PitGame; key: number }
  | { kind: "lifeline"; index: number; key: number }
  | { kind: "daily"; key: number }
  | { kind: "arena"; plan: ArenaPlan; daily?: { key: string; number: number }; key: number }
  | { kind: "terminal" }
  | { kind: "records" }
  | { kind: "settings" };

const SHORTCUTS = [
  { keys: "Q W E · A D · Z X C", does: "Step in eight directions (the number pad and arrows work too; two arrows for a diagonal)" },
  { keys: "Enter", does: "Drop in, or use a tool, at the highlighted cell; Lifeline: take the chosen step, when steps wait for Enter" },
  { keys: "1  2  3", does: "Tactics: toss a carrot, set a stone, dig in" },
  { keys: "I (hold)", does: "Tactics: see the rabbit's plan, when it's set to show on request" },
  { keys: "Space", does: "Skip the rabbits' moves; Lifeline: stay where you are" },
  { keys: "U", does: "Lifeline's first pit: take back a step" },
  { keys: "W A S D", does: "Arena: run (the arrows, the number pad, the mouse or a gamepad's stick work too)" },
  { keys: "Space / Shift", does: "Arena: dash (a click does too)" },
  { keys: "E", does: "Arena: toss a carrot (a right click does too)" },
];

export function TenTurns({ docs }: { docs: DocTab[] }) {
  return (
    <GameShell game={tenTurnsManifest} docs={docs} className={`${styles.app} ${bookFont.variable} ${shoutFont.variable}`} shortcuts={SHORTCUTS}>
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
  /** Game settings opened from the pause menu, over a game that holds still beneath them. */
  const [settingsOver, setSettingsOver] = useState(false);
  const openSettings = useCallback(() => setSettingsOver(true), []);
  const covered = screen.kind === "terminal" || screen.kind === "records" || screen.kind === "settings";
  const lifelineMap = useMemo(() => lifelinePits(progress), [progress]);
  const tacticsMap = useMemo(() => tacticsPits(progress), [progress]);
  const { canvasRef, api: canvas, size } = usePitCanvas(progress.settings.style, dark, shell.tab === "play" && !covered);
  const [sound] = useState(() => pitSound());

  // The pit plays itself behind the menu and the chapter map.
  const attract = screen.kind === "menu" || screen.kind === "chapters" || screen.kind === "ropes" || covered;
  const { setPainter } = canvas;
  useEffect(() => {
    if (!attract) return;
    const demo = createDemo(Date.now(), reduced);
    setPainter((time, dt) => ({ kind: "pit", frame: demo(time, dt) }));
    return () => setPainter(null);
  }, [attract, reduced, setPainter]);

  // The meadow's sound bed plays during a game, by day or by night.
  const inPit = screen.kind === "pit" || screen.kind === "daily" || screen.kind === "lifeline" || screen.kind === "arena";
  useEffect(() => {
    sound.ambience(inPit && shell.tab === "play" ? (dark ? "night" : "day") : null);
  }, [dark, inPit, shell.tab, sound]);
  useEffect(() => () => sound.stop(), [sound]);

  const toMenu = useCallback(() => {
    setSettingsOver(false);
    setScreen({ kind: "menu" });
  }, []);
  const startPit = useCallback((game: PitGame) => setScreen({ kind: "pit", game, key: Date.now() }), []);
  const record = useCallback((summary: GameSummary) => updateProgress((p) => recordGame(p, summary)), []);
  const recordRope = useCallback((summary: LifelineSummary) => updateProgress((p) => recordLifeline(p, summary)), []);
  const startRope = useCallback((index: number) => setScreen({ kind: "lifeline", index, key: Date.now() }), []);
  const recordRound = useCallback((summary: ArenaSummary) => updateProgress((p) => recordArena(p, summary)), []);
  const difficulty = progress.settings.arenaDifficulty;
  const startSurvival = useCallback(() => setScreen({ kind: "arena", plan: survivalPlan(difficulty, String(Date.now())), key: Date.now() }), [difficulty]);
  const startEndless = useCallback(() => setScreen({ kind: "arena", plan: endlessPlan(difficulty), key: Date.now() }), [difficulty]);
  const startDailyArena = useCallback(() => {
    const today = dailyDate(new Date(), tenTurnsManifest.daily?.epoch);
    setScreen({ kind: "arena", plan: dailyArenaPlan(today.number), daily: { key: today.key, number: today.number }, key: Date.now() });
  }, []);
  const play = useCallback(() => {
    const style = progress.settings.playStyle;
    if (style === "arena") startSurvival();
    else if (style === "classic") startPit({ kind: "classic" });
    else setScreen({ kind: style === "lifeline" ? "ropes" : "chapters" });
  }, [progress.settings.playStyle, startPit, startSurvival]);
  const nextPit = (plan: PitPlan) => {
    const index = PITS.findIndex((p) => p.id === plan.id);
    const next = PITS[index + 1];
    if (next) startPit({ kind: "tactics", plan: next, last: index + 1 === PITS.length - 1 });
  };

  return (
    <main className={styles.stage} data-screen={screen.kind}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      {covered && <div className={styles.veil} aria-hidden="true" />}
      {screen.kind === "menu" && (
        <Menu
          progress={progress}
          onPlay={play}
          onEndless={startEndless}
          onDaily={() => (progress.settings.playStyle === "arena" ? startDailyArena() : setScreen({ kind: "daily", key: Date.now() }))}
          onTerminal={() => setScreen({ kind: "terminal" })}
          onRecords={() => setScreen({ kind: "records" })}
          onSettings={() => setScreen({ kind: "settings" })}
        />
      )}
      {screen.kind === "chapters" && (
        <ChapterMap
          kicker="Tactics"
          title="Twenty pits"
          chapters={CHAPTERS}
          pits={tacticsMap}
          locked="Survive the pit before this one."
          doneWord="survived"
          onPick={(index) => startPit({ kind: "tactics", plan: PITS[index], last: index === PITS.length - 1 })}
          onBack={toMenu}
        />
      )}
      {screen.kind === "ropes" && (
        <ChapterMap kicker="Lifeline" title="Fifteen pits" chapters={LIFELINE_CHAPTERS} pits={lifelineMap} locked="Get out of the pit before this one." doneWord="escaped" onPick={startRope} onBack={toMenu} />
      )}
      {screen.kind === "lifeline" && (
        <LifelineScreen
          key={screen.key}
          pit={LIFELINE_PITS[screen.index]}
          last={screen.index === LIFELINE_PITS.length - 1}
          canvas={canvas}
          canvasSize={size}
          settings={progress.settings}
          onRecord={recordRope}
          onSound={sound.play}
          onMenu={toMenu}
          onAgain={() => startRope(screen.index)}
          onNext={() => startRope(screen.index + 1)}
          held={settingsOver}
          onSettings={openSettings}
        />
      )}
      {screen.kind === "pit" && (
        <PitScreen
          key={screen.key}
          game={screen.game}
          canvas={canvas}
          canvasSize={size}
          settings={progress.settings}
          onRecord={record}
          onSound={sound.play}
          onMenu={toMenu}
          onAgain={() => startPit(screen.game)}
          onNext={screen.game.kind === "tactics" ? () => nextPit((screen.game as { plan: PitPlan }).plan) : undefined}
          held={settingsOver}
          onSettings={openSettings}
        />
      )}
      {screen.kind === "arena" && (
        <ArenaScreen
          key={screen.key}
          plan={screen.plan}
          daily={screen.daily}
          canvas={canvas}
          settings={progress.settings}
          onRecord={recordRound}
          onSound={sound.play}
          onTension={sound.tension}
          onMenu={toMenu}
          onAgain={() => setScreen({ ...screen, plan: screen.plan.mode === "survival" ? survivalPlan(difficulty, String(Date.now())) : screen.plan, key: Date.now() })}
          held={settingsOver}
          onSettings={openSettings}
        />
      )}
      {screen.kind === "daily" && (
        <DailyScreen key={screen.key} canvas={canvas} canvasSize={size} onRecord={record} onSound={sound.play} onMenu={toMenu} onAgain={() => setScreen({ kind: "daily", key: Date.now() })} held={settingsOver} onSettings={openSettings} />
      )}
      {screen.kind === "terminal" && <Terminal1970s onMenu={toMenu} />}
      {screen.kind === "records" && <Records progress={progress} onBack={toMenu} />}
      {screen.kind === "settings" && <GameSettings progress={progress} onBack={toMenu} />}
      {settingsOver && inPit && <GameSettings progress={progress} onBack={() => setSettingsOver(false)} backLabel="← Back to the game" />}
    </main>
  );
}

/** The Daily: wait for today's pit to be dug, then play it. */
function DailyScreen({ canvas, canvasSize, onRecord, onSound, onMenu, onAgain, held, onSettings }: Pick<Parameters<typeof PitScreen>[0], "canvas" | "canvasSize" | "onRecord" | "onSound" | "onMenu" | "onAgain" | "held" | "onSettings">) {
  const { pit, failed } = useDailyPit();
  const progress = useProgress();
  const game = useMemo<PitGame | null>(() => (pit ? { kind: "daily", plan: pit.plan, number: pit.number, key: pit.key } : null), [pit]);
  const { setPainter } = canvas;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (game) return;
    const demo = createDemo("daily-wait", reduced);
    setPainter((time, dt) => ({ kind: "pit", frame: demo(time, dt) }));
    return () => setPainter(null);
  }, [game, reduced, setPainter]);
  if (!game)
    return (
      <p className={styles.digging} role="status">
        {failed ? "Today's pit wouldn't dig. Try again in a moment." : "Digging today's pit…"}
      </p>
    );
  return <PitScreen game={game} canvas={canvas} canvasSize={canvasSize} settings={progress.settings} onRecord={onRecord} onSound={onSound} onMenu={onMenu} onAgain={onAgain} held={held} onSettings={onSettings} />;
}
