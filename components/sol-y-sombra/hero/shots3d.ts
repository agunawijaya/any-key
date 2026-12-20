import { Crowd, type Mood } from "@/lib/sol-y-sombra/crowd";
import { afternoonSun, around, PLAZA, sunPatch } from "@/lib/sol-y-sombra/plaza";
import type { PassKind } from "@/lib/sol-y-sombra/rig/choreography";
import { Ring, type BeatRequest } from "@/lib/sol-y-sombra/rig/ring";
import { distance, flat, normalize } from "@/lib/sol-y-sombra/rig/vec";
import type { Camera } from "../render/camera";
import { CinematicDirector } from "../scene/cinematic";
import type { Figure, RingFrame } from "../styles/style";
import type { Shot, ShotState } from "./shots";

/*
 * The 3D motion pass: the three cape moves played by the real rig and
 * filmed by the cinematic director, for judging movement, cloth and camera
 * together in the Stylized 3D style. `?shot=motion-veronica` (or -outside,
 * -swirl, -loop) picks one; `arena-close` is the Arena's close pass, seen
 * from the gameplay camera with the assist ring on the sand.
 */

const SUN = afternoonSun(-0.45, 0.4);
const PATCH = sunPatch(SUN);

/** The 3D style letters nothing on the picture. */
const NO_LETTERING = { title: "", subtitle: "", ribbon: null, stamp: null };

const figureOf = (ring: Ring): Figure => ({
  skeleton: ring.skeleton,
  strands: [...ring.tassels.map((c) => c.points), ...ring.fringes.map((c) => c.points)],
  holds: { left: ring.grip.leftHold, right: ring.grip.rightHold },
});

type MotionState = ShotState & { director: CinematicDirector };

function program(kind: PassKind | "loop"): BeatRequest[] {
  if (kind === "loop")
    return [
      { kind: "pass", pass: "veronica", side: -1, paw: true },
      { kind: "pass", pass: "outside", side: 1 },
      { kind: "pass", pass: "swirl", side: -1 },
      { kind: "walk-off", distance: 5 },
      { kind: "wait", seconds: 0.6 },
    ];
  return [
    { kind: "pass", pass: kind, side: -1, paw: true },
    { kind: "walk-off", distance: 5 },
    { kind: "wait", seconds: 0.4 },
  ];
}

/** When the horns pass closest in the first pass of a program, found once by playing it through. */
const closestCache = new Map<string, number>();
function firstClosest(kind: PassKind | "loop", outcome?: BeatRequest) {
  const key = `${kind}/${outcome ? "o" : ""}`;
  const cached = closestCache.get(key);
  if (cached !== undefined) return cached;
  const ring = new Ring({ program: outcome ? [outcome] : program(kind), loop: false });
  let best = Infinity;
  let at = 0;
  for (let t = 0; t < 10 * 240; t++) {
    ring.step();
    const d = distance(flat(ring.bullPose.poll), flat(ring.skeleton.pelvis));
    if (ring.time > 2 && ring.beatNumber <= 1 && d < best) {
      best = d;
      at = ring.time;
    }
  }
  closestCache.set(key, at);
  return at;
}

function frameOf(state: ShotState, extra: Partial<RingFrame> = {}): RingFrame {
  return {
    figures: [figureOf(state.ring)],
    bull: state.ring.bullPose,
    capes: [state.ring.cape],
    dust: state.ring.dust,
    crowd: state.crowd,
    thrown: state.crowd.thrown,
    sun: SUN,
    patch: PATCH,
    text: NO_LETTERING,
    breakout: false,
    gateGlow: 0,
    time: state.time,
    ...extra,
  };
}

/** The crowd warms up as the horns come close, and cheers after each pass. */
function crowdMood(ring: Ring): Mood {
  const pass = ring.passing;
  const near = pass ? Math.max(0, 1 - Math.abs(ring.tick - pass.closestTick) / 360) : 0;
  return { standing: 0.08 + 0.3 * near, arms: 0.04 + 0.3 * near, wave: null, waving: near > 0.5 };
}

function motionShot(kind: PassKind | "loop"): Shot {
  return {
    get still() {
      return firstClosest(kind) - 0.05;
    },
    loop: kind === "loop" ? 20 : 10,
    create: (): MotionState => ({ ring: new Ring({ program: program(kind), loop: true }), crowd: new Crowd(), time: 0, director: new CinematicDirector() }),
    advance(state, dt) {
      const slow = state.ring.slowMotion();
      state.ring.advance(dt * slow);
      state.time += dt * slow;
      state.crowd.update(dt * slow, crowdMood(state.ring));
    },
    compose(state, camera: Camera) {
      (state as MotionState).director.frame(state.ring, camera);
      return frameOf(state, { breakout: false });
    },
  };
}

/* ---------- The Arena's close pass ---------- */

