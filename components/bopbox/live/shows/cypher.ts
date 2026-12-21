import { pulse, type Lane, type Performance } from "@/lib/music/perform/cues";
import { splitKit } from "@/lib/music/perform/hands";
import { barMap, dancePlan, type DanceMove, type DanceStep } from "@/lib/music/perform/plans";
import { mix } from "@/lib/kit/color";
import { Figure, type Grip, type Look, type Pose, STANDING_FLOOR } from "../figure";
import { enter, leave } from "../inspect";
import { LIMITS } from "../limits";
import { castLook } from "../looks";
import { add, capsule, clamp, ease, ellipse, hash, len, lerp, norm, poly, pt, roundRect, rotate, scale, sub, type Light, type Painter, type Pt } from "../paint";
import { blinking } from "../players";
import { Scene, type FrameInfo, type Region, type Theme, type World } from "../stage";

/*
 * Hip-hop: a breaker on a lino mat, the boombox beside him pumping with the
 * 808. The routine comes from dancePlan: toprock while the beat builds, a
 * drop on the last beat of the intro and a freeze on the tune's first
 * downbeat, footwork through the phrase, a freeze on the clap that ends it.
 * Every move is a pose worked out from where the dancer is in the beat, so
 * the steps land on the drums you hear.
 *
 * Night (dark) is a street corner under a sodium lamp; day (light) is a
 * basketball court with a painted wall.
 */

const FLOOR = 37;
/** Where an ankle is when the shoe under it stands on the floor. */
const ANKLE = FLOOR - (STANDING_FLOOR - 37);
/** The mat recedes from the audience: a foot planted on it nearer to us is drawn up to this much below the floor line. */
const MAT_NEAR = 2.5;
/** Where a knee is when it rests on the mat. */
const KNEE_DOWN = FLOOR - 5;

/** A sweeping leg that would pass through the floor is stopped on the mat instead, and bends there. */
const aboveTheMat = (p: Pt, lowest: number) => pt(p.x, Math.min(p.y, lowest + MAT_NEAR));

type Key = {
  pelvis: Pt;
  lean: number;
  face: number;
  left: Pt;
  right: Pt;
  leftFoot: Pt;
  rightFoot: Pt;
  nod: number;
  grip: Grip;
  elbow: "out" | "in" | "down" | "up";
  /** Squash and stretch of the spine, 1 at rest: a body turned end on to us is seen shorter. */
  spine?: number;
  /** Knees put by hand, for the upside-down and folded shapes the leg solver would bend the wrong way. */
  knees?: { left: Pt; right: Pt };
  /** 0 to 1: how far those knees take over from the solved ones. */
  kneeHold?: number;
  /** Which way each shoe points: -1 left, 1 right, 0 at us. */
  toes?: { left: number; right: number };
  /** 0 to 1: a shout to the crowd. */
  mouth?: number;
};

const mixNumber = (a: number, b: number, t: number) => a + (b - a) * t;

const mixKey = (a: Key, b: Key, t: number): Key => ({
  pelvis: lerp(a.pelvis, b.pelvis, t),
  lean: mixNumber(a.lean, b.lean, t),
  face: mixNumber(a.face, b.face, t),
  left: lerp(a.left, b.left, t),
  right: lerp(a.right, b.right, t),
  leftFoot: lerp(a.leftFoot, b.leftFoot, t),
  rightFoot: lerp(a.rightFoot, b.rightFoot, t),
  nod: mixNumber(a.nod, b.nod, t),
  grip: t < 0.5 ? a.grip : b.grip,
  elbow: t < 0.5 ? a.elbow : b.elbow,
  spine: mixNumber(a.spine ?? 1, b.spine ?? 1, t),
  // A pose without placed knees lets the solver bend them, so the placed ones fade in or out of the solved ones.
  knees: a.knees && b.knees ? { left: lerp(a.knees.left, b.knees.left, t), right: lerp(a.knees.right, b.knees.right, t) } : (a.knees ?? b.knees),
  kneeHold: mixNumber(a.knees ? (a.kneeHold ?? 1) : 0, b.knees ? (b.kneeHold ?? 1) : 0, t),
  toes: { left: mixNumber(a.toes?.left ?? 1, b.toes?.left ?? 1, t), right: mixNumber(a.toes?.right ?? 1, b.toes?.right ?? 1, t) },
  mouth: mixNumber(a.mouth ?? 0, b.mouth ?? 0, t),
});

const TAU = Math.PI * 2;
/** Hands flat on the floor sit a touch above the feet. */
const HAND_DOWN = FLOOR - 1;
/** The figure's proportions, for poses that must put a head, a hand or a foot somewhere exact. */
const TORSO = 44;
const CHEST_TO_HEAD = 18.7;
const THIGH = 19.5;
const LEG = 38;

/** A point in depth round the dancer: x across the stage, y down, z out towards the audience. */
type Point3 = { x: number; y: number; z: number };
const p3 = (x: number, y: number, z: number): Point3 => ({ x, y, z });
const along = (from: Point3, dir: Point3, distance: number) => p3(from.x + dir.x * distance, from.y + dir.y * distance, from.z + dir.z * distance);
/** Seen from the crowd, a little above the floor: whatever is nearer us sits a little lower. */
const seen = (p: Point3): Pt => pt(p.x, p.y + p.z * 0.25);

/** The figure only has a front, so a spin folds back at each profile: front, side, front, the other side. */
const spinFacing = (turn: number) => Math.asin(Math.sin(turn));

