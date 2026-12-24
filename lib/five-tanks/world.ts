import { CELL, COLS, FIELD_H, FIELD_W, ROWS, tileAt, type Arena, type Point } from "./arenas";

/*
 * The battle itself: two tanks at a time, five a side, shells that fly in
 * the eight directions a tank can face, brick that cracks and returns a
 * shell, wrecks that burn for a while where a tank died. Pure and
 * deterministic: `stepWorld` moves everything on by one fixed tick from the
 * two sides' controls, and leaves behind the events the screen and the
 * sound play out.
 */

export type Side = 0 | 1;

export const TICK = 1 / 120;
export const TANKS_PER_SIDE = 5;

export const TANK_RADIUS = 24;
export const TANK_SPEED = 190;
/** Radians a second: a tank swings round to a new heading in about a fifth of a second. */
export const TURN_RATE = 11;
export const SHELL_SPEED = 760;
export const SHELL_RADIUS = 5;
const SHELL_LIFE = 3.2;
const RELOAD = 0.42;
const RESPAWN_DELAY = 1.6;
const SHIELD = 1.6;
export const BRICK_HP = 3;
const WRECK_BURNS = 11;
/** How far ahead of the hull a shell leaves the barrel. */
const MUZZLE = 34;

export type Rules = {
  /** How many times a shell may glance off brick or the field's edge before it is spent. */
  bounces: number;
  /** "stop": a shell that reaches the field's edge is gone, as in 1982. "bounce": the edge returns it like brick. */
  edges: "stop" | "bounce";
};

export const RULES_CLASSIC: Rules = { bounces: 0, edges: "stop" };
export const RULES_ARENA: Rules = { bounces: 1, edges: "bounce" };

export type Controls = {
  /** The direction held, each -1, 0 or 1. */
  dx: number;
  dy: number;
  fire: boolean;
};

export const IDLE: Controls = { dx: 0, dy: 0, fire: false };

export type Tank = {
  side: Side;
  x: number;
  y: number;
  /** Radians, 0 facing right, growing clockwise (screen y points down). */
  heading: number;
  /** Where the held direction is swinging the hull to. */
  wantHeading: number;
  moving: boolean;
  /** Distance driven, for the treads' animation and the track marks. */
  odometer: number;
  reload: number;
  shield: number;
  /** Seconds since the last shot, for the barrel's recoil. */
  sinceShot: number;
};

export type Shell = {
  id: number;
  side: Side;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bounces: number;
  life: number;
  /** A shell may hit its own tank only once it has glanced off something. */
  armedAgainstOwner: boolean;
};

export type Wreck = { side: Side; x: number; y: number; heading: number; burning: number; at: number };

export type WorldEvent =
  | { kind: "fire"; side: Side; x: number; y: number; heading: number }
  | { kind: "bounce"; x: number; y: number; side: Side; off: "brick" | "edge" }
  | { kind: "brick-crack"; col: number; row: number; hp: number }
  | { kind: "brick-break"; col: number; row: number }
  | { kind: "spent"; x: number; y: number }
  | { kind: "shells-meet"; x: number; y: number }
  | { kind: "wreck-hit"; x: number; y: number }
  | { kind: "destroyed"; side: Side; by: Side; x: number; y: number; heading: number; bankShot: boolean; ownShell: boolean }
  | { kind: "roll-in"; side: Side; x: number; y: number }
  | { kind: "over"; winner: Side | null };

/** `ownHits`: times the side's own shell, back off a wall, took its own tank. */
export type SideStats = { fired: number; hits: number; bankHits: number; bricks: number; lost: number; ownHits: number };

export type World = {
  arena: Arena;
  rules: Rules;
  time: number;
  /** The tank in play for each side; null while the next one waits to roll in. */
  tanks: [Tank | null, Tank | null];
  /** Tanks each side still has, the one in play included. */
  left: [number, number];
  respawnIn: [number, number];
  shells: Shell[];
  bricks: number[];
  wrecks: Wreck[];
  stats: [SideStats, SideStats];
  /** Shells that met in the air and stopped each other. */
  shellsMet: number;
  /** When a tank was last lost, either side's: the commanders grow bolder the longer it has been. */
  lastLossAt: number;
  winner: Side | null | undefined;
  nextShellId: number;
  events: WorldEvent[];
};

const freshStats = (): SideStats => ({ fired: 0, hits: 0, bankHits: 0, bricks: 0, lost: 0, ownHits: 0 });

const angleTo = (dx: number, dy: number) => Math.atan2(dy, dx);
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Each side's tanks face across the field when they roll in. */
const startHeading = (side: Side) => (side === 0 ? 0 : Math.PI);

