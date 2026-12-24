import { createRng, type Rng } from "../kit/rng";
import { CELL, COLS, ROWS, type Point } from "./arenas";
import { cellCentre, clearLine, inBush, nextStep, roadDistances, traceShot } from "./sight";
import { IDLE, otherSide, SHELL_SPEED, TANK_RADIUS, type Controls, type Side, type World, type WorldEvent } from "./world";

/*
 * The computer commanders. Each one sees the field the way a player would:
 * the enemy tank when nothing stands between them and it is not tucked in a
 * bush, otherwise only where it was last seen or last heard firing, and that
 * memory blurs and then goes. They take a moment to react, they misjudge,
 * and each has a temper of its own:
 *
 *   The Cautious Commander keeps its distance and waits for a clean shot.
 *   The Aggressive Commander closes in and fires at anything close.
 *   The Cunning Commander lurks in the bushes and banks shells off brick.
 */

export type CommanderId = "cautious" | "aggressive" | "cunning";
export type Skill = "rookie" | "regular" | "veteran";

export type Temper = {
  /** Seconds between looking at the field and acting on it. */
  reaction: number;
  /** How long a lost enemy is remembered before the commander gives up on it. */
  memory: number;
  /** The range it likes to fight at. */
  range: number;
  /** How close a shell must pass to the enemy before it pulls the trigger, in tank widths. */
  trigger: number;
  /** The chance it notices a shell coming in time to swerve. */
  dodge: number;
  /** Whether it thinks of glancing a shell off a wall. */
  banks: boolean;
  /** How much it likes waiting in a bush. */
  cover: number;
  /** The chance of a careless shot or a wrong turn when it decides. */
  slips: number;
  /** How far off, in field units, it judges where the enemy is: a rookie's eye is poor. */
  eyesight: number;
  /** Seconds it waits after a shot before it will think of firing again. */
  hesitation: number;
};

export const COMMANDERS: Record<CommanderId, { name: string; line: string; temper: Temper }> = {
  cautious: {
    name: "The Cautious Commander",
    line: "Keeps its distance and waits for a clean shot",
    temper: { reaction: 0.3, memory: 5, range: 640, trigger: 0.55, dodge: 0.75, banks: false, cover: 0.3, slips: 0.08, eyesight: 10, hesitation: 0.3 },
  },
  aggressive: {
    name: "The Aggressive Commander",
    line: "Comes straight for you and fires at anything close",
    temper: { reaction: 0.2, memory: 2.5, range: 260, trigger: 1.25, dodge: 0.3, banks: false, cover: 0, slips: 0.14, eyesight: 14, hesitation: 0.1 },
  },
  cunning: {
    name: "The Cunning Commander",
    line: "Lurks in the bushes and banks shells off brick",
    temper: { reaction: 0.26, memory: 8, range: 460, trigger: 0.8, dodge: 0.55, banks: true, cover: 0.85, slips: 0.1, eyesight: 10, hesitation: 0.25 },
  },
};

const SKILL: Record<Skill, { reaction: number; memory: number; dodge: number; slips: number; trigger: number; eyesight: number; hesitation: number }> = {
  rookie: { reaction: 1.8, memory: 0.6, dodge: 0.4, slips: 2.2, trigger: 1.3, eyesight: 4.5, hesitation: 4 },
  regular: { reaction: 1, memory: 1, dodge: 1, slips: 1, trigger: 1, eyesight: 1.8, hesitation: 1.6 },
  veteran: { reaction: 0.72, memory: 1.35, dodge: 1.2, slips: 0.45, trigger: 0.85, eyesight: 0.5, hesitation: 0.6 },
};