/** The unit vector up the spine for a lean. */
const spineUp = (lean: number) => pt(Math.sin(lean), -Math.cos(lean));

/** The lean and spine stretch that put the chest where it is seen, kept near `around` so a blend turns the short way. */
function torsoTowards(pelvis: Pt, chest: Pt, around: number) {
  const d = sub(chest, pelvis);
  const raw = Math.atan2(d.x, -d.y);
  return { lean: raw + TAU * Math.round((around - raw) / TAU), spine: clamp(len(d) / TORSO, LIMITS.spineMin, LIMITS.spineMax) };
}

/** Near enough to where the figure puts a hip to aim a thigh from it. */
const hipAt = (pelvis: Pt, lean: number, face: number, side: "left" | "right") =>
  add(pelvis, scale(rotate(pt(1, 0), lean), (side === "left" ? 8 : -8) * Math.max(0.16, Math.cos((face * Math.PI) / 2))));

/** A leg held straight from the hip: the knee placed on the line so the solver can't fold it as it swings past us. */
const straightLeg = (hip: Pt, dir: Pt) => ({ knee: add(hip, scale(norm(dir), THIGH)), foot: add(hip, scale(norm(dir), LEG + 2)) });

/** Toes pointed along the shin when it lies flat, tucked out of sight when it stands up. */
const pointedToe = (knee: Pt, foot: Pt) => clamp((foot.x - knee.x) / 12, -1, 1);

/** Half-time swagger in place: a heavy step on the kick and on the clap, chin up, the near hand brushing dust off the far shoulder on the last beat. */
function strutKey(b: number, reduced: boolean): Key {
  const stride = b % 2;
  const leftSteps = Math.floor(b / 2) % 2 === 0;
  const swagger = reduced ? 0.4 : 1;
  const sink = Math.exp(-stride * 3.5);
  const lift = Math.sin(Math.PI * clamp(stride - 1)) * 6 * swagger;
  const sway = Math.sin((Math.PI * b) / 2) * swagger;
  const brushing = clamp((b % 4) - 3);
  const brushTo = lerp(pt(11, -42), pt(28, -33), ease((brushing - 0.3) / 0.45));
  const lifted = (x: number) => pt(x + lift * 0.6, ANKLE - lift);
  return {
    pelvis: pt(sway * 1.6, -1.6 + 2.6 * sink),
    lean: -0.07 + sway * 0.05,
    face: 0.38,
    left: pt(16 + sway * 4, 3),
    right: lerp(pt(-15 - sway * 4, 2), brushTo, ease(Math.sin(Math.PI * brushing) * 1.8)),
    leftFoot: leftSteps ? lifted(8) : pt(8, ANKLE),
    rightFoot: leftSteps ? pt(-7, ANKLE) : lifted(-7),
    nod: 0.15 + sink * 0.55,
    grip: "relaxed",
    elbow: "out",
  };
}

const RIGHT_PUMPS = [true, true, true, false];
const LEFT_PUMPS = [false, false, true, true];

/** Working the crowd: a bounce on every beat, a fist punched at the sky (the right on one and two, both with a shout on the clap, the left on four). */
function hypePumpKey(b: number, reduced: boolean): Key {
  const f = b - Math.floor(b);
  const beat = Math.floor(b) % 4;
  const bounce = Math.exp(-f * 4) * (reduced ? 0.4 : 1);
  // Up on the beat, a moment at the top, drawn down; the next punch winds up in the last fifth of the beat.
  const reach = (pumps: boolean[]) => (f < 0.8 ? (pumps[beat] ? 1 - ease((f - 0.1) / 0.7) : 0) : pumps[(beat + 1) % 4] ? ease((f - 0.8) / 0.2) : 0);
  const r = reach(RIGHT_PUMPS);
  const l = reach(LEFT_PUMPS);
  return {
    pelvis: pt(0, -3 + 3.4 * bounce),
    lean: -0.03 + 0.05 * bounce,
    face: 0.18,
    left: lerp(pt(15, -33), pt(22, -80), l),
    right: lerp(pt(-15, -33), pt(-21, -80), r),
    leftFoot: pt(14, ANKLE),
    rightFoot: pt(-13, ANKLE),
    nod: 0.1 + 0.4 * bounce - 0.5 * r * l,
    grip: "fist",
    elbow: "down",
    mouth: r * l * 0.9,
  };
}

/**
 * Flares: legs split wide and swung round the planted hands, the body
 * pivoting over them, a full circle every two beats. The hand on the near
 * side hops up to let the legs by as they swing out.
 */
