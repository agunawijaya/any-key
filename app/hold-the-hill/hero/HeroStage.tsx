"use client";

import { useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import { useHydrated } from "@/components/kit/hooks";
import styles from "@/components/hold-the-hill/HoldTheHill.module.css";
import { BattleScreen, type Staging } from "@/components/hold-the-hill/play/BattleScreen";
import type { CameraMode } from "@/components/hold-the-hill/play/camera";
import { STEPS_PER_SECOND } from "@/components/hold-the-hill/play/director";
import { Screen1982 } from "@/components/hold-the-hill/play/Screen1982";
import { kitRandom, type Random } from "@/lib/hold-the-hill/basic";
import { fire, startBattle, startWar1982, type Aim, type Battle, type Side } from "@/lib/hold-the-hill/battle";
import { flyShell } from "@/lib/hold-the-hill/flight";
import { holdTheHillManifest } from "@/lib/hold-the-hill/manifest";
import { RULES_1982 } from "@/lib/hold-the-hill/rules";
import { RULES_CLASSIC, type ClassicSetup } from "@/lib/hold-the-hill/session";

/*
 * Stages the hero frames on the real screens: a battle on a chosen seed,
 * a few shots fired straight through to dig the hill and thin the camps,
 * then the shot being watched, held at its moment. The aims are found by
 * trying the engine's own flight, so every frame is a shot the game could
 * really fire.
 */

/** A shot in a frame's plan: who fires, where it should come down, and at what angle. */
type Plan = [Side, string, number];
type Frame = { seed: string; first: Side; plans: Plan[]; last: Plan | null; hold: (flightSeconds: number) => number; drift?: number };

/** Landing columns are measured from the left gun (`L+`) or the right gun (`R-`) so a plan reads the same on any field. */
const at = (battle: Battle, where: string) => {
  const [left, right] = battle.field.bases;
  const offset = Number.parseFloat(where.slice(1));
  return where[0] === "L" ? left + offset : where[0] === "R" ? right - offset : (left + right) / 2 + offset;
};

const FRAMES: Record<string, Frame> = {
  aim: { seed: "hero-golden-4", first: 0, plans: [], last: null, hold: () => 0, drift: 3 },
  deserter: { seed: "hero-golden-4", first: 0, plans: [[0, "M-18", 50], [1, "M14", 48]], last: null, hold: () => 0, drift: 3.2 },
  flight: { seed: "hero-golden-4", first: 1, plans: [[1, "M14", 48], [0, "M-18", 50], [1, "M30", 55]], last: [0, "R0", 58], hold: (f) => f * 0.52 },
  crater: { seed: "hero-crater-2", first: 0, plans: [[0, "M-30", 50], [1, "M8", 52], [0, "M7", 58], [1, "M9", 55]], last: [0, "M8", 60], hold: (f) => f + 0.8 },
  thinned: {
    seed: "hero-thin-22",
    first: 1,
    plans: [[1, "L-1.8", 52], [0, "M10", 50], [1, "L1.6", 55], [0, "M-20", 50], [1, "L2.4", 52], [0, "M30", 52], [1, "L-2.2", 52], [0, "M-8", 50], [1, "L2", 52], [0, "M16", 50]],
    last: [1, "L-1.6", 52],
    hold: (f) => f + 4.6,
  },
  night: { seed: "hero-night-3", first: 1, plans: [[1, "M-20", 52], [0, "M6", 50], [1, "M25", 55]], last: [0, "M14", 56], hold: (f) => f + 0.12, drift: 2 },
};

/**
 * The aim that brings a shell down nearest `target`, by trying the engine's
 * own flight: the given angle first, steeper ones when a ridge is in the way.
 */
function aimFor(battle: Battle, side: Side, target: number, angle: number): Aim {
  let best: Aim = { angle, speed: 100 };
  let miss = Infinity;
  for (let a = angle; a <= 85 && miss > 0.3; a += 1) {
    for (let speed = 40; speed <= 400; speed += 0.5) {
      const { end } = flyShell({ heights: battle.field.heights, bases: battle.field.bases, side, angle: a, speed, wind: battle.wind, men: battle.men[side], enemyMen: battle.men[side === 0 ? 1 : 0], rules: battle.rules });
      if (end.kind === "lost") continue;
      const off = Math.abs(end.x - target);
      if (off < miss) {
        miss = off;
        best = { angle: a, speed };
      }
    }
  }
  return best;
}

/** Plays a frame's plan through the engine to find each aim, so the screen can fire them for real. */
function stage(name: string): { setup: ClassicSetup; staging: Staging } {
  const frame = FRAMES[name] ?? FRAMES.flight;
  const setup: ClassicSetup = { seed: frame.seed, seats: [{ kind: "player" }, { kind: "cpu", commander: "methodical" }], wind: { kind: "fixed" } };
  const open = () => {
    const random = kitRandom(`${frame.seed}/battle`);
    return { random, battle: startBattle(random, RULES_CLASSIC, setup.wind, frame.first) };
  };
  // A dry run finds the aims; the screen then fires them on a fresh copy of the same battle.
  const dry = open();
  let battle = dry.battle;
  const aims: Aim[] = [];
  for (const [side, where, angle] of frame.plans) {
    if (battle.turn !== side || battle.outcome) break;
    const aim = aimFor(battle, side, at(battle, where), angle);
    aims.push(aim);
    battle = fire(battle, dry.random, aim);
  }
  const last = frame.last && battle.turn === frame.last[0] ? aimFor(battle, frame.last[0], at(battle, frame.last[1]), frame.last[2]) : null;
  const flightSeconds = last ? peek(battle, dry.random, last) : 0;
  return { setup, staging: { opened: open(), before: aims, last, holdAt: frame.hold(flightSeconds), drift: frame.drift } };
}

function peek(battle: Battle, random: Random, aim: Aim) {
  const after = fire(battle, random, aim);
  return (after.shots.at(-1)?.steps.length ?? 0) / STEPS_PER_SECOND;
}

/** The 1982 screen: the right gun opens, the left answers, and the right's second shell is caught on its way over. */
function stage1982(background: "black" | "blue") {
  const seed = 103;
  const { random, firstSide } = startWar1982(seed);
  let battle = startBattle(random, RULES_1982, { kind: "fixed" }, firstSide);
  const aims: Aim[] = [];
  for (const [side, where, angle] of [[1, "M10", 50], [0, "M-14", 52]] as Plan[]) {
    if (battle.turn !== side || battle.outcome) break;
    const aim = aimFor(battle, side, at(battle, where), angle);
    aims.push(aim);
    battle = fire(battle, random, aim);
  }
  const last = { ...aimFor(battle, 1, at(battle, "L-6"), 55) };
  return { seed, before: aims, last, holdAt: (peek(battle, random, last) * 0.7), background };
}

export function HeroStage() {
  const hydrated = useHydrated();
  if (!hydrated) return null;
  const params = new URLSearchParams(window.location.search);
  const query = {
    frame: params.get("frame") ?? "flight",
    background: params.get("background") === "blue" ? ("blue" as const) : ("black" as const),
    camera: params.get("camera") === "field" ? ("field" as const) : ("follow" as const),
  };
  return (
    <GameShell game={holdTheHillManifest} docs={[]} className={styles.app} shortcuts={[]}>
      <main className={styles.main} data-frame={query.frame}>
        {query.frame === "cga" ? <Cga background={query.background} /> : <Battle name={query.frame} camera={query.camera} />}
      </main>
    </GameShell>
  );
}

function Battle({ name, camera }: { name: string; camera: CameraMode }) {
  const [{ setup, staging }] = useState(() => stage(name));
  const ending = { title: "", tone: "neutral" as const, kicker: "", playAgainLabel: "Again", onPlayAgain: () => {}, unlocked: [] };
  return <BattleScreen seed={setup.seed} opened={staging.opened} seats={setup.seats} camera={camera} staging={staging} onOver={() => ending} onMenu={() => {}} />;
}

function Cga({ background }: { background: "black" | "blue" }) {
  const [staging] = useState(() => stage1982(background));
  return <Screen1982 seed={staging.seed} background={background} staging={staging} onMenu={() => {}} />;
}
