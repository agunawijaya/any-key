import { bookLeap, bookRun, leapIntent, runIntent, type Leap, type Run } from "./athletics";
import type { Bull, BullDrive } from "./bull";
import type { BullAct } from "./bullActs";
import { blendIntent, boardsHook, planTrack, restIntent, TICK, TWO_HAND_GRIP, type Grip, type Track } from "./choreography";
import { bookTurn, Footwork, type Side } from "./feet";
import { STAND_HEIGHT, type Intent } from "./human";
import type { Act, ActInput, Torero } from "./torero";
import { add, addScaled, bump, clamp, flat, flatDistance, headingDir, headingOf, headingRight, mix, normalize, scale, smootherstep, sub, type Vec3 } from "./vec";

/*
 * The Recortes on the sand: a recortador meets the charge with nothing in
 * his hands and gets out of its way with his body alone.
 *
 * - The quiebro: he shows the bull one side, it commits to it, and at the
 *   last instant his waist breaks the other way; the horns go by a hand's
 *   breadth from his hip.
 * - The spin: the same, turning right round as the horns go by.
 * - The leap: up over the lowered horns and away to the side as the bull
 *   runs under his heels.
 * - The full vault: a run at the bull, and a dive lengthwise over the whole
 *   of it, arms spread, the bull passing beneath; down behind it, the knees
 *   and the hands taking the landing, up again.
 *
 * Planned whole when it begins, like a pass: the bull's charge first, then
 * the recortador's move set to the moment its head reaches him.
 */

export type RecorteMove = "quiebro" | "spin" | "leap" | "vault";

/** How far to the side of the recortador's middle the bull's line passes, for each move. */
const PASS: Record<RecorteMove, number> = { quiebro: 0.7, spin: 1.12, leap: 0.3, vault: 0 };
/** Standing citing the bull before it charges, seconds. */
const CITE = 1.1;

const NO_GRIP: Grip = { ...TWO_HAND_GRIP, rightHold: 0, leftHold: 0 };

export class Recorte implements Act, BullAct {
  readonly until: number;
  readonly track: Track;
  /** When the bull's head comes level with him (for the vault, reaches the spot he takes off from). */
  readonly closestTime: number;
  readonly leap: Leap | null;
  private readonly run: Run | null;
  private readonly startTick: number;
  private readonly centre: Vec3;
  private readonly heading: number;
  private readonly forward: Vec3;
  private readonly sideDir: Vec3;
  private readonly spinFrom: number;

