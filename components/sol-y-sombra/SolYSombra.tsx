"use client";

import { useCallback, useEffect, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import { useReducedMotion } from "@/components/kit/hooks";
import { useShell } from "@/components/kit/shell-context";
import type { DocTab } from "@/components/kit/Story";
import type { PlayContext } from "@/lib/sol-y-sombra/awards";
import type { BullBill } from "@/lib/sol-y-sombra/bulls";
import { crewWork } from "@/lib/sol-y-sombra/career";
import { dailyFor } from "@/lib/sol-y-sombra/daily";
import { solYSombraManifest } from "@/lib/sol-y-sombra/manifest";
import { useProgress, type Progress } from "@/lib/sol-y-sombra/progress";
import type { Work } from "@/lib/sol-y-sombra/rules";
import type { SeasonEvent } from "@/lib/sol-y-sombra/season";
import type { TraditionId } from "@/lib/sol-y-sombra/traditions";
import { CareerScreen } from "./career/CareerScreen";
import { PosterWall } from "./career/PosterWall";
import { bannerFont, headlineFont, printFont } from "./fonts";
import { GameSettings } from "./GameSettings";
import { Menu } from "./Menu";
import { CorridaScreen } from "./play/CorridaScreen";
import { TraditionScreen } from "./play/TraditionScreen";
import { Records } from "./Records";
import { ATTRACT } from "./scene/attract";
import { useCorridaStage, type StageHandle } from "./scene/useCorridaStage";
import { Terminal1970s } from "./Terminal1970s";
import styles from "./SolYSombra.module.css";

/*
 * Sol y Sombra: one ring on one canvas behind every screen, drawn as a
 * poster or in 3D. On the game menu the ring plays a loop of passes by
 * itself; an afternoon of any tradition (free, a Career event or the Daily)
 * takes over the same stage. The season board, the poster wall, the 1970s
 * terminal, the records and the settings cover it.
 */

/** An afternoon of any tradition: a free one, a Career event, or the Daily. */
export type Afternoon = { tradition: TraditionId; seed: string; key: number; context: PlayContext };

export type Screen =
  | { kind: "menu" }
  | { kind: "afternoon"; afternoon: Afternoon }
  | { kind: "career" }
  | { kind: "posters" }
  | { kind: "terminal" }
  | { kind: "records" }
  | { kind: "settings" };

const SHORTCUTS = [
  { keys: "1–4", does: "Choose a pass, a raset or a move (or a finish, or what to do when you're down)" },
  { keys: "K", does: "Corrida: go to the moment of truth" },
  { keys: "Space", does: "Skip ahead to the next choice (Classic)" },
  { keys: "Space held", does: "Arena corrida: hold the cape out; let go to sweep" },
  { keys: "Space", does: "Arena: sweep the hook, go over the boards, make your move; fix the aim and go in at the finish" },
  { keys: "Esc", does: "Pause; on the season and the poster wall, step back" },
];

export function SolYSombra({ docs }: { docs: DocTab[] }) {
  return (
    <GameShell
      game={solYSombraManifest}
      docs={docs}
      className={`${styles.app} ${headlineFont.variable} ${bannerFont.variable} ${printFont.variable}`}
      shortcuts={SHORTCUTS}
    >
      <Game />
    </GameShell>
  );
}

/** A fresh afternoon each time; `?seed=` in the address replays a given one (for the tests and the screenshots). */
const newSeed = () =>
  new URLSearchParams(window.location.search).get("seed") ?? `corrida/${Date.now().toString(36)}/${Math.floor(Math.random() * 1e6).toString(36)}`;

/**
 * An afternoon of whichever tradition, with what its context brings: a
 * Career event's bull and your crew, the Daily's bull and fair crews, or a
 * bull and crews drawn for a free afternoon.
 */
function AfternoonScreen({
  afternoon,
  progress,
  handle,
  density,
  onMenu,
  onAgain,
}: {
  afternoon: Afternoon;
  progress: Progress;
  handle: StageHandle;
  density: number;
  onMenu: () => void;
  onAgain: () => void;
}) {
  const { tradition, seed, context } = afternoon;
  const [setup] = useState(() => setupFor(context, progress));
  const againLabel = context.mode === "career" ? "Back to the season" : context.mode === "daily" ? "Play the day again" : tradition === "course-camarguaise" ? "Another course" : tradition === "recortes" ? "Another turn" : "Another afternoon";
  if (tradition === "corrida") {
    return (
      <CorridaScreen
        seed={seed}
        handle={handle}
        density={density}
        onMenu={onMenu}
        onAgain={onAgain}
        context={context}
        setup={setup.bull ? { quality: setup.bull.quality, tells: setup.bull.tells, picadores: setup.crew?.picadores, banderilleros: setup.crew?.banderilleros } : undefined}
        bullName={setup.bull?.name}
        againLabel={againLabel}
      />
    );
  }
  return (
    <TraditionScreen
      tradition={tradition}
      seed={seed}
      handle={handle}
      density={density}
      context={context}
      setup={{ bull: setup.bull, tourneur: setup.crew?.tourneur, moves: setup.moves }}
      onMenu={onMenu}
      onAgain={onAgain}
      againLabel={againLabel}
    />
  );
}

/** The bull, the crews and the length of the turn an afternoon's context sets; a free afternoon draws its own. */
function setupFor(context: PlayContext, progress: Progress): { bull?: BullBill; crew?: { picadores: Work; banderilleros: Work; tourneur: Work }; moves?: number } {
  if (context.mode === "career") return { bull: context.event.bull, crew: crewWork(progress.career), moves: context.event.moves };
  if (context.mode === "daily") return { bull: context.daily.bull, crew: context.daily.crew };
  return {};
}

function Game() {
  const shell = useShell();
  const progress = useProgress();
  const reduced = useReducedMotion();
  const density = progress.settings.crowd === "half" ? 0.5 : 1;
  const { canvasRef, handle, canvasKey } = useCorridaStage(ATTRACT, density, progress.settings.style, progress.settings.quality);
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const covered = screen.kind === "terminal" || screen.kind === "records" || screen.kind === "settings" || screen.kind === "career" || screen.kind === "posters";

  // The ring rests behind the Story and the covering screens.
  useEffect(() => {
    handle.freeze(shell.tab !== "play" || covered);
  }, [covered, handle, shell.tab]);

  // Back on the menu, the ring goes back to its loop.
  useEffect(() => {
    if (screen.kind !== "menu") return;
    handle.stage?.toMenu(ATTRACT, density);
    handle.stage?.configure({ slowMotion: !reduced, stillCrowd: reduced, steadyCamera: reduced });
  }, [density, handle, reduced, screen.kind]);

  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const toCareer = useCallback(() => setScreen({ kind: "career" }), []);
  const play = useCallback((tradition: TraditionId, context: PlayContext, seed = newSeed()) => setScreen({ kind: "afternoon", afternoon: { tradition, seed, key: Date.now(), context } }), []);
  const start = useCallback(() => play(progress.settings.tradition, { mode: "free" }), [play, progress.settings.tradition]);
  const playDaily = useCallback(() => {
    const daily = dailyFor();
    play(daily.tradition, { mode: "daily", daily }, daily.seed);
  }, [play]);
  const playEvent = useCallback((event: SeasonEvent, tradition: TraditionId) => play(tradition, { mode: "career", event }, `career/${event.id}/${Date.now().toString(36)}`), [play]);

  return (
    <main className={styles.stage} data-screen={screen.kind}>
      <canvas key={canvasKey} ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      {covered && <div className={styles.veil} aria-hidden="true" />}
      {screen.kind === "menu" && (
        <Menu
          progress={progress}
          onPlay={start}
          onCareer={toCareer}
          onDaily={playDaily}
          onTerminal={() => setScreen({ kind: "terminal" })}
          onRecords={() => setScreen({ kind: "records" })}
          onSettings={() => setScreen({ kind: "settings" })}
        />
      )}
      {screen.kind === "afternoon" && (
        <AfternoonScreen
          key={screen.afternoon.key}
          afternoon={screen.afternoon}
          progress={progress}
          handle={handle}
          density={density}
          onMenu={toMenu}
          onAgain={() => {
            const { tradition, context, seed } = screen.afternoon;
            if (context.mode === "career") toCareer();
            else if (context.mode === "daily") play(tradition, context, seed);
            else start();
          }}
        />
      )}
      {screen.kind === "career" && <CareerScreen progress={progress} onEnter={playEvent} onPosters={() => setScreen({ kind: "posters" })} onBack={toMenu} />}
      {screen.kind === "posters" && <PosterWall progress={progress} onBack={toCareer} />}
      {screen.kind === "terminal" && <Terminal1970s onMenu={toMenu} />}
      {screen.kind === "records" && <Records progress={progress} onBack={toMenu} />}
      {screen.kind === "settings" && <GameSettings progress={progress} onBack={toMenu} />}
    </main>
  );
}