function newTank(side: Side, at: Point): Tank {
  const heading = startHeading(side);
  return { side, x: at.x, y: at.y, heading, wantHeading: heading, moving: false, odometer: 0, reload: 0.3, shield: SHIELD, sinceShot: 9 };
}

export function startWorld(arena: Arena, rules: Rules): World {
  return {
    arena,
    rules,
    time: 0,
    tanks: [newTank(0, arena.spawns[0][0]), newTank(1, arena.spawns[1][0])],
    left: [TANKS_PER_SIDE, TANKS_PER_SIDE],
    respawnIn: [0, 0],
    shells: [],
    bricks: arena.tiles.map((tile) => (tile === "brick" ? BRICK_HP : 0)),
    wrecks: [],
    stats: [freshStats(), freshStats()],
    shellsMet: 0,
    lastLossAt: 0,
    winner: undefined,
    nextShellId: 1,
    events: [],
  };
}

/* ---------- What stands where ---------- */

/** Brick still standing, water, or a burning wreck: what a tank cannot drive through. */
export function blocksTank(world: World, col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return true;
  const tile = tileAt(world.arena, col, row);
  if (tile === "water") return true;
  return tile === "brick" && world.bricks[row * COLS + col] > 0;
}

export function brickStanding(world: World, col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
  return tileAt(world.arena, col, row) === "brick" && world.bricks[row * COLS + col] > 0;
}

const WRECK_RADIUS = 22;

function pushOutOfBox(tank: Tank, left: number, top: number, size: number) {
  const nearestX = Math.max(left, Math.min(tank.x, left + size));
  const nearestY = Math.max(top, Math.min(tank.y, top + size));
  const dx = tank.x - nearestX;
  const dy = tank.y - nearestY;
  const distance = Math.hypot(dx, dy);
  if (distance >= TANK_RADIUS) return;
  if (distance === 0) {
    tank.y = top - TANK_RADIUS;
    return;
  }
  const push = TANK_RADIUS - distance;
  tank.x += (dx / distance) * push;
  tank.y += (dy / distance) * push;
}

function pushOutOfCircle(tank: Tank, x: number, y: number, radius: number) {
  const dx = tank.x - x;
  const dy = tank.y - y;
  const distance = Math.hypot(dx, dy) || 0.001;
  const reach = TANK_RADIUS + radius;
  if (distance >= reach) return;
  tank.x += (dx / distance) * (reach - distance);
  tank.y += (dy / distance) * (reach - distance);
}

function keepTankClear(world: World, tank: Tank) {
  tank.x = Math.max(TANK_RADIUS, Math.min(FIELD_W - TANK_RADIUS, tank.x));
  tank.y = Math.max(TANK_RADIUS, Math.min(FIELD_H - TANK_RADIUS, tank.y));
  const col = Math.floor(tank.x / CELL);
  const row = Math.floor(tank.y / CELL);
  for (let r = row - 1; r <= row + 1; r++)
    for (let c = col - 1; c <= col + 1; c++) if (blocksTank(world, c, r) && c >= 0 && r >= 0 && c < COLS && r < ROWS) pushOutOfBox(tank, c * CELL, r * CELL, CELL);
  for (const wreck of world.wrecks) if (wreck.burning > 0) pushOutOfCircle(tank, wreck.x, wreck.y, WRECK_RADIUS);
}

/* ---------- Driving ---------- */

function drive(world: World, tank: Tank, controls: Controls, dt: number) {
  const dx = Math.sign(controls.dx);
  const dy = Math.sign(controls.dy);
  tank.moving = false;
  if (dx === 0 && dy === 0) return;
  tank.wantHeading = angleTo(dx, dy);
  const turn = wrapAngle(tank.wantHeading - tank.heading);
  const most = TURN_RATE * dt;
  tank.heading = Math.abs(turn) <= most ? tank.wantHeading : wrapAngle(tank.heading + Math.sign(turn) * most);
  // It drives only once it faces close to where it was asked to go: no crabbing sideways.
  if (Math.abs(turn) > 0.6) return;
  const before = { x: tank.x, y: tank.y };
  tank.x += Math.cos(tank.heading) * TANK_SPEED * dt;
  tank.y += Math.sin(tank.heading) * TANK_SPEED * dt;
  keepTankClear(world, tank);
  const other = world.tanks[tank.side === 0 ? 1 : 0];
  if (other) pushOutOfCircle(tank, other.x, other.y, TANK_RADIUS);
  keepTankClear(world, tank);
  const moved = Math.hypot(tank.x - before.x, tank.y - before.y);
  tank.odometer += moved;
  tank.moving = moved > 0.05;
}

