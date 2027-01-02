"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Results } from "@/components/kit/Results";
import { timedAwards, withAwards } from "@/lib/pane-and-simple/awards";
import { paneAndSimpleManifest } from "@/lib/pane-and-simple/manifest";
import { updateProgress, updateSettings, type PaneSettings } from "@/lib/pane-and-simple/progress";
import type { Cell, Lean } from "@/lib/pane-and-simple/table";
import { BOUQUET, CHANCES, LEVELS, Timed } from "@/lib/pane-and-simple/timed";
import type { Stage } from "../stage";
import { onButton, useKeys } from "./keys";
import { LeanKey, pointKeys, Tally } from "./LeanKeys";
import { useRound } from "./useRound";
import styles from "./Play.module.css";

/* Classic and Endless: two keys, a score, and time that can be held back a little. */

const freshSeed = () => Math.random().toString(36).slice(2, 10);

const SLASH = new Set(["/", "ArrowLeft", "z", "Z"]);
const BACKSLASH = new Set(["\\", "ArrowRight", "x", "X"]);
export const leanOf = (key: string): Lean | null => (SLASH.has(key) ? "/" : BACKSLASH.has(key) ? "\\" : null);

type Hud = { score: number; lit: number; missed: number; multiplier: number };
type Pop = { id: number; points: number; touched: number; x: number; y: number };
const POP_MS = 1200;
const KEY_DOWN_MS = 110;

export function TimedGame({ mode, stage, settings, onMenu }: { mode: "classic" | "endless"; stage: Stage; settings: PaneSettings; onMenu: () => void }) {
  const [seed, setSeed] = useState(freshSeed);
  const again = useCallback(() => setSeed(freshSeed()), []);
  return <TimedRound key={seed} seed={seed} mode={mode} stage={stage} settings={settings} onAgain={again} onMenu={onMenu} />;
}

type Props = { seed: string; mode: "classic" | "endless"; stage: Stage; settings: PaneSettings; onAgain: () => void; onMenu: () => void };