const CLOSE: BeatRequest = { kind: "pass", pass: "veronica", side: -1, paw: true, outcome: "close" };

/** The gameplay camera: behind and above the matador's shoulder, the bull coming at us beyond the cape. */
/** The middle of the cape on the sand, where the horns will cross it. */
function clothCentre(ring: Ring) {
  const pos = ring.cape.pos;
  let x = 0;
  let z = 0;
  for (let i = 0; i < pos.length; i += 3) {
    x += pos[i];
    z += pos[i + 2];
  }
  const n = pos.length / 3;
  return { x: x / n, z: z / n };
}

/** The way down the bull's line, fixed as each pass begins so the camera holds still behind the matador. */
let arenaLine: { pass: number; x: number; z: number } | null = null;

export const arenaCloseShot: Shot = {
  get still() {
    return firstClosest("veronica", CLOSE) - 0.32;
  },
  loop: 9,
  create: () => ({ ring: new Ring({ program: [CLOSE, { kind: "walk-off", distance: 5 }], loop: true }), crowd: new Crowd(), time: 0 }),
  advance(state, dt) {
    state.ring.advance(dt);
    state.time += dt;
    state.crowd.update(dt, crowdMood(state.ring));
    // The bull's line as the pass begins, before it closes in: the camera stays behind the matador on it.
    const act = state.ring.passing;
    if (act && arenaLine?.pass !== act.startTick) {
      const centre = act.pass.centrePoint();
      const bull = flat(state.ring.bull.front);
      const len = Math.hypot(bull.x - centre.x, bull.z - centre.z) || 1;
      arenaLine = { pass: act.startTick, x: (bull.x - centre.x) / len, z: (bull.z - centre.z) / len };
    }
  },
  compose(state, camera) {
    const ring = state.ring;
    const m = flat(ring.skeleton.pelvis);
    const act = ring.passing;
    const centre = act ? act.pass.centrePoint() : m;
    // Over the shoulder away from the cape, looking down the bull's line as it was when the pass began.
    const fx = arenaLine?.x ?? 1;
    const fz = arenaLine?.z ?? 0;
    camera.look({ x: centre.x - fx * 4.2 + fz * 1.7, y: 2.25, z: centre.z - fz * 4.2 - fx * 1.7 }, { x: centre.x + fx * 4, y: 0.9, z: centre.z + fz * 4 }, 0.72);
    // The assist ring: where the horns will cross, closing as the moment to sweep arrives.
    const toClosest = act ? (act.closestTick - ring.tick) / 240 : 1;
    const cloth = clothCentre(ring);
    const assist = act && toClosest > -0.1 && toClosest < 1.4 ? { x: cloth.x, z: cloth.z, closing: Math.max(0, Math.min(1, 1 - toClosest / 1.4)), sweep: toClosest < 0.32 } : null;
    return frameOf(state, { assist });
  },
};

/* ---------- The portrait: matador and bull at the closest point of a pass ---------- */

/**
 * Close on the two of them as the horns come into the cape at the matador's
 * waist: from the side the bull comes from, low, a long lens; a fifth of a
 * second before they pass closest, while the bull's face is still turned to
 * us, its eye on the cloth.
 */
export const portraitShot: Shot = {
  get still() {
    return firstClosest("veronica", CLOSE) - 0.2;
  },
  loop: 9,
  create: () => ({ ring: new Ring({ program: [CLOSE, { kind: "walk-off", distance: 5 }], loop: true }), crowd: new Crowd(), time: 0 }),
  advance(state, dt) {
    state.ring.advance(dt);
    state.time += dt;
    state.crowd.update(dt, crowdMood(state.ring));
  },
  compose(state, camera) {
    const ring = state.ring;
    const chest = ring.skeleton.neckBase;
    const head = ring.bullPose.poll;
    const mid = { x: (chest.x + head.x) / 2, y: (chest.y + head.y) / 2 - 0.05, z: (chest.z + head.z) / 2 };
    // Square to the line between them, on the side the matador faces.
    const dx = head.x - chest.x;
    const dz = head.z - chest.z;
    const len = Math.hypot(dx, dz) || 1;
    const facing = ring.skeleton.chestQ;
    const fwd = { x: 1 - 2 * (facing.y * facing.y + facing.z * facing.z), z: 2 * (facing.x * facing.z - facing.w * facing.y) };
    let sx = -dz / len;
    let sz = dx / len;
    if (sx * fwd.x + sz * fwd.z < 0) [sx, sz] = [-sx, -sz];
    camera.look({ x: mid.x + sx * 4.3 - (dx / len) * 0.9, y: 1.2, z: mid.z + sz * 4.3 - (dz / len) * 0.9 }, { x: mid.x + (dx / len) * 0.25, y: mid.y - 0.12, z: mid.z + (dz / len) * 0.25 }, 0.44);
    return frameOf(state);
  },
};

