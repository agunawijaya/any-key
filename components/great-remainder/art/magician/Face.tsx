import { useId } from "react";
import { smoothClosed } from "../geometry";
import type { Face as FaceState } from "./rig";
import type { MagicianVariant } from "./variants";

/*
 * The head in its own frame, centred on the middle of the face. The eyes
 * and eyebrows carry the acting: where they look, how far the lids are
 * down, whether the brows lift or knit.
 */

const LINE = 4;

export function Face({ v, face, ink }: { v: MagicianVariant; face: FaceState; ink: string }) {
  const jaw = v.facialHair === "handlebar" ? 44 : v.hairStyle === "quiff" ? 38 : 36;
  const outline = smoothClosed(
    [
      { x: 0, y: -54 },
      { x: 34, y: -44 },
      { x: 40, y: -10 },
      { x: jaw, y: 16 },
      { x: 22, y: 42 },
      { x: 0, y: 50 },
      { x: -22, y: 42 },
      { x: -jaw, y: 16 },
      { x: -40, y: -10 },
      { x: -34, y: -44 },
    ],
    0.9,
  );
  return (
    <g>
      <HairBack v={v} ink={ink} />
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * 40} cy={2} rx={8} ry={13} fill={v.skin} stroke={ink} strokeWidth={LINE * 0.8} />
          <path d={`M${s * 40} -4q${s * 3} 6 0 12`} stroke={v.skinShade} strokeWidth={2.4} fill="none" />
        </g>
      ))}
      <path d={outline} fill={v.skin} stroke={ink} strokeWidth={LINE} />
      {/* The shadow side of the face, as a single flat shape. */}
      <path d="M22 -42C40 -30 42 4 34 22C28 36 18 44 6 48C20 34 30 10 22 -42Z" fill={v.skinShade} opacity={0.5} />
      <circle cx={-23} cy={18} r={8.5} fill={v.blush} opacity={0.32} />
      <circle cx={23} cy={18} r={8.5} fill={v.blush} opacity={0.32} />
      <Eyes v={v} face={face} ink={ink} />
      <path d="M-1 -2C-3 8 -7 14 -4 18C-1 20 3 20 6 17" stroke={ink} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      {v.creases && <Creases ink={ink} />}
      <Mouth v={v} face={face} ink={ink} />
      {v.facialHair === "handlebar" && <Handlebar v={v} ink={ink} />}
      <HairFront v={v} ink={ink} />
      {v.hat && <TopHat v={v} ink={ink} />}
    </g>
  );
}

