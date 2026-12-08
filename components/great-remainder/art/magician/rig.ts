import type { Point } from "../geometry";

/*
 * The magician's rig: a handful of angles per pose, and the forward
 * kinematics that turn them into joint positions. Units are the figure's
 * own: the pelvis sits at the origin, y points down, the feet stand about
 * 300 below it and the top of a top hat about 400 above.
 *
 * Arm and leg angles are measured from hanging straight down, positive
 * outwards, for both sides alike; the drawing mirrors the figure's left
 * side. "Right" means the magician's right, which is the viewer's left.
 */

export type HandShape = "open" | "relaxed" | "point" | "hold" | "fan" | "temple" | "snap" | "offer";

export type Arm = { shoulder: number; elbow: number; wrist: number; hand: HandShape };
export type Leg = { hip: number; knee: number };
export type Mouth = "smile" | "grin" | "o" | "smirk" | "hum";

export type Face = {
  /** -1 knitted, 0 at rest, 1 raised in surprise. */
  brows: number;
  /** Where the eyes look, each axis from -1 to 1. */
  look: Point;
  /** 1 wide open, 0.5 a knowing half-lid, 0 shut. */
  lids: number;
  mouth: Mouth;
};

export type Pose = {
  /** Degrees the upper body leans, positive to the viewer's right. */
  lean: number;
  /** Degrees the head tilts on the neck. */
  head: number;
  right: Arm;
  left: Arm;
  rightLeg: Leg;
  leftLeg: Leg;
  face: Face;
};

export const BODY = {
  hip: 24,
  torso: 205,
  shoulder: 62,
  neck: 20,
  /** From the top of the neck to the middle of the head. */
  headRise: 44,
  upperArm: 96,
  forearm: 86,
  thigh: 132,
  shin: 134,
};

/** Unit vector for an outward angle on the given side (1 for the viewer's right). */
export const limbDirection = (degrees: number, side: 1 | -1): Point => {
  const a = (degrees * Math.PI) / 180;
  return { x: side * Math.sin(a), y: Math.cos(a) };
};

const along = (from: Point, degrees: number, side: 1 | -1, length: number): Point => {
  const d = limbDirection(degrees, side);
  return { x: from.x + d.x * length, y: from.y + d.y * length };
};

export type ArmJoints = { shoulder: Point; elbow: Point; wrist: Point; handAngle: number };

/** An arm's joints in the upper body's frame (before its lean is applied). */
export function armJoints(arm: Arm, side: 1 | -1, shoulderWidth = BODY.shoulder): ArmJoints {
  const shoulder = { x: side * shoulderWidth, y: -BODY.torso + 8 };
  const elbow = along(shoulder, arm.shoulder, side, BODY.upperArm);
  const wrist = along(elbow, arm.shoulder + arm.elbow, side, BODY.forearm);
  return { shoulder, elbow, wrist, handAngle: arm.shoulder + arm.elbow + arm.wrist };
}

export type LegJoints = { hip: Point; knee: Point; ankle: Point };

export function legJoints(leg: Leg, side: 1 | -1): LegJoints {
  const hip = { x: side * BODY.hip, y: 0 };
  const knee = along(hip, leg.hip, side, BODY.thigh);
  const ankle = along(knee, leg.hip + leg.knee, side, BODY.shin);
  return { hip, knee, ankle };
}

/* ---------- The poses ---------- */

const STANCE = { rightLeg: { hip: 7, knee: -4 }, leftLeg: { hip: 6, knee: -3 } };

export const POSES = {
  /** Arms wide, palms up: good evening, everyone. */
  welcome: {
    lean: 3,
    head: -6,
    right: { shoulder: 128, elbow: 26, wrist: 10, hand: "offer" },
    left: { shoulder: 48, elbow: 30, wrist: 8, hand: "offer" },
    ...STANCE,
    face: { brows: 0.5, look: { x: 0, y: 0 }, lids: 0.9, mouth: "grin" },
  },
  /** Fingertips at the temples, eyes shut: reading the room. */
  concentrate: {
    lean: 0,
    head: 4,
    right: { shoulder: 24, elbow: 140, wrist: 30, hand: "temple" },
    left: { shoulder: 22, elbow: 142, wrist: 28, hand: "temple" },
    ...STANCE,
    face: { brows: -0.6, look: { x: 0, y: 0 }, lids: 0, mouth: "hum" },
  },
  /** One hand high with the card, the other open to the crowd. */
  catchCard: {
    lean: -4,
    head: -8,
    right: { shoulder: 38, elbow: 20, wrist: 6, hand: "offer" },
    left: { shoulder: 122, elbow: 16, wrist: -10, hand: "hold" },
    rightLeg: { hip: 9, knee: -4 },
    leftLeg: { hip: 3, knee: -1 },
    face: { brows: 0.8, look: { x: 0.7, y: -0.8 }, lids: 1, mouth: "o" },
  },
  /** Presenting the machine with a sweep of the arm. */
  present: {
    lean: -6,
    head: -10,
    right: { shoulder: 84, elbow: 12, wrist: -6, hand: "offer" },
    left: { shoulder: 30, elbow: 70, wrist: 10, hand: "fan" },
    rightLeg: { hip: 12, knee: -6 },
    leftLeg: { hip: 4, knee: -2 },
    face: { brows: 0.7, look: { x: -1, y: -0.2 }, lids: 0.85, mouth: "smile" },
  },
  /** Spinning round on a fibber in the third row. */
  accuse: {
    lean: 8,
    head: 6,
    right: { shoulder: 20, elbow: 10, wrist: 0, hand: "relaxed" },
    left: { shoulder: 96, elbow: 4, wrist: -4, hand: "point" },
    rightLeg: { hip: 4, knee: -2 },
    leftLeg: { hip: 14, knee: -6 },
    face: { brows: 1, look: { x: 1, y: 0.2 }, lids: 1, mouth: "smirk" },
  },
  /** One hand raised high, the other spread over the table: something is about to float. */
  conjure: {
    lean: -5,
    head: -12,
    right: { shoulder: 62, elbow: 26, wrist: 18, hand: "open" },
    left: { shoulder: 138, elbow: 16, wrist: -16, hand: "open" },
    rightLeg: { hip: 10, knee: -5 },
    leftLeg: { hip: 4, knee: -2 },
    face: { brows: 0.9, look: { x: -0.8, y: -0.7 }, lids: 1, mouth: "o" },
  },
  /** Holding up a leaf torn from a calendar at shoulder height, eyes on the machine beside. */
  showDate: {
    lean: -4,
    head: -8,
    right: { shoulder: 38, elbow: 20, wrist: 6, hand: "offer" },
    left: { shoulder: 72, elbow: 58, wrist: -10, hand: "hold" },
    rightLeg: { hip: 9, knee: -4 },
    leftLeg: { hip: 3, knee: -1 },
    face: { brows: 0.8, look: { x: -0.8, y: -0.2 }, lids: 1, mouth: "o" },
  },
  /** The bow, hand on heart. */
  bow: {
    lean: 0,
    head: 18,
    right: { shoulder: 30, elbow: 115, wrist: 10, hand: "relaxed" },
    left: { shoulder: 50, elbow: 20, wrist: 10, hand: "open" },
    ...STANCE,
    face: { brows: 0.2, look: { x: 0, y: 1 }, lids: 0.4, mouth: "smile" },
  },
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;