function flareKey(b: number, reduced: boolean): Key {
  const sweep = spinFacing(Math.PI * b * (reduced ? 0.4 : 1));
  const side = Math.sin(sweep);
  const atUs = Math.cos(sweep);
  const rise = 3 * Math.abs(side);
  const hands = p3(-2, HAND_DOWN, 0);
  const shoulders = p3(hands.x, 3 - rise, 0);
  const pelvis3 = p3(hands.x + 38 * side, 24 - rise, 38 * atUs);
  const pelvis = seen(pelvis3);
  const { lean, spine } = torsoTowards(pelvis, seen(shoulders), 0);
  // Facing the way the legs point, so the body's right is the leg on the clockwise side of the split.
  const rightSide = p3(-atUs, 0, side);
  const split = 0.85;
  const lift = 0.22;
  const leg = (sign: number) => {
    const a = sweep + sign * split;
    const hip = along(pelvis3, rightSide, -sign * 7);
    const dir = p3(Math.sin(a) * Math.cos(lift), -Math.sin(lift), Math.cos(a) * Math.cos(lift));
    return { knee: seen(along(hip, dir, THIGH)), foot: seen(along(hip, dir, LEG + 2)) };
  };
  const right = leg(-1);
  const left = leg(1);
  const hop = 9 * clamp((Math.abs(side) - 0.55) / 0.45);
  const nearHand = (sign: number) => sign * side > 0;
  const hand = (sign: number) => sub(seen(along(hands, rightSide, sign * 7)), pt(0, nearHand(sign) ? hop : 0));
  return {
    pelvis,
    lean,
    spine,
    face: side * 0.9,
    left: hand(-1),
    right: hand(1),
    leftFoot: left.foot,
    rightFoot: right.foot,
    knees: { left: left.knee, right: right.knee },
    toes: { left: pointedToe(left.knee, left.foot), right: pointedToe(right.knee, right.foot) },
    nod: 0.3,
    grip: "flat",
    elbow: "out",
  };
}

/**
 * Windmills: rolling over the upper back with the legs split in a wide V,
 * the body swinging round the shoulders as it rolls. The legs sweep a circle
 * in the air: high on the back, out over the floor on the chest. A mill
 * every two beats; the head stays down at stage right.
 */
function windmillKey(b: number, reduced: boolean): Key {
  const roll = Math.PI * b * (reduced ? 0.4 : 1);
  const onBack = Math.cos(roll);
  const heading = 0.55 * Math.sin(roll);
  const shoulders = p3(24, 25, 0);
  const hipsUp = 5 + 7 * Math.max(0, onBack);
  const pelvis3 = p3(shoulders.x - 40 * Math.cos(heading), shoulders.y - hipsUp, -40 * Math.sin(heading));
  const pelvis = seen(pelvis3);
  const { lean, spine } = torsoTowards(pelvis, seen(shoulders), Math.PI / 2);
  // The legs fan out round the line of the body: straight up on the back, out along the floor on the chest.
  const outward = p3(-Math.cos(heading), 0, -Math.sin(heading));
  const radial = p3(0, -Math.cos(roll), Math.sin(roll));
  const cone = 0.15 + 1.1 * (1 + onBack) / 2;
  const centre = p3(outward.x * Math.cos(cone) + radial.x * Math.sin(cone), outward.y * Math.cos(cone) + radial.y * Math.sin(cone), outward.z * Math.cos(cone) + radial.z * Math.sin(cone));
  // Across the V: square to both the body line and the way the legs fan.
  const across = p3(outward.y * radial.z - outward.z * radial.y, outward.z * radial.x - outward.x * radial.z, outward.x * radial.y - outward.y * radial.x);
  const split = 0.6;
  const leg = (sign: number) => {
    const dir = p3(centre.x * Math.cos(split) + across.x * sign * Math.sin(split), centre.y * Math.cos(split) + across.y * sign * Math.sin(split), centre.z * Math.cos(split) + across.z * sign * Math.sin(split));
    const hip = along(pelvis3, across, sign * 6);
    return { knee: seen(along(hip, dir, THIGH)), foot: seen(along(hip, dir, LEG + 2)) };
  };
  const left = leg(1);
  const right = leg(-1);
  // Hands push the floor either side of the shoulders, the near one lifting as the legs come over.
  const push = Math.max(0, Math.sin(roll));
  return {
    pelvis,
    lean,
    spine,
    face: -onBack * 0.9,
    left: pt(shoulders.x - 14, HAND_DOWN - 2),
    right: pt(shoulders.x + 2, HAND_DOWN + 2 - 7 * push),
    leftFoot: left.foot,
    rightFoot: right.foot,
    knees: { left: left.knee, right: right.knee },
    toes: { left: pointedToe(left.knee, left.foot), right: pointedToe(right.knee, right.foot) },
    nod: 0.5,
    grip: "flat",
    elbow: "out",
  };
}

/**
 * The airflare, the biggest trick of the set. Pushed off the right hand, the
 * whole body leaves the floor and swings over the top with the legs in a
 * wide V, is caught on the left hand, and comes down head first: the
 * headspin starts from where it lands.
 */
function airflareKey(b: number, reduced: boolean): Key {
  const swing = ease((b - 0.2) / 1.4);
  const flight = clamp((b - 0.35) / 1.1);
  const height = Math.sin(Math.PI * flight) * (reduced ? 0.4 : 1);
  const settle = ease((b - 1.55) / 0.45);
  const lean = lerp(pt(Math.PI - 0.75 + 1.5 * swing, 0), pt(Math.PI + 0.6, 0), settle).x;
  const spine = Math.max(LIMITS.spineMin, 1 - 0.42 * height);
  const head = lerp(pt(lerp(pt(20, 0), pt(-16, 0), swing).x, 26 - 16 * height), pt(-4, 28.6), settle);
  const up = spineUp(lean);
  const pelvis = sub(head, scale(up, TORSO * spine + CHEST_TO_HEAD));
  const face = 0.45 * Math.cos(Math.PI * swing);
  const split = 0.42 + 0.3 * height;
  const legs = (side: "left" | "right") => straightLeg(hipAt(pelvis, lean, face, side), rotate(scale(up, -1), side === "right" ? split : -split));
  const left = legs("left");
  const right = legs("right");
  // Off the floor in flight, reaching down for the catch; the left hand takes the weight, then the right comes down beside it.
  const reachDown = (x: number) => pt(x, 24 - 6 * height);
  const rightHand = b < 0.35 ? pt(16, HAND_DOWN) : lerp(reachDown(12), pt(8, HAND_DOWN), settle);
  const leftHand = lerp(lerp(pt(-14, 8), reachDown(-10), ease((b - 0.3) / 0.4)), pt(-14, HAND_DOWN), ease((b - 1.35) / 0.2));
  return {
    pelvis,
    lean,
    spine,
    face,
    left: leftHand,
    right: rightHand,
    leftFoot: left.foot,
    rightFoot: right.foot,
    knees: { left: left.knee, right: right.knee },
    toes: { left: -0.6, right: 0.6 },
    nod: 0,
    grip: height > 0.3 ? "open" : "flat",
    elbow: "in",
  };
}