function Eyes({ v, face, ink }: { v: MagicianVariant; face: FaceState; ink: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const lift = face.brows * 6;
  const open = Math.max(0, Math.min(1, face.lids));
  return (
    <g>
      {[-1, 1].map((s) => {
        const cx = s * 15;
        const cy = -4;
        const browInner = cy - 13 - lift + (face.brows < 0 ? -face.brows * 4 : 0);
        const browOuter = cy - 15 - lift * 0.6;
        const brow = `M${cx - s * 9} ${browInner}Q${cx} ${cy - 21 - lift} ${cx + s * 11} ${browOuter}`;
        const browWidth = v.facialHair === "handlebar" ? 5.6 : 4.4;
        const browColour = v.hair;
        if (open < 0.08) {
          // Shut: a single curved lid line with lashes for the variants that have them.
          return (
            <g key={s}>
              <path d={brow} stroke={v.facialHair === "handlebar" ? ink : browColour} strokeWidth={browWidth + 1.6} fill="none" strokeLinecap="round" />
              {v.facialHair === "handlebar" && <path d={brow} stroke={v.hair} strokeWidth={browWidth} fill="none" strokeLinecap="round" />}
              <path d={`M${cx - 9} ${cy}Q${cx} ${cy + 5} ${cx + 9} ${cy}`} stroke={ink} strokeWidth={2.8} fill="none" strokeLinecap="round" />
              {v.lashes && <path d={`M${cx + s * 9} ${cy}l${s * 4} -2`} stroke={ink} strokeWidth={2.4} strokeLinecap="round" />}
            </g>
          );
        }
        const h = 7.5 * open + 1.5;
        const white = `M${cx - 10} ${cy}Q${cx} ${cy - h * 1.15} ${cx + 10} ${cy}Q${cx} ${cy + h * 0.8} ${cx - 10} ${cy}Z`;
        const ix = cx + face.look.x * 3.6;
        const iy = cy + face.look.y * 1.8 + (1 - open) * 1.5;
        return (
          <g key={s}>
            <path d={brow} stroke={v.facialHair === "handlebar" ? ink : browColour} strokeWidth={browWidth + 1.6} fill="none" strokeLinecap="round" />
            {v.facialHair === "handlebar" && <path d={brow} stroke={v.hair} strokeWidth={browWidth} fill="none" strokeLinecap="round" />}
            <path d={white} fill="#fffaf0" />
            <clipPath id={`eye${uid}${s}`}>
              <path d={white} />
            </clipPath>
            <g clipPath={`url(#eye${uid}${s})`}>
              <circle cx={ix} cy={iy} r={5.4} fill={v.eyes} />
              <circle cx={ix} cy={iy} r={2.6} fill={ink} />
              <circle cx={ix + 1.6} cy={iy - 1.8} r={1.4} fill="#ffffff" />
              {/* The upper lid's shadow, which drops as the lid does. */}
              <path d={`M${cx - 11} ${cy - h * 1.2}H${cx + 11}V${cy - h * 0.55 - (1 - open) * 3}H${cx - 11}Z`} fill={v.skinShade} opacity={0.45} />
            </g>
            <path d={`M${cx - 11} ${cy + 0.5}Q${cx} ${cy - h * 1.2} ${cx + 11} ${cy + 0.5}`} stroke={ink} strokeWidth={3.2} fill="none" strokeLinecap="round" />
            {v.lashes && <path d={`M${cx + s * 10} ${cy - 1}l${s * 5} -4M${cx + s * 7} ${cy - h * 0.7}l${s * 3} -4`} stroke={ink} strokeWidth={2.2} strokeLinecap="round" />}
          </g>
        );
      })}
    </g>
  );
}

function Mouth({ v, face, ink }: { v: MagicianVariant; face: FaceState; ink: string }) {
  const y = 29;
  const lips = v.lashes ? "#9c2f36" : v.skinShade;
  switch (face.mouth) {
    case "grin":
      return (
        <g>
          <path d={`M-14 ${y - 2}Q0 ${y + 14} 14 ${y - 2}Q0 ${y + 3} -14 ${y - 2}Z`} fill="#4a1418" stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
          <path d={`M-11 ${y}Q0 ${y + 4} 11 ${y}L10 ${y + 2.5}Q0 ${y + 6} -10 ${y + 2.5}Z`} fill="#fffaf0" />
          {v.lashes && <path d={`M-14 ${y - 2}Q-7 ${y - 6} 0 ${y - 3}Q7 ${y - 6} 14 ${y - 2}`} stroke={lips} strokeWidth={2.6} fill="none" />}
        </g>
      );
    case "o":
      return <ellipse cx={0} cy={y + 2} rx={6} ry={8} fill="#4a1418" stroke={ink} strokeWidth={2.6} />;
    case "smirk":
      return <path d={`M-10 ${y + 1}Q2 ${y + 6} 13 ${y - 5}`} stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />;
    case "hum":
      return <path d={`M-7 ${y + 2}Q0 ${y} 7 ${y + 2}`} stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />;
    default:
      return (
        <g>
          <path d={`M-12 ${y - 1}Q0 ${y + 9} 12 ${y - 1}`} stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
          {v.lashes && <path d={`M-9 ${y + 1}Q0 ${y + 8} 9 ${y + 1}`} stroke={lips} strokeWidth={2.4} fill="none" />}
        </g>
      );
  }
}

function Creases({ ink }: { ink: string }) {
  return (
    <path
      d="M-30 -6l-5 -3M-30 -1l-6 1M30 -6l5 -3M30 -1l6 1M-12 -38q12 -4 24 0M-9 -32q9 -3 18 0M-18 12q-4 10 -1 18M18 12q4 10 1 18"
      stroke={ink}
      strokeWidth={1.6}
      fill="none"
      strokeLinecap="round"
      opacity={0.5}
    />
  );
}

function Handlebar({ v, ink }: { v: MagicianVariant; ink: string }) {
  const tache = "M0 20C-8 16 -22 16 -30 22C-36 26 -42 20 -40 12C-44 22 -36 32 -26 28C-16 26 -6 28 0 26C6 28 16 26 26 28C36 32 44 22 40 12C42 20 36 26 30 22C22 16 8 16 0 20Z";
  const beard = "M-10 38C-8 50 -4 62 0 70C4 62 8 50 10 38C4 42 -4 42 -10 38Z";
  return (
    <g>
      <path d={beard} fill={v.hair} stroke={ink} strokeWidth={3} />
      <path d="M-2 44Q0 56 0 64" stroke={v.skinShade} strokeWidth={1.6} fill="none" opacity={0.6} />
      <path d={tache} fill={v.hair} stroke={ink} strokeWidth={3} />
      <path d="M-4 22C-12 20 -22 20 -28 24M4 22C12 20 22 20 28 24" stroke={v.skinShade} strokeWidth={1.6} fill="none" opacity={0.7} />
    </g>
  );
}

/* ---------- Hair ---------- */

function HairBack({ v, ink }: { v: MagicianVariant; ink: string }) {
  if (v.hairStyle === "bob") {
    return <path d="M-48 -20C-52 -66 52 -66 48 -20C50 4 52 24 44 36C30 40 -30 40 -44 36C-52 24 -50 4 -48 -20Z" fill={v.hair} stroke={ink} strokeWidth={LINE} />;
  }
  if (v.hairStyle === "silver") {
    return (
      <g>
        <path d="M-44 -20C-56 -6 -54 18 -44 26C-42 14 -40 -4 -36 -18ZM44 -20C56 -6 54 18 44 26C42 14 40 -4 36 -18Z" fill={v.hair} stroke={ink} strokeWidth={3.2} />
      </g>
    );
  }
  return null;
}

function HairFront({ v, ink }: { v: MagicianVariant; ink: string }) {
  if (v.hairStyle === "bob") {
    return (
      <g>
        <path d="M-44 -18C-46 -50 -20 -62 6 -60C30 -58 46 -44 46 -16C40 -30 30 -40 14 -42C2 -30 -18 -26 -30 -28C-36 -22 -40 -20 -44 -18Z" fill={v.hair} stroke={ink} strokeWidth={LINE} />
        <path d="M-30 -44C-14 -54 10 -54 30 -46" stroke={v.hairLight} strokeWidth={4} fill="none" strokeLinecap="round" />
        {/* A kiss curl on the cheek. */}
        <path d="M-40 -16C-46 -2 -34 4 -32 -6" stroke={ink} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M-44 0C-46 16 -44 28 -38 36" stroke={v.hairLight} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.8} />
        <path d="M44 0C46 16 44 28 38 36" stroke={v.hairLight} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.8} />
      </g>
    );
  }
  if (v.hairStyle === "silver") {
    return <path d="M-40 -30C-44 -24 -44 -14 -38 -8M40 -30C44 -24 44 -14 38 -8" stroke={v.hair} strokeWidth={6} fill="none" strokeLinecap="round" />;
  }
  // A tall quiff with a wave, swept up and back.
  return (
    <g>
      <path
        d="M-40 -14C-46 -40 -40 -66 -18 -80C-4 -96 26 -98 40 -84C52 -72 48 -54 40 -46C44 -34 44 -22 40 -14C34 -28 26 -40 10 -44C-2 -40 -12 -40 -22 -44C-30 -36 -36 -24 -40 -14Z"
        fill={v.hair}
        stroke={ink}
        strokeWidth={LINE}
      />
      <path d="M-24 -70C-10 -86 16 -90 34 -80M-30 -54C-16 -68 8 -72 26 -64" stroke={v.hairLight} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M-40 -14L-40 8M40 -14L40 8" stroke={v.hair} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

function TopHat({ v, ink }: { v: MagicianVariant; ink: string }) {
  const hat = v.hat!;
  return (
    <g transform={`translate(0 -50) rotate(${hat.tilt})`}>
      <path d="M-34 0L-38 -98Q0 -106 38 -98L34 0Z" fill={hat.crown} stroke={ink} strokeWidth={LINE} />
      <path d="M18 -4L22 -98Q30 -98 38 -98L34 -2Z" fill="#000000" opacity={0.35} />
      <path d="M-26 -8L-29 -90" stroke="#ffffff" strokeOpacity={0.22} strokeWidth={6} strokeLinecap="round" />
      <path d="M-35 -2L-36 -22Q0 -28 36 -22L35 -2Q0 4 -35 -2Z" fill={hat.band} stroke={ink} strokeWidth={3} />
      <ellipse cx={0} cy={-99} rx={38} ry={6} fill={hat.crown} stroke={ink} strokeWidth={3} />
      <path d="M-58 2Q-60 -10 -46 -6Q0 8 46 -6Q60 -10 58 2Q40 16 0 14Q-40 16 -58 2Z" fill={hat.crown} stroke={ink} strokeWidth={LINE} />
    </g>
  );
}
