import { PLAZA } from "../plaza";
import { bookLeap, bookRun, leapIntent, runIntent, type Leap, type Run } from "./athletics";
import { BULL_BODY } from "./barrier";
import type { Bull, BullDrive, BullPose } from "./bull";
import type { BullAct } from "./bullActs";
import { boardsHook, planTrack, restIntent, TICK, TWO_HAND_GRIP, type Grip, type Track } from "./choreography";
import { bookRoute, Footwork, type Side } from "./feet";
import { STAND_HEIGHT, type Intent } from "./human";
import type { Act, ActInput, Torero } from "./torero";
import { add, addScaled, angleDelta, bump, clamp, flat, flatDistance, headingDir, headingOf, local, mix, normalize, scale, smootherstep, sub, type Vec3 } from "./vec";

/*
 * The Course Camarguaise on the sand: the raset. A raseteur in white runs a
 * curve that crosses in front of the bull's head at the instant it lunges,
 * reaches across its forehead with the hook in his hand and takes the
 * rosette (the cocarde) from between the horns, sprints on to the barrier
 * and vaults it, the bull at his heels. The bull follows him into the
 * boards and hooks at the planks where he went over: the coup de barrière.
 *
 * Planned whole when it begins, like a pass: the bull's charge first, then
 * the raseteur's run, timed so that he crosses its head as it comes. Over
 * the barrier the raseteur is the one exception the barrier allows, and
 * only for people: he says so (`overTheBarrier`).
 */

/** The bulls' attributes: the rosette between the horns, a tassel at the base of each, a string wound round each. */
export type AttributeId = "cocarde" | "gland" | "ficelle";

/** Where the attributes sit on a bull, from its pose: the rosette on the forehead between the horns, the tassels and strings at the horns' roots. */
export function attributePoints(pose: BullPose) {
  const cocarde = local(pose.poll, pose.headQ, 0.1, 0.07, 0);
  const glands = pose.horns.map((horn) => add(horn[1], { x: 0, y: -0.05, z: 0 }));
  const ficelles = pose.horns.map((horn) => [horn[0], horn[1], horn[2]]);
  return { cocarde, glands, ficelles };
}

/** How fast a raseteur sprints, m/s. */
const RASET_SPEED = 7;
/** How far in front of the bull's head the raseteur's body passes as he reaches across it. */
const CROSSING_GAP = 0.68;
/** How long the hand takes to reach out for the rosette before the crossing, and to sweep it away after. */
const REACH = 0.42;
const SWEEP = 0.28;

/** The tip of the hook, a hand's length beyond the fist that holds it. */
export function hookTip(skeleton: { gripL: Vec3; gripR: Vec3; wristL: Vec3; wristR: Vec3 }, side: Side): Vec3 {
  const grip = side === "L" ? skeleton.gripL : skeleton.gripR;
  const wrist = side === "L" ? skeleton.wristL : skeleton.wristR;
  return addScaled(grip, normalize(sub(grip, wrist)), 0.15);
}

const NO_GRIP: Grip = { ...TWO_HAND_GRIP, rightHold: 0, leftHold: 0 };

export type RasetOptions = {
  /** Whether the hook takes the rosette (the engine decides; the Arena may change it until the snatch). */
  takes?: boolean;
  /** Whether the bull follows him hard into the boards, or pulls up short of them. */
  coup?: boolean;
  /** The bull will go over the boards after him: he runs for boards well away from the bulls' door. */
  awayFromDoor?: boolean;
};

export class Raset implements Act, BullAct {
  /** Whether the hook takes the rosette: settled by the snatch. */
  takes: boolean;
  /** The raseteur's act holds once he has landed and shown the rosette; the beat ends when the bull has settled. */
  readonly until = Infinity;
  readonly track: Track;
  /** When the hook passes the rosette. */
  readonly snatchTime: number;
  /** The run to the barrier and the vault over it. */
  readonly run: Run;
  readonly vault: Leap;
  /** The point on the barrier he goes over, and where he lands in the passage behind it. */
  readonly barrierPoint: Vec3;
  readonly landing: Vec3;
  /** The hand that holds the hook: the one on the bull's side as he crosses. */
  readonly hand: Side;
  /** When the whole raset has played out: he has landed and the bull has come to a stand. */
  readonly over: number;
  private readonly startTick: number;
  private readonly outward: Vec3;
  private readonly runDirection: Vec3;

