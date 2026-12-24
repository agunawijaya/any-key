"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { Results, type ResultsExtra } from "@/components/kit/Results";
import { usePlayScreen, useShell, type PauseItem } from "@/components/kit/shell-context";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { paintRatio } from "@/components/over-short/scene/detail";
import { arenaById } from "@/lib/five-tanks/arenas";
import { COMMANDERS, createCommander, type Commander } from "@/lib/five-tanks/commander";
import { fiveTanksManifest } from "@/lib/five-tanks/manifest";
import { hotSeat, isCpu, SIDE_NAMES, type Match } from "@/lib/five-tanks/modes";
import type { TanksSettings } from "@/lib/five-tanks/progress";
import { IDLE, startWorld, stepWorld, TANKS_PER_SIDE, TICK, type Side, type World } from "@/lib/five-tanks/world";
import { Painter } from "../scene/painter";
import { tankSound } from "../sound";
import { BATTLE_KEYS, Input, type Layout } from "./controls";
import { TouchPad } from "./TouchPad";
import styles from "./Battle.module.css";

/*
 * One battle on the model, whichever mode it belongs to. The world runs in
 * fixed ticks from the keys, pads and touches of the people playing and the
 * thinking of any computer commander; the painter draws it every frame; the
 * HUD shows each side's tanks. A moment to roll out first, a moment to
 * watch the last tank burn at the end, then the mode's results.
 */

export type Ending = {
  title: React.ReactNode;
  tone: "win" | "loss" | "neutral";
  kicker: string;
  body?: React.ReactNode;
  playAgainLabel: string;
  onPlayAgain: () => void;
  unlocked: string[];
  extras?: ResultsExtra[];
};

type Props = {
  match: Match;
  settings: TanksSettings;
  /** One line at the bottom right: the stage's brief, or the day's goal. */
  goal?: string;
  /** Called once, when the battle is over and the last explosion has been watched. */
  onOver: (world: World) => Ending;
  onMenu: () => void;
  pauseItems?: PauseItem[];
};

type Phase = "rolling-out" | "battle" | "ending" | "over";

const ROLL_OUT_SECONDS = 1.5;
/** The table left clear above and below the board for the panels, so they never cover a corner a tank starts in; less on short screens. */
const hudInset = (height: number) => (height < 760 ? { top: 66, bottom: 32 } : { top: 86, bottom: 40 });
const WATCH_THE_END_SECONDS = 1.8;

