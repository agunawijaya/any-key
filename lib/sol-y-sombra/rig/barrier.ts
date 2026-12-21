import { BURLADEROS, PLAZA, wallRadius } from "../plaza";
import { addScaled, clamp, flat, headingDir, normalize, sub, type Vec3 } from "./vec";

/*
 * The barrier, as the rig keeps to it: the one place that says where the
 * sand ends, and how a bull that meets the end of it is turned.
 *
 * The boards stand at `PLAZA.ring`; the four burladeros stand a little in
 * front of them; the bulls' door is a gap in the boards while it is open,
 * and boards like the rest while it is shut.
 *
 * The bull is measured as a box round its two steering points (the withers
 * and the hips, which is what the choreography moves): from its horn tips
 * ahead of the withers to its tail behind the hips, as wide as its barrel.
 * The box turns with the bull, so a bull running along the boards comes
 * closer to them than one facing them. People are a circle round the
 * middle of their feet.
 *
 * A run is planned whole before it starts (choreography.ts), so the bull
 * is steered here at planning time: where its line would carry it into
 * the boards it reads them a braking distance ahead, brakes, swings along
 * them on the side it was leaning to and runs on round them, then takes up
 * its line again once that leads back into open sand. A bull too fast to
 * turn in time slides along the boards instead of going through them (the
 * outward part of its motion taken away), and that is the hard knock. The
 * bull's rig (bull.ts) keeps the same rule as a last resort, whatever it
 * is cued.
 */

/**
 * The bull's body round its withers and hips, in metres, measured from the
 * rig's poses over whole afternoons (NOTES.md): the barrel, the legs, the
 * neck, and the head carried in line with the body at any height. The head
 * turned aside and the tail are softer: the boards stop the one and brush
 * the other (bull.ts).
 */
export const BULL_BODY = {
  /** From the withers forward to the horn tips and the muzzle. */
  ahead: 1.4,
  /** From the hips back over the haunches and the hind feet. */
  behind: 0.66,
  /** Half the width: the barrel, the legs, the chest turned into a turn. */
  half: 0.46,
};

/** The least room any part of the bull keeps from the boards: a knock, not a hole. */
export const BULL_SKIN = 0.04;

/** How much room a person takes round the middle of the feet: shoulders, elbows, a hand out for balance. */
export const PERSON_RADIUS = 0.42;

/** Half the bulls' door's opening, less a hand's breadth for its posts. */
const TORIL_HALF = PLAZA.torilWidth / 2 - 0.06;

/** Where a burladero's face stands, from the middle of the ring (its boards are 7 cm thick). */
export const BURLADERO_FACE = PLAZA.ring - BURLADEROS.standOff - 0.04;

/* ---------- Where the sand ends ---------- */

/** Whether a burladero stands at an azimuth: how far from the middle the first boards are there. */
export function barrierAt(azimuth: number): number {
  return burladeroAt(azimuth) === null ? PLAZA.ring : BURLADERO_FACE;
}

/** The burladero standing at an azimuth, if any. */
export function burladeroAt(azimuth: number): number | null {
  for (const at of BURLADEROS.azimuths) {
    const d = Math.atan2(Math.sin(azimuth - at), Math.cos(azimuth - at));
    if (Math.abs(d) < (BURLADEROS.width / 2 + 0.05) / BURLADERO_FACE) return at;
  }
  return null;
}

/**
 * How far a point on the sand is from the barrier in front of it (negative
 * once it is through). With the bulls' door open, its gap and the way behind
 * it to the pens are open ground: there a point is measured from the door's
 * posts instead.
 */
export function clearance(point: Vec3, torilOpen: boolean): number {
  const r = Math.hypot(point.x, point.z);
  const boards = barrierAt(Math.atan2(point.z, point.x)) - r;
  if (!torilOpen) return boards;
  const out = { x: Math.cos(PLAZA.torilAzimuth), z: Math.sin(PLAZA.torilAzimuth) };
  const along = point.x * out.x + point.z * out.z;
  if (along < PLAZA.ring - 1.5 || along > wallRadius() + 6) return boards;
  const across = Math.abs(point.z * out.x - point.x * out.z);
  return Math.max(boards, TORIL_HALF - across);
}

/** The outline of the bull's body round its withers and hips, as points on the sand, no more than a third of a metre apart. */
export function bullOutline(front: Vec3, rear: Vec3): Vec3[] {
  const axis = normalize(sub(flat(front), flat(rear)));
  const side = { x: -axis.z, y: 0, z: axis.x };
  const tip = addScaled(flat(front), axis, BULL_BODY.ahead);
  const tail = addScaled(flat(rear), axis, -BULL_BODY.behind);
  const length = Math.hypot(tip.x - tail.x, tip.z - tail.z);
  const steps = Math.ceil(length / 0.32);
  const points: Vec3[] = [tip, tail];
  for (let i = 0; i <= steps; i++) {
    const along = addScaled(tail, axis, (length * i) / steps);
    points.push(addScaled(along, side, BULL_BODY.half), addScaled(along, side, -BULL_BODY.half));
  }
  return points;
}

