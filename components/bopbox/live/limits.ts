import type { Pose, Skeleton } from "./figure";
import type { Side } from "./inspect";
import { sub, type Pt } from "./paint";

/*
 * How far a body bends, as the figure is seen on screen. Elbows and knees
 * fold one way only and never past 150 degrees; a wrist turns the hand no
 * more than 80 degrees off the forearm; the head tilts and nods inside what
 * a neck allows; the spine squashes and stretches a little. Shoulders and
 * hips are checked only where the 2D picture can tell: an arm crossing the
 * body or a thigh swinging out, seen from the front; a thigh swinging
 * forward or back, seen side on.
 *
 * The figure solves its poses inside these limits (figure.ts), and the
 * checker measures every frame against the same numbers.
 */

const DEG = Math.PI / 180;

export const LIMITS = {
  /** Elbow and knee: 0 straight, up to 150 degrees folded. */
  elbowBend: 150 * DEG,
  kneeBend: 150 * DEG,
  /** The hand off the line of the forearm, either way. */
  wrist: 80 * DEG,
  /** Head tilt to either side, and nod forward (positive) or back. */
  neckTilt: 0.7,
  nodForward: 1.1,
  nodBack: -0.6,
  /** Spine squash and stretch. */
  spineMin: 0.8,
  spineMax: 1.15,
  /** Seen from the front: an upper arm crosses the chest by at most this much (from hanging straight down). */
  shoulderAcross: 75 * DEG,
  /** Seen from the front: a thigh swings in past the other by at most this much, out by at most that. */
  hipIn: 35 * DEG,
  hipOut: 110 * DEG,
  /** Seen side on: a thigh swings back by at most this much, forward by at most that. */
  hipBack: 45 * DEG,
  hipForward: 150 * DEG,
  /**
   * How turned a body must be for its hips to be judged from the picture:
   * facing us (under the first) a thigh swinging in or out shows, side on
   * (over the second) one swinging forward or back does; in a three-quarter
   * view between them neither can be told from a flat drawing.
   */
  hipsSeenFront: 0.25,
  hipsSeenSide: 0.75,
  /** A knee or an elbow may sit this far on the wrong side of its limb's line before it reads as bent backwards. */
  wrongSide: 1.5,
} as const;

/** The angle a joint is folded by: 0 when a, joint and c are in a line. */
export function fold(a: Pt, joint: Pt, c: Pt) {
  const u = sub(joint, a);
  const v = sub(c, joint);
  const lu = Math.hypot(u.x, u.y);
  const lv = Math.hypot(v.x, v.y);
  if (lu < 1e-6 || lv < 1e-6) return 0;
  return Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (lu * lv))));
}

/** Signed angle of a limb from the body's own "down", positive towards `outward`. */
function swing(from: Pt, to: Pt, sk: Skeleton, outward: number) {
  const d = sub(to, from);
  const down = -(d.x * sk.up.x + d.y * sk.up.y);
  const side = (d.x * sk.axis.x + d.y * sk.axis.y) * outward;
  return Math.atan2(side, down);
}

/** Which way is outward for a limb on this side, along the body's axis (the figure's left is at +axis). */
const outwardOf = (side: Side) => (side === "left" ? 1 : -1);

export type JointIssue = { joint: string; value: number; limit: number };

/** Every joint of a posed skeleton that is outside its range. `lap` says which thighs run forward (a seated player). */
export function jointIssues(sk: Skeleton, pose: Pose, lap: Record<Side, boolean>): JointIssue[] {
  const issues: JointIssue[] = [];
  const over = (joint: string, value: number, limit: number) => {
    if (value > limit + 1e-6) issues.push({ joint, value, limit });
  };
  const sides: Side[] = ["left", "right"];
  const front = Math.abs(sk.face) < 0.5;
  const facing = Math.sign(sk.face);
  for (const side of sides) {
    over(`elbow.${side}`, fold(sk.shoulder[side], sk.elbow[side], sk.wrist[side]), LIMITS.elbowBend);
    over(`knee.${side}`, fold(sk.hip[side], sk.knee[side], sk.ankle[side]), LIMITS.kneeBend);
    const fore = sub(sk.wrist[side], sk.elbow[side]);
    over(`wrist.${side}`, fold({ x: -fore.x, y: -fore.y }, { x: 0, y: 0 }, sk.handDir[side]), LIMITS.wrist);
    const out = outwardOf(side);
    if (front) over(`shoulder.${side}`, -swing(sk.shoulder[side], sk.elbow[side], sk, out), LIMITS.shoulderAcross);
    if (Math.abs(sk.face) < LIMITS.hipsSeenFront) {
      if (!lap[side]) {
        const thigh = swing(sk.hip[side], sk.knee[side], sk, out);
        over(`hip.${side}.in`, -thigh, LIMITS.hipIn);
        over(`hip.${side}.out`, thigh, LIMITS.hipOut);
      }
    } else if (Math.abs(sk.face) >= LIMITS.hipsSeenSide) {
      // Side on, "outward" is the way the body faces.
      const thigh = swing(sk.hip[side], sk.knee[side], sk, facing);
      over(`hip.${side}.forward`, thigh, LIMITS.hipForward);
      over(`hip.${side}.back`, -thigh, LIMITS.hipBack);
    }
    if (!front) {
      // A knee bends forward: it never sits behind the line from hip to ankle.
      const behind = -offsetFromLine(sk.hip[side], sk.ankle[side], sk.knee[side], sk, facing);
      over(`knee.${side}.backwards`, behind, LIMITS.wrongSide);
    }
  }
  over("neck.tilt", Math.abs(pose.head.tilt), LIMITS.neckTilt);
  over("neck.nod", pose.head.nod, LIMITS.nodForward);
  over("neck.nodBack", -pose.head.nod, -LIMITS.nodBack);
  const spine = pose.spine ?? 1;
  over("spine.squash", LIMITS.spineMin - spine, 0);
  over("spine.stretch", spine - LIMITS.spineMax, 0);
  return issues;
}

/** How far `p` sits from the line a→b along the body's axis, positive the way `towards` points. */
function offsetFromLine(a: Pt, b: Pt, p: Pt, sk: Skeleton, towards: number) {
  const ab = sub(b, a);
  const l2 = ab.x * ab.x + ab.y * ab.y || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / l2));
  const foot = { x: a.x + ab.x * t, y: a.y + ab.y * t };
  const d = sub(p, foot);
  return (d.x * sk.axis.x + d.y * sk.axis.y) * towards;
}
