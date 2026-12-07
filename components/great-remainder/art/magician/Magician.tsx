import type { ReactNode } from "react";
import { polygon, smoothClosed, star, taper, type Point } from "../geometry";
import { Face } from "./Face";
import { Hand } from "./Hand";
import { armJoints, BODY, legJoints, type ArmJoints, type Pose } from "./rig";
import type { MagicianVariant } from "./variants";

/*
 * The magician, drawn from a pose. Back to front: the cape, the coat's
 * tails, the legs, the coat, the head, then both arms, so a raised hand is
 * never hidden by the body. Every part is a flat colour, one shade shape
 * and a strong ink line, as on a printed poster.
 */

export type MagicianProps = {
  variant: MagicianVariant;
  pose: Pose;
  x: number;
  y: number;
  scale: number;
  ink: string;
  /** Drawn in the right hand's frame (the viewer's left). */
  inRight?: ReactNode;
  /** Drawn in the left hand's frame, before mirroring, so it reads the same either side. */
  inLeft?: ReactNode;
  /** Held up in the left hand, kept upright: a card shown to the house. */
  raisedLeft?: ReactNode;
};

const LINE = 4.4;

export function Magician({ variant: v, pose, x, y, scale, ink, inRight, inLeft, raisedLeft }: MagicianProps) {
  const right = armJoints(pose.right, -1, v.shoulder);
  const left = armJoints(pose.left, 1, v.shoulder);
  const rightLeg = legJoints(pose.rightLeg, -1);
  const leftLeg = legJoints(pose.leftLeg, 1);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeLinejoin="round">
      {v.cape && <CapeBack v={v} lean={pose.lean} ink={ink} />}
      <g transform={`rotate(${pose.lean * 0.5})`}>
        <Tails v={v} ink={ink} />
      </g>
      <LegShape v={v} joints={rightLeg} side={-1} ink={ink} />
      <LegShape v={v} joints={leftLeg} side={1} ink={ink} />
      <g transform={`rotate(${pose.lean})`}>
        <Torso v={v} ink={ink} />
        <g transform={`translate(0 ${-BODY.torso - BODY.neck + 6}) rotate(${pose.head}) translate(0 ${-BODY.headRise}) scale(1.14)`}>
          <Face v={v} face={pose.face} ink={ink} />
        </g>
        <ArmShape v={v} joints={right} side={-1} ink={ink} shape={pose.right.hand} holding={inRight} />
        <ArmShape v={v} joints={left} side={1} ink={ink} shape={pose.left.hand} holding={inLeft} upright={raisedLeft} />
      </g>
    </g>
  );
}

/* ---------- Cape ---------- */

