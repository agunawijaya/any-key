import type { ReactNode } from "react";
import type { Person } from "@/lib/wombats/types";
import type { WorldId } from "@/lib/wombats/worlds";
import { Dot, Ink, Shine, Wash, PIGMENT, type Pigment } from "./ink";
import "./objects/objects.module.css";

/*
 * The people of the book. Every person is drawn from a number, their `look`:
 * the same number always gives the same face, hair, build and clothes, so a
 * story's baker looks the same on every page. Skin, hair, build and clothes
 * are separate draws from that number, so no trait drags another along with
 * it; the pronoun plays no part at all.
 *
 * A person is drawn in their own units, 100 tall, standing on (0, 0) and
 * facing right, with a big picture-book head (about a third of their height)
 * and their face turned a little towards where they are going. The figure is
 * then scaled to the height asked for and mirrored to face left.
 */

export type Pose = "stand" | "wave" | "hold" | "point";

export const COSTUMES = [
  "none",
  "baker",
  "builder",
  "farmer",
  "astronaut",
  "teacher",
  "nurse",
  "doctor",
  "skipper",
  "conductor",
  "cook",
  "mechanic",
  "explorer",
  "footballer",
  "market",
  "scientist",
  "ringmaster",
] as const;

export type Costume = (typeof COSTUMES)[number];

/* ---------- Path numbers ---------- */

/** A template tag for path data that rounds every number, so the DOM carries `12.5`, not `12.499999999`. */
function d(strings: TemplateStringsArray, ...values: number[]) {
  return strings.reduce((path, text, i) => path + text + (i < values.length ? String(Math.round(values[i] * 100) / 100) : ""), "");
}

type Pt = readonly [number, number];

/** Bumps along an arc, for curls, clouds of hair and the puff of a baker's hat. Angles in radians, no closing Z. */
function scallop(cx: number, cy: number, radius: number, from: number, to: number, bumps: number, bulge: number, moveFirst = true) {
  const at = (a: number, r: number): Pt => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [sx, sy] = at(from, radius);
  let path = moveFirst ? d`M${sx} ${sy}` : d`L${sx} ${sy}`;
  for (let i = 1; i <= bumps; i++) {
    const a0 = from + ((to - from) * (i - 1)) / bumps;
    const a1 = from + ((to - from) * i) / bumps;
    const [qx, qy] = at((a0 + a1) / 2, radius + bulge);
    const [ex, ey] = at(a1, radius);
    path += d`Q${qx} ${qy} ${ex} ${ey}`;
  }
  return path;
}

/* ---------- Drawing a look from its number ---------- */

/** A well-mixed hash of the look and a salt, so each trait is its own draw. */
function traitOf(look: number, salt: number, choices: number) {
  let h = Math.imul(look + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b);
  h ^= h >>> 15;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 13;
  return (h >>> 0) % choices;
}

const pick = <T,>(look: number, salt: number, list: readonly T[]): T => list[traitOf(look, salt, list.length)];

const SKINS: readonly Pigment[] = ["skin1", "skin2", "skin3", "skin4", "skin5"];

const HAIR_STYLES = ["crop", "afro", "curls", "long", "bob", "puffs", "bun", "braids", "bald", "hijab", "locs", "ponytail", "swept"] as const;
type HairStyle = (typeof HAIR_STYLES)[number];

const TOPS = ["tee", "stripes", "jumper", "shirt", "dress", "hoodie"] as const;
type TopStyle = (typeof TOPS)[number];

const CLOTH: readonly Pigment[] = ["red", "rose", "orange", "ochre", "lemon", "green", "sap", "teal", "blue", "sky", "violet", "sienna"];
const TROUSERS: readonly Pigment[] = ["blue", "blue", "brown", "grey", "stone", "teal", "green", "violet", "ink"];
const SHOES: readonly Pigment[] = ["ink", "brown", "red", "white", "sienna", "blue"];
const TIGHTS: readonly Pigment[] = ["ink", "violet", "red", "teal"];
const FRAMES: readonly Pigment[] = ["ink", "red", "blue", "brown"];

type Look = {
  seed: number;
  skin: Pigment;
  hair: HairStyle;
  hairColor: Pigment;
  beard: boolean;
  glasses: Pigment | null;
  freckles: boolean;
  /** 0.86 to 1: the share of the asked-for height this person stands. */
  stature: number;
  /** 0 slim to 1 round. */
  build: number;
  top: TopStyle;
  topColor: Pigment;
  patternColor: Pigment;
  bottom: "trousers" | "shorts" | "skirt";
  bottomColor: Pigment;
  legs: Pigment;
  shoeColor: Pigment;
  /** A second colour for small things: a hair bobble, a scarf, a lanyard. */
  accent: Pigment;
};

function hairColorFor(seed: number, skin: Pigment): Pigment {
  // About one person in seven has gone grey or white, whatever their skin;
  // otherwise hair leans on skin only as far as people's does.
  if (traitOf(seed, 2, 7) === 0) return pick(seed, 3, ["grey", "white"] as const);
  const darkSkinned = skin === "skin4" || skin === "skin5";
  return pick(seed, 3, darkSkinned ? ["ink", "ink", "ink", "brown"] : ["ink", "brown", "brown", "sienna", "ochre"]);
}

function lookOf(seed: number): Look {
  // Skin is the look number itself, mod five, so any run of looks shows every skin evenly.
  const skin = SKINS[((seed % 5) + 5) % 5];
  const hair = pick(seed, 1, HAIR_STYLES);
  const top = pick(seed, 4, TOPS);
  const topColor = pick(seed, 5, CLOTH);
  const second = pick(seed, 6, CLOTH);
  const patternColor = second === topColor ? "white" : second;
  const roll = traitOf(seed, 7, 10);
  const bottom = top === "dress" ? "skirt" : roll < 6 ? "trousers" : roll < 8 ? "shorts" : "skirt";
  const bottomColor = top === "dress" ? topColor : pick(seed, 8, TROUSERS);
  const legs = bottom === "skirt" && traitOf(seed, 9, 3) === 0 ? pick(seed, 10, TIGHTS) : skin;
  const beardable = hair === "crop" || hair === "curls" || hair === "swept" || hair === "locs" || hair === "afro";
  return {
    seed,
    skin,
    hair,
    hairColor: hairColorFor(seed, skin),
    beard: hair === "bald" || (beardable && traitOf(seed, 11, 5) === 0),
    glasses: traitOf(seed, 12, 4) === 0 ? pick(seed, 13, FRAMES) : null,
    freckles: (skin === "skin1" || skin === "skin2" || skin === "skin3") && traitOf(seed, 14, 4) === 0,
    stature: [0.86, 0.9, 0.94, 0.97, 1][traitOf(seed, 15, 5)],
    build: traitOf(seed, 16, 4) / 3,
    top,
    topColor,
    patternColor,
    bottom,
    bottomColor,
    legs,
    shoeColor: pick(seed, 17, SHOES),
    accent: pick(seed, 18, ["red", "lemon", "teal", "violet", "orange", "sky"] as const),
  };
}

/* ---------- Clothes ---------- */

type Outfit = {
  top: Pigment;
  sleeves: "short" | "long";
  sleeveColor: Pigment;
  pattern: "plain" | "stripes" | "plaid" | "rib";
  patternColor: Pigment;
  collar: "round" | "shirt" | "vee" | "roll" | "hood";
  bottom: "trousers" | "shorts" | "skirt";
  bottomColor: Pigment;
  legs: Pigment;
  socks: Pigment | null;
  footwear: "shoes" | "boots" | "wellies";
  shoeColor: Pigment;
  hands: Pigment;
};

const COLLAR_OF: Record<TopStyle, Outfit["collar"]> = { tee: "round", stripes: "round", jumper: "roll", shirt: "shirt", dress: "vee", hoodie: "hood" };

function everydayOutfit(look: Look): Outfit {
  const long = look.top === "jumper" || look.top === "shirt" || look.top === "hoodie";
  return {
    top: look.topColor,
    sleeves: long ? "long" : "short",
    sleeveColor: look.topColor,
    pattern: look.top === "stripes" ? "stripes" : look.top === "jumper" ? "rib" : "plain",
    patternColor: look.patternColor,
    collar: COLLAR_OF[look.top],
    bottom: look.bottom,
    bottomColor: look.bottomColor,
    legs: look.legs,
    socks: null,
    footwear: "shoes",
    shoeColor: look.shoeColor,
    hands: look.skin,
  };
}

/* ---------- The figure's frame ---------- */

/** Head centre height and how far the face turns towards the way the person faces. */
const CY = -80;
const TURN = 1.4;

/** Shoulder, elbow, hand. */
type Arm = readonly [Pt, Pt, Pt];

type Frame = {
  look: Look;
  outfit: Outfit;
  /** Half widths at the shoulders and hips, and how far a round tummy pushes forward. */
  sw: number;
  hw: number;
  belly: number;
  /** Head half width. */
  r: number;
  /** Where the feet stand, either side of the middle. */
  legX: number;
  armWidth: number;
  far: Arm;
  near: Arm;
  pose: Pose;
  /** True when facing left, so lettering can be turned back the right way. */
  flipped: boolean;
};

function armsFor(pose: Pose, sw: number): { far: Arm; near: Arm } {
  const farShoulder: Pt = [-sw + 2.2, -61];
  const nearShoulder: Pt = [sw - 2.2, -61];
  const farDown: Arm = [farShoulder, [-sw - 2.2, -49], [-sw - 1.6, -38]];
  const nearDown: Arm = [nearShoulder, [sw + 2.2, -49], [sw + 1.6, -38]];
  switch (pose) {
    case "hold":
      return { far: [farShoulder, [-sw - 2, -48], [-1.5, -43.5]], near: [nearShoulder, [sw + 2, -48], [4.5, -44]] };
    case "wave":
      return { far: farDown, near: [nearShoulder, [sw + 7, -63], [sw + 9.5, -76]] };
    case "point":
      return { far: farDown, near: [nearShoulder, [sw + 7, -58.5], [sw + 15.5, -60.5]] };
    default:
      return { far: farDown, near: nearDown };
  }
}

function frameOf(look: Look, outfit: Outfit, pose: Pose, flipped: boolean): Frame {
  const sw = 10.4 + look.build * 2.6;
  const hw = 9.6 + look.build * 4;
  return {
    look,
    outfit,
    sw,
    hw,
    belly: look.build * 3.2,
    r: 12.6 + look.build * 0.7,
    legX: (hw * 0.72 + 1.2) / 2,
    armWidth: 5.2 + look.build * 1.3,
    ...armsFor(pose, sw),
    pose,
    flipped,
  };
}

/** The body's half width at a height between shoulder and hip, for stripes and plaid that stay inside it. */
function halfWidthAt({ sw, hw, belly }: Frame, y: number) {
  const t = Math.min(1, Math.max(0, (y + 57) / 22));
  return { back: sw + (hw - sw) * t, front: sw + (hw - sw) * t + belly * Math.sin(Math.PI * Math.min(1, t * 1.2)) * 0.85 };
}

