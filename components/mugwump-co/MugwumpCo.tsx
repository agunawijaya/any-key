"use client";

import { useCallback, useEffect, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import { useReducedMotion } from "@/components/kit/hooks";
import { useShell } from "@/components/kit/shell-context";
import type { DocTab } from "@/components/kit/Story";
import { mugwumpCoManifest } from "@/lib/mugwump-co/manifest";
import { useProgress } from "@/lib/mugwump-co/progress";
import { CreaturePick } from "./CreaturePick";
import { createDemo } from "./demo";
import { capsFont, handFont, plateFont } from "./fonts";
import { GameSettings } from "./GameSettings";
import { HuntScreen, type HuntSetup } from "./HuntScreen";
import { Journal } from "./Journal";
import { Menu } from "./Menu";
import { Records } from "./Records";
import { huntSound } from "./sound";
import { useWorldCanvas } from "./useWorldCanvas";
import { worldById } from "./worlds";
import styles from "./MugwumpCo.module.css";

/*
 * Mugwump & Co.: one canvas behind every screen, drawn by the chosen world.
 * The game menu and the creature pick let a hunt play itself on it; a hunt
 * takes it over; the journal, the records and the settings sit on top.
 */

type Screen = { kind: "menu" } | { kind: "pick" } | { kind: "hunt"; setup: HuntSetup; key: number } | { kind: "records" } | { kind: "settings" };

const SHORTCUTS = [
  { keys: "Click", does: "Use the tool on a square (a second click skips the animation)" },
  { keys: "Arrows · Enter", does: "Move the pencilled square and use the tool there" },
  { keys: "3  7  Enter", does: "Type a square's two numbers, then Enter (on bigger grids, a comma or space between them)" },
  { keys: "Space", does: "Skip the animation, or close the journal page" },
  { keys: "J", does: "Open the Field Journal" },
  { keys: "F (hold)", does: "Call the fireflies, when the assist is set to on request" },
];

export function MugwumpCo({ docs }: { docs: DocTab[] }) {
  return (
    <GameShell game={mugwumpCoManifest} docs={docs} className={`${styles.app} ${handFont.variable} ${plateFont.variable} ${capsFont.variable}`} shortcuts={SHORTCUTS}>
      <Game />
    </GameShell>
  );
}

function Game() {
  const shell = useShell();
  const reduced = useReducedMotion();
  const progress = useProgress();
  const { settings } = progress;
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const [journal, setJournal] = useState(false);
  const [sound] = useState(() => huntSound());
  const { canvasRef, setPainter, cellAt, view, dark } = useWorldCanvas(settings.world, shell.tab === "play");

  // The marsh plays itself behind every screen but a hunt.
  const attract = screen.kind !== "hunt";
  useEffect(() => {
    if (!attract) return;
    const demo = createDemo(Date.now(), reduced);
    setPainter(demo);
    return () => setPainter(null);
  }, [attract, reduced, setPainter]);

  // The world's sound bed plays during a hunt.
  const inHunt = screen.kind === "hunt" && shell.tab === "play";
  useEffect(() => {
    sound.ambience(inHunt ? worldById(settings.world).ambience : null, dark);
  }, [inHunt, dark, settings.world, sound]);
  useEffect(() => () => sound.stop(), [sound]);

  const toMenu = useCallback(() => {
    setJournal(false);
    setScreen({ kind: "menu" });
  }, []);
  const startHunt = useCallback((setup: HuntSetup) => {
    setJournal(false);
    setScreen({ kind: "hunt", setup, key: Date.now() });
  }, []);
  const openJournal = useCallback(() => {
    sound.play("page");
    setJournal(true);
  }, [sound]);

  // J opens the journal from the menus too (the hunt handles its own J).
  useEffect(() => {
    if (journal || screen.kind === "hunt" || shell.tab !== "play") return;
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "j" || event.key === "J") {
        event.preventDefault();
        openJournal();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [journal, screen.kind, shell.tab, openJournal]);

  const covered = journal || screen.kind === "records" || screen.kind === "settings";

  return (
    <main className={styles.stage} data-screen={screen.kind}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      {attract && <div className={styles.veil} aria-hidden="true" />}
      {screen.kind === "menu" && !journal && <Menu progress={progress} onHunt={() => setScreen({ kind: "pick" })} onJournal={openJournal} onRecords={() => setScreen({ kind: "records" })} onSettings={() => setScreen({ kind: "settings" })} />}
      {screen.kind === "pick" && !journal && <CreaturePick progress={progress} onPick={startHunt} onBack={toMenu} />}
      {screen.kind === "hunt" && (
        <HuntScreen
          key={screen.key}
          setup={screen.setup}
          settings={settings}
          reduced={reduced}
          setPainter={setPainter}
          cellAt={cellAt}
          view={view}
          sound={sound}
          covered={covered}
          onJournal={openJournal}
          onMenu={toMenu}
          onAgain={() => startHunt(screen.setup)}
        />
      )}
      {screen.kind === "records" && <Records progress={progress} onBack={toMenu} />}
      {screen.kind === "settings" && <GameSettings progress={progress} onBack={toMenu} />}
      {journal && <Journal progress={progress} onClose={() => setJournal(false)} />}
    </main>
  );
}
