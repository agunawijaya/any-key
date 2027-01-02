"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { Results, type ResultsExtra } from "@/components/kit/Results";
import { usePlayScreen } from "@/components/kit/shell-context";
import { createRng } from "@/lib/kit/rng";
import { shareText } from "@/lib/kit/share";
import { type ArenaPlan, type ArenaState, DASH, NEAR_RADIUS, ROUNDS, startArena } from "@/lib/ten-turns/arena";
import { dailyArenaSeed } from "@/lib/ten-turns/arenaPlans";
import type { ArenaSummary } from "@/lib/ten-turns/awards";
import type { Settings } from "@/lib/ten-turns/progress";
import { dailyArenaShare, type RoundMark } from "@/lib/ten-turns/share";
import type { Temperament } from "@/lib/ten-turns/tactics";
import { CarrotIcon } from "./icons";
import { createArenaControls } from "./play/arenaInput";
import { createArenaClock } from "./play/arenaLoop";
import { ArenaPresenter } from "./play/arenaScene";
import type { SoundName } from "./play/choreography";
import { settingsItem } from "./hooks";
import type { PitCanvasApi } from "./usePitCanvas";
import styles from "./PitScreen.module.css";
import own from "./ArenaScreen.module.css";

/*
 * An Arena game: the pit in real time. The canvas's painter runs the rules'
 * clock every frame; the page round the pit shows the round, the odds of the
 * rabbit going again, the dash and any carrots. Nothing moves until the
 * player does, so the game never starts behind their back.
 */

type Props = {
  plan: ArenaPlan;
  /** A Daily Arena: its day, for the record and the share text. */
  daily?: { key: string; number: number };
  canvas: PitCanvasApi;
  settings: Settings;
  onRecord: (summary: ArenaSummary) => string[];
  onSound: (name: SoundName) => void;
  /** The heartbeat for the round being played; null quiets it. */
  onTension: (round: number | null) => void;
  onMenu: () => void;
  /** Game settings are open over the pit: the game holds still and ignores keys and clicks until they close. */
  held?: boolean;
  /** Opens the game settings over the pit, from the pause menu. */
  onSettings?: () => void;
  onAgain: () => void;
};

/** How the rabbit hunts this round, in a line. */
export const RABBIT_WAYS: Record<Temperament, { name: string; line: string }> = {
  plain: { name: "Plain", line: "aims a little ahead of you; goes again 1 in 2, then 1 in 3" },
  jumper: { name: "Jumper", line: "quicker to crouch, and goes again more often" },
  stalker: { name: "Stalker", line: "leaps from right across the pit, but never twice" },
  clever: { name: "Clever", line: "aims where you will be, not where you are" },
};

type Hud = {
  round: number;
  temperament: Temperament;
  /** The odds card after a landing: one pip in `pips`, and once decided whether it goes again. */
  odds: { pips: number; again: boolean | null } | null;
  dash: number;
  carrots: number;
  hidden: boolean;
};

type Ending = { summary: ArenaSummary; unlocked: string[]; time: number; nearMisses: number; share?: string };

const SPEED: Record<Settings["arenaSpeed"], number> = { full: 1, slow: 0.75 };

/** Seconds the pit keeps playing after the end, for the crunch or the cheer, before the results. */
const AFTER = { caught: 1.7, survived: 1.4 };

function hudOf(state: ArenaState): Hud {
  const r = state.rabbit;
  const decided = r.phase === "odds" && r.clock > 0.22;
  return {
    round: state.round,
    temperament: r.temperament,
    odds: r.phase === "odds" ? { pips: r.pips, again: decided ? r.chained : null } : null,
    dash: Math.round((1 - state.player.cooldown / DASH.cooldown) * 20) / 20,
    carrots: state.player.carrots,
    hidden: state.player.hidden !== null,
  };
}