/**
 * Headspin, out of the airflare's landing: the legs swing up over the head
 * from a tripod, the hands let go and he spins on the crown. Over two beats
 * the legs close into a pencil and the spin speeds up, then they open out
 * and it slows, wobbling like a top.
 */
function headspinKey(b: number, reduced: boolean): Key {
  const up = ease(b / 0.6);
  const spun = Math.max(0, b - 0.3);
  const pencil = Math.sin((Math.PI * spun) / 4) ** 2;
  // Turns so far: 0.75 a beat open, 1.65 a beat closed, integrated over the pencil's rise and fall.
  const turns = (reduced ? 0.25 : 1) * (0.75 * spun + 0.9 * (spun / 2 - Math.sin((Math.PI * spun) / 2) / Math.PI));
  const heading = spinFacing(TAU * turns);
  const across = Math.cos(heading);
  const face = Math.sin(heading) * 0.92;
  const wobble = reduced ? 0 : 0.05 * Math.sin(Math.PI * b) * (1 - pencil);
  const lean = Math.PI + 0.6 * (1 - up) + wobble;
  const spine = 1 + 0.04 * pencil;
  const up3 = spineUp(lean);
  const head = pt(-4, 28.6);
  const pelvis = sub(head, scale(up3, TORSO * spine + CHEST_TO_HEAD));
  const chest = add(pelvis, scale(up3, TORSO * spine));
  const sideways = rotate(pt(1, 0), lean);
  // Legs swing up through a pike on the way in, then hold the V, closing to a pencil at the fastest.
  const pike = 0.5 * (1 - up);
  const split = (0.62 - 0.56 * pencil) * across;
  const legs = (side: "left" | "right") => {
    const sign = side === "right" ? 1 : -1;
    const { knee, foot } = straightLeg(hipAt(pelvis, lean, face, side), rotate(scale(up3, -1), pike + sign * split));
    // The near foot sits a little lower, as it would seen from just above.
    const depth = pt(0, 2.5 * sign * face * (1 - pencil));
    return { knee: add(knee, scale(depth, 0.5)), foot: add(foot, depth) };
  };
  const left = legs("left");
  const right = legs("right");
  const release = ease((b - 0.7) / 0.5);
  const outstretched = (sign: number) => add(chest, add(scale(sideways, -sign * 30 * across), scale(up3, 4)));
  const tucked = (sign: number) => add(chest, add(scale(sideways, -sign * 4), scale(up3, -9)));
  const spinHand = (sign: number) => lerp(outstretched(sign), tucked(sign), pencil);
  return {
    pelvis,
    lean,
    spine,
    face,
    left: lerp(pt(head.x - 15, HAND_DOWN), spinHand(-1), release),
    right: lerp(pt(head.x + 15, HAND_DOWN), spinHand(1), release),
    leftFoot: left.foot,
    rightFoot: right.foot,
    knees: { left: left.knee, right: right.knee },
    toes: { left: -0.5 * across, right: 0.5 * across },
    nod: 0,
    grip: release < 0.5 ? "flat" : pencil > 0.5 ? "fist" : "open",
    elbow: release < 0.5 ? "up" : "in",
  };
}

/**
 * A baby freeze, mirrored from the chair freeze so the two never look alike:
 * head down at stage right, hips held high on the near elbow, knees tucked
 * to the chest and the feet hooked up behind. Snapped into on the clap with
 * a small settle, then still.
 */
function babyFreezeKey(b: number): Key {
  const settle = Math.exp(-b * 9) * Math.sin(Math.min(b, 0.35) * 18);
  const lean = 2.2;
  const spine = 0.9;
  const face = 0.7;
  const up = spineUp(lean);
  const head = pt(30, 30 - 2 * settle);
  const pelvis = sub(head, scale(up, TORSO * spine + CHEST_TO_HEAD));
  const front = rotate(pt(1, 0), lean);
  // Thighs pulled in along the body towards the chest; shins folded back so the feet hook up behind.
  const thigh = norm(add(scale(front, 0.85), scale(up, 0.5)));
  const shin = norm(add(scale(front, -0.3), scale(up, -0.95)));
  const leg = (side: "left" | "right", reachIn: number) => {
    const knee = add(hipAt(pelvis, lean, face, side), scale(thigh, THIGH * reachIn));
    return { knee, foot: add(knee, scale(shin, 18)) };
  };
  const left = leg("left", 1);
  const right = leg("right", 0.92);
  return {
    pelvis,
    lean,
    spine,
    face,
    left: pt(18, HAND_DOWN + 1),
    right: pt(6, HAND_DOWN),
    leftFoot: left.foot,
    rightFoot: right.foot,
    knees: { left: left.knee, right: right.knee },
    toes: { left: -0.4, right: -0.4 },
    nod: 0.3,
    grip: "flat",
    elbow: "out",
  };
}