  constructor(
    private readonly recortador: Torero,
    bull: Bull,
    readonly start: number,
    readonly move: RecorteMove,
    /** The side of him the bull's line passes: +1 his right, −1 his left. */
    readonly side: 1 | -1,
  ) {
    const feet = recortador.feet;
    this.centre = feet.finalCentre();
    const B = flat(bull.front);
    this.forward = normalize(sub(B, this.centre));
    this.heading = headingOf(this.forward);
    this.sideDir = scale(headingRight(this.heading), side);
    this.startTick = Math.round(start / TICK);
    const c = PASS[move];
    const at = (f: number, s: number) => add(add(this.centre, scale(this.forward, f)), scale(this.sideDir, s));
    // For the vault he runs out to meet the bull, so the bull's line runs through the spot he takes off from.
    const meet = move === "vault" ? 2.2 : 0;
    const line = [B, at(meet + 2.6, c * 0.6), at(meet + 0.4, c), at(meet - 2.4, c), at(meet - 6.4, c - 0.3)];
    this.track = planTrack({
      points: line,
      rear: bull.rear,
      heading: bull.heading,
      waitTicks: Math.round(CITE / TICK),
      topSpeed: 6.2,
      slowAt: null,
      slowSpeed: 6.2,
      accel: 5.5,
      decel: 4,
      face: this.centre,
    });
    const target = at(meet, 0);
    let closest = this.track.stopTick;
    let best = Infinity;
    for (let k = Math.round(CITE / TICK); k < this.track.stopTick; k++) {
      const d = flatDistance(headOf(this.track, k), target);
      if (d < best) {
        best = d;
        closest = k;
      }
    }
    this.closestTime = start + closest * TICK;
    this.spinFrom = this.closestTime - 0.3;

    this.run = null;
    this.leap = null;
    if (move === "quiebro") this.bookQuiebro();
    else if (move === "spin") bookSpin(feet, this.heading, this.spinFrom, side);
    else if (move === "leap") {
      // His feet leave the sand as the horns come within reach of him, and he is up and away to the side as they pass.
      const rise = 1.15;
      this.leap = bookLeap(feet, this.whenHeadWithin(2.6, this.centre) - leapPush(rise), at(-0.2, -1.5), this.heading, rise, 0.8);
    } else {
      // A few strides out to meet it, and off the last one while its head is still three metres off: over the head and the whole length of the bull at the top of the dive.
      const takeoff = at(meet, 0);
      const rise = 1.45;
      const leavesSand = this.whenHeadWithin(3.2, takeoff);
      const route = [this.centre, at(meet * 0.55, 0), takeoff];
      const trial = bookRun(new Footwork(feet.finalPlant("L"), feet.finalPlant("R")), route, 0, 4.6);
      const pushFrom = leavesSand - leapPush(rise);
      this.run = bookRun(feet, route, pushFrom + 0.12 - trial.end, 4.6);
      this.leap = bookLeap(feet, pushFrom, at(meet + 1.9, 0), this.heading, rise, 0.88, 0.1);
    }
    const settled = this.leap ? this.leap.end + 0.4 : this.closestTime + 1.2;
    // He squares up to where the bull has stopped.
    const stop = this.track.front[this.track.stopTick];
    const from = feet.finalCentre();
    const facing = headingOf(sub(stop, from));
    bookTurn(feet, facing, Math.max(settled, feet.busyUntil + 0.05), 0.7);
    this.until = Math.max(feet.busyUntil + 0.6, start + this.track.front.length * TICK + 0.3);
  }

  /** When the bull's head, by the plan, first comes within `distance` of a spot. */
  /** The moment the move begins, as the Arena judges a press: the break of the quiebro, the start of the spin, the push of a jump. */
  get pressTime() {
    if (this.move === "quiebro") return this.closestTime - 0.3;
    if (this.move === "spin") return this.spinFrom;
    return this.leap ? this.leap.start : this.closestTime;
  }

  private whenHeadWithin(distance: number, spot: Vec3) {
    for (let k = Math.round(CITE / TICK); k < this.track.stopTick; k++) if (flatDistance(headOf(this.track, k), spot) <= distance) return this.start + k * TICK;
    return this.closestTime;
  }

  /** The feint: the near foot steps out towards the bull's line; then it steps back and the hips break away. */
  private bookQuiebro() {
    const feet = this.recortador.feet;
    const near: Side = this.side > 0 ? "R" : "L";
    const plant = feet.finalPlant(near);
    const out = { at: flat(addScaled(plant.at, this.sideDir, 0.2)), heading: plant.heading };
    feet.book(near, "step", out, this.closestTime - 0.62, 0.24, 0.06);
    feet.book(near, "step", { at: flat(addScaled(plant.at, this.sideDir, -0.12)), heading: plant.heading }, this.closestTime - 0.24, 0.2, 0.05);
  }

  intent(input: ActInput): Intent {
    const time = input.time;
    const look = add(input.bullHead, { x: 0, y: 0.15, z: 0 });
    const citing = citeIntent(input.centre, this.heading, look, time);
    switch (this.move) {
      case "quiebro":
        return this.quiebro(citing, time, input.centre);
      case "spin":
        return this.spin(citing, time, input.centre);
      default:
        return this.flight(input, citing, time, look);
    }
  }