/** The least clearance of any part of the bull with its withers at `front` and its hips at `rear`. */
export function bullClearance(front: Vec3, rear: Vec3, torilOpen: boolean): number {
  let least = Infinity;
  for (const p of bullOutline(front, rear)) least = Math.min(least, clearance(p, torilOpen));
  return least;
}

/** Where the hips go when the withers move to `front`: they follow at the body's length, like a trailer. */
export function trailing(front: Vec3, rear: Vec3, bodyLength: number): Vec3 {
  return addScaled(front, normalize(sub(rear, front)), bodyLength);
}

/**
 * The last resort, for a bull cued into the boards: the withers are pulled
 * in from them just far enough for the body to clear, which takes away the
 * outward part of the motion and leaves the rest, so the bull slides along
 * the boards rather than through them. Returns the withers as they may be.
 */
export function slideAlongBoards(front: Vec3, rear: Vec3, bodyLength: number, torilOpen: boolean): Vec3 {
  let f = flat(front);
  for (let k = 0; k < 4; k++) {
    const c = bullClearance(f, trailing(f, rear, bodyLength), torilOpen);
    if (c >= BULL_SKIN - 1e-4) return f;
    // Inward along the barrier's normal at the withers, by what the body is over.
    f = addScaled(f, normalize(f), c - BULL_SKIN);
  }
  return f;
}

/* ---------- The bull meets the boards ---------- */

/** The rig's tick (choreography.ts plans in the same steps). */
const TICK = 1 / 240;
/** The gap a bull keeps from the boards as it runs on round them. */
const RUN_GAP = 0.32;
/** How hard a bull can turn (sideways acceleration) and brake, m/s². */
const TURN_GRIP = 9;
const BRAKE_GRIP = 8;
/** The pace it slows to along the boards while it turns. */
const ALONG_SPEED = 3;
/** How far ahead along its plan the bull looks to see whether the plan leads back into open sand. */
const REJOIN_LOOK = 2.6;
/** One run in this many, the bull is too intent on the cape to see the boards coming, and crashes into them. */
const LATE_ONE_IN = 4;
/** How much of its braking distance a bull that reads the boards late has left. */
const LATE_READ = 0.3;

/** The moment a run meets the boards, for the stage's thud and the crowd, and the bull's hook at them. */
export type BoardsMoment = {
  /** The tick the bull reads the boards and starts to turn off its line. */
  turnTick: number;
  /** The tick it comes closest to them. */
  tick: number;
  /** Where on the boards, nearest its head, then. */
  at: Vec3;
  /** How fast it was still carrying into them, m/s: under one a brush, over three a crash. */
  impact: number;
  /** Which side of the bull the boards are on: +1 its left, −1 its right. */
  side: number;
  /** Whether it hooks at them as it goes by. */
  hook: boolean;
  /** The burladero it met, if it was one rather than the planks. */
  burladero: number | null;
};

/** A run as the plan lays it out, tick by tick from the moment the bull sets off. */
export type PlannedRun = {
  front: Vec3[];
  speed: number[];
  /** Metres along the plan's path at each tick. */
  along: number[];
};

export type BoardsContext = {
  /** The hips when the run begins. */
  rear: Vec3;
  bodyLength: number;
  /** The plan's path, the speed it allows at each distance along it, and how quickly the bull may build speed. */
  pathAt: (s: number) => Vec3;
  pathLength: number;
  speedAt: (s: number) => number;
  accel: number;
  /** Ticks the bull stands before it sets off (the run's first ticks). */
  waitTicks: number;
  torilOpen: boolean;
  /** Which way to swing off boards met head-on: +1 left, −1 right (the bull's hooking side, if it has one). */
  lean: number;
  /** Chasing someone over the barrier, it reads the boards late every time. */
  intoTheBoards?: boolean;
};

/** The left of a direction on the sand (headings grow to the left). */
const leftOf = (d: Vec3): Vec3 => ({ x: d.z, y: 0, z: -d.x });

/** Turns a direction on the sand by an angle, to the left for a positive one. */
function turned(d: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const l = leftOf(d);
  return { x: d.x * c + l.x * s, y: 0, z: d.z * c + l.z * s };
}

/** The signed angle from one direction on the sand to another, positive to the left. */
function angleFrom(a: Vec3, b: Vec3) {
  const l = leftOf(a);
  return Math.atan2(b.x * l.x + b.z * l.z, b.x * a.x + b.z * a.z);
}