/**
 * A shoulder freeze: stacked on the near shoulder with the legs split high in the air.
 */
function shoulderFreezeKey(b: number): Key {
  const settle = Math.exp(-b * 9) * Math.sin(Math.min(b, 0.35) * 18);
  const lean = -2.35;
  const spine = 0.92;
  const face = 0.62;
  const up = spineUp(lean);
  const head = pt(28, 30 - 2 * settle);
  const pelvis = sub(head, scale(up, TORSO * spine + CHEST_TO_HEAD));
  const front = rotate(pt(1, 0), lean);
  const thigh = norm(add(scale(front, 0.75), scale(up, 0.65)));
  const shin = norm(add(scale(front, -0.25), scale(up, -0.95)));
  const leg = (side: "left" | "right", reachOut: number) => {
    const knee = add(hipAt(pelvis, lean, face, side), scale(thigh, THIGH * 0.6));
    return { knee, foot: add(knee, scale(rotate(shin, reachOut), 20)) };
  };
  const left = leg("left", -0.55);
  const right = leg("right", 0.65);
  return {
    pelvis,
    lean,
    spine,
    face,
    left: pt(-18, HAND_DOWN - 1),
    right: pt(12, HAND_DOWN),
    leftFoot: left.foot,
    rightFoot: right.foot,
    knees: { left: left.knee, right: right.knee },
    toes: { left: -0.5, right: 0.5 },
    nod: 0.25,
    grip: "flat",
    elbow: "up",
  };
}

/**
 * The suicide drop, out of a fill: spring up tall and kick a leg high, then
 * fall back flat as a board (slow to tip, fast to land), slapping the floor
 * on the downbeat. A beat lying there, then the kip-up: roll back onto the
 * shoulders with the knees in, whip the legs over and land on the feet on
 * the clap. Four beats, from the clap of the fill to the clap after it.
 */
function suicideDropKey(b: number, reduced: boolean): Key {
  const rise = ease(b / 0.55);
  const kick = ease((b - 0.4) / 0.55);
  const fall = clamp(b - 1) ** 2;
  const bounce = Math.sin(Math.PI * clamp((b - 2) / 0.3)) * (reduced ? 1 : 3);
  const lower = ease((b - 2.1) / 0.6);
  const tuck = ease((b - 2.6) / 0.6);
  const snap = ease((b - 3.2) / 0.45);
  const land = ease((b - 3.65) / 0.35);
  // Each stage takes over from the one before as its own clock runs from 0 to 1.
  const chain = (crouch: Pt, tall: Pt, flat: Pt, rolled: Pt, arched: Pt, standing: Pt) =>
    lerp(lerp(lerp(lerp(lerp(crouch, tall, rise), flat, fall), rolled, tuck), arched, snap), standing, land);
  const chainNumber = (crouch: number, tall: number, flat: number, rolled: number, arched: number, standing: number) =>
    chain(pt(crouch, 0), pt(tall, 0), pt(flat, 0), pt(rolled, 0), pt(arched, 0), pt(standing, 0)).x;
  const kickedFoot = lerp(pt(32, ANKLE), pt(50, -30), kick * (reduced ? 0.6 : 1));
  const pelvis = sub(chain(pt(16, 16), pt(24, -5), pt(14, 27.5), pt(4, 2), pt(10, -9), pt(6, -2)), pt(0, bounce));
  const lean = chainNumber(0.6, -0.3, -Math.PI / 2, -Math.PI / 2 - 0.75, -0.45, 0);
  const face = 0.82;
  const kneesIn = tuck * (1 - snap);
  const front = rotate(pt(1, 0), lean);
  const up = spineUp(lean);
  const tuckedKnee = (side: "left" | "right") => add(hipAt(pelvis, lean, face, side), scale(norm(add(scale(front, 0.4), scale(up, 0.9))), THIGH));
  const tuckedFoot = (side: "left" | "right") => add(tuckedKnee(side), scale(norm(add(scale(front, -0.2), scale(up, -0.9))), 17));
  const flatRight = lerp(pt(40, -2), pt(50, 30), lower);
  return {
    pelvis,
    lean,
    face,
    left: chain(pt(30, HAND_DOWN), pt(14, -80), pt(-24, HAND_DOWN + 2), pt(-28, HAND_DOWN), pt(-30, 30), pt(26, -38)),
    right: chain(pt(22, HAND_DOWN), pt(30, -76), pt(-14, HAND_DOWN - 3), pt(-22, HAND_DOWN - 2), pt(-20, 26), pt(-18, -38)),
    leftFoot: lerp(chain(pt(8, ANKLE), pt(22, ANKLE), pt(54, HAND_DOWN), pt(-30, -12), pt(16, ANKLE), pt(14, ANKLE)), tuckedFoot("left"), kneesIn),
    rightFoot: lerp(chain(pt(20, ANKLE), kickedFoot, flatRight, pt(-22, -20), pt(2, ANKLE), pt(-4, ANKLE)), tuckedFoot("right"), kneesIn),
    knees: { left: tuckedKnee("left"), right: tuckedKnee("right") },
    kneeHold: kneesIn,
    nod: chainNumber(0.4, -0.2, -0.3, 0.6, -0.2, 0.3),
    grip: b > 1.6 && b < 3.4 ? "flat" : "open",
    elbow: "out",
  };
}