/* ---------- Brushes ---------- */

/** A wash laid only a little off the line: people are drawn smaller than objects, so the offset is smaller too. */
const Paint = (props: Parameters<typeof Wash>[0]) => <Wash shift={0.7} {...props} />;

/** The figure's outline is a touch finer than an object's, since a person is drawn larger in their box. */
const Line = ({ width = 1.3, ...rest }: Parameters<typeof Ink>[0]) => <Ink width={width} {...rest} />;

function quadraticPath(points: readonly Pt[]) {
  const [a, b, c] = points;
  return c ? d`M${a[0]} ${a[1]}Q${b[0]} ${b[1]} ${c[0]} ${c[1]}` : d`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
}

/**
 * A limb, a sleeve, a loc of hair: a tube drawn as an ink stroke with paper
 * and pigment laid inside it, so it reads as an outlined, washed shape at any
 * angle without working out its edges.
 */
function Tube({ points, width, color, line = 1.1, opacity = 0.85 }: { points: readonly Pt[]; width: number; color: Pigment; line?: number; opacity?: number }) {
  const path = quadraticPath(points);
  return (
    <>
      <path d={path} fill="none" stroke={PIGMENT.ink} strokeWidth={width + line * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={PIGMENT.paper} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={PIGMENT[color]} strokeOpacity={opacity} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** The first part of a quadratic arm, from the shoulder to `t` along it: a short sleeve. */
function armStart([a, b, c]: Arm, t: number): readonly Pt[] {
  const lerp = (p: Pt, q: Pt, k: number): Pt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const ab = lerp(a, b, t);
  const end = lerp(ab, lerp(b, c, t), t);
  return [a, ab, end];
}

function directionOf([, elbow, hand]: Arm): Pt {
  const dx = hand[0] - elbow[0];
  const dy = hand[1] - elbow[1];
  const length = Math.hypot(dx, dy) || 1;
  return [dx / length, dy / length];
}

/** Degrees that turn a thing drawn hanging down (+y) to lie along the forearm. */
const angleAlong = (arm: Arm) => {
  const [dx, dy] = directionOf(arm);
  return (Math.atan2(dy, dx) * 180) / Math.PI - 90;
};

/* ---------- Hands and feet ---------- */

function Hand({ arm, kind, color }: { arm: Arm; kind: "fist" | "open" | "point"; color: Pigment }) {
  const [dx, dy] = directionOf(arm);
  const [hx, hy] = [arm[2][0] + dx * 0.8, arm[2][1] + dy * 0.8];
  const palm = d`M${hx - 2.3} ${hy - 1.5}C${hx - 2.6} ${hy + 1.8} ${hx - 1} ${hy + 2.9} ${hx + 0.6} ${hy + 2.8}C${hx + 2.5} ${hy + 2.5} ${hx + 2.8} ${hy - 0.4} ${hx + 2.2} ${hy - 1.8}C${hx + 1.4} ${hy - 2.9} ${hx - 1.5} ${hy - 2.9} ${hx - 2.3} ${hy - 1.5}Z`;
  // An open hand spreads its fingers round the way the forearm points; a pointing hand sends one finger on.
  const fanned = [-0.75, -0.25, 0.25, 0.75].map((spread) => {
    const a = Math.atan2(dy, dx) + spread;
    return [[hx + Math.cos(a) * 1.6, hy + Math.sin(a) * 1.6] as Pt, [hx + Math.cos(a) * 4.2, hy + Math.sin(a) * 4.2] as Pt];
  });
  return (
    <>
      {kind === "open" && fanned.map((finger, i) => <Tube key={i} points={finger} width={1.15} line={0.75} color={color} opacity={1} />)}
      {kind === "point" && <Tube points={[[hx, hy], [hx + dx * 5.4, hy + dy * 5.4]]} width={1.3} line={0.75} color={color} opacity={1} />}
      <path d={palm} fill={PIGMENT.paper} />
      <Paint d={palm} color={color} opacity={0.95} pool={false} shift={0.3} />
      <Line d={palm} width={1.05} />
    </>
  );
}

function Foot({ cx, footwear, color }: { cx: number; footwear: Outfit["footwear"]; color: Pigment }) {
  const topY = footwear === "wellies" ? -15 : footwear === "boots" ? -9.5 : -5.2;
  const shape =
    footwear === "shoes"
      ? d`M${cx - 3.2} ${-0.3}C${cx - 3.8} ${-3.5} ${cx - 2.6} ${-5.2} ${cx} ${-5.2}C${cx + 3.4} ${-5} ${cx + 6.2} ${-3} ${cx + 6.4} ${-0.9}Q${cx + 6.4} ${0} ${cx + 5.4} ${0}L${cx - 2.6} ${0}Z`
      : d`M${cx - 3.3} ${-0.3}L${cx - 3.6} ${topY}Q${cx - 0.4} ${topY - 0.8} ${cx + 2.8} ${topY}L${cx + 2.9} ${-4.6}C${cx + 5.8} ${-4} ${cx + 6.7} ${-2.4} ${cx + 6.7} ${-0.9}Q${cx + 6.7} ${0} ${cx + 5.5} ${0}L${cx - 2.6} ${0}Z`;
  return (
    <>
      <path d={shape} fill={PIGMENT.paper} />
      <Paint d={shape} color={color} opacity={0.9} />
      <Line d={shape} width={1.15} />
      {/* The sole, a darker line the shoe stands on. */}
      <Line d={d`M${cx - 2.8} ${-1}H${cx + 6}`} width={0.9} strokeOpacity={0.6} />
      {footwear !== "shoes" && <Line d={d`M${cx - 3.4} ${topY + 2}Q${cx - 0.4} ${topY + 1.4} ${cx + 2.8} ${topY + 2}`} width={0.8} strokeOpacity={0.55} />}
      <Shine d={d`M${cx + 1.5} ${-3.6}q1.5 -0.2 2.6 0.6`} opacity={0.55} />
    </>
  );
}

/* ---------- Legs and the lower half ---------- */

function LowerHalf({ f, behind }: { f: Frame; behind?: ReactNode }) {
  const { hw, legX, outfit: o } = f;
  const bareFrom = o.bottom === "trousers" ? null : o.bottom === "shorts" ? -24 : -22;
  const shoesUnder = o.footwear === "shoes";
  const trousers = d`M${-hw + 0.3} ${-36.5}C${-hw + 0.1} ${-24} ${-hw * 0.76} ${-14} ${-hw * 0.72} ${-3.8}L${-1.2} ${-3.8}L${0} ${-25.5}L${1.2} ${-3.8}L${hw * 0.72} ${-3.8}C${hw * 0.76} ${-14} ${hw - 0.1} ${-24} ${hw - 0.3} ${-36.5}Z`;
  const shorts = d`M${-hw + 0.3} ${-36.5}C${-hw} ${-30} ${-hw - 0.4} ${-25} ${-hw - 0.5} ${-21}L${-0.6} ${-21.6}L${0} ${-26}L${0.6} ${-21.6}L${hw + 0.5} ${-21}C${hw + 0.4} ${-25} ${hw} ${-30} ${hw - 0.3} ${-36.5}Z`;
  const skirt = d`M${-hw + 0.6} ${-37}C${-hw - 1} ${-31} ${-hw - 2.6} ${-25} ${-hw - 3.8} ${-19.2}Q${0} ${-17} ${hw + 3.8} ${-19.2}C${hw + 2.6} ${-25} ${hw + 1} ${-31} ${hw - 0.6} ${-37}Z`;
  const bottomShape = o.bottom === "trousers" ? trousers : o.bottom === "shorts" ? shorts : skirt;
  return (
    <>
      {behind}
      {bareFrom !== null &&
        [-legX, legX].map((x) => <Tube key={x} points={[[x, bareFrom], [x + 0.3, -4.5]]} width={4.3} color={o.legs} opacity={0.95} />)}
      {o.socks &&
        [-legX, legX].map((x) => (
          <g key={x}>
            <Tube points={[[x, -15], [x + 0.3, -4.5]]} width={4.7} color={o.socks as Pigment} opacity={0.95} />
            <Line d={d`M${x - 2.3} ${-12.6}h4.8`} width={1.6} stroke={PIGMENT.white} strokeOpacity={0.9} />
          </g>
        ))}
      {shoesUnder && [-legX, legX].map((x) => <Foot key={x} cx={x - 0.8} footwear="shoes" color={o.shoeColor} />)}
      <path d={bottomShape} fill={PIGMENT.paper} />
      <Paint d={bottomShape} color={o.bottomColor} />
      <Line d={bottomShape} />
      {o.bottom === "trousers" && <Line d={d`M${legX} ${-20}v6M${-legX} ${-22}v5`} width={0.8} strokeOpacity={0.4} />}
      {o.bottom === "skirt" && <Line d={d`M${-hw * 0.45} ${-31}l-1.4 10M${hw * 0.5} ${-31}l1.6 10`} width={0.8} strokeOpacity={0.4} />}
      {!shoesUnder && [-legX, legX].map((x) => <Foot key={x} cx={x - 0.8} footwear={o.footwear} color={o.shoeColor} />)}
    </>
  );
}

/* ---------- The body ---------- */

const torsoPath = ({ sw, hw, belly }: Frame) =>
  d`M${-sw + 2.5} ${-63.6}C${-sw / 2} ${-65} ${sw / 2} ${-65} ${sw - 2.5} ${-63.6}C${sw + 0.4} ${-62.6} ${sw + 0.8} ${-60} ${sw + 0.6} ${-57}C${sw + 0.6 + belly} ${-50} ${hw + belly} ${-42} ${hw} ${-35}Q${0} ${-33.8} ${-hw} ${-35}C${-hw - belly * 0.3} ${-42} ${-sw - 0.5} ${-50} ${-sw - 0.6} ${-57}C${-sw - 0.8} ${-60} ${-sw - 0.4} ${-62.6} ${-sw + 2.5} ${-63.6}Z`;

function Torso({ f }: { f: Frame }) {
  const o = f.outfit;
  const shape = torsoPath(f);
  const rows = [-58, -53, -48, -43, -38.5];
  return (
    <>
      <path d={shape} fill={PIGMENT.paper} />
      <Paint d={shape} color={o.top} />
      {(o.pattern === "stripes" || o.pattern === "plaid") &&
        rows.map((y) => {
          const { back, front } = halfWidthAt(f, y);
          return <path key={y} d={d`M${-back + 1.2} ${y}H${front - 1}`} stroke={PIGMENT[o.patternColor]} strokeOpacity={0.8} strokeWidth={o.pattern === "plaid" ? 1.2 : 2} />;
        })}
      {o.pattern === "plaid" &&
        [-0.55, 0, 0.55].map((k) => <path key={k} d={d`M${f.sw * k + 0.5} ${-63}V${-35.5}`} stroke={PIGMENT[o.patternColor]} strokeOpacity={0.6} strokeWidth={1.1} />)}
      <Line d={shape} />
      {o.pattern === "rib" && <Line d={d`M${-f.hw + 0.8} ${-37.6}Q${0} ${-36.4} ${f.hw + f.belly * 0.2 - 0.8} ${-37.6}`} width={0.8} strokeOpacity={0.55} />}
    </>
  );
}

function Collar({ f }: { f: Frame }) {
  const o = f.outfit;
  switch (o.collar) {
    case "shirt":
      return (
        <>
          <Paint d="M-4.6 -63.6L-0.2 -58.4L0.8 -62.2L5.8 -58.6L6.2 -63.6Z" color={o.top} opacity={0.6} pool={false} />
          <Line d="M-4.6 -63.6L-0.2 -58.4L0.8 -62.2M0.8 -62.2L5.8 -58.6L6.2 -63.6" width={1.05} />
          <Dot x={0.6} y={-54} r={0.6} />
          <Dot x={0.6} y={-48} r={0.6} />
          <Dot x={0.6} y={-42} r={0.6} />
        </>
      );
    case "vee":
      return (
        <>
          <Paint d="M-4 -63.6L0.8 -57L5.4 -63.6Z" color={f.look.skin} opacity={0.95} pool={false} shift={0} />
          <Line d="M-4 -63.4L0.8 -57L5.4 -63.4" width={1.05} />
        </>
      );
    case "roll":
      return (
        <>
          <Paint d="M-5 -63.8C-5 -66.4 6 -66.4 6.2 -63.8C6 -61.4 -5 -61.4 -5 -63.8Z" color={o.top} opacity={0.95} />
          <Line d="M-5 -63.8C-5 -66.4 6 -66.4 6.2 -63.8C6 -61.4 -5 -61.4 -5 -63.8ZM-2.5 -65.5v3.6M0.6 -65.8v3.8M3.6 -65.5v3.6" width={0.9} />
        </>
      );
    case "hood":
      return (
        <>
          <Line d="M-1.6 -61.4c-0.4 2.4 -0.2 4.6 -0.6 6.6M3 -61.4c0.3 2.4 0.4 4.6 0.6 6.2" width={0.9} />
          <Line d={d`M${-f.hw * 0.55} ${-45}Q${0.5} ${-46.4} ${f.hw * 0.6} ${-45}L${f.hw * 0.7} ${-38.6}M${-f.hw * 0.55} ${-45}L${-f.hw * 0.65} ${-38.6}`} width={0.9} strokeOpacity={0.6} />
        </>
      );
    case "round":
      return <Line d="M-3.8 -63.3Q0.6 -60 5 -63.3" width={1.05} />;
  }
}

/** A hood lies in a ring behind the neck, so it's drawn before the neck and head. */
function HoodBehind({ f }: { f: Frame }) {
  if (f.outfit.collar !== "hood") return null;
  const hood = "M-8.4 -62.6C-9.6 -67.4 -6 -69.2 0.5 -69C7 -69.2 10.6 -67.4 9.4 -62.6Q0.5 -60.6 -8.4 -62.6Z";
  return (
    <>
      <Paint d={hood} color={f.outfit.top} opacity={0.95} />
      <Line d={hood} width={1.2} />
    </>
  );
}

/* ---------- Arms ---------- */

function ArmDrawn({ f, arm, which, held, still }: { f: Frame; arm: Arm; which: "far" | "near"; held?: ReactNode; still: boolean }) {
  const o = f.outfit;
  const hand: "fist" | "open" | "point" = which === "near" && f.pose === "wave" ? "open" : which === "near" && f.pose === "point" ? "point" : "fist";
  const waving = which === "near" && f.pose === "wave" && !still;
  return (
    <g className={waving ? "wb-person-wave" : undefined}>
      {o.sleeves === "long" ? (
        <Tube points={arm} width={f.armWidth} color={o.sleeveColor} />
      ) : (
        <>
          <Tube points={arm} width={f.armWidth - 0.9} color={f.look.skin} opacity={0.95} />
          <Tube points={armStart(arm, 0.42)} width={f.armWidth + 0.6} color={o.sleeveColor} opacity={0.92} />
        </>
      )}
      {held}
      <Hand arm={arm} kind={hand} color={o.hands} />
    </g>
  );
}

/* ---------- Head and face ---------- */

const headPath = (r: number) =>
  d`M${0} ${CY - 14}C${r * 0.62} ${CY - 14.2} ${r} ${CY - 8.6} ${r} ${CY - 0.5}C${r} ${CY + 8} ${r * 0.55} ${CY + 13.4} ${0.4} ${CY + 13.8}C${-r * 0.55} ${CY + 13.5} ${-r - 0.2} ${CY + 8.2} ${-r} ${CY - 0.3}C${-r} ${CY - 8.4} ${-r * 0.6} ${CY - 14.1} ${0} ${CY - 14}Z`;

const neck = "M-2.6 -70L-2.4 -62.6Q0.6 -61.8 3.6 -62.6L3.8 -70Z";

function Head({ f, showEars }: { f: Frame; showEars: boolean }) {
  const { r, look } = f;
  const ear = (side: 1 | -1) =>
    d`M${side * (r - 0.6)} ${CY - 2.2}C${side * (r + 2.6)} ${CY - 3.6} ${side * (r + 3.6)} ${CY + 1} ${side * (r + 1.8)} ${CY + 3}C${side * (r + 1)} ${CY + 3.8} ${side * r} ${CY + 3.6} ${side * (r - 0.4)} ${CY + 3}Z`;
  return (
    <>
      {/* The neck, short and shaded under the chin; it stops flat at the neckline, which is drawn over it. */}
      <path d={neck} fill={PIGMENT.paper} />
      <Paint d={neck} color={look.skin} opacity={1} pool={false} shift={0} />
      <path d="M-2.4 -66.6Q0.6 -64.6 3.6 -66.6" stroke={PIGMENT.ink} strokeOpacity={0.18} strokeWidth={2.4} fill="none" />
      <Line d="M-2.6 -70L-2.4 -62.8M3.8 -70L3.6 -62.8" width={1.1} />
      {showEars &&
        ([-1, 1] as const).map((side) => (
          <g key={side}>
            <Paint d={ear(side)} color={look.skin} opacity={1} pool={false} shift={0.3} />
            <Line d={ear(side)} width={1.1} />
          </g>
        ))}
      <path d={headPath(r)} fill={PIGMENT.paper} />
      <Paint d={headPath(r)} color={look.skin} opacity={1} shift={0.4} />
      <Line d={headPath(r)} />
    </>
  );
}

function Face({ f, still }: { f: Frame; still: boolean }) {
  const { look } = f;
  const x = TURN;
  return (
    <>
      {/* Rosy cheeks, set low and wide, the kindest thing on a picture-book face. */}
      <ellipse cx={x - 6.6} cy={CY + 4.8} rx={2.4} ry={1.5} fill={PIGMENT.rose} fillOpacity={0.6} />
      <ellipse cx={x + 7} cy={CY + 4.8} rx={2.4} ry={1.5} fill={PIGMENT.rose} fillOpacity={0.6} />
      {look.freckles &&
        [
          [-7.6, 3.4],
          [-5.6, 3.6],
          [-6.6, 2.4],
          [6.2, 3.4],
          [8.2, 3.6],
          [7.2, 2.4],
        ].map(([fx, fy]) => <circle key={`${fx}${fy}`} cx={x + fx} cy={CY + fy} r={0.38} fill={PIGMENT.sienna} />)}
      <g className={still ? undefined : "wb-blink"}>
        <Dot x={x - 4.3} y={CY + 0.6} r={1.35} />
        <Dot x={x + 4.3} y={CY + 0.6} r={1.35} />
      </g>
      <Line d={d`M${x - 6.2} ${CY - 3.2}q1.8 -1.3 3.6 -0.3M${x + 2.6} ${CY - 3.5}q1.8 -1 3.6 0.3`} width={0.95} strokeOpacity={0.7} />
      <Line d={d`M${x + 1} ${CY + 2.8}q1.5 1.6 -0.4 2.4`} width={0.9} strokeOpacity={0.75} />
    </>
  );
}

/** The smile goes on last, over any beard, so it's never lost. */
const Smile = () => <Line d={d`M${TURN - 2.6} ${CY + 6.6}q2.6 2.5 5.2 0`} width={1.15} />;

function Glasses({ color }: { color: Pigment }) {
  const x = TURN;
  return (
    <g fill="none" stroke={PIGMENT[color]} strokeWidth={1}>
      <circle cx={x - 4.3} cy={CY + 0.6} r={3.1} fill={PIGMENT.white} fillOpacity={0.25} />
      <circle cx={x + 4.3} cy={CY + 0.6} r={3.1} fill={PIGMENT.white} fillOpacity={0.25} />
      <path d={d`M${x - 1.2} ${CY + 0.2}q1.2 -1 2.4 0M${x - 7.4} ${CY}l-3.8 -1M${x + 7.4} ${CY}l3.6 -1`} strokeLinecap="round" />
    </g>
  );
}

/* ---------- Hair ---------- */

type HairParts = { back?: ReactNode; front?: ReactNode; hidesEars?: boolean };

function HairShape({ path, color, texture }: { path: string; color: Pigment; texture?: string }) {
  return (
    <>
      <path d={path} fill={PIGMENT.paper} />
      <Paint d={path} color={color} opacity={0.92} />
      {texture && <Line d={texture} width={0.85} strokeOpacity={0.45} />}
      <Line d={path} width={1.2} />
    </>
  );
}

/** Short hair hugging the skull, with a hairline that leaves a forehead. */
const capPath = (r: number) =>
  d`M${-r - 0.4} ${CY + 1}C${-r - 1.2} ${CY - 10} ${-r * 0.6} ${CY - 16.4} ${0.5} ${CY - 16.1}C${r * 0.65} ${CY - 15.9} ${r + 1.3} ${CY - 10.5} ${r + 0.3} ${CY}C${r - 1.4} ${CY - 5.6} ${r - 4} ${CY - 8.4} ${r * 0.2} ${CY - 8.8}C${-r * 0.35} ${CY - 9.1} ${-r + 2.2} ${CY - 7.6} ${-r - 0.4} ${CY + 1}Z`;

/** A centre parting with hair falling either side, for long hair and braids. */
const partedPath = (r: number) =>
  d`M${-r - 0.8} ${CY + 3}C${-r - 1.5} ${CY - 10} ${-r * 0.6} ${CY - 16.6} ${0.5} ${CY - 16.3}C${r * 0.65} ${CY - 16.1} ${r + 1.5} ${CY - 10.5} ${r + 0.6} ${CY + 3}C${r - 1.2} ${CY - 3} ${r - 3.4} ${CY - 8.6} ${0.6} ${CY - 11}C${-r + 3.2} ${CY - 8.6} ${-r + 1} ${CY - 3} ${-r - 0.8} ${CY + 3}Z`;

function hairFor(style: HairStyle, f: Frame): HairParts {
  const { r } = f;
  const color = f.look.hairColor;
  const cap = <HairShape path={capPath(r)} color={color} texture={d`M${-r * 0.4} ${CY - 13.6}q3 -1.3 6 0.2M${r * 0.15} ${CY - 12}q2.6 -0.9 5 0.4`} />;
  switch (style) {
    case "crop":
      return { front: cap };
    case "swept":
      return {
        front: (
          <>
            {cap}
            {/* A wave lifted off the forehead and pushed forward. */}
            <HairShape path={d`M${-r * 0.3} ${CY - 15.2}C${r * 0.3} ${CY - 20.5} ${r + 3.4} ${CY - 17.5} ${r + 1.6} ${CY - 9.4}C${r * 0.8} ${CY - 13} ${r * 0.3} ${CY - 13.6} ${-r * 0.3} ${CY - 15.2}Z`} color={color} />
          </>
        ),
      };
    case "afro": {
      const cloud = `${scallop(0, CY - 5, r + 6, 0, Math.PI * 2, 13, 4.2)}Z`;
      const curls = [-2.6, -2.1, -1.6, -1.05, -0.5, 0.1, 3.4].map((a) => {
        const cx = Math.cos(a) * (r + 4.5);
        const cy = CY - 5 + Math.sin(a) * (r + 4.5);
        return d`M${cx - 1.2} ${cy}q1.2 -1.6 2.4 0`;
      });
      return { back: <HairShape path={cloud} color={color} texture={curls.join("")} />, front: <HairShape path={capPath(r)} color={color} /> };
    }
    case "curls": {
      const curlCap = `${scallop(0, CY - 2, r + 1.6, Math.PI * 1.02, Math.PI * 1.98, 8, 3.4)}C${r - 1.4} ${CY - 5.6} ${r - 4} ${CY - 8.4} ${r * 0.2} ${CY - 8.8}C${-r * 0.35} ${CY - 9.1} ${-r + 2.2} ${CY - 7.6} ${-r - 1.5} ${CY - 2}Z`;
      return { front: <HairShape path={curlCap} color={color} texture={d`M${-4} ${CY - 13}q1 -1.4 2.2 0M${3} ${CY - 14}q1 -1.4 2.2 0M${-r + 3} ${CY - 9}q1 -1.4 2.2 0`} /> };
    }
    case "long": {
      const panel = d`M${-r - 1.2} ${CY - 1}C${-r - 2} ${CY - 13} ${-r * 0.55} ${CY - 17.2} ${0.4} ${CY - 17}C${r * 0.6} ${CY - 17} ${r + 2} ${CY - 13} ${r + 1.2} ${CY - 1}C${r + 1.6} ${CY + 9} ${r + 3.4} ${CY + 17} ${r + 2.6} ${CY + 24}Q${r - 1} ${CY + 25.4} ${r - 4.6} ${CY + 22}L${-r + 4.6} ${CY + 22}Q${-r + 1} ${CY + 25.4} ${-r - 2.6} ${CY + 24}C${-r - 3.4} ${CY + 17} ${-r - 1.6} ${CY + 9} ${-r - 1.2} ${CY - 1}Z`;
      const strands = d`M${r + 1.4} ${CY + 6}q0.8 8 0.4 14M${-r - 1.4} ${CY + 6}q-0.8 8 -0.4 14`;
      return { back: <HairShape path={panel} color={color} texture={strands} />, front: <HairShape path={partedPath(r)} color={color} /> };
    }
    case "bob": {
      const back = d`M${-r - 2} ${CY + 9}C${-r - 3} ${CY - 4} ${-r - 1} ${CY - 17} ${0.4} ${CY - 17}C${r + 1} ${CY - 17} ${r + 3} ${CY - 4} ${r + 2} ${CY + 9}Q${r + 1} ${CY + 12} ${r - 2} ${CY + 10.5}L${-r + 2} ${CY + 10.5}Q${-r - 1} ${CY + 12} ${-r - 2} ${CY + 9}Z`;
      const fringe = d`M${-r - 1.6} ${CY + 7}C${-r - 2} ${CY - 9} ${-r * 0.6} ${CY - 16.6} ${0.5} ${CY - 16.4}C${r * 0.6} ${CY - 16.4} ${r + 2} ${CY - 9} ${r + 1.6} ${CY + 7}L${r - 0.6} ${CY + 7}C${r - 0.4} ${CY + 1} ${r - 0.9} ${CY - 4.4} ${r - 2.5} ${CY - 5.2}Q${TURN} ${CY - 6.6} ${-r + 2.5} ${CY - 5.2}C${-r + 0.9} ${CY - 4.4} ${-r + 0.4} ${CY + 1} ${-r + 0.6} ${CY + 7}Z`;
      return { back: <HairShape path={back} color={color} />, front: <HairShape path={fringe} color={color} texture={d`M${-3} ${CY - 9}l-0.6 3.4M${3} ${CY - 9.4}l0.2 3.6M${8} ${CY - 8.4}l0.8 3`} />, hidesEars: true };
    }
    case "puffs": {
      const puff = (side: 1 | -1) => `${scallop(side * (r - 0.5), CY - 13.5, 5.8, 0, Math.PI * 2, 9, 2.4)}Z`;
      return {
        back: (
          <>
            <HairShape path={puff(-1)} color={color} />
            <HairShape path={puff(1)} color={color} />
          </>
        ),
        front: <HairShape path={partedPath(r)} color={color} />,
      };
    }
    case "bun": {
      const bun = `${scallop(0.4, CY - 19, 6, 0, Math.PI * 2, 9, 1.6)}Z`;
      return {
        back: <HairShape path={bun} color={color} texture={d`M${-2.5} ${CY - 20}q3 -2 5.5 0.4`} />,
        front: <HairShape path={capPath(r)} color={color} texture={d`M${-r * 0.5} ${CY - 12}Q${-2} ${CY - 15} ${0.4} ${CY - 16}M${r * 0.5} ${CY - 12}Q${3} ${CY - 15} ${0.6} ${CY - 16}`} />,
      };
    }
    case "braids": {
      const braid = (side: 1 | -1) =>
        [0, 1, 2, 3, 4].map((k) => {
          const bx = side * (r + 0.6 + k * 0.25);
          const by = CY + 3 + k * 3.9;
          return <HairShape key={k} path={d`M${bx - 2.1} ${by}C${bx - 2.2} ${by - 2.6} ${bx + 2.2} ${by - 2.6} ${bx + 2.1} ${by}C${bx + 2.2} ${by + 2.8} ${bx - 2.2} ${by + 2.8} ${bx - 2.1} ${by}Z`} color={color} />;
        });
      const bobble = (side: 1 | -1) => <circle cx={side * (r + 1.8)} cy={CY + 23.6} r={1.7} fill={PIGMENT[f.look.accent]} stroke={PIGMENT.ink} strokeWidth={0.9} />;
      return {
        front: (
          <>
            <HairShape path={partedPath(r)} color={color} />
            {braid(-1)}
            {braid(1)}
            {bobble(-1)}
            {bobble(1)}
          </>
        ),
        hidesEars: true,
      };
    }
    case "bald": {
      const tuft = (side: 1 | -1) => d`M${side * (r + 0.3)} ${CY - 4}Q${side * (r - 1.6)} ${CY - 7.2} ${side * (r - 3.2)} ${CY - 5.6}Q${side * (r - 1.4)} ${CY - 1} ${side * (r - 0.4)} ${CY + 3}Z`;
      return {
        front: (
          <>
            <HairShape path={tuft(-1)} color={color} />
            <HairShape path={tuft(1)} color={color} />
            <Shine d={d`M${-r * 0.45} ${CY - 10.5}q3 -2.6 7 -2.4`} opacity={0.6} />
          </>
        ),
      };
    }
    case "hijab": {
      const hood = d`M${0} ${CY - 18}C${r + 5} ${CY - 18} ${r + 5.4} ${CY - 6} ${r + 4.6} ${CY + 4}C${r + 4} ${CY + 12} ${r + 6} ${CY + 16} ${r + 9.4} ${CY + 21.5}Q${0} ${CY + 26} ${-r - 9.4} ${CY + 21.5}C${-r - 6} ${CY + 16} ${-r - 4} ${CY + 12} ${-r - 4.6} ${CY + 4}C${-r - 5.4} ${CY - 6} ${-r - 5} ${CY - 18} ${0} ${CY - 18}Z`;
      // The front is a ring, wrap minus the face, so the face shows through its opening.
      const frame = `${d`M${0} ${CY - 17.4}C${r + 4.4} ${CY - 17.4} ${r + 4.4} ${CY - 6} ${r + 3.8} ${CY + 4}C${r + 3.2} ${CY + 12} ${r * 0.5} ${CY + 18} ${0.4} ${CY + 18}C${-r * 0.5} ${CY + 18} ${-r - 3.2} ${CY + 12} ${-r - 3.8} ${CY + 4}C${-r - 4.4} ${CY - 6} ${-r - 4.4} ${CY - 17.4} ${0} ${CY - 17.4}Z`}${d`M${TURN * 0.6} ${CY - 10.6}C${TURN + 8} ${CY - 10.6} ${TURN + 10.4} ${CY - 4} ${TURN + 10.2} ${CY + 2}C${TURN + 10} ${CY + 9} ${TURN + 6} ${CY + 13.2} ${TURN * 0.6} ${CY + 13.2}C${TURN - 5} ${CY + 13.2} ${TURN - 9.6} ${CY + 9} ${TURN - 9.8} ${CY + 2}C${TURN - 10} ${CY - 4} ${TURN - 7.5} ${CY - 10.6} ${TURN * 0.6} ${CY - 10.6}Z`}`;
      const scarf = f.look.patternColor === "white" ? f.look.accent : f.look.patternColor;
      return {
        back: <HairShape path={hood} color={scarf} texture={d`M${-r - 6} ${CY + 18}q4 -4 6 -1M${r + 6} ${CY + 18}q-4 -4 -6 -1`} />,
        front: (
          <>
            <path d={frame} fill={PIGMENT.paper} fillRule="evenodd" />
            <Paint d={frame} color={scarf} opacity={0.92} fillRule="evenodd" />
            <Line d={frame} width={1.2} />
            <Line d={d`M${-r - 1} ${CY - 8}q3 -6 9 -7M${r + 1.2} ${CY + 9}q-2 5 -6 7`} width={0.85} strokeOpacity={0.45} />
          </>
        ),
        hidesEars: true,
      };
    }
    case "locs": {
      const strand = (k: number, total: number) => {
        const t = k / (total - 1);
        const a = Math.PI * (1.05 + t * 0.9);
        const start: Pt = [Math.cos(a) * (r - 1), CY - 4 + Math.sin(a) * (r - 1)];
        const endX = Math.cos(a) * (r + 5) * 1.15;
        const end: Pt = [endX, CY + 14 + ((k * 7) % 5)];
        return <Tube key={k} points={[start, [endX * 1.05, CY + 2], end]} width={2.5} color={color} line={0.8} opacity={0.95} />;
      };
      return {
        back: <>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => strand(k, 10))}</>,
        front: (
          <>
            <HairShape path={capPath(r)} color={color} texture={d`M${-r * 0.5} ${CY - 12}l1.5 3M${-1} ${CY - 14}l0.4 3.4M${r * 0.4} ${CY - 13}l-0.6 3.2`} />
            <Tube points={[[-r + 0.5, CY - 7], [-r - 1.6, CY + 3], [-r - 1.8, CY + 12]]} width={2.5} color={color} line={0.8} opacity={0.95} />
            <Tube points={[[r - 0.2, CY - 6], [r + 1.8, CY + 3], [r + 2.1, CY + 10]]} width={2.5} color={color} line={0.8} opacity={0.95} />
          </>
        ),
        hidesEars: true,
      };
    }
    case "ponytail": {
      const tail = d`M${-r + 2} ${CY - 12}C${-r - 6} ${CY - 13} ${-r - 9} ${CY - 2} ${-r - 7} ${CY + 9}C${-r - 6} ${CY + 14} ${-r - 3} ${CY + 16.5} ${-r - 2.4} ${CY + 14}C${-r - 4} ${CY + 8} ${-r - 2} ${CY - 2} ${-r + 3} ${CY - 7}Z`;
      return {
        back: <HairShape path={tail} color={color} texture={d`M${-r - 5} ${CY - 2}q-1 6 0 11`} />,
        front: (
          <>
            <HairShape path={capPath(r)} color={color} texture={d`M${r * 0.6} ${CY - 11}Q${0} ${CY - 15} ${-r + 1} ${CY - 9.6}`} />
            <circle cx={-r - 0.6} cy={CY - 9.6} r={1.9} fill={PIGMENT[f.look.accent]} stroke={PIGMENT.ink} strokeWidth={0.9} />
          </>
        ),
      };
    }
  }
}

function Beard({ f }: { f: Frame }) {
  const { r } = f;
  const x = TURN;
  // A full beard: it follows the jaw from ear to ear, hangs a little below the chin, and stops at the lips.
  // Its edge on the cheek is inked lightly, as hair thinning out, or it reads as a helmet strap.
  const jaw = d`M${-r + 0.2} ${CY + 1}C${-r + 0.6} ${CY + 10} ${-r * 0.5} ${CY + 17.4} ${0.6} ${CY + 17.6}C${r * 0.5} ${CY + 17.4} ${r - 0.4} ${CY + 10} ${r - 0.1} ${CY + 1}`;
  const cheeks = d`C${r - 2} ${CY + 5.5} ${x + 6} ${CY + 5} ${x + 4.6} ${CY + 7.6}Q${x} ${CY + 9.6} ${x - 4.6} ${CY + 7.6}C${x - 6} ${CY + 5} ${-r + 2} ${CY + 5.5} ${-r + 0.2} ${CY + 1}`;
  const beard = `${jaw}${cheeks}Z`;
  const moustache = d`M${x - 4.2} ${CY + 6.4}C${x - 3} ${CY + 3.8} ${x - 0.6} ${CY + 4.4} ${x} ${CY + 5.2}C${x + 0.6} ${CY + 4.4} ${x + 3} ${CY + 3.8} ${x + 4.2} ${CY + 6.4}C${x + 2} ${CY + 5.6} ${x - 2} ${CY + 5.6} ${x - 4.2} ${CY + 6.4}Z`;
  return (
    <>
      <path d={beard} fill={PIGMENT.paper} />
      <Paint d={beard} color={f.look.hairColor} opacity={0.92} pool={false} />
      <Line d={d`M${-r * 0.5} ${CY + 10}l0.6 2.4M${r * 0.5} ${CY + 10}l-0.6 2.4M${x - 2} ${CY + 13}l0.2 2M${x + 2} ${CY + 13}l-0.2 2`} width={0.85} strokeOpacity={0.45} />
      <Line d={jaw} width={1.2} />
      <Line d={`M${r - 0.1} ${CY + 1}${cheeks}`} width={0.9} strokeOpacity={0.35} />
      <HairShape path={moustache} color={f.look.hairColor} />
    </>
  );
}

/* ---------- Costumes ---------- */

type Part = (f: Frame) => ReactNode;

type CostumeArt = {
  outfit: (o: Outfit, look: Look) => Outfit;
  /** Behind the legs: the tails of a coat. */
  behind?: Part;
  /** Over the clothes and under the arms: aprons, vests, coats, lanyards. */
  body?: Part;
  /** At the neck, over the neck and under the chin: bow ties, scarves. */
  collar?: Part;
  /** On the head, over the hair. */
  hat?: Part;
  /** On the face, under the hat: a dab of flour, a smudge of oil. */
  face?: Part;
  /** In a hand, under its fingers. */
  heldNear?: Part;
  heldFar?: Part;
};

/** Paints a closed shape the way the clothes are painted: paper, wash, line. */
function Piece({ path, color, opacity = 0.9, width = 1.2 }: { path: string; color: Pigment; opacity?: number; width?: number }) {
  return (
    <>
      <path d={path} fill={PIGMENT.paper} />
      <Paint d={path} color={color} opacity={opacity} />
      <Line d={path} width={width} />
    </>
  );
}

function Apron({ f, color, top, stripes }: { f: Frame; color: Pigment; top: number; stripes?: Pigment }) {
  const { hw, belly } = f;
  const bib = top < -45;
  const path = bib
    ? d`M${-5.4} ${top}L${6.4} ${top}L${7.2} ${-44}C${hw + belly * 0.6} ${-42} ${hw + 2 + belly * 0.4} ${-30} ${hw + 2.4} ${-19}Q${0.5} ${-17.4} ${-hw - 2} ${-19}C${-hw - 1.4} ${-30} ${-hw} ${-42} ${-6.4} ${-44}Z`
    : d`M${-hw - 0.4} ${top}Q${0.5} ${top + 1.2} ${hw + belly * 0.4 + 0.4} ${top}C${hw + 2 + belly * 0.3} ${-30} ${hw + 2.4} ${-24} ${hw + 2.4} ${-19}Q${0.5} ${-17.4} ${-hw - 2} ${-19}C${-hw - 1.8} ${-24} ${-hw - 1.2} ${-32} ${-hw - 0.4} ${top}Z`;
  return (
    <>
      {bib && <Line d={d`M${-5} ${top}L${-3.6} ${-63.2}M${6} ${top}L${4.8} ${-63.2}`} width={1.6} stroke={PIGMENT[stripes ?? "stone"]} />}
      <path d={path} fill={PIGMENT.paper} />
      <Paint d={path} color={color} opacity={0.9} />
      {stripes &&
        [-0.6, -0.2, 0.2, 0.6].map((k) => <path key={k} d={d`M${hw * k + 0.5} ${bib && Math.abs(k) > 0.4 ? -44 : top + 0.6}V${-18.6}`} stroke={PIGMENT[stripes]} strokeOpacity={0.75} strokeWidth={1.4} />)}
      <Line d={path} width={1.2} />
      {/* A big front pocket, every apron's pocket. */}
      <Line d={d`M${-4} ${-32}h9.5v5.6q-4.8 1.4 -9.5 0z`} width={0.9} strokeOpacity={0.7} />
      {/* Its tie, knotted at the waist behind. */}
      <Line d={d`M${-hw - 0.6} ${-42.5}q-2.6 1 -3.2 3.6M${-hw - 0.6} ${-42.5}q-3.4 -0.6 -4 1.6`} width={1} />
    </>
  );
}

/** A long open coat, white for a doctor or a scientist, over whatever they wore that day. */
function OpenCoat({ f, color, hem }: { f: Frame; color: Pigment; hem: number }) {
  const { sw, hw, belly } = f;
  const back = d`M${-sw + 0.4} ${-63}L${-3.6} ${-63.6}L${-2.2} ${-50}L${-2.6} ${hem}L${-hw - 2.8} ${hem - 0.6}C${-hw - 1.6} ${-30} ${-sw - 1} ${-50} ${-sw - 0.6} ${-57}C${-sw - 0.8} ${-60} ${-sw - 0.4} ${-62.6} ${-sw + 0.4} ${-63}Z`;
  const front = d`M${sw - 0.4} ${-63}L${5} ${-63.6}L${3.6} ${-50}L${4} ${hem}L${hw + 3 + belly * 0.5} ${hem - 0.6}C${hw + 2 + belly} ${-30} ${sw + 0.8 + belly} ${-50} ${sw + 0.6} ${-57}C${sw + 0.8} ${-60} ${sw + 0.4} ${-62.6} ${sw - 0.4} ${-63}Z`;
  return (
    <>
      <Piece path={back} color={color} opacity={0.75} />
      <Piece path={front} color={color} opacity={0.75} />
      {/* Lapels folded back, and a breast pocket. */}
      <Line d={d`M${-3.6} ${-63.6}L${-6.2} ${-56}L${-2.2} ${-50}M${5} ${-63.6}L${7.6} ${-56}L${3.6} ${-50}`} width={0.95} />
      <Line d={d`M${-hw + 0.5} ${-31}h5M${hw - 4.5 + belly * 0.4} ${-31}h5`} width={0.9} strokeOpacity={0.7} />
    </>
  );
}

function Stethoscope() {
  return (
    <>
      <Line d="M-3.6 -63.4C-6.6 -56 -5.6 -50 -2.6 -47.6M5 -63.4C8 -56 7 -51 4.2 -48" width={1.3} stroke={PIGMENT.grey} />
      <Line d="M-2.6 -47.6Q0.8 -45.6 4.2 -48M0.8 -46.6v3" width={1.3} stroke={PIGMENT.grey} />
      <circle cx={0.8} cy={-42.4} r={1.9} fill={PIGMENT.stone} stroke={PIGMENT.ink} strokeWidth={1} />
    </>
  );
}

function BowTie({ color }: { color: Pigment }) {
  return <Piece path="M0.6 -62.2L-3.4 -64.4L-3.4 -60L0.6 -62.2L4.6 -64.4L4.6 -60Z" color={color} opacity={0.95} width={1} />;
}

/** The cut-away front of a tailcoat, and the tails it leaves behind. */
function TailcoatFront({ f, color, buttons }: { f: Frame; color: Pigment; buttons?: Pigment }) {
  const { sw, hw, belly } = f;
  const left = d`M${-sw + 0.4} ${-63}L${-3.2} ${-63.6}L${-1.4} ${-46}L${-hw - 0.6} ${-36}C${-hw - 0.8} ${-42} ${-sw - 0.5} ${-50} ${-sw - 0.6} ${-57}C${-sw - 0.8} ${-60} ${-sw - 0.4} ${-62.6} ${-sw + 0.4} ${-63}Z`;
  const right = d`M${sw - 0.4} ${-63}L${4.6} ${-63.6}L${3} ${-46}L${hw + belly - 0.2} ${-40}C${sw + 0.6 + belly} ${-48} ${sw + 0.8} ${-54} ${sw + 0.6} ${-57}C${sw + 0.8} ${-60} ${sw + 0.4} ${-62.6} ${sw - 0.4} ${-63}Z`;
  return (
    <>
      <Piece path={left} color={color} />
      <Piece path={right} color={color} />
      <Line d="M-3.2 -63.6L-5.6 -57L-1.4 -46M4.6 -63.6L7 -57L3 -46" width={0.95} strokeOpacity={0.8} />
      {buttons &&
        [-56, -51, -46.5].map((y) => (
          <g key={y}>
            <Dot x={-4.2} y={y} r={0.9} color={buttons} />
            <Dot x={5.8} y={y} r={0.9} color={buttons} />
          </g>
        ))}
    </>
  );
}

const tails = (color: Pigment): Part =>
  function Tails({ hw }) {
    return <Piece path={d`M${-hw + 1} ${-40}C${-hw - 2} ${-32} ${-hw - 3.4} ${-24} ${-hw - 3} ${-15}L${-hw + 1.4} ${-18.5}L${-hw + 3.4} ${-15.6}L${-hw + 4.6} ${-38}Z`} color={color} opacity={0.92} />;
  };

/** Wide-brimmed hats share a shape; a farmer's is woven straw, an explorer's is canvas with a cord. */
function BrimmedHat({ f, color, band, brim, crown }: { f: Frame; color: Pigment; band: Pigment; brim: number; crown: number }) {
  const { r } = f;
  const top = CY - 9 - crown;
  const crownPath = d`M${-r + 2} ${CY - 10}C${-r + 1.4} ${top + 2} ${-r * 0.4} ${top} ${0.6} ${top}C${r * 0.4} ${top} ${r - 1} ${top + 2} ${r - 1.6} ${CY - 10}Z`;
  const brimPath = d`M${-r - brim} ${CY - 7.4}C${-r - brim + 2} ${CY - 12.6} ${r + brim - 1} ${CY - 12.6} ${r + brim + 1.2} ${CY - 7.6}C${r + brim - 1} ${CY - 5} ${r * 0.4} ${CY - 7.2} ${0.5} ${CY - 7}C${-r * 0.4} ${CY - 7.2} ${-r - brim + 2} ${CY - 5} ${-r - brim} ${CY - 7.4}Z`;
  return (
    <>
      <Piece path={crownPath} color={color} />
      <path d={d`M${-r + 1.7} ${CY - 13.4}Q${0.5} ${CY - 15} ${r - 1.5} ${CY - 13.4}L${r - 1.6} ${CY - 10.4}Q${0.5} ${CY - 12} ${-r + 1.9} ${CY - 10.4}Z`} fill={PIGMENT[band]} fillOpacity={0.9} />
      <Piece path={brimPath} color={color} />
    </>
  );
}

const helmet = (f: Frame) => {
  const hx = -f.sw - 6.2;
  const hy = -43;
  const shell = d`M${hx} ${hy - 9}C${hx + 5.4} ${hy - 9} ${hx + 9} ${hy - 5} ${hx + 9} ${hy}C${hx + 9} ${hy + 5.4} ${hx + 5} ${hy + 8.6} ${hx} ${hy + 8.6}C${hx - 5} ${hy + 8.6} ${hx - 9} ${hy + 5.2} ${hx - 9} ${hy}C${hx - 9} ${hy - 5.2} ${hx - 5.4} ${hy - 9} ${hx} ${hy - 9}Z`;
  const visor = d`M${hx - 6} ${hy - 1}C${hx - 6} ${hy - 6} ${hx + 5.6} ${hy - 6.4} ${hx + 6.2} ${hy - 1}C${hx + 6} ${hy + 3} ${hx - 6} ${hy + 3.4} ${hx - 6} ${hy - 1}Z`;
  return (
    <>
      <Piece path={shell} color="white" opacity={0.85} />
      <Piece path={visor} color="sky" opacity={0.9} width={1} />
      <Shine d={d`M${hx - 3.6} ${hy - 3}q2 -1.6 4.6 -1.4`} />
      <Line d={d`M${hx - 7.4} ${hy + 5.4}Q${hx} ${hy + 8.6} ${hx + 7.4} ${hy + 5.4}`} width={1} strokeOpacity={0.6} />
    </>
  );
};

/** Things a hand closes round, drawn hanging straight down and turned to lie along the forearm. */
function HeldAlong({ arm, offset = 0, children }: { arm: Arm; offset?: number; children: ReactNode }) {
  const [hx, hy] = arm[2];
  return <g transform={`translate(${hx} ${hy}) rotate(${angleAlong(arm) + offset})`}>{children}</g>;
}

function NumberOnShirt({ f, value }: { f: Frame; value: number }) {
  // Mirroring the figure would mirror the number too, so it's turned back round.
  const cx = 1.2 + f.belly * 0.4;
  return (
    <g transform={f.flipped ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}>
      <text x={cx} y={-44} fontSize={11} textAnchor="middle" fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={0.6} paintOrder="stroke" style={{ fontFamily: "var(--wb-hand), cursive", fontWeight: 700 }}>
        {value}
      </text>
    </g>
  );
}

const COSTUME_ART: Record<Costume, CostumeArt> = {
  none: { outfit: (o) => o },

  baker: {
    outfit: (o) => ({ ...o, top: "white", sleeves: "long", sleeveColor: "white", pattern: "plain", collar: "round", shoeColor: "ink" }),
    body: (f) => (
      <>
        {/* A double-breasted jacket, its two rows of buttons above the apron. */}
        <Dot x={-2.6} y={-59} r={0.8} />
        <Dot x={4.4} y={-59} r={0.8} />
        <Dot x={-2.6} y={-55} r={0.8} />
        <Dot x={4.4} y={-55} r={0.8} />
        <Apron f={f} color="stone" top={-52} />
      </>
    ),
    // The tall pleated hat, puffed out above its band.
    hat: ({ r }) => (
      <>
        <Piece path={`${scallop(0.5, CY - 26, r - 0.6, Math.PI * 0.92, Math.PI * 2.08, 7, 2.6)}L${r - 1.4} ${CY - 13.6}L${-r + 1.8} ${CY - 13.6}Z`} color="white" opacity={0.85} />
        <Line d={d`M${-r * 0.4} ${CY - 15}l-0.6 -10M${0.5} ${CY - 15}v-12M${r * 0.45} ${CY - 15}l0.6 -10`} width={0.85} strokeOpacity={0.4} />
        <Piece path={d`M${-r + 0.6} ${CY - 9}L${-r + 1.4} ${CY - 15}Q${0.5} ${CY - 16.6} ${r - 1} ${CY - 15}L${r - 0.4} ${CY - 9}Q${0.5} ${CY - 10.8} ${-r + 0.6} ${CY - 9}Z`} color="white" opacity={0.9} />
      </>
    ),
    face: () => <ellipse cx={TURN + 8.4} cy={CY - 6} rx={2.2} ry={1.2} fill={PIGMENT.white} fillOpacity={0.85} transform={`rotate(-20 ${TURN + 8.4} ${CY - 6})`} />,
  },

  builder: {
    outfit: (o) => ({ ...o, sleeves: "long", pattern: "plain", collar: "shirt", bottom: "trousers", bottomColor: "blue", footwear: "boots", shoeColor: "brown" }),
    body: (f) => {
      const { sw, hw, belly } = f;
      const vest = d`M${-sw + 1} ${-62.8}L${-3.2} ${-62.6}L${0.8} ${-52}L${4.6} ${-62.6}L${sw - 1} ${-62.8}C${sw + 0.6} ${-58} ${hw + belly + 0.4} ${-44} ${hw + 0.4} ${-35.6}Q${0} ${-34.4} ${-hw - 0.4} ${-35.6}C${-hw - 0.6} ${-44} ${-sw - 0.6} ${-55} ${-sw + 1} ${-62.8}Z`;
      const vestColor: Pigment = f.look.seed % 2 ? "orange" : "lemon";
      return (
        <>
          <Piece path={vest} color={vestColor} opacity={0.95} />
          {/* Two silver bands to catch the headlights. */}
          {[-47, -41].map((y) => {
            const { back, front } = halfWidthAt(f, y);
            return <path key={y} d={d`M${-back + 0.4} ${y}H${front - 0.2}`} stroke={PIGMENT.white} strokeWidth={2.4} strokeOpacity={0.95} />;
          })}
          <Line d={d`M${0.8} ${-52}V${-35}`} width={0.9} strokeOpacity={0.6} />
        </>
      );
    },
    hat: ({ r, look }) => {
      const color: Pigment = look.seed % 3 ? "lemon" : "white";
      return (
        <>
          <Piece path={d`M${-r - 2.4} ${CY - 7.6}C${-r - 2} ${CY - 19} ${-r * 0.5} ${CY - 23.6} ${0.5} ${CY - 23.6}C${r * 0.55} ${CY - 23.6} ${r + 2} ${CY - 19} ${r + 2.6} ${CY - 7.6}Z`} color={color} opacity={0.95} />
          <Line d={d`M${0.5} ${CY - 23.4}C${1.2} ${CY - 18} ${1.2} ${CY - 12} ${0.8} ${CY - 8}`} width={1} strokeOpacity={0.6} />
          <Piece path={d`M${-r - 4} ${CY - 8.4}Q${0.5} ${CY - 10.4} ${r + 6.2} ${CY - 8.6}Q${r + 6.6} ${CY - 6.4} ${r + 4} ${CY - 6.4}Q${0.5} ${CY - 8.2} ${-r - 4} ${CY - 6.6}Z`} color={color} opacity={0.95} width={1.1} />
          <Shine d={d`M${-r * 0.5} ${CY - 17}q2 -3.4 5.6 -4`} />
        </>
      );
    },
  },

  farmer: {
    outfit: (o, look) => ({ ...o, top: look.topColor === "blue" ? "red" : look.topColor, sleeves: "short", sleeveColor: look.topColor === "blue" ? "red" : look.topColor, pattern: "plaid", patternColor: "white", collar: "shirt", bottom: "trousers", bottomColor: "blue", footwear: "wellies", shoeColor: "green" }),
    body: (f) => {
      const { hw, belly } = f;
      const bib = d`M${-5.6} ${-53.6}L${6.6} ${-53.6}L${hw + belly * 0.6} ${-36.4}Q${0.5} ${-35} ${-hw} ${-36.4}Z`;
      return (
        <>
          <Line d={d`M${-5} ${-53.4}L${-6.6} ${-63.2}M${6} ${-53.4}L${7.4} ${-63.2}`} width={2.2} stroke={PIGMENT.blue} />
          <Piece path={bib} color="blue" />
          <Dot x={-4.2} y={-52} r={0.9} color="lemon" />
          <Dot x={5.2} y={-52} r={0.9} color="lemon" />
          <Line d={d`M${-2.4} ${-49}h6.2v4.4h-6.2z`} width={0.85} strokeOpacity={0.7} />
        </>
      );
    },
    hat: (f) => (
      <>
        <BrimmedHat f={f} color="ochre" band="red" brim={8.5} crown={10} />
        {/* Straw: a few short strokes across the weave, and the frayed edge of the brim. */}
        <Line d={d`M${-f.r - 5} ${CY - 9.6}l1.6 0.4M${-f.r} ${CY - 10.4}l1.6 0.3M${f.r + 2} ${CY - 10}l1.6 0.3M${-3} ${CY - 17}l2 0.2M${3} ${CY - 18}l2 0.2M${-f.r - 8.6} ${CY - 6.8}l-1 1M${f.r + 9.4} ${CY - 7}l1 1`} width={0.9} strokeOpacity={0.55} />
      </>
    ),
  },

  astronaut: {
    outfit: (o) => ({ ...o, top: "white", sleeves: "long", sleeveColor: "white", pattern: "plain", collar: "round", bottom: "trousers", bottomColor: "white", footwear: "boots", shoeColor: "grey", hands: "stone" }),
    body: (f) => (
      <>
        {helmet(f)}
        {/* The chest panel with its three buttons, a mission patch, and a belt of pockets. */}
        <Piece path="M-3.4 -55.4h9.6v7h-9.6z" color="stone" opacity={0.7} width={1} />
        <Dot x={-1.2} y={-51.9} r={1} color="red" />
        <Dot x={1.6} y={-51.9} r={1} color="lemon" />
        <Dot x={4.2} y={-51.9} r={1} color="sky" />
        <circle cx={-f.sw + 3.6} cy={-57.4} r={2.4} fill={PIGMENT.blue} stroke={PIGMENT.ink} strokeWidth={0.9} />
        <path d={d`M${-f.hw + 0.4} ${-38}Q${0.5} ${-36.8} ${f.hw + f.belly * 0.2 - 0.4} ${-38}`} stroke={PIGMENT.grey} strokeWidth={2.6} fill="none" />
      </>
    ),
    collar: () => <Piece path="M-5.4 -63.6C-5.6 -66.6 6.6 -66.6 6.6 -63.6C6.6 -61.2 -5.4 -61.2 -5.4 -63.6Z" color="grey" opacity={0.9} width={1.1} />,
  },

  teacher: {
    outfit: (o, look) => ({ ...o, sleeves: "long", sleeveColor: cardiganColor(look) }),
    body: (f) => {
      const { sw, hw, belly } = f;
      const color = cardiganColor(f.look);
      const left = d`M${-sw + 0.6} ${-63}L${-3.6} ${-63.4}L${-2.4} ${-35.2}Q${-hw * 0.6} ${-34.2} ${-hw - 0.6} ${-35.2}C${-hw - 0.8} ${-42} ${-sw - 0.6} ${-50} ${-sw - 0.6} ${-57}C${-sw - 0.8} ${-60} ${-sw - 0.4} ${-62.6} ${-sw + 0.6} ${-63}Z`;
      const right = d`M${sw - 0.6} ${-63}L${5} ${-63.4}L${4.6} ${-35.2}Q${hw * 0.6} ${-34.2} ${hw + 0.6} ${-35.2}C${hw + belly + 0.2} ${-42} ${sw + 0.8 + belly} ${-50} ${sw + 0.6} ${-57}C${sw + 0.8} ${-60} ${sw + 0.4} ${-62.6} ${sw - 0.6} ${-63}Z`;
      return (
        <>
          <Piece path={left} color={color} />
          <Piece path={right} color={color} />
          {[-56, -50, -44, -38].map((y) => (
            <Dot key={y} x={-3.4} y={y} r={0.75} />
          ))}
          {/* The lanyard, and the school's card on the end of it. */}
          <Line d="M-3 -63.4L0.6 -50.4L4.4 -63.4" width={1.3} stroke={PIGMENT[f.look.accent]} />
          <Piece path="M-2 -50.6h5.4v6.6h-5.4z" color="white" opacity={0.9} width={0.9} />
          <Line d="M-0.8 -48h3M-0.8 -46.2h2" width={0.6} strokeOpacity={0.6} />
        </>
      );
    },
  },

  nurse: {
    outfit: (o, look) => {
      const scrubs: Pigment = look.seed % 2 ? "teal" : "sky";
      return { ...o, top: scrubs, sleeves: "short", sleeveColor: scrubs, pattern: "plain", collar: "vee", bottom: "trousers", bottomColor: scrubs, footwear: "shoes", shoeColor: "white" };
    },
    body: () => (
      <>
        <Line d="M-8 -55h4.6v4.2h-4.6z" width={0.85} strokeOpacity={0.7} />
        <Line d="M-6.6 -55v-2.2" width={1.1} stroke={PIGMENT.blue} />
        <Stethoscope />
      </>
    ),
  },

  doctor: {
    outfit: (o) => ({ ...o, sleeves: "long", sleeveColor: "white" }),
    body: (f) => (
      <>
        <OpenCoat f={f} color="white" hem={-18} />
        <Stethoscope />
      </>
    ),
  },

  skipper: {
    outfit: (o) => ({ ...o, top: "blue", sleeves: "long", sleeveColor: "blue", pattern: "rib", collar: "roll", bottom: "trousers", bottomColor: "stone", footwear: "boots", shoeColor: "lemon" }),
    body: (f) => (
      // A cabled fisherman's knit: two twisted ropes down the front.
      <Line d={`M-3 -60${"q1 1.5 0 3".repeat(7)}M5 -60${"q-1 1.5 0 3".repeat(7)}`} width={0.85} strokeOpacity={0.5} transform={f.belly ? `translate(${f.belly * 0.4} 0)` : undefined} />
    ),
    hat: ({ r }) => (
      <>
        <Piece path={d`M${-r - 1.2} ${CY - 9.4}C${-r - 3} ${CY - 17.6} ${r + 2} ${CY - 20} ${r + 3.6} ${CY - 13}L${r + 0.6} ${CY - 9.6}Z`} color="white" opacity={0.85} />
        <Piece path={d`M${-r - 1.2} ${CY - 9.4}L${r + 0.6} ${CY - 9.6}L${r + 0.4} ${CY - 6.4}L${-r - 0.6} ${CY - 6.2}Z`} color="blue" opacity={0.95} width={1.1} />
        <Piece path={d`M${r - 4} ${CY - 6.6}Q${r + 4} ${CY - 7.6} ${r + 6.4} ${CY - 4.6}Q${r + 2} ${CY - 3.6} ${r - 4} ${CY - 5.4}Z`} color="ink" opacity={0.85} width={1} />
        {/* The gold badge: a little anchor's ring and stock. */}
        <circle cx={r - 3.6} cy={CY - 8} r={1.5} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={0.7} />
      </>
    ),
  },

  conductor: {
    outfit: (o) => ({ ...o, top: "white", sleeves: "long", sleeveColor: "ink", pattern: "plain", collar: "shirt", bottom: "trousers", bottomColor: "ink", footwear: "shoes", shoeColor: "ink" }),
    behind: tails("ink"),
    body: (f) => <TailcoatFront f={f} color="ink" />,
    collar: () => <BowTie color="ink" />,
    heldNear: (f) => (
      <HeldAlong arm={f.near} offset={-50}>
        <Line d="M0 0V13" width={1.9} />
        <Line d="M0 0.6V12.4" width={0.9} stroke={PIGMENT.white} />
      </HeldAlong>
    ),
  },

  cook: {
    outfit: (o) => ({ ...o, sleeves: "short" }),
    body: (f) => <Apron f={f} color="white" top={-53} stripes="blue" />,
    collar: () => <Piece path="M-5.4 -63.6Q0.6 -61.4 6.6 -63.6L1 -56.4Z" color="red" opacity={0.95} width={1} />,
    heldFar: (f) =>
      f.pose === "hold" ? null : (
        <HeldAlong arm={f.far}>
          {/* A wooden spoon, bowl down. */}
          <Line d="M0 -1V10" width={1.8} stroke={PIGMENT.brown} />
          <Piece path="M0 9.2C2.4 9.2 2.6 15 0 15C-2.6 15 -2.4 9.2 0 9.2Z" color="ochre" opacity={0.95} width={1} />
        </HeldAlong>
      ),
  },

  mechanic: {
    outfit: (o, look) => {
      const overalls: Pigment = look.seed % 2 ? "teal" : "blue";
      return { ...o, top: overalls, sleeves: "long", sleeveColor: overalls, pattern: "plain", collar: "shirt", bottom: "trousers", bottomColor: overalls, footwear: "boots", shoeColor: "ink" };
    },
    body: (f) => (
      <>
        <Line d={d`M${0.6} ${-58}V${-36}`} width={0.9} strokeOpacity={0.6} />
        <Line d="M-7.6 -56h4.6v4.4h-4.6z" width={0.85} strokeOpacity={0.7} />
        <ellipse cx={4.6} cy={-54} rx={2.6} ry={1.5} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={0.8} />
        {/* A red rag in the back pocket, the one thing every mechanic has. */}
        <Piece path={d`M${-f.hw + 0.4} ${-36}q-2 4 -0.8 8q1.6 -2.6 3.2 -0.6q0.4 -4 -0.2 -7.4z`} color="red" opacity={0.9} width={1} />
      </>
    ),
    face: () => <ellipse cx={TURN - 7.6} cy={CY + 7.6} rx={1.8} ry={1} fill={PIGMENT.ink} fillOpacity={0.3} />,
    heldNear: (f) =>
      f.pose === "wave" ? null : (
        <HeldAlong arm={f.near}>
          {/* A spanner: a straight shank and an open jaw. */}
          <Line d="M0 -1V9.6" width={2.4} stroke={PIGMENT.grey} />
          <Line d="M0 -1V9.6" width={0.6} strokeOpacity={0.5} />
          <Piece path="M-2.8 9C-3.4 12 -2.4 14.4 -1.2 15L-1 12.4L1 12.4L1.2 15C2.4 14.4 3.4 12 2.8 9Z" color="grey" opacity={0.95} width={1} />
        </HeldAlong>
      ),
  },

  explorer: {
    outfit: (o, look) => ({
      ...o,
      top: "sap",
      sleeves: "short",
      sleeveColor: "sap",
      pattern: "plain",
      patternColor: "white",
      collar: "shirt",
      bottom: "shorts",
      bottomColor: "stone",
      legs: look.skin,
      socks: "stone",
      footwear: "boots",
      shoeColor: "brown",
    }),
    body: () => (
      <>
        <Line d="M-8 -57h4.6v4.4h-4.6zM5 -57h4.6v4.4h-4.6z" width={0.85} strokeOpacity={0.7} />
        {/* Binoculars on a strap round the neck. */}
        <Line d="M-3.4 -63.2L-2.6 -51M5 -63.2L4.6 -51" width={0.9} stroke={PIGMENT.brown} />
        <Piece path="M-4.8 -51.6h3.8v5.6h-3.8zM2.6 -51.6h3.8v5.6h-3.8z" color="ink" opacity={0.85} width={1} />
        <Line d="M-1 -49.2h3.6" width={1.4} />
        <circle cx={-2.9} cy={-45.6} r={1.3} fill={PIGMENT.sky} />
        <circle cx={4.5} cy={-45.6} r={1.3} fill={PIGMENT.sky} />
      </>
    ),
    hat: (f) => (
      <>
        <BrimmedHat f={f} color="stone" band="sienna" brim={6.5} crown={8} />
        <Line d={d`M${-2} ${CY - 17}q2.4 1.6 5 0`} width={0.85} strokeOpacity={0.6} />
        <Line d={d`M${-f.r + 1} ${CY - 7}Q${-6} ${CY + 14} ${TURN} ${CY + 14.6}`} width={0.7} strokeOpacity={0.7} />
      </>
    ),
  },

  footballer: {
    outfit: (o, look) => {
      const kit = pick(look.seed, 20, ["red", "blue", "green", "orange", "violet", "sky", "lemon"] as const);
      return { ...o, top: kit, sleeves: "short", sleeveColor: kit, pattern: "plain", collar: "vee", bottom: "shorts", bottomColor: kit === "lemon" ? "blue" : "white", legs: look.skin, socks: kit, footwear: "shoes", shoeColor: "ink" };
    },
    body: (f) => <NumberOnShirt f={f} value={(f.look.seed % 23) + 1} />,
  },

  market: {
    outfit: (o) => o,
    body: (f) => <Apron f={f} color={f.look.topColor === "green" ? "ochre" : "green"} top={-43} />,
    // A bright scarf knotted at the throat, its ends flying.
    collar: (f) => {
      const scarf: Pigment = f.look.accent === "lemon" ? "red" : f.look.accent;
      return (
        <>
          <Piece path="M-5.6 -64.4Q0.6 -60.4 6.8 -64.4L6.6 -61.6Q0.6 -57.6 -5.4 -61.6Z" color={scarf} opacity={0.95} width={1} />
          <Piece path="M2 -60.6L0.6 -51.6L3.4 -52.6L4.4 -60.6Z" color={scarf} opacity={0.95} width={1} />
          <Dot x={-2.4} y={-62} r={0.5} color="white" />
          <Dot x={4} y={-62} r={0.5} color="white" />
        </>
      );
    },
  },

  scientist: {
    outfit: (o) => ({ ...o, sleeves: "long", sleeveColor: "white" }),
    body: (f) => (
      <>
        <OpenCoat f={f} color="white" hem={-20} />
        {/* Two pens in the breast pocket. */}
        <Line d={d`M${7.8 + f.belly * 0.3} ${-56.6}v-2.6M${9.2 + f.belly * 0.3} ${-56.6}v-2.2`} width={1.1} stroke={PIGMENT.red} />
      </>
    ),
    hat: ({ r }) => (
      <>
        {/* Safety goggles pushed up on the forehead, ready for the next experiment. */}
        <Line d={d`M${-r - 0.4} ${CY - 8.4}Q${0.5} ${CY - 12} ${r + 0.4} ${CY - 8.4}`} width={1.6} />
        <Piece path={d`M${TURN - 8.4} ${CY - 9.6}C${TURN - 8.4} ${CY - 13.4} ${TURN - 0.8} ${CY - 13.4} ${TURN - 0.8} ${CY - 9.6}C${TURN - 0.8} ${CY - 6.6} ${TURN - 8.4} ${CY - 6.6} ${TURN - 8.4} ${CY - 9.6}Z`} color="sky" opacity={0.65} width={1.1} />
        <Piece path={d`M${TURN + 0.8} ${CY - 9.6}C${TURN + 0.8} ${CY - 13.4} ${TURN + 8.4} ${CY - 13.4} ${TURN + 8.4} ${CY - 9.6}C${TURN + 8.4} ${CY - 6.6} ${TURN + 0.8} ${CY - 6.6} ${TURN + 0.8} ${CY - 9.6}Z`} color="sky" opacity={0.65} width={1.1} />
        <Shine d={d`M${TURN - 6.4} ${CY - 11}q1.4 -0.8 2.8 -0.4M${TURN + 2.8} ${CY - 11}q1.4 -0.8 2.8 -0.4`} opacity={0.8} />
      </>
    ),
  },

  ringmaster: {
    outfit: (o) => ({ ...o, top: "white", sleeves: "long", sleeveColor: "red", pattern: "plain", collar: "shirt", bottom: "trousers", bottomColor: "white", footwear: "wellies", shoeColor: "ink" }),
    behind: tails("red"),
    body: (f) => <TailcoatFront f={f} color="red" buttons="lemon" />,
    collar: () => <BowTie color="ink" />,
    hat: ({ r }) => (
      <>
        <Piece path={d`M${-r + 2.2} ${CY - 11}L${-r + 1} ${CY - 32}Q${0.5} ${CY - 34} ${r} ${CY - 32}L${r - 1.2} ${CY - 11}Z`} color="ink" opacity={0.88} />
        <path d={d`M${-r + 1.9} ${CY - 16}L${r - 1.5} ${CY - 16}L${r - 1.3} ${CY - 12}L${-r + 2.1} ${CY - 12}Z`} fill={PIGMENT.red} fillOpacity={0.95} />
        <Piece path={d`M${-r - 3.2} ${CY - 10}Q${0.5} ${CY - 13.2} ${r + 3.6} ${CY - 10}Q${r + 4} ${CY - 8} ${r + 1.4} ${CY - 8.4}Q${0.5} ${CY - 10.6} ${-r - 1} ${CY - 8.4}Q${-r - 3.6} ${CY - 8} ${-r - 3.2} ${CY - 10}Z`} color="ink" opacity={0.88} width={1.1} />
        <Shine d={d`M${-r + 3.4} ${CY - 29}v10`} opacity={0.4} />
      </>
    ),
  },
};

function cardiganColor(look: Look): Pigment {
  const choice = pick(look.seed, 21, ["sap", "ochre", "rose", "violet", "teal", "sienna", "sky"] as const);
  return choice === look.topColor ? "stone" : choice;
}

/** A hat sits where puffs, a bun or a swept wave would be, so under one the hair is worn short. */
function hairUnderHat(style: HairStyle): HairStyle {
  return style === "puffs" || style === "bun" || style === "swept" || style === "curls" ? "crop" : style;
}

/* ---------- Who wears what ---------- */

const WORLD_COSTUME: Record<WorldId, Costume> = {
  bakery: "baker",
  construction: "builder",
  farm: "farmer",
  "space-station": "astronaut",
  school: "teacher",
  hospital: "nurse",
  harbour: "skipper",
  "music-hall": "none",
  kitchen: "cook",
  garage: "mechanic",
  rainforest: "explorer",
  football: "footballer",
  market: "market",
  laboratory: "scientist",
  circus: "none",
};

/** Roles that dress differently from the rest of their world; anything else wears the world's working clothes. */
const ROLE_COSTUME: readonly (readonly [RegExp, Costume])[] = [
  [/conductor/, "conductor"],
  [/ringmaster/, "ringmaster"],
  [/doctor/, "doctor"],
  [/pastry/, "baker"],
  [/class monitor|drummer|stage manager|clown|juggler/, "none"],
];

export function costumeFor(worldId: WorldId, role: string): Costume {
  const lower = role.toLowerCase();
  const special = ROLE_COSTUME.find(([pattern]) => pattern.test(lower));
  return special ? special[1] : WORLD_COSTUME[worldId];
}

/* ---------- Motion ---------- */

/*
 * The figure breathes (the upper body swells and settles, from the hips) and
 * a waving hand waves. React hoists this one stylesheet into the head however
 * many people are on the page.
 */
const MOTION_CSS = `
.wb-person-breathe { animation: wb-person-breathe 4.4s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
.wb-person-wave { animation: wb-person-wave 1.5s ease-in-out infinite; transform-box: fill-box; transform-origin: 0% 100%; }
@keyframes wb-person-breathe { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.012, 1.022); } }
@keyframes wb-person-wave { 0%, 100% { transform: rotate(-7deg); } 50% { transform: rotate(9deg); } }
@media (prefers-reduced-motion: reduce) {
  :root:not([data-motion="full"]) .wb-person-breathe, :root:not([data-motion="full"]) .wb-person-wave { animation: none; }
}
:root[data-motion="reduce"] .wb-person-breathe, :root[data-motion="reduce"] .wb-person-wave { animation: none; }
`;

/* ---------- The person ---------- */

type PersonFigureProps = {
  person: Person;
  x: number;
  y: number;
  /** The height of the tallest people; shorter people stand a little lower than this. */
  height: number;
  facing?: "left" | "right";
  costume?: Costume;
  pose?: Pose;
  still?: boolean;
};

export function PersonFigure({ person, x, y, height, facing = "right", costume = "none", pose = "stand", still = false }: PersonFigureProps) {
  const look = lookOf(person.look);
  const art = COSTUME_ART[costume];
  const f = frameOf(look, art.outfit(everydayOutfit(look), look), pose, facing === "left");
  const hair = hairFor(art.hat ? hairUnderHat(look.hair) : look.hair, f);
  const scale = (height / 100) * look.stature;
  const delay = `${-(look.seed % 17) * 0.29}s`;
  return (
    <g transform={`translate(${x} ${y}) scale(${f.flipped ? -scale : scale} ${scale})`} role="img" aria-label={person.name}>
      <style href="wb-person-motion" precedence="default">
        {MOTION_CSS}
      </style>
      <ellipse cx={1} cy={0.4} rx={15 + look.build * 3} ry={2.2} fill={PIGMENT.ink} fillOpacity={0.12} />
      <LowerHalf f={f} behind={art.behind?.(f)} />
      <g className={still ? undefined : "wb-person-breathe"} style={{ animationDelay: delay }}>
        <Torso f={f} />
        {art.body?.(f)}
        <ArmDrawn f={f} arm={f.far} which="far" held={art.heldFar?.(f)} still={still} />
        <ArmDrawn f={f} arm={f.near} which="near" held={art.heldNear?.(f)} still={still} />
        <HoodBehind f={f} />
        {hair.back}
        <Head f={f} showEars={!hair.hidesEars} />
        <Collar f={f} />
        {art.collar?.(f)}
        <Face f={f} still={still} />
        {art.face?.(f)}
        {look.beard && <Beard f={f} />}
        {hair.front}
        <Smile />
        {look.glasses && <Glasses color={look.glasses} />}
        {art.hat?.(f)}
      </g>
    </g>
  );
}