/** How far a body at `point` running along `dir` has to go before its nose would reach the boards (a ray against the barrier's circle). */
function toBoardsAhead(point: Vec3, dir: Vec3) {
  const b = point.x * dir.x + point.z * dir.z;
  const c = point.x * point.x + point.z * point.z - BURLADERO_FACE * BURLADERO_FACE;
  return -b + Math.sqrt(Math.max(0, b * b - c));
}

/**
 * Keeps a planned run off the boards. Where the plan never brings the bull
 * nearer them than the gap it likes to keep, the run comes back exactly as
 * planned. Otherwise, from a braking distance before the place, the bull is
 * steered: it turns along the boards on the side it already leans to (or
 * its own side, met head-on), slowing as it turns, runs on round them, and
 * takes up the plan again once it leads back out into open sand. The run
 * still ends where the plan's distance runs out.
 */
export function keepOffTheBoards(run: PlannedRun, ctx: BoardsContext): { run: PlannedRun; boards: BoardsMoment | null } {
  const n = run.front.length;
  if (!n) return { run, boards: null };
  const rears: Vec3[] = [];
  let rear = flat(ctx.rear);
  for (const f of run.front) rears.push((rear = trailing(f, rear, ctx.bodyLength)));
  const gaps = run.front.map((f, i) => bullClearance(f, rears[i], ctx.torilOpen));
  const hit = firstCloseCall(run, gaps, ctx.waitTicks);
  if (hit < 0) return { run, boards: null };
  const from = readingTick(run, hit, ctx.waitTicks, ctx.intoTheBoards ?? false);

  const front = run.front.slice(0, from + 1);
  const speed = run.speed.slice(0, from + 1);
  const along = run.along.slice(0, from + 1);
  let p = run.front[from];
  rear = rears[from];
  let v = run.speed[from];
  let s = run.along[from];
  let dir = normalize(sub(p, run.front[from - 1]), normalize(sub(p, rear)));
  const round = swingSide(run.front[hit], dir, ctx.lean);

  const moment = { closest: Infinity, tick: hit, impact: 0, head: p, dir };
  for (let guard = 0; s < ctx.pathLength - 0.004 && guard < 60 * 240; guard++) {
    const normal = normalize(p);
    const want = wantedWay(p, rear, dir, s, round, ctx);
    const off = angleFrom(dir, want);
    dir = turned(dir, Math.sign(off) * Math.min(Math.abs(off), (TURN_GRIP / Math.max(v, 0.8)) * TICK));
    // It slows hard while it is still turning, and never carries more speed than it could shed before the boards ahead.
    let cap = ctx.speedAt(s);
    if (Math.abs(off) > 0.25) cap = Math.min(cap, Math.max(ALONG_SPEED, v - BRAKE_GRIP * TICK));
    const ahead = toBoardsAhead(addScaled(p, dir, BULL_BODY.ahead), dir);
    cap = Math.min(cap, Math.sqrt(2 * BRAKE_GRIP * Math.max(0, ahead - 0.15)) + ALONG_SPEED / 2);
    // Its legs build speed only so fast, and its grip on the sand sheds it only so fast.
    v = clamp(cap, Math.max(0, v - BRAKE_GRIP * TICK), v + ctx.accel * TICK);
    // Too fast to have turned in time, it slides along the boards: the knock.
    const next = slideAlongBoards(addScaled(p, dir, v * TICK), rear, ctx.bodyLength, ctx.torilOpen);
    const moved = sub(next, p);
    const step = Math.hypot(moved.x, moved.z);
    if (step > 1e-6) dir = normalize(moved);
    rear = trailing(next, rear, ctx.bodyLength);
    p = next;
    s += step;
    v = step / TICK;
    front.push(p);
    speed.push(v);
    along.push(s);
    const nowGap = bullClearance(p, rear, ctx.torilOpen);
    if (nowGap < 0.6) moment.impact = Math.max(moment.impact, (moved.x * normal.x + moved.z * normal.z) / TICK);
    if (nowGap < moment.closest) {
      moment.closest = nowGap;
      moment.tick = front.length - 1;
      moment.head = addScaled(p, dir, BULL_BODY.ahead);
      moment.dir = dir;
    }
    if (v < 0.02 && ctx.speedAt(s) < 0.05) break;
  }

  const az = Math.atan2(moment.head.z, moment.head.x);
  const burladero = burladeroAt(az);
  const normalThen = normalize(front[moment.tick]);
  return {
    run: { front, speed, along },
    boards: {
      turnTick: from,
      tick: moment.tick,
      at: { x: Math.cos(az) * barrierAt(az), y: 0, z: Math.sin(az) * barrierAt(az) },
      impact: moment.impact,
      side: normalThen.x * leftOf(moment.dir).x + normalThen.z * leftOf(moment.dir).z >= 0 ? 1 : -1,
      hook: moment.closest < 0.45 && (moment.impact > 1.2 || burladero !== null),
      burladero,
    },
  };
}