/** One pose per move, from the beats since the move began. */
function keyFor(move: DanceMove, b: number, reduced: boolean): Key {
  const f = b - Math.floor(b);
  const hitDown = Math.exp(-f * 4);
  switch (move) {
    case "strut":
      return strutKey(b, reduced);
    case "hypePump":
      return hypePumpKey(b, reduced);
    case "flare":
      return flareKey(b, reduced);
    case "windmill":
      return windmillKey(b, reduced);
    case "airflare":
      return airflareKey(b, reduced);
    case "headspin":
      return headspinKey(b, reduced);
    case "babyFreeze":
      return babyFreezeKey(b);
    case "shoulderFreeze":
      return shoulderFreezeKey(b);
    case "suicideDrop":
      return suicideDropKey(b, reduced);
    case "toprock": {
      // Step forward on the beat and back, the other foot on the next; arms swing against the legs.
      const second = Math.floor(b) % 2 === 1;
      const step = Math.sin(Math.PI * f) * (reduced ? 0.4 : 1);
      const stepping = pt(6 + step * 9, ANKLE - step * 5);
      const planted = pt(-5, ANKLE);
      const swing = second ? -1 : 1;
      return {
        pelvis: pt(step * 2.5, 2 * hitDown - 2.4),
        lean: -0.03 + step * 0.07,
        face: 0.86,
        left: pt(10 + swing * 6, -40 + swing * 4),
        right: pt(-6 - swing * 8, -46 - swing * 3),
        leftFoot: second ? stepping : planted,
        rightFoot: second ? planted : stepping,
        nod: 0.2 + hitDown * 0.7,
        grip: "fist",
        elbow: "down",
      };
    }
    case "drop": {
      const t = ease(b);
      return {
        pelvis: pt(2 * t, 18 * t),
        lean: 0.62 * t,
        face: 0.7,
        left: lerp(pt(14, -44), pt(16, FLOOR - 1), t),
        right: lerp(pt(-10, -38), pt(3, FLOOR - 1), t),
        leftFoot: lerp(pt(-6, ANKLE), pt(10, ANKLE), t),
        rightFoot: lerp(pt(3, ANKLE), pt(-12, ANKLE), t),
        nod: 0.5,
        grip: "flat",
        elbow: "out",
      };
    }
    case "sixstep":
    case "kick": {
      // Low over both hands, legs walking round behind them: a full circle every two beats.
      const theta = Math.PI * b;
      const pelvis = pt(-8 + Math.cos(theta) * 4, 20 + Math.sin(theta) * 2);
      const kick = move === "kick" ? Math.exp(-f * 5) : 0;
      const lift = Math.sin(theta) > 0.55 ? 5 : 0;
      return {
        pelvis,
        lean: 0.95 + Math.sin(theta) * 0.1,
        face: 0.75,
        left: pt(22, FLOOR - 1),
        right: pt(12, FLOOR - 1 - lift),
        leftFoot: move === "kick" ? lerp(pt(pelvis.x - 8, ANKLE), pt(pelvis.x - 38, ANKLE - 12), kick) : pt(pelvis.x - 4 + Math.cos(theta) * 17, ANKLE - Math.max(0, Math.sin(theta)) * 4),
        rightFoot: pt(pelvis.x - 4 + Math.cos(theta + Math.PI) * 17, ANKLE - Math.max(0, Math.sin(theta + Math.PI)) * 4),
        nod: 0.4,
        grip: "flat",
        elbow: "out",
      };
    }
    case "coffee": {
      // Coffee grinder: a wide scissor sweep of the legs round the planted hands.
      const theta = Math.PI * b;
      const pelvis = pt(-8 + Math.cos(theta) * 8, 18 + Math.sin(theta * 2) * 2);
      return {
        pelvis,
        lean: 0.92 + Math.sin(theta) * 0.08,
        face: 0.72,
        left: pt(24, FLOOR - 1),
        right: pt(10, FLOOR - 1),
        leftFoot: pt(pelvis.x + Math.cos(theta) * 22, ANKLE - Math.max(0, Math.sin(theta)) * 7),
        rightFoot: pt(pelvis.x + Math.cos(theta + Math.PI) * 22, ANKLE - Math.max(0, Math.sin(theta + Math.PI)) * 7),
        nod: 0.38,
        grip: "flat",
        elbow: "out",
      };
    }
    case "freeze": {
      // A chair freeze: head near the floor, the right elbow tucked into the hip, legs folded in the air.
      const hold = Math.min(1, b / 0.12);
      return {
        pelvis: pt(12, 6 + 6 * (1 - hold)),
        lean: -2.1,
        face: 0.8,
        left: pt(16, -20),
        right: pt(-16, FLOOR - 1),
        leftFoot: pt(36, -16),
        rightFoot: pt(26, -32),
        nod: -0.3,
        grip: "flat",
        elbow: "up",
      };
    }
  }
}

type Palette = { sky: string; skyLow: string; wall: string; mortar: string; ground: string; mat: string; matStripe: string; lamp: string; mural: string[] };

