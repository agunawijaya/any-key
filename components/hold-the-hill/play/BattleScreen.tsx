"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { Results, type ResultsExtra } from "@/components/kit/Results";
import { usePlayScreen, useShell, type PauseItem } from "@/components/kit/shell-context";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { paintRatio } from "@/components/over-short/scene/detail";
import { fire, isValidAim, type Aim, type Battle, type Side } from "@/lib/hold-the-hill/battle";
import { commanderView } from "@/lib/hold-the-hill/commander";
import { holdTheHillManifest } from "@/lib/hold-the-hill/manifest";
import { commanderFor, isCpu, type Opened, type Seat } from "@/lib/hold-the-hill/session";
import { hillSound } from "../sound";
import type { CameraMode } from "./camera";
import { gamepadAim } from "./gamepad";
import { Theatre } from "./theatre";
import styles from "./Battle.module.css";

/*
 * One battle on the diorama, whichever mode it belongs to. The side whose
 * turn it is lays its gun (typed numbers, the arrow keys, a gamepad, or a
 * slingshot drag back from the gun) and fires; a computer commander lays
 * its own after a moment's thought. The engine settles each shot at once;
 * the theatre plays it out, and the next turn begins when it has. When the
 * battle ends the mode says what the results show.
 */

export const COMPANY_NAMES = ["Blue", "Red"] as const;

/** A battle staged for a still: shots fired straight through, then one watched and held at a moment. */
export type Staging = { opened: Opened; before: Aim[]; last: Aim | null; holdAt: number; drift?: number };

/** What the results show when the battle ends, as the mode decides. */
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
  /** Picks the field's look and the commanders' quirks. */
  seed: string;
  opened: Opened;
  seats: [Seat, Seat];
  /** Where this battle stands, shown under the wind: "Best of three · 1–0". */
  label?: string;
  camera?: CameraMode;
  guide?: boolean;
  /** Called once, when the battle ends. */
  onOver: (battle: Battle) => Ending;
  onMenu: () => void;
  pauseItems?: PauseItem[];
  /** A best-of series has a score to lose, even between battles and before the first shot. */
  seriesAtStake?: boolean;
  staging?: Staging;
};

type Phase = "aiming" | "flying" | "over";

const START_AIM: Aim = { angle: 45, speed: 120 };
/** How long a computer commander studies the field before its gun moves, and how long the barrel takes to come round. */
const CPU_THINKING_MS = 700;
const CPU_LAYING_MS = 650;
const SLING_MIN_PX = 14;