function TimedRound({ seed, mode, stage, settings, onAgain, onMenu }: Props) {
  // The pace is the one chosen when the round began, whatever the settings say later.
  const [level] = useState(mode === "classic" ? settings.level : "steady");
  const round = useMemo(() => new Timed(mode, level, seed), [mode, level, seed]);
  const [hud, setHud] = useState<Hud>({ score: 0, lit: 0, missed: 0, multiplier: 1 });
  const [pops, setPops] = useState<Pop[]>([]);
  const [down, setDown] = useState<Lean | null>(null);
  const [best, setBest] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const breath = useRef<HTMLButtonElement>(null);

  const { live, ending, hearAgain } = useRound({
    stage,
    round,
    roundName: "this round",
    pauseItems: [
      { label: "Start again", onSelect: onAgain, startsOver: true },
      { label: `Guides: ${settings.guides ? "on" : "off"} (change)`, onSelect: () => void updateSettings({ guides: !settings.guides }) },
    ],
    onMenu,
    onNews: (news) => {
      if (news.what === "lit") popUp(news.flower, news.points, news.touched);
    },
    onFrame: () => {
      const now: Hud = { score: round.score, lit: round.lit, missed: round.missed, multiplier: round.multiplier };
      setHud((was) => ((Object.keys(now) as (keyof Hud)[]).every((k) => was[k] === now[k]) ? was : now));
      pointKeys(root.current, round.marble);
      breath.current?.style.setProperty("--breath", round.breath.toFixed(3));
    },
    onOver: () => {
      const unlocked = updateProgress((p) => {
        const after = { ...p, plays: p.plays + 1, wins: p.wins + (mode === "endless" || round.lit === BOUQUET ? 1 : 0) };
        const old = mode === "classic" ? p.classic[level] : p.endless;
        const better = round.score > (old?.score ?? 0);
        setBest(better);
        const record = better ? { score: round.score, lit: round.lit } : old;
        return withAwards(mode === "classic" ? { ...after, classic: { ...p.classic, [level]: record } } : { ...after, endless: record! }, timedAwards(round));
      });
      const all = mode === "classic" && round.lit === BOUQUET;
      return { title: all ? "The whole bouquet" : round.lit ? "The flowers close" : "Not a petal", tone: all || mode === "endless" ? "win" : round.lit ? "neutral" : "loss", kicker: mode === "classic" ? `Classic, ${LEVELS[level].name}` : "Endless", unlocked };
    },
  });

  function popUp(cell: Cell, points: number, touched: number) {
    const [x, y] = stage.scene.onScreen(cell);
    const pop = { id: round.steps, points, touched, x, y };
    setPops((all) => [...all, pop]);
    window.setTimeout(() => setPops((all) => all.filter((p) => p !== pop)), POP_MS);
  }

  function lean(way: Lean) {
    if (!live) return;
    round.lean(way);
    setDown(way);
    window.setTimeout(() => setDown(null), KEY_DOWN_MS);
  }

  useKeys(
    live,
    (event) => {
      const way = leanOf(event.key);
      if (way) {
        if (!event.repeat) lean(way);
      } else if (event.key === " " && !onButton(event)) round.setSlow(true);
      else return false;
      return true;
    },
    (event) => {
      if (event.key === " ") round.setSlow(false);
    },
  );

  const hold = (slow: boolean) => () => round.setSlow(slow);
  const slots = mode === "classic" ? BOUQUET : CHANCES;
  const tally = Array.from({ length: slots }, (_, i) => (mode === "classic" ? (i < hud.lit ? "lit" : i >= slots - hud.missed ? "lost" : "open") : i < slots - hud.missed ? "lit" : "lost") as "lit" | "lost" | "open");

  return (
    <div ref={root} className={styles.play}>
      <div
        className={styles.catcher}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") lean(event.button === 2 ? "\\" : "/");
          else lean(event.clientX < window.innerWidth / 2 ? "/" : "\\");
        }}
        onContextMenu={(event) => event.preventDefault()}
      />
      <div className={styles.top}>
        <Tally states={tally} label={mode === "classic" ? `${hud.lit} of ${slots} flowers lit` : `${slots - hud.missed} chances left`} />
        <p className={styles.score}>
          {hud.score.toLocaleString("en")}
          <span>Next flower pays ×{hud.multiplier}</span>
        </p>
        <span />
      </div>
      {!ending && (
        <div className={styles.keys}>
          <LeanKey lean="/" pressed={down === "/"} onPress={() => lean("/")} />
          <button ref={breath} type="button" className={styles.breath} onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerLeave={hold(false)} onPointerCancel={hold(false)}>
            Hold to slow time <kbd>Space</kbd>
          </button>
          <LeanKey lean="\" pressed={down === "\\"} onPress={() => lean("\\")} />
        </div>
      )}
      {pops.map((pop) => (
        <p key={pop.id} className={styles.pop} style={{ left: pop.x, top: pop.y }}>
          +{pop.points}
          {pop.touched > 0 && <small>{pop.touched === 1 ? "1 pane" : `${pop.touched} panes`} on the way</small>}
        </p>
      ))}
      <p className={styles.unseen} aria-live="polite">
        {hud.lit + hud.missed > 0 && `${hud.lit} lit, ${hud.missed} missed. A new flower.`}
      </p>
      {ending && (
        <Results {...ending} unlocked={{ gameId: paneAndSimpleManifest.id, ids: ending.unlocked }} playAgainLabel="Play again" onPlayAgain={onAgain} onMenu={onMenu} extras={round.song.length > 2 ? [{ label: "Hear the table again", onSelect: hearAgain }] : []}>
          <p className={styles.total}>{round.score.toLocaleString("en")}</p>
          <p>
            {round.lit} {round.lit === 1 ? "flower" : "flowers"} lit, {round.panes.size} {round.panes.size === 1 ? "pane" : "panes"} still standing{round.broken > 0 && `, ${round.broken} broken`}.{best && " Your best yet."}
          </p>
        </Results>
      )}
    </div>
  );
}