  constructor(
    private readonly raseteur: Torero,
    bull: Bull,
    readonly start: number,
    options: RasetOptions = {},
  ) {
    this.takes = options.takes ?? true;
    const coup = options.coup ?? true;
    const B = flat(bull.front);
    const F = headingDir(bull.heading);
    const line = rasetLine(bull, options.awayFromDoor, raseteur.feet.finalCentre());
    const T = line.across;
    this.runDirection = T;
    this.barrierPoint = line.boards;
    this.outward = normalize(this.barrierPoint);
    // The feet are highest a little after half way through a leap: he takes off further from the boards than he lands behind them.
    const takeoff = addScaled(this.barrierPoint, this.outward, -1.2);
    this.landing = addScaled(this.barrierPoint, this.outward, 0.9);

    // The bull: a lunge at him as he crosses, then after him to the boards, or pulling up short of them.
    const end = coup ? addScaled(this.barrierPoint, T, 0.4) : addScaled(addScaled(this.barrierPoint, T, 0.8), this.outward, -3.6);
    const chase = [B, addScaled(B, F, 1.1), addScaled(addScaled(B, F, 1.9), T, 1.4), end];
    const plan = (waitTicks: number) =>
      planTrack({
        points: chase,
        rear: bull.rear,
        heading: bull.heading,
        waitTicks,
        topSpeed: 6.1,
        slowAt: null,
        slowSpeed: 6.1,
        accel: 6.5,
        decel: coup ? 2.5 : 4,
        face: null,
        intoTheBoards: coup,
      });
    let track = plan(Math.round(0.6 / TICK));
    const crossingTick = (t: Track, from: number) => {
      const head0 = headOf(t, from);
      for (let k = from; k < t.front.length; k++) if (flatDistance(headOf(t, k), head0) >= 0.75) return k;
      return t.stopTick;
    };
    let wait = Math.round(0.6 / TICK);
    let k = crossingTick(track, wait);
    const crossing = addScaled(headOf(track, k), F, CROSSING_GAP);
    // He comes in on a line across the bull's, from a few strides back, and runs on to the barrier.
    const here = raseteur.feet.finalCentre();
    // In along the line from a few strides back, unless he is already past that point: then straight to the crossing.
    const leadIn = addScaled(crossing, T, -2.4);
    const behindLeadIn = (leadIn.x - here.x) * T.x + (leadIn.z - here.z) * T.z > 0.8;
    const route = behindLeadIn ? [here, leadIn, crossing, takeoff] : [here, crossing, takeoff];
    const timeToCross = (run: Run) => {
      let best = Infinity;
      let at = run.start;
      for (let t = run.start; t <= run.end; t += TICK * 4) {
        const d = flatDistance(run.at(t), crossing);
        if (d < best) {
          best = d;
          at = t;
        }
      }
      return at - run.start;
    };
    const trial = bookRun(new Footwork(raseteur.feet.finalPlant("L"), raseteur.feet.finalPlant("R")), route, 0, RASET_SPEED);
    const lead = timeToCross(trial);
    // If he would have to set off before now, the bull waits for him.
    const runStart = start + k * TICK - lead;
    if (runStart < start + 0.2) {
      wait += Math.round((start + 0.2 - runStart) / TICK);
      track = plan(wait);
      k = crossingTick(track, wait);
    }
    this.track = track;
    this.startTick = Math.round(start / TICK);
    this.snatchTime = start + k * TICK;
    this.run = bookRun(raseteur.feet, route, this.snatchTime - lead, RASET_SPEED);
    this.vault = bookLeap(raseteur.feet, this.run.end - 0.1, this.landing, headingOf(this.outward), 0.95, 0.7, 0.14);
    // The hook in the hand on the bull's side as he passes its head.
    const right = { x: Math.sin(headingOf(T)), y: 0, z: Math.cos(headingOf(T)) };
    this.hand = right.x * -F.x + right.z * -F.z > 0 ? "R" : "L";
    raseteur.hookHand = this.hand;
    this.over = Math.max(this.vault.end + 1.2, start + track.front.length * TICK + 0.6);
  }

  /** Whether he is going over the barrier or standing behind it, where the barrier allows people and only them. */
  overTheBarrier(time: number) {
    return time >= this.vault.start;
  }

  private look(input: ActInput, time: number): Vec3 {
    if (time < this.snatchTime + 0.1) return add(input.bullHead, { x: 0, y: 0.2, z: 0 });
    if (time < this.vault.land) return add(this.barrierPoint, { x: 0, y: 1.2, z: 0 });
    // Over, he turns to the stands with the rosette held high.
    return add(addScaled(this.landing, this.outward, -12), { x: 0, y: 4, z: 0 });
  }