function CapeBack({ v, lean, ink }: { v: MagicianVariant; lean: number; ink: string }) {
  const cape = v.cape!;
  const top = -BODY.torso + 2;
  const sway = lean * 2;
  const lining = smoothClosed(
    [
      { x: -v.shoulder + 6, y: top },
      { x: -v.shoulder - 46, y: top + 150 },
      { x: -150 + sway, y: 300 },
      { x: -70 + sway, y: 318 },
      { x: 0 + sway, y: 312 },
      { x: 72 + sway, y: 318 },
      { x: 150 + sway, y: 300 },
      { x: v.shoulder + 46, y: top + 150 },
      { x: v.shoulder - 6, y: top },
      { x: 0, y: top - 14 },
    ],
    0.8,
  );
  // The outer cloth shows where the cape turns at each edge.
  const turn = (s: 1 | -1) =>
    smoothClosed(
      [
        { x: s * (v.shoulder - 4), y: top - 2 },
        { x: s * (v.shoulder + 50), y: top + 152 },
        { x: s * 152 + sway, y: 302 },
        { x: s * 122 + sway, y: 304 },
        { x: s * (v.shoulder + 26), y: top + 150 },
        { x: s * (v.shoulder - 14), y: top + 20 },
      ],
      0.7,
    );
  const stars = [
    [-104, 120],
    [-60, 230],
    [96, 150],
    [62, 260],
    [-120, 250],
    [118, 236],
    [-84, 30],
    [88, 40],
  ];
  return (
    <g>
      <path d={lining} fill={cape.lining} stroke={ink} strokeWidth={LINE} />
      <path d={`M${-v.shoulder} ${top + 40}C-40 140 -30 240 -10 312L${-60 + sway} 316C-80 230 -90 140 ${-v.shoulder} ${top + 40}Z`} fill={cape.liningShade} opacity={0.8} />
      {stars.map(([sx, sy]) => (
        <path key={`${sx}${sy}`} d={star(sx + sway * (sy / 320), sy, 7, 3)} fill="#f6d27a" opacity={0.9} />
      ))}
      <path d={turn(-1)} fill={cape.outer} stroke={ink} strokeWidth={LINE} />
      <path d={turn(1)} fill={cape.outer} stroke={ink} strokeWidth={LINE} />
      {/* A standing collar behind the head. */}
      <path
        d={`M${-v.shoulder + 14} ${top + 4}C-60 ${top - 60} -40 ${top - 90} -30 ${top - 96}L30 ${top - 96}C40 ${top - 90} 60 ${top - 60} ${v.shoulder - 14} ${top + 4}Z`}
        fill={cape.lining}
        stroke={ink}
        strokeWidth={LINE}
      />
      <path d={`M-28 ${top - 90}C-40 ${top - 50} -40 ${top - 20} -36 ${top}M28 ${top - 90}C40 ${top - 50} 40 ${top - 20} 36 ${top}`} stroke={cape.liningShade} strokeWidth={6} fill="none" />
    </g>
  );
}

/* ---------- Coat tails ---------- */

function Tails({ v, ink }: { v: MagicianVariant; ink: string }) {
  const tail = (s: 1 | -1) =>
    polygon([
      { x: s * 14, y: -48 },
      { x: s * 46, y: -54 },
      { x: s * 58, y: 40 },
      { x: s * 58, y: 150 },
      { x: s * 34, y: 118 },
      { x: s * 16, y: 132 },
      { x: s * 10, y: 20 },
    ]);
  const liningEdge = (s: 1 | -1) =>
    polygon([
      { x: s * 10, y: 20 },
      { x: s * 16, y: 132 },
      { x: s * 24, y: 124 },
      { x: s * 20, y: 20 },
    ]);
  return (
    <g>
      {([-1, 1] as const).map((s) => (
        <g key={s}>
          <path d={tail(s)} fill={v.coat} stroke={ink} strokeWidth={LINE} />
          <path d={liningEdge(s)} fill={v.lining} />
          <path d={`M${s * 52} -20L${s * 56} 140`} stroke={v.coatShade} strokeWidth={8} opacity={0.8} />
        </g>
      ))}
    </g>
  );
}

/* ---------- Legs ---------- */