export function BattleScreen({ seed, opened, seats, label, camera = "follow", guide = true, onOver, onMenu, pauseItems = [], seriesAtStake = false, staging }: Props) {
  const shell = useShell();
  const reduced = useReducedMotion();
  const dark = useDarkAppearance();
  const random = useRef(opened.random);
  const [battle, setBattle] = useState<Battle>(opened.battle);
  const [phase, setPhase] = useState<Phase>(opened.battle.outcome ? "over" : "aiming");
  const [ending, setEnding] = useState<Ending | null>(null);
  const [aims, setAims] = useState<[Aim, Aim]>([START_AIM, START_AIM]);
  const [paused, setPaused] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const theatre = useRef<Theatre | null>(null);
  const settings = useRef({ camera, guide });
  const sling = useRef<{ x: number; y: number; id: number } | null>(null);
  const angleField = useRef<HTMLInputElement>(null);
  const sound = useMemo(() => hillSound(), []);
  const pad = useMemo(() => gamepadAim(), []);

  const side = battle.turn;
  const seat = seats[side];
  const playerTurn = phase === "aiming" && !isCpu(seat);
  const hotSeat = !isCpu(seats[0]) && !isCpu(seats[1]);
  const commanders = useMemo(() => seats.map((s) => (isCpu(s) ? commanderFor(s.commander, seed) : null)), [seats, seed]);

  /* ---------- The stage ---------- */

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const t = new Theatre(seed, opened.battle, settings.current.camera);
    t.showGuide = settings.current.guide;
    theatre.current = t;
    t.theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const measure = () => {
      const box = element.getBoundingClientRect();
      const ratio = paintRatio();
      element.width = Math.round(box.width * ratio);
      element.height = Math.round(box.height * ratio);
      t.resize(Math.max(1, box.width), Math.max(1, box.height), ratio);
      t.draw(element.getContext("2d")!);
    };
    measure();
    const sizing = new ResizeObserver(measure);
    sizing.observe(element);
    return () => {
      sizing.disconnect();
      theatre.current = null;
    };
  }, [seed, opened]);

  // The bugle sounds as the battle opens; the guns and shells are heard as the director plays each shot.
  useEffect(() => {
    if (staging) return;
    sound.wake();
    const call = window.setTimeout(() => sound.call("to-arms"), 400);
    const t = theatre.current;
    if (t)
      t.director.onCue = (cue) => {
        if (cue.kind === "fire") {
          sound.fire();
          sound.flight(cue.seconds);
        } else if (cue.kind === "crater") sound.crater();
        else if (cue.kind === "near-miss") sound.nearMiss();
        else if (cue.kind === "hit") sound.hit();
      };
    return () => {
      window.clearTimeout(call);
      sound.stop();
    };
  }, [sound, staging, opened]);

  useEffect(() => {
    const t = theatre.current;
    if (!t) return;
    t.theme = dark ? "dark" : "light";
    t.reduced = reduced;
  }, [dark, reduced]);

  useEffect(() => {
    settings.current = { camera, guide };
    theatre.current?.setCameraMode(camera);
    if (theatre.current) theatre.current.showGuide = guide;
  }, [camera, guide]);

  /* ---------- Firing ---------- */

  const finish = useCallback(
    (after: Battle) => {
      setBattle(after);
      setPhase(after.outcome ? "over" : "aiming");
      if (after.outcome) {
        const result = onOver(after);
        setEnding(result);
        const won = result.tone === "win" || (hotSeat && result.tone === "neutral");
        window.setTimeout(() => sound.call(won ? "victory" : "retreat"), 600);
      }
    },
    [onOver, hotSeat, sound],
  );

  const shoot = useCallback(
    (aim: Aim) => {
      const t = theatre.current;
      if (!t || phase !== "aiming" || !isValidAim(aim)) return;
      const after = fire(battle, random.current, aim);
      const shot = after.shots.at(-1);
      if (!shot || after === battle) return;
      t.director.pendingAim = [null, null];
      setPhase("flying");
      t.play(shot, after, () => finish(after));
    },
    [battle, phase, finish],
  );

  // A computer commander reads the field, swings its barrel round, then fires.
  useEffect(() => {
    if (phase !== "aiming" || !isCpu(seat) || paused || staging) return;
    const commander = commanders[side];
    if (!commander) return;
    const choice = commander(commanderView(battle, side));
    const laying = window.setTimeout(() => {
      if (theatre.current) theatre.current.director.pendingAim[side] = choice.angle;
    }, CPU_THINKING_MS);
    const firing = window.setTimeout(() => shoot(choice), CPU_THINKING_MS + CPU_LAYING_MS);
    return () => {
      window.clearTimeout(laying);
      window.clearTimeout(firing);
    };
  }, [phase, seat, side, battle, commanders, shoot, paused, staging]);

  // The barrel follows the numbers the player is dialling in.
  useEffect(() => {
    const t = theatre.current;
    if (t && playerTurn) t.director.pendingAim[side] = aims[side].angle;
  }, [aims, side, playerTurn]);

  useEffect(() => {
    if (playerTurn && !staging) angleField.current?.focus({ preventScroll: true });
  }, [playerTurn, staging]);

  /* ---------- The clock, and the gamepad read with it ---------- */

  const nudge = useCallback(
    (angle: number, speed: number) => {
      setAims((all) => {
        const next: [Aim, Aim] = [all[0], all[1]];
        const now = all[side];
        next[side] = { angle: clampAngle(now.angle + angle), speed: clampSpeed(now.speed + speed) };
        return next;
      });
    },
    [side],
  );

  const latest = useRef({ playerTurn, nudge, shoot, aim: aims[side] });
  useEffect(() => {
    latest.current = { playerTurn, nudge, shoot, aim: aims[side] };
  });

  // The animation frame drives the scene's clock, which stands still while the game is paused or another tab is open.
  const running = !paused && shell.tab === "play" && !staging;
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const t = theatre.current;
      if (t) {
        if (running) t.step(Math.min(0.1, (now - last) / 1000));
        t.draw(element.getContext("2d")!);
      }
      if (running && latest.current.playerTurn) {
        const asked = pad.read(now / 1000);
        if (asked?.fire) latest.current.shoot(latest.current.aim);
        else if (asked) latest.current.nudge(asked.angle, asked.speed);
      }
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, pad]);

  /* ---------- A staged still ---------- */

  useEffect(() => {
    const t = theatre.current;
    if (!staging || !t) return;
    let current = opened.battle;
    const settle = () => {
      for (let i = 0; i < 600 && t.director.busy; i++) t.step(1 / 30);
    };
    for (const aim of staging.before) {
      if (current.outcome) break;
      const after = fire(current, opened.random, aim);
      const shot = after.shots.at(-1);
      if (!shot) break;
      t.play(shot, after, () => undefined);
      settle();
      current = after;
    }
    // Let the earlier bursts drift away (all but the last few seconds of them) so the held moment shows mostly its own.
    for (let left = staging.drift ?? 20; left > 0; left -= 0.5) t.step(0.5);
    if (staging.last && !current.outcome) {
      const after = fire(current, opened.random, staging.last);
      const shot = after.shots.at(-1);
      if (shot) {
        t.play(shot, after, () => undefined);
        for (let time = 0; time < staging.holdAt; time += 1 / 60) t.step(1 / 60);
        setBattle(t.director.busy ? current : after);
        setPhase(t.director.busy ? "flying" : after.outcome ? "over" : "aiming");
        return;
      }
    }
    setBattle(current);
    setPhase(current.outcome ? "over" : "aiming");
  }, [staging, opened]);

  /* ---------- Keys and the slingshot ---------- */

  useEffect(() => {
    if (!playerTurn || paused) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const step = event.shiftKey ? 5 : 1;
      if (event.key === "ArrowUp") nudge(step, 0);
      else if (event.key === "ArrowDown") nudge(-step, 0);
      else if (event.key === "ArrowRight") nudge(0, step * (event.shiftKey ? 2 : 1));
      else if (event.key === "ArrowLeft") nudge(0, -step * (event.shiftKey ? 2 : 1));
      else if (event.key === "Enter" || (event.key === " " && !(event.target instanceof HTMLInputElement))) shoot(aims[side]);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playerTurn, paused, nudge, shoot, aims, side]);

  /** The slingshot: pull back from the gun; the pull's direction lays the barrel, its length is the charge. */
  const slingAim = (event: React.PointerEvent): Aim | null => {
    const view = theatre.current?.hillView;
    const start = sling.current;
    if (!view || !start) return null;
    const dx = start.x - event.clientX;
    const dy = event.clientY - start.y;
    if (Math.hypot(dx, dy) < SLING_MIN_PX) return null;
    const toward = side === 0 ? 1 : -1;
    const angle = Math.round((Math.atan2(dy, dx * toward) * 180) / Math.PI);
    const speed = Math.round((Math.hypot(dx, dy) / view.sx) * 4);
    return { angle: clampAngle(angle), speed: clampSpeed(speed) };
  };

  const dropSling = () => {
    sling.current = null;
    if (theatre.current) theatre.current.sling = null;
  };
  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!playerTurn || paused) return;
    sling.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (sling.current?.id !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (theatre.current) theatre.current.sling = { from: { x: sling.current.x - box.left, y: sling.current.y - box.top }, to: { x: event.clientX - box.left, y: event.clientY - box.top } };
    const aim = slingAim(event);
    if (aim)
      setAims((all) => {
        const next: [Aim, Aim] = [all[0], all[1]];
        next[side] = aim;
        return next;
      });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (sling.current?.id !== event.pointerId) return;
    const aim = slingAim(event);
    dropSling();
    if (aim) shoot(aim);
  };

  usePlayScreen({
    screen: phase === "over" ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: pauseItems,
    // A staged still opens with shots already fired; it has nothing to lose.
    losesProgress: !staging && (seriesAtStake || (phase !== "over" && battle.shots.length > 0)),
    roundName: seriesAtStake ? "this series" : "this battle",
    onMenu,
  });

  const aim = aims[side];
  const setAim = (field: keyof Aim, value: string) => {
    const n = Number.parseInt(value, 10);
    setAims((all) => {
      const next: [Aim, Aim] = [all[0], all[1]];
      next[side] = { ...all[side], [field]: Number.isFinite(n) ? n : 0 };
      return next;
    });
  };

  return (
    <div className={styles.screen}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        data-sling={playerTurn ? "ready" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={dropSling}
        aria-label={`A hill between two field guns: the ${COMPANY_NAMES[0]} company on the left, the ${COMPANY_NAMES[1]} company on the right`}
      />

      <div className={styles.hud}>
        <header className={styles.bar}>
          <Strength side={0} battle={battle} active={side === 0 && phase !== "over"} />
          <div className={styles.middle}>
            <p className={styles.wind} aria-label={`Wind ${Math.abs(battle.wind)} miles an hour, blowing to the ${battle.wind < 0 ? "left" : "right"}`}>
              <span className={styles.windArrow} data-dir={battle.wind < 0 ? "left" : "right"} aria-hidden="true">
                <svg viewBox="0 0 24 12">
                  <path d="M2 6h17M14 1.5 20 6l-6 4.5" />
                </svg>
              </span>
              <strong>{Math.abs(battle.wind)}</strong> mph
            </p>
            {label && <p className={styles.label}>{label}</p>}
          </div>
          <Strength side={1} battle={battle} active={side === 1 && phase !== "over"} />
        </header>

        {phase === "aiming" && !isCpu(seat) && (
          <form
            className={styles.aim}
            data-side={side}
            onSubmit={(event) => {
              event.preventDefault();
              shoot(aim);
            }}
          >
            <p className={styles.who}>{hotSeat ? `${COMPANY_NAMES[side]} gun` : "Your gun"}</p>
            <label className={styles.field}>
              <span>Angle</span>
              <input ref={angleField} inputMode="numeric" value={aim.angle || ""} onChange={(e) => setAim("angle", e.target.value)} aria-describedby="hth-aim-keys" />
              <small aria-hidden="true">°</small>
            </label>
            <label className={styles.field}>
              <span>Speed</span>
              <input inputMode="numeric" value={aim.speed || ""} onChange={(e) => setAim("speed", e.target.value)} aria-describedby="hth-aim-keys" />
            </label>
            <button type="submit" className={styles.fire} disabled={!isValidAim(aim)}>
              Fire <kbd>Enter</kbd>
            </button>
            <p id="hth-aim-keys" className={styles.keys}>
              <kbd>↑</kbd>
              <kbd>↓</kbd> angle · <kbd>←</kbd>
              <kbd>→</kbd> speed · or pull back from the gun and let go
            </p>
          </form>
        )}
        {phase === "aiming" && isCpu(seat) && <p className={styles.thinking}>The {COMPANY_NAMES[side]} commander is laying the gun…</p>}
      </div>

      {phase === "over" && ending && (
        <Results
          title={ending.title}
          tone={ending.tone}
          kicker={ending.kicker}
          playAgainLabel={ending.playAgainLabel}
          onPlayAgain={ending.onPlayAgain}
          onMenu={shell.toMenu}
          unlocked={{ gameId: holdTheHillManifest.id, ids: ending.unlocked }}
          extras={ending.extras}
        >
          {ending.body}
        </Results>
      )}
    </div>
  );
}