export function ArenaScreen({ plan, daily, canvas, settings, onRecord, onSound, onTension, onMenu, onAgain, held, onSettings }: Props) {
  const reduced = useReducedMotion();
  const [state] = useState(() => {
    const rng = createRng(daily ? dailyArenaSeed(daily.number) : `ten-turns/arena/${Date.now().toString(36)}/${Math.random().toString(36).slice(2)}`);
    return { game: startArena(plan, rng.float), rand: rng.float };
  });
  const game = state.game;
  const [controls] = useState(() => createArenaControls());
  const [hud, setHud] = useState<Hud>(() => hudOf(game));
  const [started, setStarted] = useState(false);
  const [pausedHere, setPaused] = useState(false);
  const paused = pausedHere || !!held;
  const [ending, setEnding] = useState<Ending | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [shared, setShared] = useState<string | null>(null);

  const live = useRef({ started, paused, reduced, speed: SPEED[settings.arenaSpeed] });
  useLayoutEffect(() => {
    live.current = { started, paused, reduced, speed: SPEED[settings.arenaSpeed] };
  });

  // What the share squares and the keycaps need, gathered as the game goes.
  const tally = useRef({ marks: [] as RoundMark[], close: false, closestMiss: Infinity });

  /* ---------- The clock, run by the painter ---------- */

  const finish = useCallback(() => {
    const t = tally.current;
    const survived = game.outcome === "survived";
    const marks = survived ? t.marks : [...t.marks, "caught" as const];
    const share = daily ? dailyArenaShare(daily.number, survived, game.round, game.stats.nearMisses, settings.arenaSpeed === "slow", marks) : undefined;
    const summary: ArenaSummary = {
      mode: plan.mode,
      survived,
      round: game.round,
      dashes: game.stats.dashes,
      underLegs: game.stats.underLegs,
      closeShaves: game.stats.closeShaves,
      closestMiss: t.closestMiss,
      daily: daily && share ? { ...daily, share } : undefined,
    };
    setEnding({ summary, unlocked: onRecord(summary), time: game.time, nearMisses: game.stats.nearMisses, share });
  }, [daily, game, onRecord, plan.mode, settings.arenaSpeed]);

  useEffect(() => {
    const presenter = new ArenaPresenter(live.current.reduced, onSound);
    const clock = createArenaClock(game, state.rand);
    let shown = "";
    let after = 0;
    let done = false;
    const floorUnder = (x: number, y: number) => canvas.style()?.floorAt(x, y) ?? null;

    canvas.setPainter((time, dt) => {
      const l = live.current;
      const input = controls.read(game.player.at, floorUnder);
      if (!l.started && (Math.hypot(input.move.x, input.move.y) > 0.2 || input.dash)) setStarted(true);
      if (l.started && !l.paused) {
        clock.run(input, dt * presenter.timeScale * l.speed, (events) => {
          presenter.hear(events, game);
          for (const e of events) {
            // A landing that is about to catch doesn't count as a miss, however it ends.
            if (e.kind === "land" && game.pendingCatch <= 0) tally.current.closestMiss = Math.min(tally.current.closestMiss, e.miss);
            if (e.kind === "near") tally.current.close = true;
            if (e.kind === "round") {
              tally.current.marks.push(tally.current.close ? "close" : "clear");
              tally.current.close = false;
              setAnnouncement(`Round ${e.round}. ${wayLine(game.rabbit.temperament)}`);
            }
            if (e.kind === "crouch") setAnnouncement("It's crouching!");
            if (e.kind === "survived") tally.current.marks.push(tally.current.close ? "close" : "clear");
          }
        });
        presenter.advance(dt * l.speed, game);
        if (game.outcome && !done) {
          after += dt;
          if (after >= AFTER[game.outcome]) {
            done = true;
            finish();
          }
        }
      } else if (!l.paused) presenter.advance(dt, game);
      const next = hudOf(game);
      const key = JSON.stringify(next);
      if (key !== shown) {
        shown = key;
        setHud(next);
      }
      return { kind: "pit", frame: presenter.frame(game, time) };
    });
    return () => canvas.setPainter(null);
  }, [canvas, controls, finish, game, onSound, state.rand]);

  // The heartbeat follows the round while the game runs.
  const over = ending !== null || game.outcome !== null;
  useEffect(() => {
    onTension(started && !paused && !over ? hud.round : null);
  }, [hud.round, onTension, over, paused, started]);
  useEffect(() => () => onTension(null), [onTension]);

  /* ---------- Keys and pointer ---------- */

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (live.current.paused || ending) return;
      if (!controls.onKeyDown(event)) return;
      event.preventDefault();
      // A tap shorter than a frame still starts the game, even if the kid barely moves.
      if (!live.current.started) setStarted(true);
    };
    const up = (event: KeyboardEvent) => controls.onKeyUp(event);
    // Leaving the window pauses the game: the rabbit shouldn't get a free pounce.
    const away = () => {
      controls.release();
      if (live.current.started && !game.outcome) setPaused(true);
    };
    const hidden = () => document.hidden && away();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", away);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", away);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [controls, ending, game]);

  const surface = useRef<HTMLDivElement>(null);
  const local = (event: React.PointerEvent) => {
    const box = surface.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const p = local(event);
    controls.onPointerMove(p.x, p.y);
  };
  const onPointerDown = (event: React.PointerEvent) => {
    if (paused || ending) return;
    const p = local(event);
    // A finger steers; the dash and the carrot have their own buttons on a touch screen.
    if (event.pointerType === "touch") controls.onPointerMove(p.x, p.y);
    else controls.onPointerDown(p.x, p.y, event.button);
    if (!started) setStarted(true);
  };

  /* ---------- The shell ---------- */

  usePlayScreen({
    screen: ending ? "results" : "play",
    paused: pausedHere,
    onPause: () => {
      controls.release();
      setPaused(true);
    },
    onResume: () => setPaused(false),
    items: [{ label: "Start again", onSelect: onAgain, startsOver: true }, ...settingsItem(onSettings, () => setPaused(false))],
    losesProgress: started && !ending,
    roundName: "this game",
    onMenu,
  });

  /* ---------- The page round the pit ---------- */

  const endless = plan.mode === "endless";
  const way = RABBIT_WAYS[hud.temperament];
  const kicker = plan.mode === "daily" ? `Daily Arena #${daily?.number ?? ""}` : endless ? "Endless Arena" : `Arena · ${plan.layout.name}`;

  return (
    <div className={styles.screen} inert={held}>
      <div
        ref={surface}
        className={`${styles.surface} ${own.surface}`}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onContextMenu={(e) => e.preventDefault()}
        role="application"
        aria-label="The Arena. Run with W A S D or the arrows, or follow the pointer; Space dashes."
      />

      <div className={styles.page}>
        <span className={styles.pageLabel}>{kicker}</span>
        <span className={styles.turnNumber}>{hud.round}</span>
        <span className={styles.turnOf}>{endless ? "rounds and counting" : `of ${ROUNDS}`}</span>
        {!endless && (
          <span className={own.rounds} aria-hidden="true">
            {Array.from({ length: ROUNDS }, (_, i) => (
              <span key={i} className={own.round} data-state={i + 1 < hud.round ? "done" : i + 1 === hud.round ? "now" : "ahead"} />
            ))}
          </span>
        )}
        <span className={styles.pageHint}>
          <strong>{way.name}:</strong> {way.line}
        </span>
      </div>

      {hud.odds && !over && (
        <div className={styles.odds} aria-hidden="true">
          <span className={styles.oddsLabel}>Will it go again?</span>
          <span className={styles.pipRow}>
            <span className={styles.pipGroup} data-state={hud.odds.again === null ? "waiting" : hud.odds.again ? "again" : "stop"}>
              1 in {hud.odds.pips}
            </span>
            {hud.odds.again !== null && <span className={own.verdict}>{hud.odds.again ? "Again!" : "It sits back"}</span>}
          </span>
        </div>
      )}

      {!ending && (
        <div className={`${styles.tray} ${own.tray}`} aria-label="Dash and carrots">
          <button type="button" className={`${styles.tool} ${own.dash}`} onClick={() => controls.ask("dash")} data-ready={hud.dash >= 1} aria-label={hud.dash >= 1 ? "Dash, ready, key Space" : "Dash, getting ready"}>
            <span className={own.meter} aria-hidden="true">
              <span style={{ width: `${hud.dash * 100}%` }} />
            </span>
            Dash <kbd>Space</kbd>
          </button>
          {plan.layout.patches.length > 0 && (
            <button type="button" className={styles.tool} onClick={() => controls.ask("toss")} disabled={hud.carrots === 0} aria-label={`Toss a carrot, ${hud.carrots} carried, key E`}>
              <CarrotIcon />
              <span className={styles.toolCount}>×{hud.carrots}</span>
              <kbd>E</kbd>
            </button>
          )}
        </div>
      )}

      <p className={styles.status} role="status">
        {!started ? (
          <span>
            Move to begin: <kbd>W A S D</kbd>, the arrows or the mouse. <kbd>Space</kbd> or a click dashes.
          </span>
        ) : hud.hidden ? (
          <span>Down a burrow, safe for a moment. Move to climb out (it caves in behind you).</span>
        ) : !ending ? (
          <span>
            Get out of the shadow before it lands. <kbd>Space</kbd> dashes{plan.layout.patches.length > 0 ? <>, <kbd>E</kbd> tosses a carrot</> : null}
            {plan.layout.burrows.length > 0 ? "; stand still on a burrow to duck in" : ""}.
          </span>
        ) : null}
      </p>
      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>

      {ending && (
        <div className={styles.ending}>
          <ResultsCard
            ending={ending}
            plan={plan}
            kicker={kicker}
            onAgain={onAgain}
            onMenu={onMenu}
            shared={shared}
            onShare={
              ending.share
                ? async () => {
                    const outcome = await shareText(ending.share!, { title: "Ten Turns in the Pit" });
                    setShared(outcome === "shared" ? "Shared" : outcome === "copied" ? "Copied to the clipboard" : "Couldn't share");
                  }
                : undefined
            }
          />
        </div>
      )}
    </div>
  );
}