const PALETTES: Record<Theme, Palette> = {
  dark: { sky: "#06060c", skyLow: "#141224", wall: "#3a2422", mortar: "#1c1110", ground: "#2a2830", mat: "#33313c", matStripe: "#4c4a58", lamp: "rgba(255, 170, 70, 0.55)", mural: ["#5a2a6a", "#2a5a6a", "#6a5a2a"] },
  light: { sky: "#7ec4f2", skyLow: "#d6efff", wall: "#d9d2c6", mortar: "#b8afa0", ground: "#b7b3ac", mat: "#5a5866", matStripe: "#7a7888", lamp: "rgba(0,0,0,0)", mural: ["#ff5a7a", "#3ddcf5", "#ffd23d", "#7a5cff"] },
};

export class Cypher extends Scene {
  readonly caption = "The breaker: toprock, down on the drop, freeze on the clap.";
  private plan: DanceStep[];
  private look: Look;
  private fig?: Figure;
  private ids: string[];
  private bass?: Lane;
  private kick?: Lane;

  constructor(perf: Performance) {
    super(perf);
    this.plan = dancePlan(barMap(perf));
    this.ids = perf.tracks.map((c) => c.track.id);
    const drums = perf.tracks.find((c) => c.track.patch.drums);
    if (drums) this.kick = splitKit(drums.lane).rightFoot;
    this.bass = perf.tracks.find((c) => c.track.role === "bass")?.lane;
    this.look = castLook(hash(`${perf.arrangement.songId}/bboy`), { outfits: ["tracksuit"], tops: ["#e2384f"], trims: ["#f6f1e8"], bottoms: ["#23232e"], shoes: ["#f6f1e8"], hair: ["cap"] }, { hairStyle: "cap", trim: "#f6f1e8", outfit: "tracksuit" });
  }

  protected world(): World {
    return { x0: -120, x1: 120, y0: -122, y1: 14 };
  }

  protected light(theme: Theme): Light {
    return theme === "dark"
      ? { dir: { x: -0.5, y: -0.86 }, shadow: "#14081c", shadeAmount: 0.5, shadeDepth: 3.4, rim: { color: "#ffb260", width: 1, alpha: 0.95 }, ink: 0.85, inkTone: "#140a18" }
      : { dir: { x: -0.6, y: -0.8 }, shadow: "#3a4a6a", shadeAmount: 0.24, shadeDepth: 3, rim: { color: "#fffbe8", width: 0.8, alpha: 0.6 }, ink: 0.8, inkTone: "#2a2a3a" };
  }

  /** The pose now, blended out of the previous move for the first third of a beat. */
  private keyAt(beat: number, reduced: boolean): Key {
    const index = this.plan.findIndex((s) => beat >= s.from - 1e-6 && beat < s.to);
    const step = this.plan[index] ?? this.plan[this.plan.length - 1] ?? { from: 0, to: 4, move: "toprock" as DanceMove };
    const now = keyFor(step.move, Math.max(0, beat - step.from), reduced);
    const prev = this.plan[index - 1];
    const into = beat - step.from;
    if (!prev || into > 0.35) return now;
    return mixKey(keyFor(prev.move, prev.to - prev.from, reduced), now, ease(into / 0.35));
  }