  intent(input: ActInput): Intent {
    const time = input.time;
    const look = this.look(input, time);
    if (time < this.vault.start) return this.running(input, time, look);
    if (time < this.vault.land + 0.1) return this.vaulting(input, time, look);
    return this.showing(input, time, look);
  }

  /** The run: arms pumping, then the hook hand reaching across the forehead and sweeping the rosette away. */
  private running(input: ActInput, time: number, look: Vec3): Intent {
    const reachFrom = this.snatchTime - REACH;
    const reaching = time > reachFrom && time < this.snatchTime + SWEEP + 0.5;
    const intent = runIntent(this.run, time, look, reaching ? this.hand : null);
    if (!reaching) return intent;
    const side = this.hand === "R" ? 1 : -1;
    const rosette = attributePoints(input.bull).cocarde;
    const heading = this.run.heading(time);
    const rightDir = { x: Math.sin(heading), y: 0, z: Math.cos(heading) };
    const shoulder = add(add(this.run.at(time), { x: 0, y: 1.36, z: 0 }), scale(rightDir, 0.18 * side));
    let hand: Vec3;
    if (time < this.snatchTime) {
      // Reaching out: the hook goes for the rosette, the arm straightening.
      const u = smootherstep(reachFrom, this.snatchTime, time);
      const cocked = addScaled(add(shoulder, { x: 0, y: -0.25, z: 0 }), headingDir(heading), 0.15);
      hand = add(mixPoint(cocked, rosette, u), scale(rightDir, -0.05 * side));
    } else {
      // The sweep: across the forehead and up, pulling the rosette with it; then the arm stays high.
      const u = smootherstep(this.snatchTime, this.snatchTime + SWEEP, time);
      const up = add(shoulder, { x: 0, y: 0.5, z: 0 });
      hand = mixPoint(rosette, addScaled(up, this.runDirection, 0.15), u);
    }
    // The hook is a hand's length beyond the wrist, and the hand droops a little: the wrist stops short of the rosette and a touch above it.
    hand = add(addScaled(hand, normalize(sub(hand, shoulder)), -0.2), { x: 0, y: 0.06, z: 0 });
    const reached = { ...intent, chestTurn: 0.25 * side * bump(clamp((time - reachFrom) / (REACH + SWEEP), 0, 1)) };
    return side > 0
      ? { ...reached, handR: hand, elbowR: normalize(add(rightDir, { x: 0, y: -0.6, z: 0 })) }
      : { ...reached, handL: hand, elbowL: normalize(add(scale(rightDir, -1), { x: 0, y: -0.6, z: 0 })) };
  }

  /**
   * Over the barrier as a raseteur goes over it: the free hand planted on
   * the cap and the body leaning on it, side-on, held back over the sand
   * while the legs swing out over the boards ahead of it; the hook held up
   * high out of harm's way, the rosette on it.
   */
  private vaulting(input: ActInput, time: number, look: Vec3): Intent {
    const leap = this.vault;
    const u = clamp((time - leap.start) / (leap.land - leap.start), 0, 1);
    const flying = leapIntent(leap, time, look);
    const held = 0.4 * bump(clamp((u - 0.15) / 0.7, 0, 1));
    const base: Intent = { ...flying, carried: addScaled(flying.carried ?? leap.from, this.outward, -held) };
    const side = this.hand === "R" ? 1 : -1;
    // Side-on over the boards, the free hand's side towards them.
    const heading = leap.heading + side * 1.2 * bump(clamp((u - 0.1) / 0.85, 0, 1));
    const cap = add(addScaled(this.barrierPoint, this.runDirection, 0.05 * side), { x: 0, y: PLAZA.barrierHeight + 0.04, z: 0 });
    const onCap = smootherstep(0.12, 0.25, u) * (1 - smootherstep(0.55, 0.7, u));
    const free = side > 0 ? "L" : "R";
    // Hands go with the body as it rises: the pelvis is at standing height less the crouch.
    const body = add(base.carried ?? cap, { x: 0, y: STAND_HEIGHT - base.crouch, z: 0 });
    const sideways = { x: Math.sin(heading), y: 0, z: Math.cos(heading) };
    const freeHand = mixPoint(addScaled(add(body, { x: 0, y: 0.2, z: 0 }), sideways, -0.3 * side), cap, onCap);
    // The hook held up high, the rosette on it, clear of the horns below.
    const hookHand = add(addScaled(body, sideways, 0.25 * side), { x: 0, y: 1.05, z: 0 });
    const intent: Intent = { ...base, heading, chestLean: 0.2 * bump(u), pelvisTilt: -side * 0.45 * bump(u), chestTilt: side * 0.2 * bump(u) };
    return free === "L"
      ? { ...intent, handL: freeHand, elbowL: null, handR: hookHand, elbowR: null }
      : { ...intent, handR: freeHand, elbowR: null, handL: hookHand, elbowL: null };
  }