/* ---------- The bull turned along the barrier ---------- */

/** The matador near the boards, the bull charging his cape and on past him, straight at them. */
const AT_THE_BOARDS: BeatRequest[] = [
  { kind: "walk-off", distance: 12 },
  { kind: "pass", pass: "outside", side: -1, paw: true },
  { kind: "walk-off", distance: 4 },
  { kind: "wait", seconds: 1 },
];

/** The first time the bull meets the boards in a program, found once by playing it through. */
const knockCache = new Map<string, number>();
function firstKnock(name: string, program: BeatRequest[]) {
  const cached = knockCache.get(name);
  if (cached !== undefined) return cached;
  const ring = new Ring({ program, loop: false });
  for (let t = 0; t < 30 * 240 && !ring.boardsHit; t++) ring.step();
  const at = ring.boardsHit ? ring.boardsHit.ringTick / 240 : 10;
  knockCache.set(name, at);
  return at;
}

/** The boards where the bull last knocked them, as the stage hands them to the styles. */
function knockOf(ring: Ring): RingFrame["boards"] {
  const hit = ring.boardsHit;
  if (!hit) return null;
  const age = (ring.tick - hit.ringTick) / 240;
  const shake = Math.max(0, Math.min(1, (hit.impact - 0.7) / 3));
  return age > 1.2 || shake <= 0 ? null : { at: hit.at, shake, age, hook: hit.hook };
}

/** Low on the sand in from the bull and a little ahead of it as it swings along the boards: its head at the planks, the sand flying, the stands behind. */
export const barrierShot: Shot = {
  get still() {
    return firstKnock("barrier", AT_THE_BOARDS) + 0.12;
  },
  loop: 14,
  create: () => ({ ring: new Ring({ program: AT_THE_BOARDS, loop: true }), crowd: new Crowd(), time: 0 }),
  advance(state, dt) {
    state.ring.advance(dt);
    state.time += dt;
    state.crowd.update(dt, crowdMood(state.ring));
  },
  compose(state, camera) {
    const ring = state.ring;
    const pose = ring.bullPose;
    const at = flat(pose.withers);
    const inward = normalize({ x: -at.x, y: 0, z: -at.z });
    const ahead = { x: Math.cos(pose.heading), y: 0, z: -Math.sin(pose.heading) };
    const eye = { x: at.x + inward.x * 5 + ahead.x * 2.6, y: 1.05, z: at.z + inward.z * 5 + ahead.z * 2.6 };
    const target = { x: at.x + ahead.x * 0.4 - inward.x * 0.5, y: 0.95, z: at.z + ahead.z * 0.4 - inward.z * 0.5 };
    camera.look(eye, target, 0.62);
    return frameOf(state, { boards: knockOf(ring) });
  },
};

/* ---------- The bull through the open door ---------- */

const ENTRANCE: BeatRequest[] = [{ kind: "bull-enters" }, { kind: "wait", seconds: 2 }];

/** When the bull's withers come level with the door, found once. */
let doorwayAt: number | null = null;
function throughTheDoor() {
  if (doorwayAt !== null) return doorwayAt;
  const ring = new Ring({ program: ENTRANCE, loop: false, opening: "paseo" });
  for (let t = 0; t < 20 * 240; t++) {
    ring.step();
    if (ring.bullPresent && Math.hypot(ring.bull.front.x, ring.bull.front.z) < PLAZA.ring - 0.35) break;
  }
  doorwayAt = ring.time;
  return doorwayAt;
}

/** Out on the sand, a little round from the bulls' door, as the bull bursts through it: the door swung back into the passage, the dark way behind. */
export const torilShot: Shot = {
  get still() {
    return throughTheDoor();
  },
  loop: 9,
  create: () => ({ ring: new Ring({ program: ENTRANCE, loop: false, opening: "paseo" }), crowd: new Crowd(), time: 0 }),
  advance(state, dt) {
    state.ring.advance(dt);
    state.time += dt;
    state.crowd.update(dt, crowdMood(state.ring));
  },
  compose(state, camera) {
    const az = PLAZA.torilAzimuth;
    camera.look(around(az - 0.27, PLAZA.ring - 7, 1.25), around(az + 0.02, PLAZA.ring - 0.6, 1.0), 0.6);
    const ring = state.ring;
    return frameOf(state, { bull: ring.bullPresent ? ring.bullPose : null, toril: ring.toril, figures: [], capes: [] });
  },
};

export const SHOTS_3D: Record<string, Shot> = {
  portrait: portraitShot,
  barrier: barrierShot,
  toril: torilShot,
  "motion-veronica": motionShot("veronica"),
  "motion-outside": motionShot("outside"),
  "motion-swirl": motionShot("swirl"),
  "motion-loop": motionShot("loop"),
  "arena-close": arenaCloseShot,
};