export function BattleScreen({ match, settings, goal, onOver, onMenu, pauseItems = [] }: Props) {
  const shell = useShell();
  const reduced = useReducedMotion();
  const dark = useDarkAppearance();
  const arena = useMemo(() => arenaById(match.arena), [match.arena]);
  const humans = useMemo<Side[]>(() => ([0, 1] as const).filter((side) => !isCpu(match.seats[side])), [match.seats]);
  const world = useRef<World>(startWorld(arena, match.rules));
  const commanders = useRef<[Commander | null, Commander | null]>([null, null]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef<Painter | null>(null);
  const input = useMemo(() => new Input(), []);
  const sound = useMemo(() => tankSound(), []);
  const [phase, setPhase] = useState<Phase>("rolling-out");
  const [left, setLeft] = useState<[number, number]>([TANKS_PER_SIDE, TANKS_PER_SIDE]);
  const [paused, setPaused] = useState(false);
  const [ending, setEnding] = useState<Ending | null>(null);
  const layout: Layout = settings.layout;
  const options = useRef({ reduced, miniature: settings.miniature, shake: settings.shake });
  useEffect(() => {
    options.current = { reduced, miniature: settings.miniature, shake: settings.shake };
  }, [reduced, settings.miniature, settings.shake]);

  /* ---------- A fresh battle ---------- */

  useEffect(() => {
    world.current = startWorld(arena, match.rules);
    commanders.current = match.seats.map((seat, side) => (isCpu(seat) ? createCommander(seat.commander, seat.skill, side as Side, match.seed) : null)) as [Commander | null, Commander | null];
    painter.current?.reset(arena);
  }, [arena, match]);

  /* ---------- The canvas ---------- */

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const p = new Painter(match.seed, arena);
    painter.current = p;
    const measure = () => {
      const box = element.getBoundingClientRect();
      const ratio = paintRatio();
      element.width = Math.max(1, Math.round(box.width * ratio));
      element.height = Math.max(1, Math.round(box.height * ratio));
      const inset = hudInset(box.height);
      p.resize(box.width, box.height, ratio, inset);
      element.parentElement?.style.setProperty("--ft-hud-top", `${inset.top}px`);
      element.parentElement?.style.setProperty("--ft-hud-bottom", `${inset.bottom}px`);
    };
    measure();
    const sizing = new ResizeObserver(measure);
    sizing.observe(element);
    return () => {
      sizing.disconnect();
      painter.current = null;
    };
  }, [arena, match.seed]);

  useEffect(() => {
    painter.current?.setTheme(dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    sound.wake();
    return () => sound.stop();
  }, [sound]);

  /* ---------- Keys ---------- */

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (!BATTLE_KEYS.has(event.code)) return;
      if (event.target instanceof HTMLButtonElement && (event.code === "Enter" || event.code === "Space")) return;
      input.keyDown(event.code);
      event.preventDefault();
    };
    const up = (event: KeyboardEvent) => input.keyUp(event.code);
    const lost = () => input.release();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", lost);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", lost);
    };
  }, [input]);

  /* ---------- The clock ---------- */

  const running = !paused && shell.tab === "play";
  // The loop moves the battle from phase to phase; it keeps its own note so a change is never acted on twice.
  const phaseRef = useRef<Phase>("rolling-out");
  const moveTo = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const finish = useRef(onOver);
  useEffect(() => {
    finish.current = onOver;
  }, [onOver]);

  const endBattle = useCallback(() => {
    moveTo("over");
    setEnding(finish.current(world.current));
  }, [moveTo]);

  useEffect(() => {
    if (!running) input.release();
    const element = canvas.current;
    if (!element) return;
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    let phaseTime = 0;
    let engineStarted = false;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const p = painter.current;
      const w = world.current;
      if (running) {
        phaseTime += dt;
        const current = phaseRef.current;
        if (current === "rolling-out" && phaseTime >= ROLL_OUT_SECONDS) {
          moveTo("battle");
          phaseTime = 0;
        }
        if (current === "battle" || current === "ending") {
          if (!engineStarted) {
            sound.startEngines();
            engineStarted = true;
          }
          carry += dt;
          while (carry >= TICK) {
            carry -= TICK;
            const controls = input.read(humans, layout);
            const both: [typeof IDLE, typeof IDLE] = [0, 1].map((side) => commanders.current[side]?.think(w) ?? controls[side]) as [typeof IDLE, typeof IDLE];
            stepWorld(w, current === "battle" ? both : [IDLE, IDLE]);
            if (w.events.length) {
              p?.onEvents(w.events, options.current);
              for (const event of w.events) sound.onEvent(event);
            }
          }
          for (const side of [0, 1] as const) sound.engine(side, w.tanks[side] ? (w.tanks[side]!.moving ? 1 : 0) : -1);
          setLeft((was) => (was[0] === w.left[0] && was[1] === w.left[1] ? was : [w.left[0], w.left[1]]));
          if (current === "battle" && w.winner !== undefined) {
            moveTo("ending");
            phaseTime = 0;
          }
          if (current === "ending" && phaseTime >= WATCH_THE_END_SECONDS) {
            sound.engine(0, -1);
            sound.engine(1, -1);
            endBattle();
          }
        }
      }
      const ctx = element.getContext("2d");
      if (p && ctx) p.frame(ctx, w, running ? dt : 0, { humans, ...options.current });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, humans, layout, input, sound, endBattle, moveTo]);

  usePlayScreen({
    screen: phase === "over" ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: pauseItems,
    losesProgress: phase === "battle",
    roundName: "this battle",
    onMenu,
  });

  const twoPlayers = hotSeat(match);
  const nameOf = (side: Side) => {
    const seat = match.seats[side];
    return isCpu(seat) ? COMMANDERS[seat.commander].name : twoPlayers ? `Player ${side + 1}` : "You";
  };
  const keysOf = (side: Side) => (isCpu(match.seats[side]) ? null : side === 1 ? "Arrows · Enter fires" : layout === "modern" ? (twoPlayers ? "W A S D · Space fires" : "W A S D or arrows · Space fires") : twoPlayers ? "W A X D · S fires" : "W A X D or arrows · S fires");

  return (
    <div className={styles.screen}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        role="img"
        aria-label={`${arena.name}: the ${SIDE_NAMES[0]} tanks against the ${SIDE_NAMES[1]} tanks. ${SIDE_NAMES[0]} has ${left[0]} left, ${SIDE_NAMES[1]} has ${left[1]}.`}
      />
      <div className={styles.hud}>
        <SidePanel side={0} name={nameOf(0)} keys={keysOf(0)} left={left[0]} />
        <p className={styles.label}>{match.label}</p>
        <SidePanel side={1} name={nameOf(1)} keys={keysOf(1)} left={left[1]} />
        {phase === "rolling-out" && (
          <p className={styles.callout} aria-live="polite">
            Roll out
          </p>
        )}
        {goal && phase !== "over" && <p className={styles.goal}>{goal}</p>}
      </div>
      {humans.length === 1 && phase === "battle" && !paused && <TouchPad input={input} />}
      {phase === "over" && ending && (
        <Results
          title={ending.title}
          tone={ending.tone}
          kicker={ending.kicker}
          playAgainLabel={ending.playAgainLabel}
          onPlayAgain={ending.onPlayAgain}
          onMenu={onMenu}
          unlocked={{ gameId: fiveTanksManifest.id, ids: ending.unlocked }}
          extras={ending.extras}
        >
          {ending.body}
        </Results>
      )}
    </div>
  );
}

function SidePanel({ side, name, keys, left }: { side: Side; name: string; keys: string | null; left: number }) {
  return (
    <section className={styles.side} data-side={side} aria-label={`${SIDE_NAMES[side]}: ${left} of ${TANKS_PER_SIDE} tanks left`}>
      <p className={styles.who}>
        <span className={styles.swatch} aria-hidden="true" />
        <strong>{SIDE_NAMES[side]}</strong>
        <span>{name}</span>
      </p>
      <p className={styles.pips} aria-hidden="true">
        {Array.from({ length: TANKS_PER_SIDE }, (_, i) => (
          <TankPip key={i} lost={i >= left} flip={side === 1} />
        ))}
      </p>
      {keys && <p className={styles.keys}>{keys}</p>}
    </section>
  );
}

/** One of a side's five tanks, seen from above; hollow once it is lost. */
function TankPip({ lost, flip }: { lost: boolean; flip: boolean }) {
  return (
    <svg className={styles.pip} data-lost={lost} viewBox="0 0 26 18" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <rect x="1" y="1" width="18" height="4" rx="1.5" />
      <rect x="1" y="13" width="18" height="4" rx="1.5" />
      <rect x="2.5" y="4.5" width="15" height="9" rx="2" />
      <circle cx="9.5" cy="9" r="3.6" />
      <rect x="12" y="8" width="13" height="2" rx="1" />
    </svg>
  );
}