  /** Landed in the passage: up straight, turned to the stands, the rosette held high on the hook. */
  private showing(input: ActInput, time: number, look: Vec3): Intent {
    const inward = headingOf(scale(this.outward, -1));
    const turn = smootherstep(this.vault.land, this.vault.land + 0.8, time);
    const heading = this.vault.heading + angleDelta(this.vault.heading, inward) * turn;
    const rest = restIntent(input.centre, heading, look);
    const side = this.hand === "R" ? 1 : -1;
    const rightDir = { x: Math.sin(heading), y: 0, z: Math.cos(heading) };
    const high = add(addScaled(input.centre, rightDir, 0.22 * side), { x: 0, y: 2.05 + 0.04 * Math.sin(time * 6), z: 0 });
    const hookHand = this.takes ? high : addScaled(add(input.centre, { x: 0, y: 0.95, z: 0 }), rightDir, 0.25 * side);
    const intent: Intent = { ...rest, arch: 0.95, chestLean: -0.08 };
    return side > 0 ? { ...intent, handR: hookHand, elbowR: null, handL: null, elbowL: null } : { ...intent, handL: hookHand, elbowL: null, handR: null, elbowR: null };
  }

  grip(): Grip {
    return NO_GRIP;
  }

  /** The bull's cue: standing, then the lunge and the chase, eyes on the raseteur all the way. */
  cue(time: number): BullDrive {
    const tick = Math.round(time / TICK) - this.startTick;
    const i = clamp(tick, 0, this.track.front.length - 1);
    const moving = i <= this.track.stopTick && (this.track.speed[i] ?? 0) > 0.05;
    const charge = smoothstep01((this.track.speed[i] ?? 0) / 3);
    const hook = boardsHook(this.track, i);
    return {
      front: this.track.front[i],
      look: add(this.raseteur.skeleton.head, { x: 0, y: -0.2, z: 0 }),
      headLow: mix(0.45, 1, charge),
      toss: hook.toss,
      tossSide: hook.side,
      paw: null,
      brake: this.track.brake[i] ?? 0,
      arousal: moving ? 1 : 0.7,
      rest: 0,
    };
  }

  get boards() {
    const moment = this.track.boards;
    return moment ? { tick: this.startTick + moment.tick, moment } : null;
  }
}

/**
 * The line of a raset across a standing bull: across its line, a couple of
 * metres in front of its head, towards the nearer stretch of barrier that
 * still leaves room to get up to speed; where it meets the boards, and the
 * spot, a few strides back, the raseteur sets off from.
 */
export function rasetLine(bull: Bull, awayFromDoor = false, from: Vec3 | null = null) {
  const B = flat(bull.front);
  const F = headingDir(bull.heading);
  const crossing = addScaled(B, F, 2.2);
  const across = { x: -F.z, y: 0, z: F.x };
  const room = (dir: Vec3) => distanceToBoards(crossing, dir);
  // A bull that will go over the boards after him needs boards with room along the passage before the door.
  const nearDoor = (dir: Vec3) => {
    const at = addScaled(crossing, dir, room(dir));
    return awayFromDoor && Math.abs(angleDelta(PLAZA.torilAzimuth, Math.atan2(at.z, at.x))) < 0.45 ? 50 : 0;
  };
  // He runs from the side of the bull he is on: a line laid from the other side would send him back on himself.
  const behind = (dir: Vec3) => (from && (from.x - crossing.x) * dir.x + (from.z - crossing.z) * dir.z > 1 ? 30 : 0);
  const fits = (dir: Vec3) => (room(dir) >= 4.5 ? room(dir) : 100 + (4.5 - room(dir))) + nearDoor(dir) + behind(dir);
  const way = fits(across) <= fits(scale(across, -1)) ? across : scale(across, -1);
  const boards = flat(addScaled(crossing, way, room(way)));
  const start = personInside(addScaled(addScaled(crossing, way, -7), F, 0.8));
  return { across: way, crossing, boards, start, facing: headingOf(way) };
}

/** A spot pulled in to a few metres off the boards. */
/** Back over the barrier no nearer the bull than this; further along the passage first if need be. */
const CLEAR_OF_THE_BULL = 7;
/** How far along the passage he walks to get clear of it. */
const PASSAGE_WALK = 7;