function tryFire(world: World, tank: Tank) {
  if (tank.reload > 0) return;
  if (world.shells.some((shell) => shell.side === tank.side)) return;
  // A shell can only leave along the way the hull points, and it points one of eight ways once it has settled.
  const heading = Math.round(tank.heading / (Math.PI / 4)) * (Math.PI / 4);
  const x = tank.x + Math.cos(heading) * MUZZLE;
  const y = tank.y + Math.sin(heading) * MUZZLE;
  tank.reload = RELOAD;
  tank.sinceShot = 0;
  tank.shield = 0;
  world.stats[tank.side].fired++;
  world.events.push({ kind: "fire", side: tank.side, x, y, heading });
  const shell: Shell = { id: world.nextShellId++, side: tank.side, x: tank.x, y: tank.y, vx: Math.cos(heading) * SHELL_SPEED, vy: Math.sin(heading) * SHELL_SPEED, bounces: 0, life: SHELL_LIFE, armedAgainstOwner: false };
  // The shell is fired from inside the hull; carry it out to the muzzle so a wall the barrel touches still counts.
  moveShell(world, shell, MUZZLE / SHELL_SPEED);
  if (shell.life > 0) world.shells.push(shell);
}

/* ---------- Shells ---------- */

function spend(world: World, shell: Shell) {
  shell.life = 0;
  world.events.push({ kind: "spent", x: shell.x, y: shell.y });
}

function hitBrick(world: World, shell: Shell, col: number, row: number) {
  const index = row * COLS + col;
  world.bricks[index] -= 1;
  if (world.bricks[index] <= 0) {
    world.stats[shell.side].bricks++;
    world.events.push({ kind: "brick-break", col, row });
    spend(world, shell);
    return;
  }
  world.events.push({ kind: "brick-crack", col, row, hp: world.bricks[index] });
}

/** Reverses the shell off whichever faces of the cell it crossed into. */
function bounceOffCell(world: World, shell: Shell, fromX: number, fromY: number, col: number, row: number): boolean {
  const fromCol = Math.floor(fromX / CELL);
  const fromRow = Math.floor(fromY / CELL);
  let flipped = false;
  if (fromCol !== col && !brickStanding(world, col, fromRow)) {
    shell.vx = -shell.vx;
    flipped = true;
  }
  if (fromRow !== row && !brickStanding(world, fromCol, row)) {
    shell.vy = -shell.vy;
    flipped = true;
  }
  if (!flipped) {
    shell.vx = -shell.vx;
    shell.vy = -shell.vy;
  }
  shell.x = fromX;
  shell.y = fromY;
  return true;
}

function glance(world: World, shell: Shell, off: "brick" | "edge"): boolean {
  if (shell.bounces >= world.rules.bounces) return false;
  shell.bounces++;
  shell.armedAgainstOwner = true;
  world.events.push({ kind: "bounce", x: shell.x, y: shell.y, side: shell.side, off });
  return true;
}

function moveShell(world: World, shell: Shell, dt: number) {
  // Small steps, so a fast shell cannot skip over the corner of a wall.
  const steps = Math.max(1, Math.ceil((SHELL_SPEED * dt) / 10));
  const slice = dt / steps;
  for (let i = 0; i < steps && shell.life > 0; i++) {
    const fromX = shell.x;
    const fromY = shell.y;
    shell.x += shell.vx * slice;
    shell.y += shell.vy * slice;

    if (shell.x < 0 || shell.x > FIELD_W || shell.y < 0 || shell.y > FIELD_H) {
      if (world.rules.edges === "bounce" && glance(world, shell, "edge")) {
        if (shell.x < 0 || shell.x > FIELD_W) shell.vx = -shell.vx;
        if (shell.y < 0 || shell.y > FIELD_H) shell.vy = -shell.vy;
        shell.x = fromX;
        shell.y = fromY;
      } else {
        shell.x = Math.max(0, Math.min(FIELD_W, shell.x));
        shell.y = Math.max(0, Math.min(FIELD_H, shell.y));
        spend(world, shell);
      }
      continue;
    }

    const col = Math.floor(shell.x / CELL);
    const row = Math.floor(shell.y / CELL);
    if (brickStanding(world, col, row)) {
      hitBrick(world, shell, col, row);
      if (shell.life <= 0) continue;
      if (glance(world, shell, "brick")) bounceOffCell(world, shell, fromX, fromY, col, row);
      else spend(world, shell);
      continue;
    }

    for (const wreck of world.wrecks) {
      if (wreck.burning > 0 && Math.hypot(shell.x - wreck.x, shell.y - wreck.y) < WRECK_RADIUS) {
        world.events.push({ kind: "wreck-hit", x: shell.x, y: shell.y });
        shell.life = 0;
        break;
      }
    }
    if (shell.life <= 0) continue;

    for (const tank of world.tanks) {
      if (!tank) continue;
      if (tank.side === shell.side && !shell.armedAgainstOwner) continue;
      if (Math.hypot(shell.x - tank.x, shell.y - tank.y) > TANK_RADIUS + SHELL_RADIUS) continue;
      shell.life = 0;
      if (tank.shield > 0) {
        world.events.push({ kind: "spent", x: shell.x, y: shell.y });
      } else {
        destroy(world, tank, shell);
      }
      break;
    }
  }
}

