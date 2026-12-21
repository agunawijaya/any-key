import { around, PLAZA } from "../plaza";
import { BULL, type Bull, type BullDrive } from "./bull";
import type { BullAct } from "./bullActs";
import { TICK } from "./choreography";
import { angleDelta, clamp, flat, flatDistance, normalize, sub, type Vec3 } from "./vec";

/*
 * The Camargue bull over the barrier: the famous, rare moment when a bull
 * that has chased a raseteur into the boards gathers itself and jumps them
 * after him. It is scripted whole and declared (`overTheBarrier`), the only
 * time the bull's barrier rule stands aside, and only for this:
 *
 * - it backs off the boards a step and turns half along them, gathering;
 * - it jumps at a slant, the forehand rising over the cap first, the
 *   hindquarters after, each end's legs tucked under it as it goes over;
 * - it lands in the passage and canters along it, the narrow way leaving
 *   it nowhere else to go, to the bulls' door, which is opened for it;
 * - it comes back through the door onto the sand and stands.
 */

/** Where the bull runs along the passage: the middle of it. */
const PASSAGE = PLAZA.ring + PLAZA.passage / 2;
/** How high each end rises at the top of its jump, metres above standing. */
const LIFT = { fore: 0.92, hind: 0.8 };
/** Half the time each end spends in the air. */
const AIRBORNE = 0.55;

type Waypoint = { at: Vec3; speed: number };

export class BullLeap implements BullAct {
  readonly until: number;
  readonly boards = null;
  /** When each end is over the barrier's line, and when the bull is wholly back on the sand. */
  readonly foreOver: number;
  readonly hindOver: number;
  readonly backIn: number;
  private readonly fronts: Vec3[] = [];
  private readonly start: number;

  constructor(bull: Bull, start: number, torilAzimuth = PLAZA.torilAzimuth) {
    this.start = start;
    const front = flat(bull.front);
    const az = Math.atan2(front.z, front.x);
    // Towards the door the short way round, unless the door is right here: then the long way, round the whole passage.
    const toDoor = angleDelta(az, torilAzimuth);
    const dir = Math.abs(toDoor) < 0.42 ? -Math.sign(toDoor || 1) : Math.sign(toDoor);
    let arc = dir > 0 ? toDoor : -toDoor;
    if (arc < 0.42) arc += Math.PI * 2;
    const landAz = az + dir * 0.2;
    const way: Waypoint[] = [
      { at: front, speed: 0.6 },
      // Back off a step and round, half along the boards.
      { at: around(az - dir * 0.05, PLAZA.ring - 2.2), speed: 1.2 },
      { at: around(az - dir * 0.01, PLAZA.ring - 1.9), speed: 4.5 },
      // The jump: at a slant over the cap, down in the middle of the passage.
      { at: around(az + dir * 0.09, PLAZA.ring + 0.15), speed: 6.2 },
      { at: around(landAz, PASSAGE), speed: 5.8 },
    ];
    // Along the passage to the door.
    const doorAz = az + dir * arc;
    for (let a = 0.12; a < arc - 0.38; a += 0.1) way.push({ at: around(landAz + dir * a, PASSAGE), speed: 5.5 });
    // Through the door onto the sand on one straight slant, so the hindquarters follow the forehand through the gap rather than cutting its corner.
    // It keeps to the outer side of the passage as it nears the door, to come in at a steeper slant.
    const into = around(doorAz - dir * 0.06, PLAZA.ring + PLAZA.passage - 0.75);
    const sill = around(doorAz, PLAZA.ring);
    const slant = normalize(sub(sill, into));
    const along = (d: number): Vec3 => ({ x: sill.x + slant.x * d, y: 0, z: sill.z + slant.z * d });
    way.push({ at: around(doorAz - dir * 0.2, PLAZA.ring + PLAZA.passage - 0.6), speed: 3 });
    way.push({ at: into, speed: 2.4 });
    way.push({ at: along(0), speed: 2.6 });
    way.push({ at: along(2.6), speed: 2.6 });
    way.push({ at: along(5.2), speed: 2.2 });
    way.push({ at: along(6.4), speed: 0.6 });
    this.fronts = timeAlong(smoothPath(way));
    // When each end crosses the barrier's line, going out and coming back: the rear follows the front at the body's length.
    let rear = flat(bull.rear);
    let foreOver = 0;
    let hindOver = 0;
    let backIn = this.fronts.length * TICK;
    let out = false;
    this.fronts.forEach((p, k) => {
      rear = sub(p, scaleTo(sub(p, rear), BULL.bodyLength));
      const t = k * TICK;
      if (!foreOver && Math.hypot(p.x, p.z) >= PLAZA.ring) foreOver = t;
      if (!hindOver && Math.hypot(rear.x, rear.z) >= PLAZA.ring) {
        hindOver = t;
        out = true;
      }
      // Wholly back on the sand once the rump behind the hips is clear of the boards too.
      if (out && backIn === this.fronts.length * TICK && Math.hypot(rear.x, rear.z) < PLAZA.ring - 1.3 && t > hindOver + 1) backIn = t;
    });
    this.foreOver = start + foreOver;
    this.hindOver = start + hindOver;
    this.backIn = start + backIn;
    this.until = start + this.fronts.length * TICK + 0.4;
  }

