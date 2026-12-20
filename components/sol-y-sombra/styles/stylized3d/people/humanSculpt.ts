/*
 * A person sculpted in code, in the rest pose of humanRig.ts.
 *
 * Proportions are a matador's: about seven and a half heads tall, long in
 * the leg, narrow in the waist, the chest carried high. Every limb is a loft
 * of cross-sections whose radii follow anatomy (the calf bulging behind and
 * low, the thigh full at the top, the forearm wide below the elbow and flat
 * at the wrist), welded into one body. The suit's jacket is its own shell,
 * cut from a thicker copy of the torso and arms, so its hem, its front
 * opening and the raised epaulettes stand off the body; the breeches,
 * sash, stockings and slippers are painted on the skin by the suit shader,
 * which knows the regions from the rest pose (suitMaterial.ts).
 *
 * The head, the hands and the hat are finer work, meshed on a finer grid.
 */

import { add, cross, dot, local, normalize, rotate, scale, sub, type Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import { blend, carve, chain, dilate, ellipsoid, loft, roundCone, trim, type Leaf, type Section, type Shape } from "../sculpt/field";
import { along, only } from "../sculpt/skin";
import { HB, humanRig } from "./humanRig";

const X: Vec3 = { x: 1, y: 0, z: 0 };
const UP: Vec3 = { x: 0, y: 1, z: 0 };

/** A bone's rest axes: its front, its length and its side. */
function axes(bone: number) {
  const q = humanRig().aimer.rest[bone].q;
  return { front: rotate(q, X), along: rotate(q, UP), q };
}

/** Sections given as [s, front, back, width] (and an optional squareness), the common case for limbs. */
const rings = (...rows: [number, number, number, number, number?][]): Section[] => rows.map(([s, a, a2, b, n]) => ({ s, a, a2, b, n }));

/* ---------- The body ---------- */

type Parts = {
  torso: Leaf;
  glutes: Leaf[];
  neck: Leaf;
  shoulders: Leaf[];
  upperArms: Leaf[];
  forearms: Leaf[];
  thighs: Leaf[];
  shins: Leaf[];
  feet: Leaf[];
};

let parts: Parts | null = null;

/** The lofts the body and the jacket are both cut from, made once. */
function bodyParts(): Parts {
  if (parts) return parts;
  const s = humanRig().rest;
  const pelvisUp = rotate(s.pelvisQ, UP);
  const crotch = add(s.pelvis, scale(pelvisUp, -0.085));
  const top = add(s.neckBase, { x: 0, y: 0.02, z: 0 });
  // The torso, from the crotch to the base of the neck: wide hips and seat, a narrow waist, the ribcage and a high chest.
  const torso = loft({
    path: [crotch, s.pelvis, s.spine1, s.spine2, s.neckBase, top],
    axis: X,
    sections: [
      { s: 0, a: 0.06, a2: 0.07, b: 0.09 },
      { s: 0.14, a: 0.085, a2: 0.082, b: 0.141 },
      { s: 0.27, a: 0.086, a2: 0.084, b: 0.138 },
      { s: 0.39, a: 0.083, a2: 0.083, b: 0.126, n: 2.2 },
      { s: 0.52, a: 0.094, a2: 0.09, b: 0.139, n: 2.3 },
      { s: 0.7, a: 0.112, a2: 0.1, b: 0.156, n: 2.5 },
      { s: 0.84, a: 0.098, a2: 0.1, b: 0.163, n: 2.6 },
      { s: 0.96, a: 0.062, a2: 0.068, b: 0.105 },
      { s: 1, a: 0.045, a2: 0.05, b: 0.07 },
    ],
    bind: along([0, HB.pelvis], [0.2, HB.pelvis], [0.42, HB.lumbar], [0.58, HB.lumbar], [0.78, HB.chest], [1, HB.chest]),
  });
  // A dancer's seat, high and compact: no more than the line of the back and the thigh's top asks for.
  const glutes = [-1, 1].map((side) => ellipsoid(local(s.pelvis, s.pelvisQ, -0.05, -0.058, 0.07 * side), { x: 0.04, y: 0.06, z: 0.05 }, [[HB.pelvis, 0.65], [side < 0 ? HB.thighL : HB.thighR, 0.35]]));
  const neck = loft({
    path: [add(s.neckBase, { x: 0, y: -0.03, z: 0 }), s.neckTop, local(s.neckTop, s.headQ, 0.005, 0.06, 0)],
    axis: X,
    sections: rings([0, 0.056, 0.064, 0.064], [0.4, 0.05, 0.056, 0.054], [1, 0.046, 0.05, 0.05]),
    bind: along([0, HB.chest], [0.25, HB.neck], [0.75, HB.neck], [1, HB.head]),
  });

  const shoulders: Leaf[] = [];
  const upperArms: Leaf[] = [];
  const forearms: Leaf[] = [];
  const thighs: Leaf[] = [];
  const shins: Leaf[] = [];
  const feet: Leaf[] = [];
  for (const side of [-1, 1]) {
    const L = side < 0;
    const shoulder = L ? s.shoulderL : s.shoulderR;
    const elbow = L ? s.elbowL : s.elbowR;
    const wrist = L ? s.wristL : s.wristR;
    const hip = L ? s.hipL : s.hipR;
    const knee = L ? s.kneeL : s.kneeR;
    const foot = L ? s.footL : s.footR;
    const clavicle = L ? HB.clavicleL : HB.clavicleR;
    const upperArm = L ? HB.upperArmL : HB.upperArmR;
    const forearm = L ? HB.forearmL : HB.forearmR;
    const hand = L ? HB.handL : HB.handR;
    const thigh = L ? HB.thighL : HB.thighR;
    const shin = L ? HB.shinL : HB.shinR;
    const footBone = L ? HB.footL : HB.footR;
    const out = rotate(s.chestQ, { x: 0, y: 0, z: side });

    // The trapezius sloping from the neck to the shoulder, and the round cap of the deltoid.
    shoulders.push(
      loft({
        path: [add(s.neckBase, { x: -0.01, y: -0.025, z: 0 }), add(shoulder, scale(out, 0.02))],
        axis: X,
        sections: rings([0, 0.045, 0.05, 0.05], [0.6, 0.048, 0.052, 0.05], [1, 0.045, 0.048, 0.047]),
        bind: along([0, HB.chest], [0.55, HB.chest], [1, clavicle]),
      }),
      ellipsoid(add(add(shoulder, scale(out, 0.022)), { x: -0.004, y: -0.018, z: 0 }), { x: 0.056, y: 0.066, z: 0.052 }, [[clavicle, 0.45], [upperArm, 0.55]]),
    );
    const arm = axes(upperArm);
    upperArms.push(
      loft({
        path: [shoulder, elbow],
        axis: arm.front,
        sections: rings([0, 0.05, 0.05, 0.052], [0.35, 0.048, 0.046, 0.045], [0.8, 0.037, 0.04, 0.041], [1, 0.034, 0.037, 0.039]),
        bind: along([0, clavicle], [0.15, upperArm], [0.85, upperArm], [1, forearm]),
      }),
    );
    forearms.push(
      loft({
        path: [elbow, wrist],
        axis: axes(forearm).front,
        sections: rings([0, 0.037, 0.038, 0.041], [0.25, 0.042, 0.04, 0.046], [0.7, 0.03, 0.03, 0.035], [1, 0.021, 0.021, 0.03]),
        bind: along([0, upperArm], [0.16, forearm], [0.9, forearm], [1, hand]),
      }),
    );
    // The thigh, full and muscled at the top and tapering to the knee; the shin with a strong calf bulging behind, high and inside.
    thighs.push(
      loft({
        path: [hip, knee],
        axis: axes(thigh).front,
        sections: rings([0, 0.097, 0.092, 0.094], [0.25, 0.105, 0.095, 0.096], [0.6, 0.089, 0.081, 0.08], [0.88, 0.061, 0.057, 0.06], [1, 0.052, 0.05, 0.053]),
        bind: along([0, HB.pelvis], [0.2, thigh], [0.85, thigh], [1, shin]),
      }),
    );
    shins.push(
      loft({
        path: [knee, foot.ankle],
        axis: axes(shin).front,
        sections: rings([0, 0.051, 0.049, 0.051], [0.12, 0.048, 0.067, 0.055], [0.3, 0.046, 0.088, 0.064], [0.55, 0.039, 0.064, 0.05], [0.85, 0.029, 0.035, 0.032], [1, 0.027, 0.03, 0.031]),
        bind: along([0, thigh], [0.14, shin], [0.92, shin], [1, footBone]),
      }),
    );
    // The foot in its slipper: heel, arch, the ball and a rounded toe, flat on the sole.
    const fq = foot.q;
    const f = (x: number, y: number) => local(foot.ankle, fq, x, y, 0);
    feet.push(
      loft({
        path: [f(-0.07, -0.038), f(-0.01, -0.035), f(0.1, -0.048), f(0.172, -0.05)],
        axis: rotate(fq, UP),
        sections: [
          { s: 0, a: 0.03, a2: 0.022, b: 0.029 },
          { s: 0.3, a: 0.042, a2: 0.025, b: 0.034 },
          { s: 0.72, a: 0.022, a2: 0.017, b: 0.043 },
          { s: 1, a: 0.013, a2: 0.012, b: 0.028 },
        ],
        bind: only(footBone),
      }),
    );
  }
  parts = { torso, glutes, neck, shoulders, upperArms, forearms, thighs, shins, feet };
  return parts;
}

/** The body under the suit, from the soles to the neck (the head is its own, finer mesh). */
export function bodyShape(): Shape {
  const p = bodyParts();
  const trunk = blend(0.03, p.torso, ...p.glutes, p.neck, ...p.shoulders, ...p.thighs, ...p.shins, ...p.feet);
  return blend(0.016, trunk, ...p.upperArms, ...p.forearms);
}

/* ---------- The jacket ---------- */

/** The jacket's open front: half as wide as `base` at the top of the opening, widening by `widening` per metre below `top`. */
export const FRONT_OPENING = { base: 0.055, widening: 0.42, top: 1.27 };

/** Where the jacket ends: just above the waist at the back, a touch higher in front where it curves away. */
export function jacketHem() {
  const s = humanRig().rest;
  return s.spine1.y - 0.005;
}

/**
 * The chaquetilla: a shell over the torso and arms, cut off at the waist and
 * the wrists, open down the front over the white shirt, with the
 * embroidered epaulettes standing up off each shoulder.
 */
export function jacketShape(): Shape {
  const p = bodyParts();
  const s = humanRig().rest;
  // Thick enough that the hem and the open edges show as cloth with a turned edge.
  const cloth = dilate(blend(0.03, p.torso, ...p.shoulders, ...p.upperArms, ...p.forearms), 0.016);
  const epaulettes = [-1, 1].map((side) => {
    const shoulder = side < 0 ? s.shoulderL : s.shoulderR;
    const out = rotate(s.chestQ, { x: 0, y: 0, z: side });
    return ellipsoid(add(add(shoulder, scale(out, 0.03)), { x: -0.006, y: 0.05, z: 0 }), { x: 0.074, y: 0.04, z: 0.07 }, [[side < 0 ? HB.clavicleL : HB.clavicleR, 0.6], [side < 0 ? HB.upperArmL : HB.upperArmR, 0.4]]);
  });
  const shell = blend(0.012, cloth, ...epaulettes);
  const hem = jacketHem();
  const neckAxis = { from: add(s.neckBase, { x: 0, y: -0.1, z: 0 }), to: s.neckTop };
  const cuffs = [
    { at: s.wristL, dir: normalize(sub(s.wristL, s.elbowL)) },
    { at: s.wristR, dir: normalize(sub(s.wristR, s.elbowR)) },
  ];
  return trim(
    shell,
    (x, y, z) => {
      const p = { x, y, z };
      // Above the hem, which lifts and curves away at the front.
      const hemAt = hem + Math.max(0, x) * 0.35 + Math.max(0, x - 0.03) * 0.6;
      let keep = hemAt - y;
      // Not round the neck: a collar opening.
      keep = Math.max(keep, 0.072 - distanceToSegment(p, neckAxis.from, neckAxis.to));
      // Open down the front, narrow at the chest, wider towards the hem.
      const halfOpen = FRONT_OPENING.base + Math.max(0, FRONT_OPENING.top - y) * FRONT_OPENING.widening;
      const inOpening = Math.max(0.02 - x, Math.abs(z) - halfOpen, y - 1.33);
      keep = Math.max(keep, -inOpening);
      // Cut off at the wrists.
      for (const c of cuffs) keep = Math.max(keep, dot(sub(p, c.at), c.dir) + 0.018);
      return keep;
    },
    0.004,
  );
}

function distanceToSegment(p: Vec3, a: Vec3, b: Vec3) {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
  const q = add(a, scale(ab, t));
  return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
}

/* ---------- The head ---------- */

/** A point in the rest head's own frame (forward, up, right from the head's centre), in the world. */
export function headPoint(f: number, u: number, r: number): Vec3 {
  const s = humanRig().rest;
  return local(s.head, s.headQ, f, u, r);
}

const headLeaf = (f: number, u: number, r: number, radii: Vec3) => ellipsoid(headPoint(f, u, r), radii, [[HB.head, 1]], headAxes());

function headAxes(): [Vec3, Vec3, Vec3] {
  const q = humanRig().rest.headQ;
  return [rotate(q, X), rotate(q, UP), rotate(q, { x: 0, y: 0, z: 1 })];
}

/** The eyes: where each sits in its socket, in the rest head frame, and how big. */
export const EYE = { forward: 0.08, up: 0.006, apart: 0.031, radius: 0.0125 };

/** The lips, in the rest head frame, for the sculpt and for the shader that tints them. */
export const LIPS = {
  upper: { f: 0.095, u: -0.0475, r: 0, radii: { x: 0.009, y: 0.0056, z: 0.02 } },
  lower: { f: 0.0915, u: -0.0575, r: 0, radii: { x: 0.009, y: 0.0062, z: 0.017 } },
};

/** Converts a point of the world to the rest head's own frame. */
export function toHeadFrame(p: Vec3): Vec3 {
  const s = humanRig().rest;
  const inverse = { x: -s.headQ.x, y: -s.headQ.y, z: -s.headQ.z, w: s.headQ.w };
  return rotate(inverse, sub(p, s.head));
}

/**
 * A calm, proud head: the skull, the long face of the poster's matadors,
 * strong cheekbones and a brow that shades the eyes, a short straight nose,
 * a firm mouth over a chin that stays under it, and the ears. Simplified
 * rather than detailed wherever detail would stare; nothing juts.
 */
export function headShape(): Shape {
  const s = humanRig().rest;
  const skull = headLeaf(-0.012, 0.03, 0, { x: 0.097, y: 0.094, z: 0.077 });
  const face = headLeaf(0.03, -0.028, 0, { x: 0.071, y: 0.074, z: 0.064 });
  const jaw = headLeaf(0.034, -0.062, 0, { x: 0.059, y: 0.036, z: 0.057 });
  const chin = headLeaf(0.07, -0.083, 0, { x: 0.016, y: 0.014, z: 0.023 });
  const cheeks = [-1, 1].map((side) => headLeaf(0.072, -0.012, 0.046 * side, { x: 0.02, y: 0.016, z: 0.023 }));
  const brow = headLeaf(0.086, 0.024, 0, { x: 0.018, y: 0.012, z: 0.058 });
  const nose = [
    roundCone(headPoint(0.092, 0.012, 0), headPoint(0.1, -0.02, 0), 0.0082, 0.009, only(HB.head)),
    headLeaf(0.0985, -0.023, 0, { x: 0.0095, y: 0.0095, z: 0.011 }),
    ...[-1, 1].map((side) => headLeaf(0.095, -0.028, 0.0125 * side, { x: 0.009, y: 0.008, z: 0.008 })),
  ];
  const lips = [LIPS.upper, LIPS.lower].map((l) => headLeaf(l.f, l.u, l.r, l.radii));
  const ears = [-1, 1].map((side) => headLeaf(-0.008, -0.006, 0.074 * side, { x: 0.019, y: 0.027, z: 0.009 }));
  const neck = loft({
    path: [headPoint(-0.02, -0.04, 0), s.neckTop, add(s.neckBase, { x: 0, y: 0.02, z: 0 })],
    axis: X,
    sections: rings([0, 0.05, 0.05, 0.05], [0.5, 0.047, 0.051, 0.05], [1, 0.05, 0.056, 0.055]),
    bind: along([0, HB.head], [0.4, HB.neck], [1, HB.neck]),
  });
  let head: Shape = blend(0.022, skull, face, jaw, chin, ...cheeks, brow, neck);
  head = blend(0.007, head, ...nose, ...lips, ...ears);
  for (const side of [-1, 1]) {
    // The eye's opening: an almond cut back to the eyeball, under the brow.
    head = carve(head, headLeaf(EYE.forward + 0.013, EYE.up, EYE.apart * side, { x: 0.012, y: 0.0072, z: 0.0165 }), 0.004);
    // The bowl of the ear.
    head = carve(head, headLeaf(-0.004, -0.006, 0.081 * side, { x: 0.011, y: 0.016, z: 0.005 }), 0.003);
  }
  // The line between the lips, and the corners of the mouth tucked in.
  head = carve(head, headLeaf(0.1, -0.0527, 0, { x: 0.006, y: 0.0013, z: 0.017 }), 0.002);
  // Heavy upper lids over the top of each eye: a level, unhurried gaze rather than a stare.
  const lids = [-1, 1].map((side) => headLeaf(EYE.forward + 0.006, EYE.up + 0.0075, EYE.apart * side, { x: 0.0115, y: 0.0055, z: 0.0165 }));
  head = blend(0.003, head, ...lids);
  return head;
}

/** The hair: short, dark and combed back close to the skull, short sideburns, and the little coleta pinned at the back. */
export function hairShape(): Shape {
  const skull = headLeaf(-0.013, 0.031, 0, { x: 0.0985, y: 0.095, z: 0.0785 });
  const shell = dilate(skull, 0.003);
  const cut = trim(shell, (x, y, z) => {
    const h = toHeadFrame({ x, y, z });
    // The hairline: high at the brow, down over the ears' tops, to the nape behind.
    const line = 0.05 - 1.05 * Math.max(0, -h.x) - 0.3 * Math.max(0, Math.abs(h.z) - 0.055);
    const cap = line - h.y;
    // A short sideburn in front of each ear.
    const sideburn = Math.max(Math.abs(h.x - 0.012) - 0.009, -0.006 - h.y, 0.06 - Math.abs(h.z));
    return Math.min(cap, sideburn);
  }, 0.002);
  const coleta = headLeaf(-0.099, -0.046, 0, { x: 0.014, y: 0.019, z: 0.017 });
  return blend(0.006, cut, coleta);
}

/**
 * The montera: black astrakhan sitting square above the brow, a low crown
 * with a rounded lobe either side of a shallow dip, a smooth band below.
 */
export function hatShape(): Shape {
  const band = headLeaf(-0.014, 0.062, 0, { x: 0.092, y: 0.026, z: 0.08 });
  const crown = headLeaf(-0.016, 0.082, 0, { x: 0.082, y: 0.026, z: 0.064 });
  const lobes = [-1, 1].map((side) => headLeaf(-0.018, 0.086, 0.058 * side, { x: 0.064, y: 0.032, z: 0.038 }));
  let hat = blend(0.014, band, crown, ...lobes);
  hat = carve(hat, headLeaf(-0.016, 0.122, 0, { x: 0.12, y: 0.02, z: 0.014 }), 0.012);
  // Worn square on the head: its front edge just under the hairline, its back over the crown.
  hat = trim(hat, (x, y, z) => {
    const h = toHeadFrame({ x, y, z });
    return 0.05 - 0.1 * Math.max(0, -h.x) - h.y;
  });
  return hat;
}

/* ---------- The hands ---------- */

/** A hand's own axes at rest: along it from the wrist, across it towards the thumb, and out of the palm. */
function handFrame(side: number) {
  const s = humanRig().rest;
  const wrist = side < 0 ? s.wristL : s.wristR;
  const tip = side < 0 ? s.handTipL : s.handTipR;
  const alongDir = normalize(sub(tip, wrist));
  const forward = normalize(sub(X, scale(alongDir, dot(X, alongDir))));
  const inward = { x: 0, y: 0, z: -side };
  let palm = normalize(cross(alongDir, forward));
  if (dot(palm, inward) < 0) palm = scale(palm, -1);
  return { wrist, alongDir, forward, palm };
}

/**
 * A hand closed round the cape's stick (or a fistful of cloth): the palm, the
 * fingers in two pairs curled over in three joints each, the thumb wrapped
 * across them.
 */
export function handShape(side: number): Shape {
  const h = handFrame(side);
  const bone = side < 0 ? HB.handL : HB.handR;
  const forearm = side < 0 ? HB.forearmL : HB.forearmR;
  const P = (a: number, f: number, p: number) => add(h.wrist, add(scale(h.alongDir, a), add(scale(h.forward, f), scale(h.palm, p))));
  const wrist = loft({
    path: [P(-0.045, 0, 0), P(0.005, 0, 0)],
    axis: h.forward,
    sections: [
      { s: 0, a: 0.027, b: 0.02 },
      { s: 1, a: 0.03, b: 0.018 },
    ],
    bind: along([0, forearm], [0.8, bone]),
  });
  const palm = loft({
    path: [P(-0.005, 0, 0.002), P(0.04, 0, 0.003), P(0.08, -0.001, 0)],
    axis: h.forward,
    sections: [
      { s: 0, a: 0.032, b: 0.017, n: 2.4 },
      { s: 0.5, a: 0.04, b: 0.016, n: 2.8 },
      { s: 1, a: 0.041, b: 0.012, n: 2.8 },
    ],
    bind: only(bone),
  });
  const thenar = ellipsoid(P(0.03, 0.021, 0.011), { x: 0.021, y: 0.024, z: 0.013 }, [[bone, 1]]);
  // Each pair of fingers: three phalanges curled round the grip, rounded at every joint.
  const pair = (f: number, k: number, r: number) =>
    chain(
      [P(0.078, f, 0), P(0.078 + 0.034 * k, f, 0.006), P(0.078 + 0.044 * k, f, 0.03 * k), P(0.078 + 0.028 * k, f, 0.047 * k)],
      [r, r * 0.95, r * 0.88, r * 0.78],
      () => only(bone),
    );
  const fingers = [...pair(0.0105, 1, 0.0105), ...pair(-0.0105, 0.97, 0.0102), ...pair(0.031, 0.93, 0.0095), ...pair(-0.03, 0.85, 0.0088)];
  const thumb = chain([P(0.016, 0.028, 0.008), P(0.046, 0.042, 0.03), P(0.07, 0.03, 0.046), P(0.084, 0.014, 0.052)], [0.0135, 0.0115, 0.0105, 0.009], () => only(bone));
  return blend(0.0065, blend(0.012, wrist, palm, thenar), ...fingers, ...thumb);
}

/** The point a hand closes round, at rest: the cape's stick or cloth sits here. */
export function gripPoint(side: number): Vec3 {
  const h = handFrame(side);
  return add(h.wrist, add(scale(h.alongDir, 0.086), scale(h.palm, 0.026)));
}

