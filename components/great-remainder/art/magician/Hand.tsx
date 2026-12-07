import type { ReactNode } from "react";
import { polar, rad, smoothClosed, type Point } from "../geometry";
import type { HandShape } from "./rig";

/*
 * A hand in its own frame: the wrist at the origin, the fingers pointing
 * down +y, the thumb on the -x side (the right hand seen from the front;
 * the left is mirrored by the caller). Each finger is three bones; a
 * shape is how far each one spreads and curls. Fingers are drawn as a thick
 * ink stroke under a thinner skin stroke, so every finger carries its own
 * outline where it crosses another.
 */

type FingerSet = {
  /** Spread of index, middle, ring and little finger, in degrees from straight. */
  spread: [number, number, number, number];
  /** Curl at each knuckle, per finger. */
  curl: [number, number, number][];
  thumb: { angle: number; curl: [number, number] };
};

const LENGTHS = [27, 30, 28, 22];
const BONE_SHARE = [0.46, 0.3, 0.24];
const BASES: Point[] = [
  { x: -10.5, y: 30 },
  { x: -3.6, y: 32 },
  { x: 3.4, y: 31 },
  { x: 9.6, y: 28 },
];
const WIDTHS = [8.2, 8.6, 8.0, 7.0];

const SHAPES: Record<HandShape, FingerSet> = {
  open: {
    spread: [-16, -5, 6, 18],
    curl: [
      [4, 4, 2],
      [3, 3, 2],
      [4, 4, 2],
      [6, 6, 4],
    ],
    thumb: { angle: 62, curl: [-8, -10] },
  },
  offer: {
    spread: [-10, -3, 4, 12],
    curl: [
      [-8, 10, 8],
      [-6, 12, 8],
      [-4, 14, 10],
      [0, 18, 12],
    ],
    thumb: { angle: 70, curl: [-14, -6] },
  },
  relaxed: {
    spread: [-6, -2, 2, 7],
    curl: [
      [18, 20, 12],
      [20, 24, 14],
      [24, 26, 16],
      [28, 30, 18],
    ],
    thumb: { angle: 30, curl: [10, 8] },
  },
  point: {
    spread: [-2, 4, 6, 9],
    curl: [
      [0, 2, 0],
      [75, 95, 60],
      [80, 95, 60],
      [85, 95, 55],
    ],
    thumb: { angle: 18, curl: [40, 30] },
  },
  hold: {
    spread: [-4, 0, 3, 7],
    curl: [
      [-22, 28, 22],
      [30, 40, 30],
      [40, 45, 30],
      [48, 45, 30],
    ],
    thumb: { angle: 4, curl: [-10, -18] },
  },
  fan: {
    spread: [-10, -2, 6, 14],
    curl: [
      [10, 30, 20],
      [16, 34, 22],
      [22, 36, 24],
      [30, 40, 26],
    ],
    thumb: { angle: 34, curl: [-12, -16] },
  },
  temple: {
    spread: [-3, -1, 1, 3],
    curl: [
      [6, 8, 6],
      [6, 8, 6],
      [10, 12, 8],
      [14, 16, 10],
    ],
    thumb: { angle: 20, curl: [30, 30] },
  },
  snap: {
    spread: [-4, 2, 6, 10],
    curl: [
      [70, 80, 50],
      [30, 30, 20],
      [80, 90, 50],
      [85, 90, 50],
    ],
    thumb: { angle: 20, curl: [-10, -30] },
  },
};

/** The points along one finger, from its base knuckle to its tip. */
function fingerPoints(base: Point, length: number, spread: number, curl: [number, number, number]): Point[] {
  const points = [base];
  // Curling turns the finger towards the thumb side, the way it reads in profile.
  let heading = rad(90 - spread);
  let at = base;
  for (let i = 0; i < 3; i++) {
    heading += rad(curl[i]);
    at = polar(length * BONE_SHARE[i], heading, at.x, at.y);
    points.push(at);
  }
  return points;
}

const line = (points: Point[]) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`;

function Finger({ points, width, skin, shade, ink }: { points: Point[]; width: number; skin: string; shade: string; ink: string }) {
  const d = line(points);
  const creases = points.slice(1, 3).map((p, i) => {
    const prev = points[i];
    const a = Math.atan2(p.y - prev.y, p.x - prev.x) + Math.PI / 2;
    const half = width * 0.28;
    return `M${(p.x + Math.cos(a) * half).toFixed(1)} ${(p.y + Math.sin(a) * half).toFixed(1)}l${(-Math.cos(a) * half * 0.9).toFixed(1)} ${(-Math.sin(a) * half * 0.9).toFixed(1)}`;
  });
  return (
    <g>
      <path d={d} stroke={ink} strokeWidth={width + 4.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={d} stroke={skin} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={d} stroke={shade} strokeWidth={width * 0.32} strokeLinecap="round" strokeLinejoin="round" fill="none" transform={`translate(${width * 0.26} 0)`} opacity={0.55} />
      <path d={creases.join("")} stroke={ink} strokeWidth={1.1} strokeLinecap="round" opacity={0.55} />
    </g>
  );
}

export type HandProps = {
  shape: HandShape;
  skin: string;
  shade: string;
  ink: string;
  /** Something held: drawn between the fingers and the thumb. */
  holding?: ReactNode;
};

export function Hand({ shape, skin, shade, ink, holding }: HandProps) {
  const set = SHAPES[shape];
  const fingers = BASES.map((base, i) => fingerPoints(base, LENGTHS[i], set.spread[i], set.curl[i]));
  const thumbBase = { x: -12, y: 10 };
  const thumbMid = polar(15, rad(90 + set.thumb.angle), thumbBase.x, thumbBase.y);
  const thumbTip = polar(13, rad(90 + set.thumb.angle + set.thumb.curl[0] + set.thumb.curl[1]), thumbMid.x, thumbMid.y);
  const palm = smoothClosed(
    [
      { x: -11, y: -2 },
      { x: 11, y: -2 },
      { x: 14.5, y: 16 },
      { x: 13, y: 29 },
      { x: 0, y: 34 },
      { x: -13, y: 31 },
      { x: -16, y: 14 },
    ],
    0.9,
  );
  // Fingers that curl far are hidden behind the palm's heel; draw them first.
  const order = [3, 2, 1, 0];
  return (
    <g>
      <path d={palm} fill={skin} stroke={ink} strokeWidth={4.2} strokeLinejoin="round" />
      {order.map((i) => (
        <Finger key={i} points={fingers[i]} width={WIDTHS[i]} skin={skin} shade={shade} ink={ink} />
      ))}
      <path d={palm} fill={skin} transform="translate(0 -1) scale(0.9)" />
      <path d="M-6 6Q2 14 10 6" stroke={shade} strokeWidth={2.2} fill="none" opacity={0.6} strokeLinecap="round" />
      {holding}
      <Finger points={[thumbBase, thumbMid, thumbTip]} width={9.4} skin={skin} shade={shade} ink={ink} />
    </g>
  );
}