  protected paintBackdrop(ctx: CanvasRenderingContext2D, theme: Theme) {
    const pal = PALETTES[theme];
    const v = this.camera.view;
    const sky = ctx.createLinearGradient(0, v.y0, 0, -30);
    sky.addColorStop(0, pal.sky);
    sky.addColorStop(1, pal.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    // A long wall behind the floor: bricks at night, a painted mural by day.
    const wallTop = -78;
    ctx.fillStyle = pal.wall;
    ctx.fillRect(v.x0, wallTop, v.x1 - v.x0, -6 - wallTop);
    if (theme === "dark") {
      ctx.strokeStyle = pal.mortar;
      ctx.lineWidth = 0.6;
      for (let y = wallTop; y < -6; y += 4.4) {
        ctx.beginPath();
        ctx.moveTo(v.x0, y);
        ctx.lineTo(v.x1, y);
        const offset = (Math.round((y - wallTop) / 4.4) % 2) * 5;
        for (let x = v.x0 + offset; x < v.x1; x += 10) {
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 4.4);
        }
        ctx.stroke();
      }
      // A rolled-down shop shutter.
      ctx.fillStyle = "#2a2a34";
      ctx.fillRect(40, -66, 60, 60);
      ctx.strokeStyle = "#3a3a46";
      for (let y = -66; y < -6; y += 2.4) {
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(100, y);
        ctx.stroke();
      }
    } else {
      // A mural with no words: a big setting sun behind bold diagonal bands, a scatter of dots.
      ctx.save();
      ctx.beginPath();
      ctx.rect(v.x0, wallTop, v.x1 - v.x0, -6 - wallTop);
      ctx.clip();
      ctx.fillStyle = "#ffb34a";
      ctx.beginPath();
      ctx.arc(-10, -10, 52, Math.PI, 0);
      ctx.fill();
      pal.mural.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.9;
        const x = -150 + i * 34;
        ctx.fill(poly([pt(x, -6), pt(x + 16, -6), pt(x + 76, wallTop), pt(x + 60, wallTop)]));
      });
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 40; i++) ctx.fill(ellipse(40 + (i % 8) * 6, -70 + Math.floor(i / 8) * 6, 1.2, 1.2));
      ctx.restore();
      ctx.globalAlpha = 1;
      // A basketball hoop on its pole.
      ctx.fillStyle = "#5a5a66";
      ctx.fillRect(98, -96, 2.4, 90);
      ctx.fillStyle = "#f6f6f2";
      ctx.fillRect(86, -96, 18, 12);
      ctx.strokeStyle = "#ff6a2a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(92, -84, 5, 1.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = pal.ground;
    ctx.fillRect(v.x0, -6, v.x1 - v.x0, v.y1 + 6);
    // The lino: a grey roll with a stripe along it.
    ctx.fillStyle = pal.mat;
    ctx.fill(poly([pt(-74, -4), pt(74, -4), pt(84, 8), pt(-84, 8)]));
    ctx.fillStyle = pal.matStripe;
    ctx.fill(poly([pt(-75, -1), pt(75, -1), pt(76.6, 1), pt(-76.6, 1)]));
    if (theme === "dark") {
      // The sodium lamp on its pole and the cone it throws.
      ctx.fillStyle = "#1a1a22";
      ctx.fillRect(-104, -96, 2.6, 92);
      ctx.fillRect(-104, -96, 24, 2.4);
      ctx.fillStyle = "#ffcf8a";
      ctx.fill(ellipse(-82, -92, 4, 1.6));
      const cone = ctx.createLinearGradient(0, -92, 0, 10);
      cone.addColorStop(0, pal.lamp);
      cone.addColorStop(1, "rgba(255, 170, 70, 0.08)");
      ctx.fillStyle = cone;
      ctx.fill(poly([pt(-86, -92), pt(-78, -92), pt(40, 10), pt(-110, 10)]));
    }
  }

  protected paintScene(p: Painter, frame: FrameInfo) {
    const muted = this.ids.every((id) => frame.muted.has(id));
    this.boombox(p, frame, muted);
    const fig = (this.fig ??= new Figure(p, this.look));
    const key = muted ? keyFor("toprock", 0.0, true) : this.keyAt(frame.beat, frame.reduced);
    const pose: Pose = {
      lean: key.lean,
      face: key.face,
      spine: key.spine,
      pelvis: key.pelvis,
      head: { tilt: 0, nod: key.nod, eyes: blinking(frame.wall, 0.2) ? "closed" : "open", mouth: key.mouth ?? 0, brows: 0.2 },
      arms: { left: { hand: key.left, elbow: key.elbow, grip: key.grip }, right: { hand: key.right, elbow: key.elbow, grip: key.grip } },
      legs: { left: { foot: aboveTheMat(key.leftFoot, ANKLE), toe: key.toes?.left ?? 1 }, right: { foot: aboveTheMat(key.rightFoot, ANKLE), toe: key.toes?.right ?? 1 } },
      breath: (Math.sin(frame.wall * 2.2) + 1) / 2,
    };
    fig.set(pose);
    if (key.knees) {
      // Placed knees take over from the solved ones only as far as the pose asks.
      const hold = key.kneeHold ?? 1;
      pose.legs.left.knee = aboveTheMat(lerp(fig.sk.knee.left, key.knees.left, hold), KNEE_DOWN);
      pose.legs.right.knee = aboveTheMat(lerp(fig.sk.knee.right, key.knees.right, hold), KNEE_DOWN);
      fig.set(pose);
    }
    p.contactShadow(fig.sk.pelvis.x, 1, 30, 4, "#000000", frame.theme === "dark" ? 0.5 : 0.25);
    p.ctx.save();
    p.ctx.translate(0, -FLOOR);
    enter(this, FLOOR + MAT_NEAR);
    // The far limbs first, then the body, then the near ones; which side is near flips as a spin turns him round.
    // Facing us, both legs hang behind the hem of the jacket; only side on does the near leg come in front of the hip.
    const [far, near] = key.face >= 0 ? (["left", "right"] as const) : (["right", "left"] as const);
    const sideOn = Math.abs(fig.sk.face) >= 0.5;
    fig.arm(far);
    fig.legs(far);
    if (!sideOn) fig.legs(near);
    fig.torso();
    fig.head();
    if (sideOn) fig.legs(near);
    fig.arm(near);
    leave();
    p.ctx.restore();
  }

  /** A boombox on the ground, its woofers pushing out with the 808 and the kick. */
  private boombox(p: Painter, frame: FrameInfo, muted: boolean) {
    const x = -96;
    const y = -2;
    const thump = muted ? 0 : Math.max(this.bass ? pulse(this.bass, frame.t, 0.15) : 0, this.kick ? pulse(this.kick, frame.t, 0.12) : 0);
    p.part(roundRect(x - 18, y - 22, 36, 22, 3), "#2a2a34");
    p.part(capsule(pt(x - 12, y - 24), pt(x + 12, y - 24), 1.2, 1.2), "#9a98a6", { rim: false });
    for (const side of [-1, 1]) {
      const c = pt(x + side * 9.5, y - 11);
      p.part(ellipse(c.x, c.y, 7.2, 7.2), "#16161c");
      p.part(ellipse(c.x, c.y, 5 + thump * 0.8, 5 + thump * 0.8), mix("#3a3a46", "#5a5a6a", thump));
      p.part(ellipse(c.x, c.y, 1.6, 1.6), "#9a98a6", { rim: false });
    }
    p.part(roundRect(x - 3, y - 19, 6, 4, 1), "#3ddcf5", { rim: false, shade: false });
  }

  regions(): Region[] {
    return [this.region(this.ids, "the breaker (the whole beat)", -60, -90, 60, 10)];
  }
}