function shellsMeet(world: World) {
  const [a, b] = [world.shells.find((s) => s.side === 0 && s.life > 0), world.shells.find((s) => s.side === 1 && s.life > 0)];
  if (!a || !b) return;
  if (Math.hypot(a.x - b.x, a.y - b.y) > SHELL_RADIUS * 3) return;
  a.life = 0;
  b.life = 0;
  world.shellsMet++;
  world.events.push({ kind: "shells-meet", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
}

/* ---------- Losing a tank ---------- */

function destroy(world: World, tank: Tank, shell: Shell) {
  const ownShell = shell.side === tank.side;
  const by: Side = ownShell ? (tank.side === 0 ? 1 : 0) : shell.side;
  if (ownShell) world.stats[tank.side].ownHits++;
  else {
    world.stats[shell.side].hits++;
    if (shell.bounces > 0) world.stats[shell.side].bankHits++;
  }
  world.stats[tank.side].lost++;
  world.lastLossAt = world.time;
  world.left[tank.side]--;
  world.tanks[tank.side] = null;
  world.respawnIn[tank.side] = RESPAWN_DELAY;
  world.wrecks.push({ side: tank.side, x: tank.x, y: tank.y, heading: tank.heading, burning: WRECK_BURNS, at: world.time });
  world.events.push({ kind: "destroyed", side: tank.side, by, x: tank.x, y: tank.y, heading: tank.heading, bankShot: shell.bounces > 0, ownShell });
}

/** Of the side's places to roll in, the one farthest from the enemy and not blocked by a wreck. */
function rollInPoint(world: World, side: Side): Point {
  const enemy = world.tanks[side === 0 ? 1 : 0];
  const places = world.arena.spawns[side];
  const clear = places.filter((p) => !world.wrecks.some((w) => w.burning > 0 && Math.hypot(w.x - p.x, w.y - p.y) < TANK_RADIUS + WRECK_RADIUS));
  const choices = clear.length ? clear : places;
  if (!enemy) return choices[0];
  return choices.reduce((best, p) => (Math.hypot(p.x - enemy.x, p.y - enemy.y) > Math.hypot(best.x - enemy.x, best.y - enemy.y) ? p : best));
}

function settleOutcome(world: World) {
  if (world.winner !== undefined) return;
  const [a, b] = world.left;
  if (a > 0 && b > 0) return;
  world.winner = a > 0 ? 0 : b > 0 ? 1 : null;
  world.shells = [];
  world.events.push({ kind: "over", winner: world.winner });
}

/* ---------- One tick ---------- */

/** Moves the battle on by one tick. Events from earlier ticks are cleared first. */
export function stepWorld(world: World, controls: [Controls, Controls], dt = TICK): World {
  world.events = [];
  if (world.winner !== undefined) {
    for (const wreck of world.wrecks) wreck.burning = Math.max(0, wreck.burning - dt);
    return world;
  }
  world.time += dt;

  for (const side of [0, 1] as const) {
    const tank = world.tanks[side];
    if (tank) {
      tank.reload = Math.max(0, tank.reload - dt);
      tank.shield = Math.max(0, tank.shield - dt);
      tank.sinceShot += dt;
      drive(world, tank, controls[side], dt);
      if (controls[side].fire) tryFire(world, tank);
    } else if (world.left[side] > 0) {
      world.respawnIn[side] -= dt;
      if (world.respawnIn[side] <= 0) {
        const at = rollInPoint(world, side);
        world.tanks[side] = newTank(side, at);
        world.events.push({ kind: "roll-in", side, x: at.x, y: at.y });
      }
    }
  }

  for (const shell of world.shells) {
    moveShell(world, shell, dt);
    shell.life -= dt;
    if (shell.life <= 0 && shell.life > -dt) world.events.push({ kind: "spent", x: shell.x, y: shell.y });
  }
  shellsMeet(world);
  world.shells = world.shells.filter((shell) => shell.life > 0);
  for (const wreck of world.wrecks) wreck.burning = Math.max(0, wreck.burning - dt);
  settleOutcome(world);
  return world;
}

export const otherSide = (side: Side): Side => (side === 0 ? 1 : 0);