  /** Leaning into the feint, then the waist breaking away from the horns, the arms lifting clear. */
  private quiebro(citing: Intent, time: number, centre: Vec3): Intent {
    const t = this.closestTime;
    const show = bump(clamp((time - (t - 0.7)) / 0.55, 0, 1));
    // The waist breaks away as the horns come and stays broken until the haunches have gone by.
    const breakAway = smootherstep(t - 0.32, t - 0.05, time) * (1 - smootherstep(t + 0.55, t + 0.95, time));
    const side = this.side;
    const lean: Intent = {
      ...citing,
      weight: side * 0.6 * show - side * 0.8 * breakAway,
      chestTilt: side * 0.25 * show - side * 0.42 * breakAway,
      pelvisTilt: -side * 0.2 * breakAway,
      chestTurn: -side * 0.35 * breakAway,
      arch: 0.95,
    };
    return this.armsUp(lean, breakAway, time, centre);
  }

  private spin(citing: Intent, time: number, centre: Vec3): Intent {
    const turn = smootherstep(this.spinFrom, this.spinFrom + 0.78, time);
    const heading = this.heading - this.side * Math.PI * 2 * turn;
    const lift = bump(clamp((time - this.spinFrom + 0.15) / 1.1, 0, 1));
    return this.armsUp({ ...restIntent(centre, heading, citing.look), ...citingBody(citing), heading, arch: 0.9 }, lift, time, centre);
  }

  /** The leap and the vault: up, over, and down, the knees and hands taking the landing. */
  private flight(input: ActInput, citing: Intent, time: number, look: Vec3): Intent {
    const leap = this.leap!;
    if (this.run && time < leap.start) return blendIntent(citing, runIntent(this.run, time, look), smootherstep(this.run.start, this.run.start + 0.3, time));
    if (time < leap.start) return citing;
    const air = leapIntent(leap, time, look);
    const u = clamp((time - leap.start) / (leap.land - leap.start), 0, 1);
    const f = this.forward;
    const r = headingRight(leap.heading);
    const body = air.carried ?? input.centre;
    if (this.move === "vault") {
      // The dive: body stretched out level over the bull, arms spread wide and forward like wings, legs straight behind.
      const dive = bump(clamp((u - 0.15) / 0.75, 0, 1));
      const pelvis = add(body, { x: 0, y: STAND_HEIGHT - air.crouch, z: 0 });
      const shoulders = add(addScaled(pelvis, f, 0.85 * dive + 0.42 * dive), { x: 0, y: mix(0.45, 0.08, dive), z: 0 });
      const wing = (s: number) => add(addScaled(addScaled(shoulders, r, s * mix(0.3, 0.62, dive)), f, mix(0.1, 0.32, dive)), { x: 0, y: mix(-0.4, 0.04, dive), z: 0 });
      const landing = smootherstep(leap.land - 0.25, leap.land, time) * (1 - smootherstep(leap.land + 0.25, leap.end, time));
      const hands = landing > 0.01 ? (s: number) => add(addScaled(addScaled(body, f, 0.45), r, s * 0.22), { x: 0, y: mix(wing(s).y - body.y, 0.12, landing), z: 0 }) : wing;
      return {
        ...air,
        hipsForward: 0.85 * dive,
        pelvisLean: 0.95 * dive + 0.35 * landing,
        chestLean: 0.5 * dive + 0.4 * landing,
        handL: hands(-1),
        handR: hands(1),
        elbowL: normalize(add(scale(r, -1), { x: 0, y: -0.4, z: 0 })),
        elbowR: normalize(add(r, { x: 0, y: -0.4, z: 0 })),
        look: add(addScaled(body, f, 3), { x: 0, y: -0.6, z: 0 }),
      };
    }
    // The leap: knees drawn up, arms flung up and out for balance.
    return this.armsUp({ ...air, chestTilt: -this.side * 0.2 * bump(u) }, bump(u), time, body);
  }

