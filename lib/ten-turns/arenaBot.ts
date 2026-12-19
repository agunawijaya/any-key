/*
 * A stand-in player for the Arena checks, with a person's slowness: it sees
 * the pit as it was a reaction time ago (a fresh draw for every pounce),
 * steers a little off where it means to, and only dashes when walking would
 * not get it out in time. Between pounces it keeps moving, the way people do,
 * circling the rabbit at a wary distance and keeping off the wall.
 */

import { ARENA_RADIUS, type ArenaInput, type ArenaState, CATCH_RADIUS, distance, flightTime, RUN_SPEED, TICK, type Vec } from "./arena";

export type BotSkill = {
  /** Seconds from something happening to the bot acting on it, drawn per pounce between these. */
  reaction: { min: number; max: number };
  /** Radians of error in where it steers. */
  wobble: number;
  /** Uses the dash at all. */
  dashes: boolean;
};

export const HUMAN: BotSkill = { reaction: { min: 0.2, max: 0.32 }, wobble: 0.25, dashes: true };

type Seen = { phase: ArenaState["rabbit"]["phase"]; target: Vec; at: Vec; clock: number; length: number };

export function createArenaBot(skill: BotSkill, rand: () => number) {
  const memory: Seen[] = [];
  let delay = draw();
  let lastPhase = "";
  let circle = rand() < 0.5 ? 1 : -1;
  let escape: Vec | null = null;

  function draw() {
    return skill.reaction.min + rand() * (skill.reaction.max - skill.reaction.min);
  }

  return function decide(state: ArenaState): ArenaInput {
    const r = state.rabbit;
    memory.push({ phase: r.phase, target: r.target, at: r.at, clock: r.clock, length: r.length });
    if (memory.length > 120) memory.shift();
    const seen = memory[Math.max(0, memory.length - 1 - Math.round(delay / TICK))];
    if (seen.phase !== lastPhase) {
      if (seen.phase === "tense") delay = draw();
      if (seen.phase !== "crouch" && seen.phase !== "leap") escape = null;
      lastPhase = seen.phase;
    }
    const me = state.player.at;

    if (seen.phase === "crouch" || seen.phase === "leap") {
      const toMe = { x: me.x - seen.target.x, y: me.y - seen.target.y };
      const gap = Math.hypot(toMe.x, toMe.y);
      const need = CATCH_RADIUS + 0.35 - gap;
      if (need > 0) {
        escape ??= escapeDirection(me, seen.target, seen.at, gap, rand);
        // Time left as the bot believes it: what it saw, aged by its own delay.
        const left = (seen.phase === "crouch" ? seen.length - seen.clock + flightTime(distance(seen.at, seen.target)) : seen.length - seen.clock) - delay;
        const walkable = left * RUN_SPEED > need;
        const dash = skill.dashes && !walkable && state.player.cooldown <= 0;
        return { move: steer(escape, skill.wobble, rand), dash };
      }
    }

    // Wary circling: round the rabbit at about five lengths, drifting back from the wall.
    const away = { x: me.x - r.at.x, y: me.y - r.at.y };
    const d = Math.hypot(away.x, away.y) || 1;
    const round = { x: (-away.y / d) * circle, y: (away.x / d) * circle };
    const pull = (5 - d) * 0.25;
    let move = { x: round.x + (away.x / d) * pull, y: round.y + (away.y / d) * pull };
    const out = Math.hypot(me.x, me.y);
    if (out > ARENA_RADIUS - 2.5) {
      move = { x: move.x - (me.x / out) * 1.2, y: move.y - (me.y / out) * 1.2 };
      if (rand() < 0.01) circle = -circle;
    }
    const length = Math.hypot(move.x, move.y) || 1;
    return { move: steer({ x: (move.x / length) * 0.8, y: (move.y / length) * 0.8 }, skill.wobble * 0.5, rand), dash: false };
  };
}

/** Out of the shadow: straight away from its middle, bent away from the wall and from the rabbit's line. */
function escapeDirection(me: Vec, target: Vec, from: Vec, gap: number, rand: () => number): Vec {
  let dir: Vec;
  if (gap > 0.15) dir = { x: (me.x - target.x) / gap, y: (me.y - target.y) / gap };
  else {
    const lx = target.x - from.x;
    const ly = target.y - from.y;
    const l = Math.hypot(lx, ly) || 1;
    const side = rand() < 0.5 ? 1 : -1;
    dir = { x: (-ly / l) * side, y: (lx / l) * side };
  }
  const out = Math.hypot(me.x, me.y);
  if (out > ARENA_RADIUS - 2 && dir.x * me.x + dir.y * me.y > 0) {
    // Heading into the wall: turn along it instead.
    const along = { x: -me.y / out, y: me.x / out };
    const sign = along.x * dir.x + along.y * dir.y >= 0 ? 1 : -1;
    dir = { x: along.x * sign, y: along.y * sign };
  }
  return dir;
}

function steer(v: Vec, wobble: number, rand: () => number): Vec {
  const a = (rand() - 0.5) * 2 * wobble;
  return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) };
}