function Strength({ side, battle, active }: { side: Side; battle: Battle; active: boolean }) {
  const men = battle.men[side];
  return (
    <p className={styles.strength} data-side={side} data-active={active}>
      <span className={styles.flag} aria-hidden="true" />
      <span className={styles.name}>{COMPANY_NAMES[side]}</span>
      <strong className={styles.men}>{men}</strong>
      <span className={styles.unit}>{men === 1 ? "man" : "men"}</span>
    </p>
  );
}

/** How a battle ended, in a line: who won and how, from the point of view of whoever is playing. */
export function battleHeadline(battle: Battle, seats: [Seat, Seat]): string {
  const outcome = battle.outcome;
  if (!outcome) return "";
  const hotSeat = !isCpu(seats[0]) && !isCpu(seats[1]);
  const name = COMPANY_NAMES[outcome.winner];
  const youWon = !isCpu(seats[outcome.winner]);
  if (outcome.how === "own-base" || outcome.how === "misfire")
    return hotSeat ? `${COMPANY_NAMES[outcome.loser]} shelled its own gun` : youWon ? "They shelled their own gun" : "You shelled your own gun";
  if (outcome.how === "near-miss") return hotSeat ? `${name} broke the other company` : youWon ? "Their company broke and ran" : "Your company broke and ran";
  return hotSeat ? `${name} holds the hill` : youWon ? "You hold the hill" : "Their shell found your gun";
}

/** The battle's toll, in a sentence. */
export function battleToll(battle: Battle): string {
  const shots = battle.shots.length;
  return `${shots} ${shots === 1 ? "shot" : "shots"}. ${COMPANY_NAMES[0]} lost ${battle.casualties[0]} men and ${battle.deserted[0]} deserted; ${COMPANY_NAMES[1]} lost ${battle.casualties[1]} and ${battle.deserted[1]} deserted.`;
}

const clampAngle = (angle: number) => Math.max(1, Math.min(179, Math.round(angle)));
const clampSpeed = (speed: number) => Math.max(1, Math.min(999, Math.round(speed)));