function LegShape({ v, joints, side, ink }: { v: MagicianVariant; joints: ReturnType<typeof legJoints>; side: 1 | -1; ink: string }) {
  const { hip, knee, ankle } = joints;
  const thigh = taper({ x: hip.x - side * 2, y: hip.y - 10 }, knee, 30, 22);
  const shin = taper(knee, ankle, 22, 16);
  const toe: Point = { x: ankle.x + side * 30, y: ankle.y + 14 };
  const shoe = smoothClosed(
    [
      { x: ankle.x - side * 16, y: ankle.y - 4 },
      { x: ankle.x + side * 10, y: ankle.y - 6 },
      { x: toe.x, y: toe.y - 4 },
      { x: toe.x + side * 4, y: toe.y + 6 },
      { x: ankle.x - side * 18, y: ankle.y + 20 },
    ],
    0.8,
  );
  return (
    <g>
      <path d={thigh} fill={v.trousers} stroke={ink} strokeWidth={LINE} />
      <path d={shin} fill={v.trousers} stroke={ink} strokeWidth={LINE} />
      <path d={thigh} fill={v.trousers} />
      {v.trouserStripe && <path d={`M${hip.x + side * 18} ${hip.y}L${knee.x + side * 15} ${knee.y}L${ankle.x + side * 12} ${ankle.y - 4}`} stroke={v.trouserStripe} strokeWidth={4} fill="none" />}
      <path d={shoe} fill="#120c0c" stroke={ink} strokeWidth={LINE} />
      <path
        d={`M${ankle.x + side * 4} ${ankle.y + 2}Q${toe.x - side * 6} ${toe.y - 6} ${toe.x - side * 2} ${toe.y}`}
        stroke="#ffffff"
        strokeOpacity={0.55}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

/* ---------- Torso ---------- */

function Torso({ v, ink }: { v: MagicianVariant; ink: string }) {
  const t = -BODY.torso;
  const sh = v.shoulder;
  const panel = (s: 1 | -1) =>
    smoothClosed(
      [
        { x: s * 18, y: t - 6 },
        { x: s * (sh - 6), y: t + 4 },
        { x: s * (sh + 4), y: t + 34 },
        { x: s * (sh - 8), y: t + 110 },
        { x: s * 46, y: -54 },
        { x: s * 30, y: -46 },
        { x: s * 24, y: -110 },
        { x: s * 20, y: t + 50 },
      ],
      0.55,
    );
  const lapel = (s: 1 | -1) =>
    polygon([
      { x: s * 16, y: t - 4 },
      { x: s * 34, y: t + 34 },
      { x: s * 48, y: t + 36 },
      { x: s * 38, y: t + 56 },
      { x: s * 26, y: -112 },
      { x: s * 21, y: -118 },
      { x: s * 18, y: t + 52 },
    ]);
  const waistcoat = polygon([
    { x: -26, y: t + 34 },
    { x: 26, y: t + 34 },
    { x: 30, y: -58 },
    { x: 0, y: -36 },
    { x: -30, y: -58 },
  ]);
  const shirt = polygon([
    { x: -18, y: t - 6 },
    { x: 18, y: t - 6 },
    { x: 12, y: t + 46 },
    { x: 0, y: t + 56 },
    { x: -12, y: t + 46 },
  ]);
  return (
    <g>
      {/* Trousers' seat, under the coat's hem. */}
      <path
        d={polygon([
          { x: -44, y: -58 },
          { x: 44, y: -58 },
          { x: 48, y: 12 },
          { x: -48, y: 12 },
        ])}
        fill={v.trousers}
        stroke={ink}
        strokeWidth={LINE}
      />
      <path d={taper({ x: 0, y: t + 6 }, { x: 0, y: t - BODY.neck - 4 }, 15, 15)} fill={v.skin} stroke={ink} strokeWidth={LINE} />
      <path d={`M-13 ${t - 6}L13 ${t - 6}L12 ${t - 16}L-12 ${t - 16}Z`} fill={v.skinShade} />
      <path d={waistcoat} fill={v.waistcoat} stroke={ink} strokeWidth={LINE} />
      <path
        d={polygon([
          { x: 4, y: t + 40 },
          { x: 26, y: t + 34 },
          { x: 30, y: -58 },
          { x: 8, y: -42 },
        ])}
        fill={v.waistcoatShade}
        opacity={0.6}
      />
      {[t + 70, t + 98, t + 126, t + 154].map((by) => (
        <circle key={by} cx={0} cy={by} r={3.6} fill={v.braid ?? "#e6aa3c"} stroke={ink} strokeWidth={1.6} />
      ))}
      <path d={shirt} fill="#fbf5e6" stroke={ink} strokeWidth={LINE * 0.8} />
      <path d={`M0 ${t + 6}V${t + 50}`} stroke={ink} strokeWidth={1.4} opacity={0.4} />
      {([-1, 1] as const).map((s) => (
        <g key={s}>
          <path d={panel(s)} fill={v.coat} stroke={ink} strokeWidth={LINE} />
          <path
            d={`M${s * (sh - 4)} ${t + 40}C${s * (sh - 8)} ${t + 90} ${s * 50} ${t + 140} ${s * 44} -58L${s * 34} -50C${s * 40} ${t + 120} ${s * (sh - 20)} ${t + 70} ${s * (sh - 14)} ${t + 30}Z`}
            fill={s === 1 ? v.coatShade : v.coatLight}
            opacity={0.75}
          />
          <path d={lapel(s)} fill={v.facing} stroke={ink} strokeWidth={LINE * 0.8} />
          {v.braid &&
            [0, 1, 2].map((i) => <path key={i} d={`M${s * 26} ${t + 72 + i * 24}h${s * 16}a5 5 0 0 1 0 10h${-s * 12}`} stroke={v.braid!} strokeWidth={3.4} fill="none" strokeLinecap="round" />)}
        </g>
      ))}
      {/* Wing collar and bow tie. */}
      <path d={`M-14 ${t - 14}L-4 ${t - 2}L-16 ${t + 2}ZM14 ${t - 14}L4 ${t - 2}L16 ${t + 2}Z`} fill="#fbf5e6" stroke={ink} strokeWidth={2.4} />
      <path d={`M0 ${t - 2}L-20 ${t - 12}L-22 ${t + 8}ZM0 ${t - 2}L20 ${t - 12}L22 ${t + 8}Z`} fill={v.tie} stroke={ink} strokeWidth={2.8} />
      <rect x={-5} y={t - 7} width={10} height={10} rx={2} fill={v.tie} stroke={ink} strokeWidth={2.4} />
      {/* A flower in the buttonhole. */}
      <g transform={`translate(${-36} ${t + 30})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={0} cy={-5} rx={3.6} ry={5.6} transform={`rotate(${a})`} fill={v.flower} stroke={ink} strokeWidth={1.4} />
        ))}
        <circle r={2.6} fill="#e6aa3c" stroke={ink} strokeWidth={1.2} />
      </g>
    </g>
  );
}

/* ---------- Arms ---------- */

function ArmShape({
  v,
  joints,
  side,
  ink,
  shape,
  holding,
  upright,
}: {
  v: MagicianVariant;
  joints: ArmJoints;
  side: 1 | -1;
  ink: string;
  shape: Pose["right"]["hand"];
  holding?: ReactNode;
  upright?: ReactNode;
}) {
  const { shoulder, elbow, wrist, handAngle } = joints;
  const upper = taper(shoulder, elbow, 21, 17);
  const fore = taper(elbow, wrist, 17, 14);
  const dir = { x: wrist.x - elbow.x, y: wrist.y - elbow.y };
  const len = Math.hypot(dir.x, dir.y) || 1;
  const cuffStart = { x: wrist.x - (dir.x / len) * 10, y: wrist.y - (dir.y / len) * 10 };
  const cuffEnd = { x: wrist.x + (dir.x / len) * 2, y: wrist.y + (dir.y / len) * 2 };
  const handTransform = side === -1 ? `translate(${wrist.x} ${wrist.y}) rotate(${handAngle})` : `translate(${wrist.x} ${wrist.y}) rotate(${-handAngle}) scale(-1 1)`;
  return (
    <g>
      <path d={upper} fill={v.coat} stroke={ink} strokeWidth={LINE} />
      <path d={fore} fill={v.coat} stroke={ink} strokeWidth={LINE} />
      <path d={upper} fill={v.coat} />
      <circle cx={elbow.x} cy={elbow.y} r={15.5} fill={v.coat} />
      <path d={taper(shoulder, elbow, 8, 6)} fill={side === 1 ? v.coatShade : v.coatLight} opacity={0.5} transform={`translate(${side * 8} 2)`} />
      {upright && <g transform={`translate(${(wrist.x + (dir.x / len) * 34).toFixed(1)} ${(wrist.y + (dir.y / len) * 34).toFixed(1)})`}>{upright}</g>}
      <path d={taper(cuffStart, cuffEnd, 14, 14)} fill="#fbf5e6" stroke={ink} strokeWidth={LINE * 0.8} />
      <g transform={handTransform}>
        <g transform="translate(0 3)">
          <Hand shape={shape} skin={v.skin} shade={v.skinShade} ink={ink} holding={holding} />
        </g>
      </g>
    </g>
  );
}