export function temperOf(id: CommanderId, skill: Skill): Temper {
  const base = COMMANDERS[id].temper;
  const s = SKILL[skill];
  return {
    ...base,
    reaction: base.reaction * s.reaction,
    memory: base.memory * s.memory,
    dodge: Math.min(0.95, base.dodge * s.dodge),
    slips: base.slips * s.slips,
    trigger: base.trigger * s.trigger,
    eyesight: base.eyesight * s.eyesight,
    hesitation: base.hesitation * s.hesitation,
  };
}

type Sighting = { x: number; y: number; vx: number; vy: number; at: number; drift: Point };

export type Commander = {
  id: CommanderId;
  /** Called every tick with the world before it moves; returns the controls for this tick. */
  think(world: World): Controls;
  /** What it believes, for the tests and the debugging overlay. */
  belief(): Sighting | null;
};

const EIGHT = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
const REPLAN_EVERY = 0.7;
/** After this long without a tank lost, a commander starts to lose patience, and after twice as long it has none. */
const PATIENCE = 20;
/** Within this range a tank in a bush can still be made out. */
const BUSH_SIGHT = 190;

export function createCommander(id: CommanderId, skill: Skill, side: Side, seed: string): Commander {
  const temper = temperOf(id, skill);
  const rng: Rng = createRng(`${seed}/commander/${side}/${id}`);
  let sighting: Sighting | null = null;
  let lastSeen: { x: number; y: number; at: number } | null = null;
  let nextLook = 0;
  let nextPlan = 0;
  let goal: Point | null = null;
  let road: Int16Array | null = null;
  let held: Controls = IDLE;
  let swerve: { dx: number; dy: number; until: number } | null = null;
  const judgedShells = new Set<number>();
  let patrol: Point | null = null;
  let misjudged: Point = { x: 0, y: 0 };
  let lastShot = -9;

  /* What it can make out of the enemy this moment, and what it remembers. */
  function perceive(world: World, me: Point) {
    const enemy = world.tanks[otherSide(side)];
    if (enemy) {
      const hidden = inBush(world, enemy) && Math.hypot(enemy.x - me.x, enemy.y - me.y) > BUSH_SIGHT;
      if (!hidden && clearLine(world, me, enemy)) {
        const vx = lastSeen ? (enemy.x - lastSeen.x) / Math.max(0.05, world.time - lastSeen.at) : 0;
        const vy = lastSeen ? (enemy.y - lastSeen.y) / Math.max(0.05, world.time - lastSeen.at) : 0;
        sighting = { x: enemy.x, y: enemy.y, vx, vy, at: world.time, drift: { x: rng.float() * 2 - 1, y: rng.float() * 2 - 1 } };
        lastSeen = { x: enemy.x, y: enemy.y, at: world.time };
        return;
      }
    }
    lastSeen = null;
    if (sighting && world.time - sighting.at > temper.memory) sighting = null;
  }

  /** A shot heard gives the enemy away, roughly. */
  function hear(events: readonly WorldEvent[], now: number) {
    for (const event of events) {
      if (event.kind === "fire" && event.side !== side) {
        sighting = { x: event.x + (rng.float() - 0.5) * 120, y: event.y + (rng.float() - 0.5) * 120, vx: 0, vy: 0, at: now, drift: { x: 0, y: 0 } };
      }
      if (event.kind === "roll-in" && event.side !== side) sighting = null;
    }
  }

  /** Where it thinks the enemy is now: the last sighting, carried on a little, blurring with age. */
  function estimate(now: number): Point | null {
    if (!sighting) return null;
    const age = now - sighting.at;
    const carry = Math.min(age, 0.6);
    return {
      x: sighting.x + sighting.vx * carry + sighting.drift.x * age * 40,
      y: sighting.y + sighting.vy * carry + sighting.drift.y * age * 40,
    };
  }

  /** Any shell headed for it that it notices in time: the way to swerve, across the shell's path. */
  function threat(world: World, me: Point): { dx: number; dy: number } | null {
    for (const shell of world.shells) {
      if (shell.side === side && !shell.armedAgainstOwner) continue;
      const speed = Math.hypot(shell.vx, shell.vy);
      const ux = shell.vx / speed;
      const uy = shell.vy / speed;
      const along = (me.x - shell.x) * ux + (me.y - shell.y) * uy;
      if (along < 0 || along > speed * 0.7) continue;
      const across = Math.abs((me.x - shell.x) * uy - (me.y - shell.y) * ux);
      if (across > TANK_RADIUS + 14) continue;
      if (judgedShells.has(shell.id)) continue;
      judgedShells.add(shell.id);
      if (rng.float() > temper.dodge) continue;
      const sideways = (me.x - shell.x) * uy - (me.y - shell.y) * ux >= 0 ? 1 : -1;
      return { dx: Math.round(uy * sideways) || (rng.float() < 0.5 ? 1 : -1), dy: Math.round(-ux * sideways) || (rng.float() < 0.5 ? 1 : -1) };
    }
    return null;
  }

  /** The best way to fire from a point at a target: the heading and how close the shell would pass. */
  function bestShot(world: World, from: Point, target: Point) {
    let best = { heading: 0, miss: Infinity, bounced: false };
    for (const heading of EIGHT) {
      const dx = target.x - from.x;
      const dy = target.y - from.y;
      const forward = dx * Math.cos(heading) + dy * Math.sin(heading);
      // A straight shot needs the target ahead; only a commander who banks looks at the rest.
      if (forward < 0 && !temper.banks) continue;
      if (!temper.banks && Math.abs(dx * Math.sin(heading) - dy * Math.cos(heading)) > TANK_RADIUS * 3) continue;
      const trace = traceShot(world, from, heading, target);
      if (trace.selfRisk) continue;
      if (trace.bounced && !temper.banks) continue;
      if (trace.miss < best.miss) best = { heading, miss: trace.miss, bounced: trace.bounced };
    }
    return best;
  }

  /** Scores a handful of places to fight from and picks one. A long stand-off makes even the careful close in. */
  function choosePlace(world: World, me: Point, target: Point | null, fromMe: Int16Array): Point {
    const boldness = Math.min(1, Math.max(0, (world.time - world.lastLossAt - PATIENCE) / PATIENCE));
    const range = temper.range + (220 - temper.range) * boldness;
    if (!target) {
      // Nothing known: search where it was last seen, or wander to bushes, or towards the middle.
      if (!patrol || Math.hypot(patrol.x - me.x, patrol.y - me.y) < CELL || rng.float() < 0.15) patrol = randomReachable(fromMe);
      return patrol;
    }
    let best = me;
    let bestScore = -Infinity;
    for (let i = 0; i < 26; i++) {
      const place = i === 0 ? me : randomReachable(fromMe);
      const steps = fromMe[cellIndexOf(place)];
      if (steps < 0) continue;
      const distance = Math.hypot(place.x - target.x, place.y - target.y);
      let score = -Math.abs(distance - range) / 220 - steps * 0.08;
      const shot = bestShot(world, place, target);
      if (shot.miss < TANK_RADIUS * 1.2) score += shot.bounced ? 3.2 : 2.4;
      // Where it could shoot straight, the enemy could shoot straight back: the careful avoid that.
      const exposed = clearLine(world, place, target) && aligned(place, target);
      if (exposed && !shot.bounced) score -= (id === "cautious" ? 1.2 : id === "cunning" ? 0.8 : 0) * (1 - boldness);
      if (inBush(world, place)) score += temper.cover * 1.6;
      if (distance < TANK_RADIUS * 3) score -= 3;
      score += rng.float() * 0.6;
      if (score > bestScore) {
        bestScore = score;
        best = place;
      }
    }
    return best;
  }

  function randomReachable(fromMe: Int16Array): Point {
    for (let tries = 0; tries < 40; tries++) {
      const col = rng.int(0, COLS - 1);
      const row = rng.int(0, ROWS - 1);
      if (fromMe[row * COLS + col] >= 0) return cellCentre(col, row);
    }
    return cellCentre(Math.floor(COLS / 2), Math.floor(ROWS / 2));
  }

  /** Controls that take it a step along the road to the goal. */
  function steer(me: Point): Controls {
    if (!goal || !road) return IDLE;
    const here = Math.floor(me.x / CELL) + Math.floor(me.y / CELL) * COLS;
    const target = road[here] === 0 ? goal : nextStep(road, me) ?? goal;
    const dx = target.x - me.x;
    const dy = target.y - me.y;
    if (Math.hypot(dx, dy) < 8) return IDLE;
    return { dx: Math.abs(dx) > 7 ? Math.sign(dx) : 0, dy: Math.abs(dy) > 7 ? Math.sign(dy) : 0, fire: false };
  }

  return {
    id,
    belief: () => sighting,
    think(world) {
      const me = world.tanks[side];
      if (!me || world.winner !== undefined) return IDLE;
      hear(world.events, world.time);

      if (swerve && world.time < swerve.until) return { dx: swerve.dx, dy: swerve.dy, fire: false };
      swerve = null;
      const incoming = threat(world, me);
      if (incoming) {
        swerve = { ...incoming, until: world.time + 0.32 };
        return { ...incoming, fire: false };
      }

      if (world.time < nextLook) return { ...held, fire: false };
      nextLook = world.time + temper.reaction * (0.75 + rng.float() * 0.5);
      perceive(world, me);
      misjudged = { x: (rng.float() * 2 - 1) * temper.eyesight, y: (rng.float() * 2 - 1) * temper.eyesight };
      const known = estimate(world.time);
      const target = known && { x: known.x + misjudged.x, y: known.y + misjudged.y };

      if (world.time >= nextPlan || !goal) {
        nextPlan = world.time + REPLAN_EVERY * (0.8 + rng.float() * 0.4);
        const fromMe = roadDistances(world, me);
        goal = choosePlace(world, me, target, fromMe);
        road = roadDistances(world, goal);
      }

      let controls = steer(me);

      if (target) {
        const shot = bestShot(world, me, aimPoint(target, me, sighting));
        const facing = Math.abs(Math.atan2(Math.sin(shot.heading - me.heading), Math.cos(shot.heading - me.heading)));
        const tight = TANK_RADIUS * temper.trigger;
        const slip = rng.float() < temper.slips;
        const good = shot.miss < tight || (slip && shot.miss < tight * 2.5);
        const atGoal = !goal || Math.hypot(goal.x - me.x, goal.y - me.y) < CELL * 0.8;
        if (good && (atGoal || id === "aggressive" || shot.miss < tight * 0.5)) {
          if (facing < 0.08) {
            const ready = me.reload <= 0 && world.time - lastShot > temper.hesitation;
            if (ready) lastShot = world.time;
            controls = { dx: 0, dy: 0, fire: ready };
          } else {
            // Swing round to the firing heading; holding a direction is how a tank turns.
            controls = { dx: Math.round(Math.cos(shot.heading)), dy: Math.round(Math.sin(shot.heading)), fire: false };
          }
        }
      }
      held = controls;
      return controls;
    },
  };
}

/** Leads a moving target by the time a shell takes to reach it, as far as the commander saw it moving. */
function aimPoint(target: Point, me: Point, seen: Sighting | null): Point {
  if (!seen) return target;
  const flight = Math.hypot(target.x - me.x, target.y - me.y) / SHELL_SPEED;
  return { x: target.x + seen.vx * flight, y: target.y + seen.vy * flight };
}

const aligned = (a: Point, b: Point) => {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  const near = TANK_RADIUS * 1.2;
  return dx < near || dy < near || Math.abs(dx - dy) < near * 1.4;
};

const cellIndexOf = (p: Point) => Math.floor(p.y / CELL) * COLS + Math.floor(p.x / CELL);