/** The first tick the bull, moving, closes on the boards nearer than it likes; −1 if it never does. */
function firstCloseCall(run: PlannedRun, gaps: number[], waitTicks: number) {
  for (let i = Math.max(1, waitTicks); i < run.front.length; i++) if (gaps[i] < RUN_GAP && gaps[i] < gaps[i - 1] - 1e-6 && run.speed[i] > 0.15) return i;
  return -1;
}

/** The tick the bull reads the boards: a braking distance before it would be too near them, at the speed it has then; now and then, too late. */
function readingTick(run: PlannedRun, hit: number, waitTicks: number, intoTheBoards: boolean) {
  const reads = intoTheBoards || readsLate(run.front[hit]) ? LATE_READ : 1;
  let from = hit;
  while (from > Math.max(1, waitTicks)) {
    const v = run.speed[from];
    if (run.along[hit] - run.along[from] >= ((v * v) / (2 * BRAKE_GRIP) + 0.5) * reads) break;
    from--;
  }
  return from;
}

/** Which way round the ring the bull swings off the boards at `at`: the way it is already going along them, or, met head-on, its own side. */
function swingSide(at: Vec3, dir: Vec3, lean: number) {
  const out = normalize(at);
  const tangent = { x: -out.z, y: 0, z: out.x };
  const along = tangent.x * dir.x + tangent.z * dir.z;
  if (Math.abs(along) > 0.2) return Math.sign(along);
  return Math.sign(tangent.x * leftOf(dir).x + tangent.z * leftOf(dir).z) * Math.sign(lean || 1);
}

/**
 * Which way the bull wants to go this tick: round the boards, angled in when
 * nearer them than the gap it likes and out towards them when further; or
 * back to its plan, once the plan leads into open sand.
 */
function wantedWay(p: Vec3, rear: Vec3, dir: Vec3, s: number, round: number, ctx: BoardsContext): Vec3 {
  const normal = normalize(p);
  const goal = ctx.pathAt(Math.min(ctx.pathLength, s + REJOIN_LOOK));
  const toGoal = normalize(sub(goal, p), dir);
  const goalOpen = bullClearance(goal, addScaled(goal, toGoal, -ctx.bodyLength), ctx.torilOpen) > RUN_GAP + 0.15;
  if (goalOpen && toGoal.x * normal.x + toGoal.z * normal.z < 0.3) return toGoal;
  const tilt = clamp((RUN_GAP - bullClearance(p, rear, ctx.torilOpen)) * 2, -0.35, 0.9);
  const roundBoards = { x: -normal.z * round, z: normal.x * round };
  return normalize({ x: roundBoards.x * Math.cos(tilt) - normal.x * Math.sin(tilt), y: 0, z: roundBoards.z * Math.cos(tilt) - normal.z * Math.sin(tilt) });
}

/**
 * Whether the bull reads the boards late on this run: a steady pick from
 * where on the sand it meets them, so a seeded afternoon plays the same.
 */
function readsLate(at: Vec3) {
  const x = Math.sin(at.x * 12.9898 + at.z * 78.233) * 43758.5453;
  return Math.floor((x - Math.floor(x)) * LATE_ONE_IN) === 0;
}

/**
 * A turn on the hindquarters from `heading` by `turn`, the short way round
 * unless that would swing the head into the boards; then the long way.
 */
export function turnClearOfBoards(rear: Vec3, heading: number, turn: number, bodyLength: number, torilOpen: boolean): number {
  const worst = (by: number) => {
    let least = Infinity;
    for (let k = 1; k <= 16; k++) least = Math.min(least, bullClearance(addScaled(rear, headingDir(heading + (by * k) / 16), bodyLength), rear, torilOpen));
    return least;
  };
  const short = worst(turn);
  if (short >= BULL_SKIN) return turn;
  const long = turn - Math.sign(turn || 1) * Math.PI * 2;
  return worst(long) > short ? long : turn;
}

/* ---------- People ---------- */

/**
 * A spot for a person, pulled in from the barrier if it lies closer to it
 * than `margin` (or beyond it): a person may stand by the boards, never in them.
 */
export function personSpot(point: Vec3, margin = PERSON_RADIUS): Vec3 {
  const r = Math.hypot(point.x, point.z);
  const limit = barrierAt(Math.atan2(point.z, point.x)) - margin;
  return r <= limit ? flat(point) : { x: (point.x * limit) / r, y: 0, z: (point.z * limit) / r };
}