  /** Both arms lifting up, the way a recortador shows the crowd he is clear; up and away from the bull's side, never over its back. */
  private armsUp(intent: Intent, amount: number, time: number, centre: Vec3): Intent {
    if (amount < 0.01) return intent;
    const at = addScaled(intent.carried ?? centre, this.sideDir, -0.22 * amount);
    const r = headingRight(intent.heading);
    const f = headingDir(intent.heading);
    const lift = (s: number) => add(addScaled(addScaled(at, r, s * mix(0.28, 0.4, amount)), f, 0.05), { x: 0, y: mix(1.0, 2.0, amount) - leapDrop(intent) + 0.02 * Math.sin(time * 9), z: 0 });
    return { ...intent, handL: lift(-1), handR: lift(1), elbowL: normalize(add(scale(r, -1), { x: 0, y: -0.5, z: 0 })), elbowR: normalize(add(r, { x: 0, y: -0.5, z: 0 })) };
  }

  grip(): Grip {
    return NO_GRIP;
  }

  /** The bull's cue: standing while he cites it, then the charge, head down, eyes on him; a hook after he has gone by, never while he is over it. */
  cue(time: number): BullDrive {
    const tick = Math.round(time / TICK) - this.startTick;
    const i = clamp(tick, 0, this.track.front.length - 1);
    const charging = (this.track.speed[i] ?? 0) > 0.1;
    const since = time - this.closestTime;
    const clear = this.leap ? time > this.leap.land : since > 0.12;
    const toss = clear && since > 0 && since < 0.8 ? bump(clamp(since / 0.6, 0, 1)) * 0.7 : 0;
    const hook = boardsHook(this.track, i);
    return {
      front: this.track.front[i],
      look: add(this.recortador.skeleton.head, { x: 0, y: -0.3, z: 0 }),
      headLow: charging ? mix(0.6, 1, smootherstep(0, 0.6, (tick - CITE / TICK) * TICK)) : 0.45,
      toss: Math.max(toss, hook.toss),
      tossSide: hook.toss > toss ? hook.side : -this.side,
      paw: tick < CITE / TICK - 30 ? clamp(tick / (CITE / TICK), 0, 1) : null,
      brake: this.track.brake[i] ?? 0,
      arousal: charging ? 1 : 0.75,
      rest: 0,
    };
  }

  get boards() {
    const moment = this.track.boards;
    return moment ? { tick: this.startTick + moment.tick, moment } : null;
  }
}

/** Citing the bull: square to it, chest out, arms open low, a little stamp of impatience. */
function citeIntent(centre: Vec3, heading: number, look: Vec3, time: number): Intent {
  const rest = restIntent(centre, heading, look);
  const r = headingRight(heading);
  const f = headingDir(heading);
  const open = (s: number) => add(addScaled(addScaled(centre, r, s * 0.45), f, 0.12), { x: 0, y: 1.02 + 0.03 * Math.sin(time * 5 + s), z: 0 });
  return {
    ...rest,
    arch: 1,
    chestLean: -0.04,
    handL: open(-1),
    handR: open(1),
    elbowL: normalize(add(scale(r, -1), { x: 0, y: -0.6, z: 0 })),
    elbowR: normalize(add(r, { x: 0, y: -0.6, z: 0 })),
  };
}

/** How long a leap's push off the toes lasts before the feet leave the sand: the first fifth of its step. */
const leapPush = (rise: number) => (2 * Math.sqrt((2 * rise) / 9.8) / 0.6) * 0.2;

/** The parts of a citing pose that carry over into a spin: the proud chest. */
const citingBody = (citing: Intent) => ({ arch: citing.arch, chestLean: citing.chestLean });

/** How far below standing the body is (a crouch, or the landing), for hands that keep their place on the body as it rises and falls. */
const leapDrop = (intent: Intent) => intent.crouch;

/** A turn right round on the spot, in two halves (a single booked turn always goes the short way). */
function bookSpin(feet: Torero["feet"], heading: number, start: number, side: number) {
  const way = -side;
  bookTurn(feet, heading + way * 3, start, 0.4);
  bookTurn(feet, heading + way * 6, start + 0.38, 0.4);
  bookTurn(feet, heading, start + 0.76, 0.2);
}

/** Where the bull's forehead is on a planned track at a tick. */
function headOf(track: Track, k: number): Vec3 {
  const i = clamp(k, 0, track.front.length - 1);
  const front = track.front[i];
  return addScaled(front, normalize(sub(front, track.rear[i])), 1.1);
}