function personInside(p: Vec3): Vec3 {
  const r = Math.hypot(p.x, p.z);
  const limit = PLAZA.ring - 2.5;
  return r <= limit ? flat(p) : { x: (p.x * limit) / r, y: 0, z: (p.z * limit) / r };
}

/**
 * Back over the barrier into the ring from the passage behind it: a hand on
 * the cap, up and over, down on the sand facing the bull.
 */
export class BackIn implements Act {
  readonly until: number;
  private readonly leap: Leap;
  private readonly inward: number;
  private readonly cap: Vec3;
  /** The walk along the passage first, away from the bull, if it stands near where he went over. */
  private readonly walk: { end: number; heading: (time: number) => number } | null = null;

  constructor(
    torero: Torero,
    start: number,
    private readonly hand: Side,
    /** Where the bull stands, to climb in clear of it; null when he must go over at once (the bull is coming over after him). */
    bullFront: Vec3 | null,
  ) {
    let here = torero.feet.finalCentre();
    let from = start;
    const r = Math.hypot(here.x, here.z);
    if (bullFront && flatDistance(here, bullFront) < CLEAR_OF_THE_BULL && r > PLAZA.ring) {
      // Along the passage, the way away from the bull, on the arc in its middle.
      const az = Math.atan2(here.z, here.x);
      const bullAz = Math.atan2(bullFront.z, bullFront.x);
      const away = angleDelta(bullAz, az) >= 0 ? 1 : -1;
      const middle = PLAZA.ring + PLAZA.passage / 2;
      const steps = [1, 2, 3, 4].map((k) => ({ x: Math.cos(az + (away * k * PASSAGE_WALK) / 4 / middle) * middle, y: 0, z: Math.sin(az + (away * k * PASSAGE_WALK) / 4 / middle) * middle }));
      const route = bookRoute(torero.feet, [here, ...steps], start, 0.6, 0.42);
      this.walk = { end: route.end, heading: route.heading };
      here = steps[steps.length - 1];
      from = route.end;
    }
    const out = normalize(here);
    this.cap = add(addScaled(here, out, PLAZA.ring - Math.hypot(here.x, here.z)), { x: 0, y: PLAZA.barrierHeight + 0.04, z: 0 });
    const to = addScaled(here, out, -(Math.hypot(here.x, here.z) - (PLAZA.ring - 1.1)));
    this.inward = headingOf(scale(out, -1));
    this.leap = bookLeap(torero.feet, from + (bullFront ? 0.35 : 0.08), to, this.inward, 0.9, 0.7, 0.14);
    this.until = this.leap.end + 0.3;
  }

  overTheBarrier(time: number) {
    return time < this.leap.land;
  }

  intent(input: ActInput): Intent {
    const look = add(input.bullHead, { x: 0, y: 0.2, z: 0 });
    if (this.walk && input.time < this.walk.end) return restIntent(input.centre, this.walk.heading(input.time), look);
    if (input.time < this.leap.start) return restIntent(input.centre, this.inward, look);
    const base = leapIntent(this.leap, input.time, look);
    const u = clamp((input.time - this.leap.start) / (this.leap.land - this.leap.start), 0, 1);
    const onCap = smootherstep(0.05, 0.2, u) * (1 - smootherstep(0.55, 0.7, u));
    const free = mixPoint(add(input.centre, { x: 0, y: 1.0, z: 0 }), this.cap, onCap);
    const side = this.hand === "R" ? 1 : -1;
    const intent: Intent = { ...base, heading: this.inward + side * 1.1 * bump(u), chestLean: 0.3 * bump(u) };
    return this.hand === "R" ? { ...intent, handL: free, elbowL: null } : { ...intent, handR: free, elbowR: null };
  }

  grip(): Grip {
    return NO_GRIP;
  }
}

/** Where the bull's forehead is on a planned track at a tick: a little ahead of where its horns would be. */
function headOf(track: Track, k: number): Vec3 {
  const i = clamp(k, 0, track.front.length - 1);
  const front = track.front[i];
  return addScaled(front, normalize(sub(front, track.rear[i])), BULL_BODY.ahead - 0.2);
}

/** How far from a point along a direction the barrier is. */
function distanceToBoards(from: Vec3, dir: Vec3) {
  const b = from.x * dir.x + from.z * dir.z;
  const c = from.x * from.x + from.z * from.z - PLAZA.ring * PLAZA.ring;
  return -b + Math.sqrt(Math.max(0, b * b - c));
}

const mixPoint = (a: Vec3, b: Vec3, t: number): Vec3 => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t) });
const smoothstep01 = (x: number) => smootherstep(0, 1, clamp(x, 0, 1));