const wayLine = (t: Temperament) => `This round the rabbit is ${RABBIT_WAYS[t].name}: it ${RABBIT_WAYS[t].line}.`;

function clockTime(seconds: number) {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function ResultsCard({ ending, plan, kicker, onAgain, onMenu, onShare, shared }: { ending: Ending; plan: ArenaPlan; kicker: string; onAgain: () => void; onMenu: () => void; onShare?: () => void; shared: string | null }) {
  const s = ending.summary;
  const endless = plan.mode === "endless";
  const lasted = s.round - 1;
  const title = endless ? `${lasted} ${lasted === 1 ? "round" : "rounds"}` : s.survived ? "Ten rounds!" : "Crunch.";
  const line = endless
    ? `Caught in round ${s.round}, after ${clockTime(ending.time)} in the pit.`
    : s.survived
      ? `Out of the Arena in ${clockTime(ending.time)}, and the rabbit never laid a paw on you.`
      : `Caught in round ${s.round} of ${ROUNDS}.`;
  const extras: ResultsExtra[] = [];
  if (onShare) extras.push({ label: shared ?? "Share today's result", onSelect: onShare, primary: s.survived });
  return (
    <Results
      title={title}
      tone={s.survived || (endless && lasted >= ROUNDS) ? "win" : "loss"}
      kicker={kicker}
      playAgainLabel={plan.mode === "daily" ? "Play it again" : "Play again"}
      onPlayAgain={onAgain}
      onMenu={onMenu}
      unlocked={ending.unlocked.length ? { gameId: "ten-turns", ids: ending.unlocked } : undefined}
      extras={extras}
    >
      <p className={styles.resultLine}>{line}</p>
      <dl className={own.stats}>
        <div>
          <dt>Near misses</dt>
          <dd>{ending.nearMisses}</dd>
        </div>
        <div>
          <dt>Dashes</dt>
          <dd>{s.dashes}</dd>
        </div>
        <div>
          <dt>Under the rabbit</dt>
          <dd>{s.underLegs}</dd>
        </div>
        <div>
          <dt>Closest landing</dt>
          <dd>{Number.isFinite(s.closestMiss) && s.closestMiss < NEAR_RADIUS * 2 ? `${s.closestMiss.toFixed(1)} lengths` : "none close"}</dd>
        </div>
      </dl>
    </Results>
  );
}