  /** The one exception to the bull's barrier rule: from the gather to the moment it is wholly back on the sand. */
  overTheBarrier(time: number) {
    return time >= this.foreOver - 0.6 && time <= this.backIn;
  }

  /** Whether the bull is in the passage behind the barrier now: the door must stand open for it, and people must keep out. */
  inThePassage(time: number) {
    return time >= this.foreOver && time <= this.backIn;
  }

  cue(time: number): BullDrive {
    const k = clamp(Math.round((time - this.start) / TICK), 0, this.fronts.length - 1);
    const front = this.fronts[k];
    const ahead = this.fronts[Math.min(this.fronts.length - 1, k + 60)];
    const bump = (centre: number) => Math.max(0, 1 - ((time - centre) / AIRBORNE) ** 2);
    const gathering = clamp(1 - Math.abs(time - (this.foreOver - 0.35)) / 0.35, 0, 1);
    // Over the boards the head is thrown up and back, out of their way.
    const jumping = Math.abs(time - this.foreOver) < 0.6;
    return {
      front,
      look: jumping ? { x: ahead.x, y: 3.2, z: ahead.z } : flatDistance(ahead, front) > 0.2 ? { x: ahead.x, y: 1, z: ahead.z } : null,
      headLow: jumping ? 0 : 0.25,
      toss: 0,
      tossSide: 1,
      paw: null,
      // Sitting back on the haunches to spring.
      brake: 0.6 * gathering,
      arousal: 1,
      rest: 0,
      // The forehand rises a shade before the withers reach the boards: the head and chest go over first.
      leap: { fore: LIFT.fore * bump(this.foreOver - 0.07), hind: LIFT.hind * bump(this.hindOver) },
    };
  }
}

const scaleTo = (v: Vec3, length: number) => {
  const n = normalize(v);
  return { x: n.x * length, y: 0, z: n.z * length };
};

/** A Catmull-Rom curve through the waypoints, finely sampled, each sample carrying the speed between its waypoints. */
function smoothPath(way: Waypoint[]) {
  const samples: { at: Vec3; speed: number }[] = [];
  for (let i = 0; i < way.length - 1; i++) {
    const p0 = way[Math.max(0, i - 1)].at;
    const p1 = way[i].at;
    const p2 = way[i + 1].at;
    const p3 = way[Math.min(way.length - 1, i + 2)].at;
    const steps = Math.max(4, Math.ceil(flatDistance(p1, p2) / 0.05));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (-a + d) * t + (2 * a - 5 * b + 4 * d - e) * t2 + (-a + 3 * b - 3 * d + e) * t3);
      samples.push({ at: { x: c(p0.x, p1.x, p2.x, p3.x), y: 0, z: c(p0.z, p1.z, p2.z, p3.z) }, speed: way[i].speed + (way[i + 1].speed - way[i].speed) * t });
    }
  }
  samples.push({ at: way[way.length - 1].at, speed: way[way.length - 1].speed });
  return samples;
}

/** The curve run at its speeds: where the front is at every tick. */
function timeAlong(samples: { at: Vec3; speed: number }[]) {
  const fronts: Vec3[] = [samples[0].at];
  let t = 0;
  let next = TICK;
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    const length = flatDistance(a.at, b.at);
    const dt = length / Math.max(0.3, (a.speed + b.speed) / 2);
    while (next <= t + dt) {
      const u = dt > 0 ? (next - t) / dt : 1;
      fronts.push({ x: a.at.x + (b.at.x - a.at.x) * u, y: 0, z: a.at.z + (b.at.z - a.at.z) * u });
      next += TICK;
    }
    t += dt;
  }
  return fronts;
}
