import type { ReactNode } from "react";
import { Dot, Ground, Ink, Shine, Wash, PIGMENT, type Pigment } from "../ink";
import type { PropArtMap } from "./types";

/*
 * The second half of the story props: money and shops, travel and time,
 * measuring and mixing, counting and chance. Each stands in a 300 × 200 box
 * on y = 190, centred on x = 150, in the same hand as the objects: wash
 * first, ink over it, highlights last. A story's label is hand-lettered where
 * a person would write it (on the tag, the destination board, the scale bar)
 * and left out entirely when the story gives none.
 */

const HAND = { fontFamily: "var(--wb-hand), cursive" };

/**
 * A hand-lettered note, shrunk to fit the room it has. The width guess (about
 * half an em a letter) is rough, but the hand font is narrow enough that it
 * errs on the safe side.
 */
function Note({ text, x, y, size = 18, room = 120, anchor = "middle", color = "ink", angle = 0 }: {
  text: string; x: number; y: number; size?: number; room?: number; anchor?: "start" | "middle" | "end"; color?: Pigment; angle?: number;
}) {
  const fitted = Math.min(size, room / (Math.max(text.length, 1) * 0.52));
  return (
    <text x={x} y={y} fontSize={fitted} textAnchor={anchor} fill={PIGMENT[color]} style={{ ...HAND, transformOrigin: "0 0" }} transform={angle ? `rotate(${angle} ${x} ${y})` : undefined}>
      {text}
    </text>
  );
}

/*
 * Turns a group about its own point. A story picture may give its <g>s a
 * transform-origin, which would also move a rotate() written in the transform
 * attribute, so the origin is reset here.
 */
function Tilt({ deg, cx, cy, children }: { deg: number; cx: number; cy: number; children: ReactNode }) {
  return (
    <g transform={`rotate(${deg} ${cx} ${cy})`} style={{ transformOrigin: "0 0" }}>
      {children}
    </g>
  );
}

/** A round band with an ink edge on both sides: a bicycle tube, a rope, a pole. */
function Tube({ d, color, width }: { d: string; color: Pigment; width: number }) {
  return (
    <>
      <path d={d} fill="none" stroke={PIGMENT.ink} strokeWidth={width + 2.8} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={PIGMENT[color]} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A hand-ruled rectangle: each side bows a hair, as a drawn line does. */
function handBox(x: number, y: number, w: number, h: number, bow = 1) {
  return `M${x} ${y}Q${r1(x + w / 2)} ${r1(y - bow)} ${x + w} ${r1(y + bow * 0.4)}Q${r1(x + w + bow)} ${r1(y + h / 2)} ${x + w} ${y + h}Q${r1(x + w / 2)} ${r1(y + h + bow * 0.6)} ${x} ${r1(y + h - bow * 0.3)}Q${r1(x - bow * 0.8)} ${r1(y + h / 2)} ${x} ${y}Z`;
}

/** A whole ellipse as a path, so a Wash can take it. */
const oval = (cx: number, cy: number, rx: number, ry: number) =>
  `M${r1(cx - rx)} ${cy}A${rx} ${ry} 0 1 0 ${r1(cx + rx)} ${cy}A${rx} ${ry} 0 1 0 ${r1(cx - rx)} ${cy}Z`;

/** The near half of an ellipse: the visible edge of a rim or a coin. */
const nearArc = (cx: number, cy: number, rx: number, ry: number) => `M${r1(cx - rx)} ${cy}A${rx} ${ry} 0 0 0 ${r1(cx + rx)} ${cy}`;

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))] as const;
};

const isBelowZero = (label?: string) => /^\s*[-−–]/.test(label ?? "");

/* ---------- Shared pieces ---------- */

/**
 * A stack of coins seen a little from above: one column with a line for each
 * coin's edge, then the top face with its raised rim and a glint.
 */
function CoinStack({ cx, base, count, color }: { cx: number; base: number; count: number; color: Pigment }) {
  const rx = 26;
  const ry = 8;
  const thick = 7;
  const top = base - count * thick;
  const column = `M${cx - rx} ${top}V${base}A${rx} ${ry} 0 0 0 ${cx + rx} ${base}V${top}Z`;
  const edges = Array.from({ length: count - 1 }, (_, i) => nearArc(cx, base - (i + 1) * thick, rx, ry)).join("");
  return (
    <>
      <Wash color={color} d={column} />
      <Wash color={color} opacity={0.95} d={oval(cx, top, rx, ry)} />
      <Ink d={`M${cx - rx} ${top}V${base}A${rx} ${ry} 0 0 0 ${cx + rx} ${base}V${top}`} />
      <Ink d={edges} width={1} strokeOpacity={0.6} />
      <Ink d={oval(cx, top, rx, ry)} />
      <Ink d={oval(cx, top, rx * 0.7, ry * 0.68)} width={1} strokeOpacity={0.55} />
      <Shine d={`M${cx - rx + 6} ${top + thick * 1.5}V${base - 4}`} opacity={0.45} />
    </>
  );
}

/** A tin of paint: a short cylinder with its pigment dripping down the side and a paper label round its middle. */
function PaintTin({ cx, top, base, rx, color, open, children }: { cx: number; top: number; base: number; rx: number; color: Pigment; open?: boolean; children?: ReactNode }) {
  const ry = rx * 0.3;
  const body = `M${cx - rx} ${top}V${base}A${rx} ${ry} 0 0 0 ${cx + rx} ${base}V${top}Z`;
  const bandTop = top + (base - top) * 0.32;
  const bandBottom = top + (base - top) * 0.78;
  return (
    <>
      <Wash color="stone" d={body} />
      <Wash color="paper" opacity={0.95} pool={false} d={`M${cx - rx} ${r1(bandTop)}A${rx} ${ry} 0 0 0 ${cx + rx} ${r1(bandTop)}V${r1(bandBottom)}A${rx} ${ry} 0 0 1 ${cx - rx} ${r1(bandBottom)}Z`} />
      {/* The paint that ran over the lip when the lid came off. */}
      <Wash color={color} opacity={0.95} d={`M${cx - rx * 0.5} ${top + ry * 0.8}c0 8 1 14-1 20-1 4 4 4 4 0 0-6-1-12 1-17 1 9 0 14 3 16 2 2 4 0 3-4-1-5 0-9 0-13z`} />
      <Ink d={`M${cx - rx} ${top}V${base}A${rx} ${ry} 0 0 0 ${cx + rx} ${base}V${top}`} />
      <Ink d={`${nearArc(cx, r1(bandTop), rx, ry)}${nearArc(cx, r1(bandBottom), rx, ry)}`} width={1.1} />
      {/* A colour swatch on the label, so each tin says what it holds. */}
      <Wash color={color} shift={0.6} d={oval(cx - rx * 0.55, r1((bandTop + bandBottom) / 2 + ry * 0.6), 6, 6)} />
      {open ? (
        <>
          <Wash color="stone" opacity={0.9} d={oval(cx, top, rx, ry)} />
          <Wash color={color} opacity={1} pool={false} shift={0} d={oval(cx, top + 1, rx - 4, ry - 2)} />
          <Ink d={oval(cx, top, rx, ry)} />
          <Ink d={oval(cx, top + 1, rx - 4, ry - 2)} width={1} strokeOpacity={0.6} />
          <Shine d={`M${cx - rx * 0.4} ${top - 1}q${rx * 0.3}-3 ${rx * 0.6}-1`} opacity={0.5} />
        </>
      ) : (
        <>
          <Wash color="grey" d={oval(cx, top, rx, ry)} />
          <Ink d={oval(cx, top, rx, ry)} />
          <Ink d={oval(cx, top, rx * 0.78, ry * 0.7)} width={1} strokeOpacity={0.6} />
        </>
      )}
      <Shine d={`M${cx + rx - 7} ${top + ry + 4}V${base - 2}`} opacity={0.4} />
      {children}
    </>
  );
}

/** One paper cup, the tapering kind that nests; drawn from its rim down. */
function Cup({ cx, top, height, rim, foot, color }: { cx: number; top: number; height: number; rim: number; foot: number; color: Pigment }) {
  const rimRy = rim * 0.18;
  const body = `M${cx - rim} ${top}L${cx - foot} ${top + height}A${foot} ${foot * 0.18} 0 0 0 ${cx + foot} ${top + height}L${cx + rim} ${top}Z`;
  return (
    <>
      <Wash color={color} d={body} />
      <Wash color="white" opacity={0.85} pool={false} d={`M${cx - rim} ${top}A${rim} ${rimRy} 0 0 0 ${cx + rim} ${top}l-1 5A${rim - 1} ${rimRy} 0 0 1 ${cx - rim + 1} ${top + 5}z`} />
      <Ink d={`M${cx - rim} ${top}L${cx - foot} ${top + height}A${foot} ${foot * 0.18} 0 0 0 ${cx + foot} ${top + height}L${cx + rim} ${top}`} />
      <Ink d={`${nearArc(cx, top, rim, rimRy)}M${cx - rim + 1} ${top + 5}A${rim - 1} ${rimRy} 0 0 0 ${cx + rim - 1} ${top + 5}`} width={1.1} />
      <Shine d={`M${cx - rim + 7} ${top + 9}L${cx - foot + 5} ${top + height - 4}`} opacity={0.45} />
    </>
  );
}

/** A little hanging tag on a string, for props that carry their label on one. */
function HangingTag({ x, y, label, angle = 8 }: { x: number; y: number; label: string; angle?: number }) {
  return (
    <Tilt deg={angle} cx={x} cy={y}>
      <Ink d={`M${x} ${y}c-2 6-2 10 0 14`} width={1.1} />
      <path d={`M${x - 28} ${y + 28}L${x - 14} ${y + 14}H${x + 44}V${y + 42}H${x - 14}Z`} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.4} strokeLinejoin="round" />
      <circle cx={x - 15} cy={y + 28} r={2.2} fill="none" stroke={PIGMENT.ink} strokeWidth={1} />
      <Note text={label} x={x + 15} y={y + 35} size={19} room={52} />
    </Tilt>
  );
}

/** Grass tufts where a post or a wall meets the ground. */
const grass = (x: number, y: number) => `M${x} ${y}c0-4-1-7-3-9M${x + 3} ${y}c0-5 1-8 3-11M${x + 6} ${y}c1-3 2-5 5-6`;

/* ---------- The props ---------- */

export const PROPS_B: PropArtMap = {
  /* ----- Money and shops ----- */

  "price-tag": ({ label }) => (
    <>
      <Ground x={140} y={189} rx={70} />
      {/* A brass display stand: a heavy foot, a pole, an arm curling over into a hook. */}
      <Wash color="brown" d="M66 186c0-6 15-9 34-9s34 3 34 9c0 4-15 5-34 5s-34-1-34-5z" />
      <Ink d="M66 186c0-6 15-9 34-9s34 3 34 9c0 4-15 5-34 5s-34-1-34-5z" />
      <Tube d="M100 179V30c0-10 6-14 16-14h62c9 0 13 5 13 12v5" color="ochre" width={4.5} />
      {/* The string loops from the hook through the tag's hole. */}
      <Ink d="M191 34c-6 8-8 18-3 27M191 34c6 8 7 18 2 27" width={1.2} />
      <Tilt deg={-4} cx={190} cy={40}>
        <Wash color="lemon" d="M160 72l29-24c1-1 2-1 3 0l29 24v98c0 4-3 6-7 6h-47c-4 0-7-2-7-6z" />
        <Ink d="M160 72l29-24c1-1 2-1 3 0l29 24v98c0 4-3 6-7 6h-47c-4 0-7-2-7-6z" />
        <Ink d="M167 76l23-19 23 19v88c0 3-2 4-5 4h-36c-3 0-5-1-5-4z" width={1} strokeOpacity={0.45} strokeDasharray="3 4" />
        <circle cx={190} cy={63} r={4.6} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.3} />
        <circle cx={190} cy={63} r={7.4} fill="none" stroke={PIGMENT.ochre} strokeWidth={2.2} />
        {label && <Note text={label} x={190} y={128} size={22} room={52} />}
      </Tilt>
      <Shine d="M97 60v80" opacity={0.4} />
    </>
  ),

  "sale-sign": ({ label }) => (
    <>
      <Ground x={150} y={189} rx={86} />
      {/* The back leg of the A-frame, seen past the front board. */}
      <Wash color="brown" opacity={0.7} d="M194 34l42 154h-7l-40-150z" />
      <Ink d="M194 34l42 154M189 38l40 150" width={1.4} />
      {/* The front board: a wooden frame round a red head and a paper panel. */}
      <Wash color="ochre" d="M92 30h104l20 158h-10l-3-20H86l-3 20H73z" />
      <Ink d="M92 30h104l20 158h-10l-3-20H86l-3 20H73z" />
      <Wash color="red" d="M101 40h86l5 46H96z" />
      <Ink d="M101 40h86l5 46H96z" width={1.3} />
      <text x={144} y={75} fontSize={30} textAnchor="middle" fill={PIGMENT.white} style={{ ...HAND, fontWeight: 700 }} transform="rotate(-3 144 70)">
        SALE
      </text>
      <Wash color="paper" opacity={0.95} d="M95 95h99l6 64H89z" />
      <Ink d="M95 95h99l6 64H89z" width={1.3} />
      {label ? <Note text={label} x={145} y={136} size={24} room={96} angle={-3} /> : <Ink d="M112 120c10-4 22 4 32 0s22-4 34 0M116 138c8-3 18 3 27 0s18-3 26 0" width={1.1} strokeOpacity={0.35} />}
      {/* Hinge rings and a little star of chalk, so it reads as a shop's own sign. */}
      <circle cx={112} cy={30} r={3} fill="none" stroke={PIGMENT.ink} strokeWidth={1.3} />
      <circle cx={176} cy={30} r={3} fill="none" stroke={PIGMENT.ink} strokeWidth={1.3} />
      <Ink d="M80 40l-8-8M76 52h-10M84 28l-4-10M212 40l8-8M216 52h10M206 28l4-10" width={1.3} strokeOpacity={0.7} />
      <path d={grass(70, 189)} fill="none" stroke={PIGMENT.sap} strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),

  till: ({ label }) => (
    <>
      <Ground x={150} y={189} rx={92} />
      {/* The receipt curling out of the printer slot. */}
      <Wash color="white" opacity={0.95} d="M88 98c-2-14-6-26-2-38 3-8 12-8 14-2 1 4-2 6-5 5 0 10 3 22 5 35z" />
      <Ink d="M88 98c-2-14-6-26-2-38 3-8 12-8 14-2 1 4-2 6-5 5 0 10 3 22 5 35" width={1.3} />
      <Ink d="M90 72h5M90 80h6M91 88h5" width={0.9} strokeOpacity={0.5} />
      {/* The customer's display, raised on its stalk. */}
      <Wash color="grey" d="M190 98V70h10v28z" />
      <Ink d="M190 98V70M200 98V70" width={1.4} />
      <Wash color="teal" d="M156 36h76c3 0 5 2 5 5v26c0 3-2 5-5 5h-76c-3 0-5-2-5-5V41c0-3 2-5 5-5z" />
      <Ink d="M156 36h76c3 0 5 2 5 5v26c0 3-2 5-5 5h-76c-3 0-5-2-5-5V41c0-3 2-5 5-5z" />
      <Wash color="lemon" opacity={0.6} pool={false} d="M160 43h68v22h-68z" />
      <Ink d="M160 43h68v22h-68z" width={1} />
      {label && <Note text={label} x={194} y={60} size={18} room={62} />}
      {/* The body: a sloping keyboard over the cash drawer. */}
      <Wash color="teal" d="M86 96h128l16 56H70z" />
      <Ink d="M86 96h128l16 56H70z" />
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 6 }, (_, col) => {
          const y = 104 + row * 11;
          const x = 96 - row * 3 + col * 19 + row * 0.5;
          const big = col === 5;
          return (
            <g key={`${row}-${col}`}>
              <rect x={x} y={y} width={14} height={7.5} rx={2} fill={big ? (row < 2 ? PIGMENT.red : PIGMENT.sap) : PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1} />
            </g>
          );
        }),
      )}
      <Wash color="sienna" d="M66 152h168v34H66z" />
      <Ink d="M66 152h168v34H66z" />
      <Ink d="M136 168c4-2 24-2 28 0" width={2.2} />
      <Shine d="M92 100h40" opacity={0.5} />
    </>
  ),

  coins: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={100} />
      <CoinStack cx={98} base={182} count={8} color="ochre" />
      <CoinStack cx={226} base={184} count={5} color="stone" />
      <CoinStack cx={160} base={186} count={13} color="ochre" />
      {/* Two strays lying flat in front, one of them silver. */}
      <Wash color="stone" d={oval(52, 185, 18, 5.5)} />
      <Ink d={oval(52, 185, 18, 5.5)} width={1.4} />
      <Ink d={oval(52, 185, 12, 3.6)} width={0.9} strokeOpacity={0.55} />
      <Wash color="ochre" d={oval(270, 186, 16, 5)} />
      <Ink d={oval(270, 186, 16, 5)} width={1.4} />
      {/* A paper flag on a toothpick in the tall stack carries the story's sum. */}
      {label && (
        <>
          <Ink d="M162 92V36" width={1.6} />
          <path d="M163 36h58l-7 13 7 13h-58z" fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.4} strokeLinejoin="round" />
          <Note text={label} x={188} y={56} size={17} room={44} />
        </>
      )}
    </>
  ),

  "piggy-bank": ({ label }) => (
    <>
      <Ground x={152} y={188} rx={84} />
      {/* The far legs first, so the body sits over them. */}
      <Wash color="rose" d="M110 156c0 12 0 26 4 28h10c3-2 3-16 2-28zM186 156c0 12 0 26 4 28h10c3-2 3-16 2-28z" />
      <Ink d="M110 156c0 12 0 26 4 28h10c3-2 3-16 2-28M186 156c0 12 0 26 4 28h10c3-2 3-16 2-28" width={1.4} />
      {/* The round belly of the pig, a little higher at the shoulders. */}
      <Wash color="rose" d="M70 126c-4-32 28-56 80-56 48 0 82 18 86 48 3 28-22 48-84 50-50 1-78-14-82-42z" />
      <Wash color="red" opacity={0.25} pool={false} d="M86 150c16 14 50 18 82 16 26-2 48-10 60-24-18 10-46 14-76 14-28 0-50-2-66-6z" />
      <Ink d="M70 126c-4-32 28-56 80-56 48 0 82 18 86 48 3 28-22 48-84 50-50 1-78-14-82-42z" />
      {/* Near legs. */}
      <Wash color="rose" d="M92 158c-1 10 0 24 3 28h13c3-3 3-16 2-26zM170 162c-1 10 0 20 3 24h13c3-3 3-14 2-24z" />
      <Ink d="M92 158c-1 10 0 24 3 28h13c3-3 3-16 2-26M170 162c-1 10 0 20 3 24h13c3-3 3-14 2-24" width={1.5} />
      {/* The snout: a flat round end with two nostrils. */}
      <Wash color="rose" d="M230 102c8-3 16 2 17 14 1 12-5 20-13 19-6-1-9-8-9-17 0-8 1-14 5-16z" />
      <Ink d="M230 102c8-3 16 2 17 14 1 12-5 20-13 19-6-1-9-8-9-17 0-8 1-14 5-16z" />
      <ellipse cx={236} cy={113} rx={1.8} ry={3} fill={PIGMENT.ink} />
      <ellipse cx={242} cy={115} rx={1.8} ry={3} fill={PIGMENT.ink} />
      {/* The ear flops forward; the eye is a happy curve. */}
      <Wash color="rose" d="M194 80c0-14 6-24 16-26 4 8 2 22-6 30z" />
      <Wash color="red" opacity={0.35} pool={false} d="M198 78c1-9 5-16 10-18 2 6 0 14-5 20z" />
      <Ink d="M194 80c0-14 6-24 16-26 4 8 2 22-6 30" />
      <Ink d="M208 98c3-4 7-4 10 0" width={1.8} />
      <ellipse cx={218} cy={116} rx={8} ry={5} fill={PIGMENT.red} fillOpacity={0.3} />
      {/* The curly tail. */}
      <Ink d="M71 118c-9-2-14 4-10 9 4 4 10 0 7-5-2-3-8-3-12 1" width={1.8} />
      {/* The slot on top, with a coin halfway in. */}
      <Ink d="M134 72c6-1 16-1 22 0" width={3} />
      <Wash color="ochre" d="M138 70V48c0-8 14-8 14 0v22z" />
      <Ink d="M138 70V48c0-8 14-8 14 0v22" />
      <Ink d="M141 50v16" width={1} strokeOpacity={0.5} />
      <Shine d="M100 90c10-8 24-12 40-12" />
      {label && <Note text={label} x={148} y={132} size={22} room={90} />}
    </>
  ),

  "shopping-bag": ({ label }) => (
    <>
      <Ground x={152} y={189} rx={78} />
      {/* What peeks over the top: a long loaf, a leek and an apple. */}
      <Wash color="ochre" d="M100 96L76 26c-2-6 6-10 10-5l30 70z" />
      <Ink d="M100 96L76 26c-2-6 6-10 10-5l30 70" />
      <Ink d="M84 36l7-3M89 50l7-3M94 64l7-3" width={1.3} />
      <Wash color="green" d="M178 92l8-60c1-6 8-6 8 0l-4 60zM186 40c-8-10-12-20-8-26 6 4 10 14 10 24M192 40c4-12 10-20 16-20 0 8-6 18-14 24" />
      <Ink d="M178 92l8-60M190 92l4-60c0-6-7-6-8 0M186 40c-8-10-12-20-8-26 6 4 10 14 10 24M192 40c4-12 10-20 16-20 0 8-6 18-14 24" width={1.4} />
      <Wash color="red" d="M134 90c-6-14 2-24 12-22 4 1 6 1 10-1 10-2 14 10 8 23z" />
      <Ink d="M134 90c-6-14 2-24 12-22 4 1 6 1 10-1 10-2 14 10 8 23M150 68c0-4 2-8 5-10" />
      {/* The kraft-paper bag: a front, a side gusset folded in, and rope handles. */}
      <Wash color="ochre" opacity={0.55} d="M212 84l20-6 2 104-20 6z" />
      <Ink d="M212 84l20-6 2 104-20 6M222 82l1 100" width={1.3} />
      <Wash color="ochre" opacity={0.8} d="M94 86h118l2 102H92z" />
      <Ink d="M94 86h118l2 102H92z" />
      <Ink d="M94 94h118" width={1} strokeOpacity={0.45} />
      <Tube d="M118 88c-2-34 34-34 32 0" color="sienna" width={2.6} />
      <Tube d="M160 88c-2-34 34-34 32 0" color="sienna" width={2.6} />
      {/* The shop's printed mark: a leaf in a circle. */}
      <circle cx={152} cy={140} r={20} fill="none" stroke={PIGMENT.green} strokeWidth={2.4} />
      <Wash color="green" shift={0.5} d="M142 150c0-14 10-22 22-22 0 14-10 22-22 22z" />
      <Ink d="M142 150c6-6 12-12 20-20" width={1.2} />
      {label && <HangingTag x={192} y={90} label={label} angle={-6} />}
    </>
  ),

  receipt: ({ label }) => (
    <>
      <Ground x={170} y={189} rx={90} />
      {/* A long till roll: torn at the top, standing, its tail curled out along the ground. */}
      <Wash color="white" opacity={0.95} d="M98 20l6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 4 4c0 50 2 100 0 150-1 8 6 12 18 12h80l-6 4 6 4-6 4 6 4h-92c-28 0-44-8-46-24-2-48-2-98 0-145z" />
      <Ink d="M98 20l6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 4 4c0 50 2 100 0 150-1 8 6 12 18 12h80l-6 4 6 4-6 4 6 4h-92c-28 0-44-8-46-24-2-48-2-98 0-145z" />
      <Ink d="M197 174c-14 0-20-4-20-10" width={1} strokeOpacity={0.5} />
      {/* The shop's little awning at the head, then the lines of shopping. */}
      <Wash color="red" opacity={0.7} pool={false} d="M128 34h38l4 8h-46z" />
      <Ink d="M128 34h38l4 8h-46zM132 42c0 3 4 3 4 0M140 42c0 3 4 3 4 0M148 42c0 3 4 3 4 0M156 42c0 3 4 3 4 0M164 42c0 3 4 3 4 0" width={1.1} />
      <Ink d="M110 58c8-1 22 1 30 0M164 58h22M110 72c10-1 18 1 26 0M168 72h18M110 86c6-1 24 1 34 0M166 86h20M110 100c8-1 14 1 20 0M170 100h16" width={1.3} strokeOpacity={0.6} />
      <Ink d="M106 114h86" width={1.1} strokeDasharray="4 3" />
      <Ink d="M110 130c6-1 18 1 24 0" width={2} />
      {label ? <Note text={label} x={190} y={136} size={19} room={52} anchor="end" /> : <Ink d="M166 130h22" width={2} />}
      <Ink d="M106 142h86" width={1.1} strokeDasharray="4 3" />
      {/* A barcode at the foot. */}
      <Ink d="M118 150v14M121 150v14M126 150v14M128 150v14M133 150v14M138 150v14M140 150v14M145 150v14M150 150v14M152 150v14M157 150v14M162 150v14M165 150v14M170 150v14M174 150v14M178 150v14" width={1.3} />
      <Shine d="M102 40v100" opacity={0.3} />
    </>
  ),

  "bank-book": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={96} />
      {/* The blue cover shows round the pages of the open book. */}
      <Wash color="blue" d="M54 36c32-4 64 0 96 10 32-10 64-14 96-10v150c-32-4-64 0-96 8-32-8-64-12-96-8z" />
      <Ink d="M54 36c32-4 64 0 96 10 32-10 64-14 96-10v150c-32-4-64 0-96 8-32-8-64-12-96-8z" />
      <Wash color="paper" opacity={0.98} pool={false} d="M60 40c30-3 60 1 90 10v136c-30-8-60-12-90-8zM150 50c30-9 60-13 90-10v138c-30-4-60 0-90 8z" />
      <Ink d="M60 40c30-3 60 1 90 10v136c-30-8-60-12-90-8zM150 50c30-9 60-13 90-10v138c-30-4-60 0-90 8z" width={1.3} />
      <Wash color="ink" opacity={0.1} pool={false} shift={0} d="M138 47c6 1 10 2 12 3v136c-3-1-7-2-12-3z" />
      {/* The left page: the bank's little building and the holder's lines. */}
      <Wash color="sky" opacity={0.6} d="M84 82l21-16 21 16z" />
      <Ink d="M84 82l21-16 21 16zM86 82h38M89 86v22M98 86v22M112 86v22M121 86v22M84 110h42M82 114h46" width={1.3} />
      <Ink d="M78 132c14-1 34 1 52 2M78 146c12-1 28 1 44 2M78 160c16-1 30 1 50 2" width={1.1} strokeOpacity={0.5} />
      {/* The right page: a ruled table of deposits, the last row the balance. */}
      <Ink d="M156 72c28-6 54-9 80-10M156 90c28-6 54-9 80-10M156 108c28-6 54-9 80-10M156 126c28-6 54-9 80-10M156 144c28-6 54-9 80-10M156 162c28-6 54-9 80-10M190 60v105M212 56v103" width={0.9} strokeOpacity={0.5} />
      <Ink d="M160 84h20M194 80h12M218 77h12M160 102h22M194 98h10M218 95h14M160 120h18M194 116h12M218 113h12M160 138h20M194 134h12" width={1.2} strokeOpacity={0.6} />
      {label && <Note text={label} x={232} y={156} size={17} room={60} anchor="end" angle={-6} />}
      {/* A ribbon bookmark hanging out of the spine. */}
      <Wash color="red" shift={0.5} d="M148 186l2 4 2 4 3-5v-5z" />
    </>
  ),

  /* ----- Travel and time ----- */

  map: ({ label }) => (
    <>
      <Ground x={150} y={189} rx={116} />
      {/* A folded map stood open like a screen: four panels, the fold lines zig-zagging back and forth. */}
      <Wash color="sap" opacity={0.6} d="M36 26l58 10 56-10 56 10 58-10v152l-58 10-56-10-56 10-58-10z" />
      {/* Sea in the top corner, a river winding to it, a road crossing. */}
      <Wash color="sky" opacity={0.85} pool={false} d="M36 26l58 10 20-4c-2 10-14 16-30 18-18 2-34 8-48 18z" />
      <path d="M66 46c14 10 10 26 26 34s38-2 46 14 4 32 22 40 38 4 42 20" fill="none" stroke={PIGMENT.blue} strokeWidth={5} strokeLinecap="round" strokeOpacity={0.75} />
      <path d="M38 120c30-6 60 2 90-6s60-36 98-30 48 4 58 0" fill="none" stroke={PIGMENT.ochre} strokeWidth={4} strokeLinecap="round" />
      <Ink d="M38 120c30-6 60 2 90-6s60-36 98-30 48 4 58 0" width={0.8} strokeDasharray="3 4" />
      {/* Woods as little rounded trees. */}
      {[[168, 46], [180, 52], [174, 60], [160, 58], [70, 150], [82, 156], [64, 160]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={5} fill={PIGMENT.green} fillOpacity={0.85} />
          <circle cx={x} cy={y} r={5} fill="none" stroke={PIGMENT.ink} strokeWidth={0.9} />
        </g>
      ))}
      {/* Home, a dashed route, and a flag where the walk ends. */}
      <Wash color="red" shift={0.5} d="M96 100l8-7 8 7v9H96z" />
      <Ink d="M96 100l8-7 8 7v9H96z" width={1.2} />
      <Ink d="M112 104c20 4 40-6 52-22s34-22 52-12" width={1.8} stroke={PIGMENT.red} strokeDasharray="5 4" />
      <Ink d="M218 72V50" width={1.5} />
      <path d="M218 50l14 5-14 5z" fill={PIGMENT.red} stroke={PIGMENT.ink} strokeWidth={1.2} strokeLinejoin="round" />
      {/* A compass point in the corner. */}
      <Ink d="M262 34v22M256 45h12" width={1.1} />
      <path d="M262 32l3 10h-6z" fill={PIGMENT.ink} />
      {/* The scale bar in its paper box, the story's scale written over it. */}
      <Wash color="paper" opacity={0.95} pool={false} shift={0} d="M154 144h104v30H154z" />
      <Ink d="M154 144h104v30H154z" width={1.1} />
      <path d="M164 166h20v4h-20zM204 166h20v4h-20z" fill={PIGMENT.ink} />
      <Ink d="M164 166h80v4h-80zM164 163v10M244 163v10" width={1} />
      {label && <Note text={label} x={206} y={160} size={16} room={96} />}
      {/* The folds: alternate panels sit in shade. */}
      <path d="M94 36l56-10v152l-56 10zM206 36l58-10v152l-58 10z" fill={PIGMENT.ink} fillOpacity={0.08} />
      <Ink d="M36 26l58 10 56-10 56 10 58-10v152l-58 10-56-10-56 10-58-10zM94 36v152M150 26v152M206 36v152" />
    </>
  ),

  signpost: ({ label }) => (
    <>
      <Ground x={150} y={189} rx={70} />
      {/* The post, with a little pointed cap against the rain. */}
      <Wash color="brown" d="M144 30h13l1 158h-15z" />
      <Ink d="M144 30h13l1 158h-15z" />
      <Wash color="sienna" d="M141 30l9-10 10 10z" />
      <Ink d="M141 30l9-10 10 10z" />
      <Ink d="M148 120c1 6 0 14 1 20M152 60c1 8 0 14 0 18" width={1} strokeOpacity={0.45} />
      {/* Three fingers: the top one carries the story's distance. */}
      <Wash color="paper" opacity={0.95} d="M152 36h100l16 15-16 15H152z" />
      <Ink d="M152 36h100l16 15-16 15H152z" />
      {label ? <Note text={label} x={206} y={58} size={20} room={92} /> : <Ink d="M170 51c10-3 22 3 34 0s20-3 30 0" width={1.2} strokeOpacity={0.4} />}
      <Wash color="sky" opacity={0.85} d="M150 76H56l-16 13 16 13h94z" />
      <Ink d="M150 76H56l-16 13 16 13h94z" />
      {/* A tiny tree: this way to the woods. */}
      <Ink d="M100 98v-6" width={1.3} />
      <path d="M92 93l8-14 8 14z" fill={PIGMENT.green} stroke={PIGMENT.ink} strokeWidth={1.1} strokeLinejoin="round" />
      <Ink d="M64 89h20M116 89h22" width={1.2} strokeOpacity={0.4} />
      <Wash color="lemon" opacity={0.85} d="M152 112h70l12 12-12 12h-70z" />
      <Ink d="M152 112h70l12 12-12 12h-70z" />
      {/* A tiny house: this way to the village. */}
      <path d="M180 130v-8l7-6 7 6v8z" fill={PIGMENT.red} fillOpacity={0.8} stroke={PIGMENT.ink} strokeWidth={1.1} strokeLinejoin="round" />
      <Ink d="M162 124h12M200 124h14" width={1.2} strokeOpacity={0.4} />
      <Dot x={158} y={44} r={1.4} />
      <Dot x={146} y={84} r={1.4} />
      <Dot x={158} y={120} r={1.4} />
      <path d={`${grass(132, 189)}${grass(158, 189)}`} fill="none" stroke={PIGMENT.sap} strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),

  bus: ({ label }) => (
    <>
      <Ground x={152} y={188} rx={132} />
      {/* A red single-decker facing right, rounded at the nose. */}
      <Wash color="red" d="M24 50c0-8 5-12 12-12h210c18 0 32 14 34 40l2 82c0 6-3 8-8 8H30c-4 0-6-2-6-6z" />
      <Wash color="lemon" opacity={0.85} pool={false} d="M24 124h258v8H24z" />
      <Ink d="M24 50c0-8 5-12 12-12h210c18 0 32 14 34 40l2 82c0 6-3 8-8 8H30c-4 0-6-2-6-6z" />
      <Ink d="M24 124h258M24 132h258" width={1.1} />
      {/* The destination board over the windscreen. */}
      <Wash color="paper" opacity={0.98} shift={0} d="M188 42h76c4 0 6 2 6 6v12h-82z" />
      <Ink d="M188 42h76c4 0 6 2 6 6v12h-82z" width={1.3} />
      {label && <Note text={label} x={229} y={57} size={15} room={76} />}
      {/* Passenger windows with heads in them, a door, and the big windscreen. */}
      {[36, 72, 108, 144].map((x, i) => (
        <g key={x}>
          <Wash color="sky" opacity={0.7} pool={false} d={handBox(x, 64, 30, 40, 0.8)} />
          <circle cx={x + 15} cy={88 - (i % 2) * 3} r={6} fill={PIGMENT[(["skin2", "skin4", "skin1", "skin3"] as const)[i]]} />
          <path d={`M${x + 5} 104c0-8 4-11 10-11s10 3 10 11`} fill={PIGMENT[(["violet", "sap", "orange", "blue"] as const)[i]]} fillOpacity={0.8} />
          <Ink d={handBox(x, 64, 30, 40, 0.8)} width={1.4} />
        </g>
      ))}
      <Wash color="sky" opacity={0.6} pool={false} d="M186 66h28v92h-28z" />
      <Ink d="M186 66h28v92h-28zM200 66v92" width={1.4} />
      <Wash color="sky" opacity={0.75} pool={false} d="M222 66h44c6 6 10 18 11 50h-55z" />
      <Ink d="M222 66h44c6 6 10 18 11 50h-55z" width={1.4} />
      <Shine d="M228 72l12 30M244 72l8 20" opacity={0.6} />
      {/* Headlamp and bumper. */}
      <circle cx={274} cy={148} r={4} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <Ink d="M262 166h20" width={3} />
      {/* Wheels in their arches. */}
      {[70, 236].map((x) => (
        <g key={x}>
          <path d={`M${x - 24} 168a24 24 0 0 1 48 0`} fill={PIGMENT.ink} fillOpacity={0.25} />
          <circle cx={x} cy={168} r={18} fill={PIGMENT.ink} fillOpacity={0.85} />
          <circle cx={x} cy={168} r={8} fill={PIGMENT.stone} stroke={PIGMENT.ink} strokeWidth={1.2} />
          <Dot x={x} y={168} r={2} />
        </g>
      ))}
    </>
  ),

  train: ({ label }) => (
    <>
      {/* The track: two rails on sleepers, running the width of the picture. */}
      <path d="M10 182h280" stroke={PIGMENT.ink} strokeWidth={8} strokeOpacity={0.08} />
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={14 + i * 19} y={180} width={10} height={9} fill={PIGMENT.brown} fillOpacity={0.8} />
      ))}
      <Ink d="M8 180h284M8 186h284" width={1.5} />
      {/* The roof pantograph reaching for the wire. */}
      <Ink d="M110 46l18-20 18 20M118 26h20" width={1.4} />
      {/* A teal electric unit nosing right, the lemon stripe and the cab window wrapping round. */}
      <Wash color="teal" d="M20 54c0-6 4-8 10-8h204c22 0 38 30 46 76l4 36c0 6-3 8-8 8H26c-4 0-6-2-6-6z" />
      <Wash color="lemon" opacity={0.9} pool={false} d="M20 128h264v10H20z" />
      <Ink d="M20 54c0-6 4-8 10-8h204c22 0 38 30 46 76l4 36c0 6-3 8-8 8H26c-4 0-6-2-6-6z" />
      <Ink d="M20 128h264M20 138h264" width={1.1} />
      <Wash color="sky" opacity={0.8} pool={false} d="M236 60c14 2 26 22 32 50h-32z" />
      <Ink d="M236 60c14 2 26 22 32 50h-32z" width={1.4} />
      <Shine d="M244 68l8 20" opacity={0.6} />
      {/* The destination strip above the side windows. */}
      <Wash color="paper" opacity={0.98} shift={0} d="M60 52h132v22H60z" />
      <Ink d="M60 52h132v22H60z" width={1.3} />
      {label && <Note text={label} x={126} y={69} size={17} room={120} />}
      {[30, 74, 162, 206].map((x) => (
        <g key={x}>
          <Wash color="sky" opacity={0.7} pool={false} d={handBox(x, 82, 32, 30, 0.6)} />
          <Ink d={handBox(x, 82, 32, 30, 0.6)} width={1.3} />
        </g>
      ))}
      {/* The sliding doors in the middle. */}
      <Ink d="M114 82h40v84h-40zM134 82v84" width={1.4} />
      <Wash color="sky" opacity={0.6} pool={false} d="M118 88h12v28h-12zM138 88h12v28h-12z" />
      {/* Bogies under each end. */}
      {[56, 92, 196, 232].map((x) => (
        <g key={x}>
          <circle cx={x} cy={174} r={8} fill={PIGMENT.grey} stroke={PIGMENT.ink} strokeWidth={1.4} />
          <Dot x={x} y={174} r={1.8} />
        </g>
      ))}
      <circle cx={276} cy={150} r={3.6} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1.1} />
    </>
  ),

  ferry: ({ label }) => (
    <>
      {/* The funnel, with its band and a puff of smoke. */}
      <Wash color="grey" opacity={0.45} pool={false} d="M168 22c-6-8 2-16 10-12 4-8 16-6 16 2 8 0 10 10 2 12-6 4-20 4-28-2z" />
      <Wash color="lemon" d="M160 34h24l-2 30h-20z" />
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M160 34h24l-1 7h-22z" />
      <Ink d="M160 34h24l-2 30h-20z" />
      {/* Two decks of cabins, the bridge on top looking forward. */}
      <Wash color="white" opacity={0.95} d="M122 64h92l12 26H114z" />
      <Ink d="M122 64h92l12 26H114z" />
      <Wash color="sky" opacity={0.8} pool={false} d="M196 70h14l7 14h-21z" />
      <Ink d="M196 70h14l7 14h-21zM132 74h10M150 74h10M168 74h10" width={1.3} />
      <Wash color="white" opacity={0.95} d="M70 90h178v32H64z" />
      <Ink d="M70 90h178v32H64z" />
      {[80, 100, 120, 140, 160, 180, 200, 220].map((x) => (
        <circle key={x} cx={x} cy={106} r={4.5} fill={PIGMENT.sky} fillOpacity={0.85} stroke={PIGMENT.ink} strokeWidth={1.1} />
      ))}
      {/* The flag at the stern. */}
      <Ink d="M72 90V54" width={1.5} />
      <path d="M72 54c8-3 14 3 22 0v12c-8 3-14-3-22 0z" fill={PIGMENT.red} stroke={PIGMENT.ink} strokeWidth={1.1} strokeLinejoin="round" />
      {/* The hull: white over a red waterline, the bow raked forward. */}
      <Wash color="white" opacity={0.95} d="M26 122h258l-22 48H48z" />
      <Wash color="red" pool={false} d="M36 148h241l-15 22H48z" />
      <Ink d="M26 122h258l-22 48H48zM36 148h241" />
      {/* A lifebuoy hung on the side. */}
      <circle cx={70} cy={134} r={8} fill="none" stroke={PIGMENT.rose} strokeWidth={5} />
      <circle cx={70} cy={134} r={10.5} fill="none" stroke={PIGMENT.ink} strokeWidth={1} />
      <circle cx={70} cy={134} r={5.5} fill="none" stroke={PIGMENT.ink} strokeWidth={1} />
      {label && <Note text={label} x={190} y={142} size={18} room={110} />}
      {/* The sea, lapping over the bottom of the hull. */}
      <Wash color="blue" opacity={0.7} d="M8 168c12-6 22 6 34 0s22-6 34 0 22 6 34 0 22-6 34 0 22 6 34 0 22-6 34 0 22 6 34 0 22-6 34 0v24H8z" />
      <Ink d="M8 168c12-6 22 6 34 0s22-6 34 0 22 6 34 0 22-6 34 0 22 6 34 0 22-6 34 0 22 6 34 0 22-6 34 0" width={1.5} />
      <Ink d="M30 182c8-3 14 3 22 0M120 184c8-3 14 3 22 0M210 182c8-3 14 3 22 0" width={1.1} strokeOpacity={0.5} />
    </>
  ),

  bicycle: ({ label }) => {
    const spokes = (cx: number, cy: number) =>
      Array.from({ length: 8 }, (_, i) => {
        const [x, y] = polar(cx, cy, 38, i * 22.5);
        const [x2, y2] = polar(cx, cy, 38, i * 22.5 + 180);
        return `M${x} ${y}L${x2} ${y2}`;
      }).join("");
    return (
      <>
        <Ground x={152} y={189} rx={110} />
        {/* A kid's flag on a whippy pole from the back wheel, carrying the label. */}
        {label && (
          <>
            <Ink d="M78 146L66 24" width={1.4} />
            <path d="M66 24l60 8-58 20z" fill={PIGMENT.orange} fillOpacity={0.9} stroke={PIGMENT.ink} strokeWidth={1.3} strokeLinejoin="round" />
            <Note text={label} x={92} y={39} size={15} room={44} angle={6} />
          </>
        )}
        {/* Wheels: tyre, rim and spokes. */}
        {[78, 224].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={146} r={42} fill="none" stroke={PIGMENT.ink} strokeWidth={5} />
            <circle cx={cx} cy={146} r={37} fill="none" stroke={PIGMENT.stone} strokeWidth={1.6} />
            <Ink d={spokes(cx, 146)} width={0.7} strokeOpacity={0.6} />
            <circle cx={cx} cy={146} r={4} fill={PIGMENT.grey} stroke={PIGMENT.ink} strokeWidth={1.2} />
          </g>
        ))}
        {/* The frame as outlined tubes: chain stay, seat stay, seat tube, top tube, down tube, fork. */}
        <Tube d="M78 146L146 150L130 84M78 146L132 90M134 92L208 90M146 150L210 104" color="teal" width={4.6} />
        <Tube d="M206 80L224 146" color="teal" width={4.2} />
        {/* Chainring and pedals. */}
        <circle cx={146} cy={150} r={11} fill={PIGMENT.stone} stroke={PIGMENT.ink} strokeWidth={1.4} />
        <Ink d="M146 150l9 16M150 167h12M146 150l-7-16M134 133h12" width={2.2} />
        <Ink d="M78 146c20 10 46 16 68 14" width={1} strokeOpacity={0.6} />
        {/* Saddle and handlebars. */}
        <Ink d="M130 84l-2-8" width={3} />
        <Wash color="brown" d="M112 74c8-4 24-4 30 0 2 3-2 6-8 5-6 0-14 0-22-5z" />
        <Ink d="M112 74c8-4 24-4 30 0 2 3-2 6-8 5-6 0-14 0-22-5z" />
        <Ink d="M206 80l-4-14c4-6 10-6 14-2" width={3} />
        <Ink d="M214 64c-4 0-10 2-12 6" width={4} stroke={PIGMENT.brown} />
        {/* A front basket with a bunch of flowers. */}
        <Wash color="ochre" opacity={0.85} d="M218 76h44l-6 26h-34z" />
        <Ink d="M218 76h44l-6 26h-34zM220 84h41M221 92h38M228 76l2 26M240 76v26M252 76l-2 26" width={1.2} />
        <Ink d="M236 76c-2-8-6-14-10-18M242 76c0-10 2-16 6-20M248 76c2-6 6-10 10-12" width={1.2} stroke={PIGMENT.sap} />
        <circle cx={226} cy={56} r={4.5} fill={PIGMENT.rose} stroke={PIGMENT.ink} strokeWidth={1} />
        <circle cx={248} cy={54} r={4.5} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1} />
        <circle cx={259} cy={63} r={4} fill={PIGMENT.violet} stroke={PIGMENT.ink} strokeWidth={1} />
      </>
    );
  },

  car: ({ label }) => (
    <>
      <Ground x={152} y={188} rx={128} />
      {/* The distance or speed, written over a dashed arrow above the car. */}
      {label && (
        <>
          <Ink d="M48 44h204" width={1.4} strokeDasharray="6 5" />
          <Ink d="M246 38l10 6-10 6M54 38l-10 6 10 6" width={1.4} />
          <Note text={label} x={150} y={34} size={20} room={140} />
        </>
      )}
      {/* An orange hatchback facing right: a short tail, a long glasshouse, a rounded bonnet. */}
      <Wash color="orange" d="M30 148c-2-20 8-30 32-34l34-34c6-6 14-8 24-8h68c12 0 20 4 28 12l26 30c24 2 36 10 36 28v14c0 4-3 6-7 6H36c-4 0-6-2-6-6z" />
      <Ink d="M30 148c-2-20 8-30 32-34l34-34c6-6 14-8 24-8h68c12 0 20 4 28 12l26 30c24 2 36 10 36 28v14c0 4-3 6-7 6H36c-4 0-6-2-6-6z" />
      <Wash color="sky" opacity={0.8} pool={false} d="M72 112l28-28c4-4 8-5 14-5h30v33zM152 79h34c8 0 13 3 18 8l22 25h-74z" />
      <Ink d="M72 112l28-28c4-4 8-5 14-5h30v33zM152 79h34c8 0 13 3 18 8l22 25h-74z" width={1.4} />
      <Shine d="M160 84l10 20M176 84l8 14" opacity={0.6} />
      <Ink d="M148 114v42M90 120c10-1 20-1 26 0M164 120c10-1 20-1 26 0" width={1.2} />
      <circle cx={270} cy={130} r={5} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1.3} />
      <Wash color="red" shift={0.4} d="M30 126h6v10h-6z" />
      <Ink d="M264 164h18M28 164h14" width={3} />
      {/* A puff from the exhaust. */}
      <Ink d="M24 160c-6-2-8-8-4-10M16 150c-4-2-4-6 0-8" width={1.1} strokeOpacity={0.5} />
      {[82, 228].map((x) => (
        <g key={x}>
          <path d={`M${x - 26} 164a26 26 0 0 1 52 0`} fill={PIGMENT.ink} fillOpacity={0.3} />
          <circle cx={x} cy={164} r={21} fill={PIGMENT.ink} fillOpacity={0.85} />
          <circle cx={x} cy={164} r={10} fill={PIGMENT.stone} stroke={PIGMENT.ink} strokeWidth={1.2} />
          <Ink d={`M${x - 6} ${164}h12M${x} ${158}v12`} width={1} />
        </g>
      ))}
    </>
  ),

  timetable: ({ label }) => (
    <>
      <Ground x={150} y={189} rx={100} />
      <Wash color="brown" d="M68 140h9v48h-9zM223 140h9v48h-9z" />
      <Ink d="M68 140v48M77 140v48M223 140v48M232 140v48" />
      {/* The board: a blue header with a clock and a little bus, then the rows of departures. */}
      <Wash color="paper" opacity={0.98} d="M50 22h200v128H50z" />
      <Wash color="blue" d="M50 22h200v26H50z" />
      <Ink d="M50 22h200v128H50zM50 48h200" />
      <circle cx={68} cy={35} r={8} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <Ink d="M68 30v5l4 2" width={1.2} />
      <path d="M210 28h30c3 0 4 2 4 4v8h-34z" fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.1} />
      <Dot x={216} y={42} r={2.4} />
      <Dot x={236} y={42} r={2.4} />
      <Ink d="M88 35c20-2 50 2 90 0" width={2} stroke={PIGMENT.white} />
      {[0, 1, 2, 3, 4].map((row) => {
        const y = 66 + row * 18;
        const picked = row === 2;
        return (
          <g key={row}>
            {picked && <Wash color="lemon" opacity={0.7} pool={false} d={`M54 ${y - 12}h192v16H54z`} />}
            {picked && label ? <Note text={label} x={62} y={y + 1} size={16} room={70} anchor="start" /> : <Ink d={`M62 ${y - 4}h8M74 ${y - 4}h12`} width={2.2} strokeOpacity={0.7} />}
            <Ink d={`M140 ${y - 4}c12-2 30 2 50 0`} width={1.4} strokeOpacity={0.55} />
            <Dot x={234} y={y - 4} r={2.4} color={row === 4 ? "red" : "sap"} />
            {picked && <path d={`M40 ${y - 10}l10 6-10 6z`} fill={PIGMENT.red} stroke={PIGMENT.ink} strokeWidth={1.1} strokeLinejoin="round" />}
          </g>
        );
      })}
    </>
  ),

  calendar: ({ label }) => (
    <>
      <Ground x={152} y={189} rx={100} />
      {/* A desk calendar on its tent stand; the back leaf leans away behind. */}
      <Wash color="grey" opacity={0.6} d="M76 30h150l28 156H246L222 40H84z" />
      <Ink d="M226 30l28 156" />
      <Wash color="paper" opacity={0.98} d="M70 30h156l6 156H64z" />
      <Ink d="M70 30h156l6 156H64z" />
      {/* The month's band at the top. */}
      <Wash color="red" d="M71 38h154l1 28H70z" />
      <Ink d="M71 38h154l1 28H70z" width={1.2} />
      {label && <Note text={label} x={148} y={59} size={19} room={140} color="white" />}
      {/* The rings binding the leaves. */}
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${84 + i * 14} 36c-3-6 0-12 4-12`} fill="none" stroke={PIGMENT.grey} strokeWidth={2.4} strokeLinecap="round" />
      ))}
      {/* Seven columns of days: the first few crossed off, one ringed. */}
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 7 }, (_, col) => {
          const x = 72 + col * 22 + row * 0.15;
          const y = 72 + row * 22;
          const day = row * 7 + col;
          return (
            <g key={`${row}-${col}`}>
              <rect x={x} y={y} width={20} height={20} fill="none" stroke={PIGMENT.ink} strokeOpacity={0.3} strokeWidth={0.9} />
              <Dot x={x + 5} y={y + 5} r={1.2} color={col === 6 ? "red" : "ink"} />
              {day < 10 && <Ink d={`M${x + 4} ${y + 6}l12 10M${x + 16} ${y + 6}l-12 10`} width={1.3} strokeOpacity={0.7} />}
              {day === 17 && <ellipse cx={x + 10} cy={y + 10} rx={12} ry={10} fill="none" stroke={PIGMENT.red} strokeWidth={2} transform={`rotate(-8 ${x + 10} ${y + 10})`} />}
            </g>
          );
        }),
      )}
    </>
  ),

  /* ----- Measuring and mixing ----- */

  "measuring-jug": ({ label }) => (
    <>
      <Ground x={150} y={189} rx={74} />
      {/* The water, sitting at its line with a slight meniscus. */}
      <Wash color="blue" opacity={0.55} d="M100 104c14 3 30 3 48 0s34-3 50 0l-4 76c0 4-3 6-7 6h-76c-4 0-7-2-7-6z" />
      {/* A glass jug: a wide body, a pouring lip on the left, a handle on the right. */}
      <Wash color="sky" opacity={0.2} pool={false} d="M84 36c6 0 12 2 14 6h104l-6 138c0 4-3 6-7 6h-78c-4 0-7-2-7-6l-6-124c-6-6-12-12-14-20z" />
      <Ink d="M84 36c6 0 12 2 14 6h104l-6 138c0 4-3 6-7 6h-78c-4 0-7-2-7-6l-6-124c-6-6-12-12-14-20z" />
      <Tube d="M201 60c24-2 34 10 32 36-2 24-14 36-36 40" color="sky" width={6} />
      <Ink d="M100 104c14 3 30 3 48 0s34-3 50 0" width={1.3} stroke={PIGMENT.blue} />
      {/* The scale up the front: long marks every second step. */}
      {Array.from({ length: 7 }, (_, i) => {
        const y = 164 - i * 18;
        return <Ink key={i} d={`M110 ${y}h${i % 2 === 0 ? 20 : 11}`} width={1.3} />;
      })}
      {label && (
        <>
          <Ink d="M132 104h18" width={1.1} strokeDasharray="3 3" />
          <Note text={label} x={154} y={98} size={18} room={42} anchor="start" />
        </>
      )}
      <Shine d="M186 52l-4 116" opacity={0.6} />
    </>
  ),

  "kitchen-scale": ({ label }) => {
    const ticks = Array.from({ length: 13 }, (_, i) => {
      const deg = 180 + i * 15;
      const [x1, y1] = polar(150, 134, 24, deg);
      const [x2, y2] = polar(150, 134, i % 3 === 0 ? 17 : 20, deg);
      return `M${x1} ${y1}L${x2} ${y2}`;
    }).join("");
    const [nx, ny] = polar(150, 134, 21, 248);
    return (
      <>
        <Ground x={150} y={189} rx={84} />
        {/* Three apples heaped in the bowl. */}
        <Wash color="red" d="M110 70c-4-12 6-20 14-16 8-4 16 4 12 16-4 10-22 10-26 0z" />
        <Wash color="sap" d="M138 62c-4-14 8-22 16-18 8-4 18 4 14 18-4 10-26 10-30 0z" />
        <Wash color="red" d="M164 70c-4-12 6-20 14-16 8-4 16 4 12 16-4 10-22 10-26 0z" />
        <Ink d="M110 70c-4-12 6-20 14-16 8-4 16 4 12 16M138 62c-4-14 8-22 16-18 8-4 18 4 14 18M164 70c-4-12 6-20 14-16 8-4 16 4 12 16M124 54c0-4 2-6 4-8M154 44c0-4 1-7 4-9M178 54c0-4 2-6 4-8" width={1.4} />
        {/* The steel bowl on the pan. */}
        <Wash color="stone" d="M78 70h144c-2 20-24 30-72 30s-70-10-72-30z" />
        <Ink d="M78 70h144c-2 20-24 30-72 30s-70-10-72-30zM78 70c0-3 2-4 4-4h136c2 0 4 1 4 4" />
        <Shine d="M96 78c10 8 26 12 40 12" opacity={0.6} />
        <Ink d="M128 100h44v6h-44z" width={1.3} />
        {/* The body, with a dial whose needle has swung round, and a window for the reading. */}
        <Wash color="sky" d="M92 106h116c8 0 12 4 13 12l4 60c0 6-3 9-9 9H84c-6 0-9-3-9-9l4-60c1-8 5-12 13-12z" />
        <Ink d="M92 106h116c8 0 12 4 13 12l4 60c0 6-3 9-9 9H84c-6 0-9-3-9-9l4-60c1-8 5-12 13-12z" />
        <circle cx={150} cy={134} r={26} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.6} />
        <Ink d={ticks} width={1.1} />
        <Ink d={`M150 134L${nx} ${ny}`} width={2} stroke={PIGMENT.red} />
        <Dot x={150} y={134} r={2.6} />
        <Wash color="paper" opacity={0.98} pool={false} shift={0} d="M112 164h76v18h-76z" />
        <Ink d="M112 164h76v18h-76z" width={1.2} />
        {label && <Note text={label} x={150} y={178} size={15} room={70} />}
      </>
    );
  },

  "tape-measure": ({ label }) => (
    <>
      <Ground x={150} y={189} rx={120} />
      {/* The tape run out along the floor, marked every few steps, its hook bent over at the end. */}
      <Wash color="lemon" opacity={0.95} d="M132 168h138v16H132z" />
      <Ink d="M132 168h138v16H132z" width={1.4} />
      <Ink d={Array.from({ length: 23 }, (_, i) => `M${138 + i * 6} 168v${i % 5 === 0 ? 9 : 4}`).join("")} width={1} />
      <Wash color="grey" d="M268 164h6v22h-6z" />
      <Ink d="M268 164h6v22h-6z" width={1.3} />
      {label && (
        <>
          <Ink d="M272 160v-8M140 160v-8M140 156h132" width={1.1} />
          <Note text={label} x={206} y={150} size={20} room={120} />
        </>
      )}
      {/* The case: a chunky rounded square with its hub, lock button and belt clip. */}
      <Wash color="red" d="M40 84c0-10 6-14 16-14h66c10 0 16 4 16 14v90c0 8-4 12-12 12H52c-8 0-12-4-12-12z" />
      <Ink d="M40 84c0-10 6-14 16-14h66c10 0 16 4 16 14v90c0 8-4 12-12 12H52c-8 0-12-4-12-12z" />
      <circle cx={88} cy={124} r={30} fill={PIGMENT.grey} fillOpacity={0.5} stroke={PIGMENT.ink} strokeWidth={1.5} />
      <circle cx={88} cy={124} r={9} fill={PIGMENT.stone} stroke={PIGMENT.ink} strokeWidth={1.3} />
      <Ink d="M64 112c6-10 14-16 24-16" width={1.1} strokeOpacity={0.5} />
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M80 62h18v10H80z" />
      <Ink d="M138 166h-4v20" width={2} />
      <Shine d="M48 86c0-6 4-8 10-8" />
    </>
  ),

  thermometer: ({ label }) => {
    const zeroY = 104;
    const level = isBelowZero(label) ? zeroY + 20 : zeroY - 36;
    const ticks = Array.from({ length: 15 }, (_, i) => 40 + i * 8);
    return (
      <>
        <Ground x={150} y={189} rx={60} />
        {/* A garden thermometer on a wooden board with a rounded top and two little feet. */}
        <Wash color="ochre" opacity={0.75} d="M114 40c0-30 72-30 72 0v136h-72z" />
        <Ink d="M114 40c0-30 72-30 72 0v136h-72z" />
        <Wash color="brown" d="M108 176h28v12h-28zM164 176h28v12h-28z" />
        <Ink d="M108 176h28v12h-28zM164 176h28v12h-28z" width={1.4} />
        {/* The glass tube and the red bulb; the red rises to the story's temperature. */}
        <Wash color="white" opacity={0.95} pool={false} shift={0} d="M145 30c0-6 10-6 10 0v120h-10z" />
        <Wash color="red" pool={false} shift={0} d={`M147 ${level}h6v${158 - level}h-6z`} />
        <circle cx={150} cy={160} r={12} fill={PIGMENT.red} />
        <Ink d="M145 30c0-6 10-6 10 0v120M145 30v120" />
        <circle cx={150} cy={160} r={12} fill="none" stroke={PIGMENT.ink} strokeWidth={1.7} />
        <Shine d="M146 156c0-4 2-6 4-6" />
        {/* The scale: blue marks below freezing, ink above, and the 0 written large. */}
        <Ink d={ticks.filter((y) => y < zeroY).map((y) => `M${(y - 40) % 16 === 0 ? 128 : 134} ${y}H142`).join("")} width={1.2} />
        <Ink d={ticks.filter((y) => y > zeroY).map((y) => `M${(y - 40) % 16 === 0 ? 128 : 134} ${y}H142`).join("")} width={1.3} stroke={PIGMENT.blue} />
        <Ink d={`M120 ${zeroY}H142`} width={2.2} />
        <text x={124} y={zeroY - 4} fontSize={14} textAnchor="middle" fill={PIGMENT.ink} style={HAND}>0</text>
        {/* A sun above and a snowflake below, so the two ends read without numbers. */}
        <circle cx={92} cy={44} r={8} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1.3} />
        <Ink d="M92 30v-5M92 58v5M78 44h-5M106 44h5M82 34l-4-4M102 34l4-4M82 54l-4 4M102 54l4 4" width={1.3} />
        <Ink d="M92 132v24M81 138l22 12M81 150l22-12M88 132l4 4 4-4M88 156l4-4 4 4" width={1.4} stroke={PIGMENT.blue} />
        {label && (
          <>
            <Ink d={`M158 ${level}h40`} width={1.1} strokeDasharray="3 3" />
            <Note text={label} x={202} y={level + 6} size={20} room={92} anchor="start" />
          </>
        )}
      </>
    );
  },

  "mixing-bowl": ({ label }) => (
    <>
      <Ground x={150} y={189} rx={104} />
      {/* Two eggs waiting their turn on the left. */}
      <Wash color="white" d="M30 186c-8 0-12-6-10-14 2-10 8-16 13-15 6 1 10 8 10 16 0 8-5 13-13 13z" />
      <Ink d="M30 186c-8 0-12-6-10-14 2-10 8-16 13-15 6 1 10 8 10 16 0 8-5 13-13 13z" width={1.5} />
      <Wash color="ochre" opacity={0.45} d="M50 188c-7 0-10-5-8-12 2-8 7-13 11-12 5 1 8 7 8 13 0 7-4 11-11 11z" />
      <Ink d="M50 188c-7 0-10-5-8-12 2-8 7-13 11-12 5 1 8 7 8 13 0 7-4 11-11 11z" width={1.5} />
      {/* The wooden spoon, leaning out of the batter. */}
      <Tube d="M168 92L246 22" color="ochre" width={6} />
      {/* The bowl: a wide rim, a deep belly with a painted band, a foot. */}
      <Wash color="lemon" d={oval(150, 92, 86, 17)} />
      <Wash color="ochre" opacity={0.5} pool={false} d="M110 92c10-6 30-8 44-6s30 6 40 2" />
      <Ink d="M120 90c10 4 24 4 34 0M168 94c8 2 14 2 22 0" width={1.1} strokeOpacity={0.5} />
      <Wash color="teal" d="M64 92c0 48 36 86 86 86s86-38 86-86c-10 10-44 17-86 17s-76-7-86-17z" />
      <Wash color="white" opacity={0.85} pool={false} d="M74 128c22 10 50 14 76 14s54-4 76-14c-2 6-4 12-8 18-20 8-44 12-68 12s-48-4-68-12c-4-6-6-12-8-18z" />
      <Ink d="M64 92c0 48 36 86 86 86s86-38 86-86" />
      <Ink d={oval(150, 92, 86, 17)} />
      <Ink d="M74 128c22 10 50 14 76 14s54-4 76-14M82 146c20 8 44 12 68 12s48-4 68-12" width={1.1} />
      <Wash color="teal" d={oval(150, 182, 34, 5)} />
      <Ink d="M116 180c0 6 68 6 68 0" width={1.4} />
      {label ? <Note text={label} x={150} y={154} size={18} room={90} /> : <Ink d="M120 150h4M136 151h4M152 151h4M168 151h4" width={2} stroke={PIGMENT.red} />}
      <Ink d="M246 22l-4 4" width={1} />
      <Shine d="M82 108c4 16 12 28 24 38" />
    </>
  ),

  "juice-jug": ({ label }) => (
    <>
      <Ground x={160} y={189} rx={100} />
      {/* The juice inside the glass jug, with an orange slice floating. */}
      <Wash color="orange" opacity={0.75} d="M96 82c20 4 58 4 82 0 8 18 12 40 10 64-2 26-10 40-24 40h-56c-14 0-22-14-24-40-2-24 2-46 12-64z" />
      <Wash color="lemon" opacity={0.85} shift={0} d={oval(146, 84, 14, 4)} />
      <Ink d="M132 84a14 4 0 0 0 28 0M146 80v8M136 81l20 6M156 81l-20 6" width={0.9} strokeOpacity={0.6} />
      <Wash color="sky" opacity={0.18} pool={false} d="M94 38c-6-4-12-4-14 0 8 6 12 14 14 24-10 16-16 40-14 66 2 36 12 58 34 58h56c22 0 32-22 34-58 2-26-6-50-18-66 2-10 4-18 6-24z" />
      <Ink d="M94 38c-6-4-12-4-14 0 8 6 12 14 14 24-10 16-16 40-14 66 2 36 12 58 34 58h56c22 0 32-22 34-58 2-26-6-50-18-66 2-10 4-18 6-24zM94 38h104" />
      <Ink d="M96 82c20 4 58 4 82 0" width={1.2} stroke={PIGMENT.orange} />
      <Tube d="M200 70c30 0 36 30 30 54-4 16-14 22-26 24" color="sky" width={5} />
      {/* A paper label stuck on the front with the story's measure. */}
      {label && (
        <>
          <Wash color="paper" opacity={0.98} shift={0} d="M112 114h66v30h-66z" />
          <Ink d="M112 114h66v30h-66z" width={1.2} />
          <Note text={label} x={145} y={135} size={18} room={58} />
        </>
      )}
      <Shine d="M100 96c-6 20-6 44 0 64" />
      {/* A tumbler beside it, with a straw. */}
      <Wash color="orange" opacity={0.75} d="M240 140h34l-3 44h-28z" />
      <Wash color="sky" opacity={0.18} pool={false} d="M236 124h42l-5 62h-32z" />
      <Ink d="M236 124h42l-5 62h-32zM240 140h34" />
      <Ink d="M264 160l10-50 8-4" width={2.6} stroke={PIGMENT.red} />
    </>
  ),

  "paint-pots": ({ label }) => (
    <>
      <Ground x={152} y={189} rx={112} />
      <PaintTin cx={84} top={78} base={176} rx={34} color="red" />
      <PaintTin cx={220} top={92} base={178} rx={32} color="lemon" />
      {/* The lemon tin's lid, propped against it. */}
      <Wash color="grey" d="M252 186c-6-2-4-34 4-44 4-4 8 2 8 10 0 14-4 34-12 34z" />
      <Ink d="M252 186c-6-2-4-34 4-44 4-4 8 2 8 10 0 14-4 34-12 34z" />
      <PaintTin cx={150} top={110} base={184} rx={38} color="blue" open>
        {label && <Note text={label} x={154} y={157} size={18} room={52} />}
      </PaintTin>
      {/* A brush laid across the open tin, its bristles wet blue. */}
      <Tube d="M102 98L150 114" color="brown" width={5} />
      <Wash color="grey" d="M150 110l12 4-3 8-12-4z" />
      <Ink d="M150 110l12 4-3 8-12-4z" width={1.3} />
      <Wash color="blue" d="M162 114l16 6c2 2 0 6-2 6l-17-4z" />
      <Ink d="M162 114l16 6c2 2 0 6-2 6l-17-4" width={1.3} />
      <Wash color="blue" opacity={0.7} pool={false} d="M120 188c6-4 18-4 22 0-6 2-16 2-22 0z" />
    </>
  ),

  "soil-sacks": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={120} />
      {/* A full sack lying down at the back. */}
      <Wash color="green" d="M30 140c-4-14 4-22 18-22h96c12 0 18 6 16 20l-2 40c-1 8-6 10-14 10H44c-8 0-12-4-12-10z" />
      <Ink d="M30 140c-4-14 4-22 18-22h96c12 0 18 6 16 20l-2 40c-1 8-6 10-14 10H44c-8 0-12-4-12-10z" />
      <Ink d="M30 140l-6-8M32 178l-6 6M156 136l6-8M154 180l8 4" width={1.3} />
      <Ink d="M60 150c14 2 40 2 60 0" width={1.1} strokeOpacity={0.4} />
      {/* The open sack standing in front, its top rolled down over the soil. */}
      <Wash color="sap" d="M128 70c18-4 70-4 92 0l8 104c0 8-4 12-12 12h-80c-8 0-12-4-12-12z" />
      <Ink d="M128 70c18-4 70-4 92 0l8 104c0 8-4 12-12 12h-80c-8 0-12-4-12-12z" />
      <Wash color="brown" d="M130 72c12-18 76-20 88 0-20 6-66 6-88 0z" />
      <Ink d="M130 72c12-18 76-20 88 0" width={1.4} />
      <Ink d="M128 70c22 8 70 8 92 0M128 82c22 8 72 8 94 0" width={1.3} />
      <Dot x={160} y={62} r={1.4} color="stone" />
      <Dot x={180} y={58} r={1.4} color="stone" />
      <Dot x={196} y={64} r={1.4} color="stone" />
      {/* A trowel stuck in the soil. */}
      <Wash color="grey" d="M196 62l14-22c2-4 8-2 6 2l-10 24z" />
      <Ink d="M196 62l14-22c2-4 8-2 6 2l-10 24z" width={1.4} />
      <Tube d="M214 38l12-20" color="red" width={5} />
      {/* The sack's printed sprout, and the story's weight on the front. */}
      <Ink d="M175 128v-18" width={1.6} stroke={PIGMENT.green} />
      <Wash color="green" shift={0.5} d="M175 114c-10 0-14-6-14-12 8 0 14 4 14 12zM175 110c0-8 6-12 14-12 0 8-6 12-14 12z" />
      <Ink d="M160 130c10-2 20-2 30 0" width={1.3} />
      {label && <Note text={label} x={176} y={158} size={20} room={76} />}
      <Wash color="brown" opacity={0.7} pool={false} d="M226 186c6-6 20-8 30-2 4 2 2 4-2 4z" />
    </>
  ),

  "recipe-card": ({ label }) => (
    <>
      <Ground x={150} y={189} rx={90} />
      <Tilt deg={-3} cx={150} cy={150}>
        {/* An index card: a red rule at the top, blue lines below, a little cake drawn in the corner. */}
        <Wash color="paper" opacity={0.98} d="M60 28h180v130H60z" />
        <Ink d="M60 28h180v130H60z" />
        <Ink d="M64 62h172" width={1.4} stroke={PIGMENT.red} />
        <Ink d="M64 82h172M64 100h172M64 118h172M64 136h172" width={0.9} stroke={PIGMENT.blue} strokeOpacity={0.6} />
        {label ? <Note text={label} x={74} y={54} size={22} room={120} anchor="start" /> : <Ink d="M74 48c14-3 30 3 46 0s24-3 34 0" width={2} strokeOpacity={0.5} />}
        <Ink d="M74 78c8-1 16 1 26 0M74 96c10-1 20 1 34 0M74 114c8-1 14 1 22 0M74 132c12-1 24 1 38 0" width={1.3} strokeOpacity={0.6} />
        <Dot x={70} y={76} r={1.5} />
        <Dot x={70} y={94} r={1.5} />
        <Dot x={70} y={112} r={1.5} />
        <Dot x={70} y={130} r={1.5} />
        <Wash color="rose" d="M184 120h40v-18h-40z" />
        <Wash color="white" pool={false} d="M184 102c6-6 34-6 40 0v5c-6 4-34 4-40 0z" />
        <Ink d="M184 120h40v-18M184 102v18M184 102c6-6 34-6 40 0" width={1.3} />
        <Ink d="M204 96v-8" width={1.4} />
        <path d="M204 88c-3-3-2-6 0-8 2 2 3 5 0 8z" fill={PIGMENT.orange} />
      </Tilt>
      {/* A wooden block with a slot holding the card upright. */}
      <Wash color="brown" d="M104 152h92l6 36h-104z" />
      <Ink d="M104 152h92l6 36h-104zM110 160h80" />
      <Shine d="M110 170h40" opacity={0.4} />
    </>
  ),

  /* ----- Counting, chance and patterns ----- */

  dice: ({ label }) => {
    const pip = (x: number, y: number, k: string, squash = 1) => <ellipse key={k} cx={x} cy={y} rx={5} ry={5 * squash} fill={PIGMENT.ink} />;
    return (
      <>
        <Ground x={150} y={189} rx={108} />
        {/* A score pad propped behind the dice. */}
        {label && (
          <>
            <Wash color="paper" opacity={0.98} d="M112 34h80v90h-80z" />
            <Ink d="M112 34h80v90h-80z" />
            <Ink d="M118 34c-2-6 2-8 4-4M132 34c-2-6 2-8 4-4M146 34c-2-6 2-8 4-4M160 34c-2-6 2-8 4-4M174 34c-2-6 2-8 4-4" width={1.2} />
            <Note text={label} x={152} y={66} size={22} room={70} />
            <Ink d="M120 80h64M120 94h64" width={0.9} strokeOpacity={0.4} />
          </>
        )}
        {/* The big die: five on the front, three on top, two on the side. */}
        <Wash color="white" d="M44 112h82v76H44z" />
        <Wash color="stone" opacity={0.6} d="M44 112l20-16h82l-20 16z" />
        <Wash color="grey" opacity={0.55} d="M126 112l20-16v74l-20 18z" />
        <Ink d="M48 112h74c2 0 4 2 4 4v68c0 2-2 4-4 4H48c-2 0-4-2-4-4v-68c0-2 2-4 4-4zM44 112l20-16h80l2 2v70l-20 20M126 112l20-16" />
        {[[62, 130], [108, 130], [85, 150], [62, 170], [108, 170]].map(([x, y]) => pip(x, y, `f${x}${y}`))}
        {[[66, 108], [95, 104], [124, 100]].map(([x, y]) => pip(x, y, `t${x}${y}`, 0.45))}
        {pip(132, 124, "s1", 1.2)}
        {pip(140, 164, "s2", 1.2)}
        {/* The small red die, tumbled onto a corner. */}
        <Tilt deg={14} cx={214} cy={150}>
          <Wash color="red" d="M184 124h58v58h-58z" />
          <Wash color="rose" opacity={0.7} d="M184 124l14-12h58l-14 12z" />
          <Ink d="M187 124h52c2 0 3 1 3 3v52c0 2-1 3-3 3h-52c-2 0-3-1-3-3v-52c0-2 1-3 3-3zM184 124l14-12h58v58l-14 12M242 124l14-12" />
          {[[198, 138], [213, 153], [228, 168]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={4.5} fill={PIGMENT.white} />
          ))}
          <ellipse cx={220} cy={118} rx={4.5} ry={2} fill={PIGMENT.white} />
        </Tilt>
      </>
    );
  },

  spinner: ({ label }) => {
    const colors: Pigment[] = ["red", "lemon", "blue", "sap", "orange", "violet"];
    const cx = 150;
    const cy = 86;
    const r = 70;
    return (
      <>
        <Ground x={150} y={189} rx={70} />
        {/* The stand: a leg behind the disc and a plate on the ground. */}
        <Wash color="brown" d="M144 150h12v24h-12z" />
        <Ink d="M144 150v24M156 150v24" />
        <Wash color="brown" d="M96 172h108c4 0 6 2 6 6v6c0 4-2 6-6 6H96c-4 0-6-2-6-6v-6c0-4 2-6 6-6z" />
        <Ink d="M96 172h108c4 0 6 2 6 6v6c0 4-2 6-6 6H96c-4 0-6-2-6-6v-6c0-4 2-6 6-6z" />
        {label && <Note text={label} x={150} y={186} size={17} room={104} color="white" />}
        {/* Six equal slices of colour, each a fair chance. */}
        {colors.map((color, i) => {
          const [x1, y1] = polar(cx, cy, r, -90 + i * 60);
          const [x2, y2] = polar(cx, cy, r, -30 + i * 60);
          return <path key={color} d={`M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`} fill={PIGMENT[color]} fillOpacity={0.85} stroke={PIGMENT.ink} strokeWidth={1.2} strokeLinejoin="round" />;
        })}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={PIGMENT.ink} strokeWidth={2.2} />
        <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke={PIGMENT.ink} strokeWidth={1} strokeOpacity={0.4} />
        {/* The arrow, mid-spin, pointing between two slices. */}
        <Tilt deg={-50} cx={cx} cy={cy}>
          <path d={`M${cx - 6} ${cy + 16}L${cx - 4} ${cy - 40}L${cx - 11} ${cy - 40}L${cx} ${cy - 58}L${cx + 11} ${cy - 40}L${cx + 4} ${cy - 40}L${cx + 6} ${cy + 16}Z`} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.6} strokeLinejoin="round" />
        </Tilt>
        <circle cx={cx} cy={cy} r={6} fill={PIGMENT.grey} stroke={PIGMENT.ink} strokeWidth={1.4} />
        <Ink d="M218 40c8 10 10 22 8 34M222 36l-4 4 6 2" width={1.4} strokeOpacity={0.6} />
        <Shine d="M100 50c8-10 20-18 32-20" opacity={0.5} />
      </>
    );
  },

  "counter-bag": ({ label }) => {
    const spilled: [number, number, Pigment][] = [[186, 182, "red"], [210, 186, "blue"], [234, 180, "lemon"], [258, 186, "sap"], [222, 172, "red"], [276, 178, "blue"]];
    return (
      <>
        <Ground x={160} y={189} rx={116} />
        {/* A cloth bag pulled shut with a cord, plump with counters. */}
        <Wash color="violet" opacity={0.7} d="M100 54c8 4 22 4 32 0l2 10c18 6 40 26 42 60 2 40-10 62-46 62h-24c-36 0-48-22-46-62 2-34 24-54 42-60z" />
        <Ink d="M100 54c8 4 22 4 32 0l2 10c18 6 40 26 42 60 2 40-10 62-46 62h-24c-36 0-48-22-46-62 2-34 24-54 42-60z" />
        <Ink d="M98 64c10 4 26 4 36 0" width={2.4} stroke={PIGMENT.ochre} />
        {/* The frilled neck above the cord. */}
        <Wash color="violet" opacity={0.7} d="M90 40c6 4 10-4 16 0s10-4 16 0 10-4 16 0l-6 14c-8 4-22 4-32 0z" />
        <Ink d="M90 40c6 4 10-4 16 0s10-4 16 0 10-4 16 0l-6 14c-8 4-22 4-32 0z" width={1.5} />
        <Ink d="M104 92c-6 20-6 50 2 76M124 90c4 26 4 56-4 82" width={1.1} strokeOpacity={0.45} />
        {/* The cord's ends, one with the tag on it. */}
        <Ink d="M134 64c10 6 14 14 12 24M134 64c14 2 22 8 26 16" width={1.6} stroke={PIGMENT.ochre} />
        {label && <HangingTag x={70} y={64} label={label} angle={-4} />}
        {label && <Ink d="M98 64c-12-4-22-4-28 0" width={1.6} stroke={PIGMENT.ochre} />}
        {/* Counters that rolled out: flat discs, and one stood on its edge. */}
        {spilled.map(([x, y, color]) => (
          <g key={`${x}-${y}`}>
            <Wash color={color} opacity={0.95} shift={0.4} d={oval(x, y, 11, 4)} />
            <Ink d={oval(x, y, 11, 4)} width={1.3} />
            <Ink d={oval(x, y, 6, 2)} width={0.8} strokeOpacity={0.5} />
          </g>
        ))}
        <Wash color="lemon" d={oval(196, 166, 4, 11)} />
        <Ink d={oval(196, 166, 4, 11)} width={1.3} />
      </>
    );
  },

  "bar-chart": ({ label }) => {
    const bars: [number, Pigment][] = [[48, "red"], [82, "blue"], [34, "lemon"], [64, "sap"]];
    return (
      <>
        <Ground x={150} y={189} rx={100} />
        {/* An easel: two front legs and one at the back. */}
        <Ink d="M150 20l40 170" width={4} stroke={PIGMENT.brown} />
        <Tube d="M90 30L64 188M210 30l26 158" color="brown" width={4} />
        {/* The chart paper clipped to the board. */}
        <Wash color="paper" opacity={0.98} d="M54 18h192v134H54z" />
        <Ink d="M54 18h192v134H54z" />
        <Wash color="brown" d="M48 150h204v8H48z" />
        <Ink d="M48 150h204v8H48z" width={1.4} />
        {label && <Note text={label} x={160} y={38} size={18} room={160} />}
        <Ink d="M86 132h22M86 112h-3M86 92h-3M86 72h-3M86 52h-3" width={1.2} />
        <Ink d="M86 112h150M86 92h150M86 72h150M86 52h150" width={0.8} strokeOpacity={0.3} strokeDasharray="3 4" />
        {bars.map(([h, color], i) => {
          const x = 98 + i * 34;
          return (
            <g key={color}>
              <Wash color={color} d={handBox(x, 132 - h, 24, h, 0.7)} />
              <Ink d={`M${x} 132V${132 - h}h24V132`} width={1.4} />
            </g>
          );
        })}
        <Ink d="M86 46v86h152" width={1.8} />
        <Ink d="M83 50l3-5 3 5M234 129l5 3-5 3" width={1.4} />
      </>
    );
  },

  scoreboard: ({ label }) => (
    <>
      <Ground x={150} y={189} rx={100} />
      <Wash color="brown" d="M68 140h10v48H68zM222 140h10v48h-10z" />
      <Ink d="M68 140v48M78 140v48M222 140v48M232 140v48" />
      {/* A green board with a name strip, two flip-number panels and a row of lamps. */}
      <Wash color="green" d={handBox(40, 22, 220, 122, 1.2)} />
      <Ink d={handBox(40, 22, 220, 122, 1.2)} />
      <Wash color="paper" opacity={0.98} shift={0} d="M60 30h180v24H60z" />
      <Ink d="M60 30h180v24H60z" width={1.3} />
      {label && <Note text={label} x={150} y={48} size={17} room={170} />}
      {[60, 160].map((x, i) => (
        <g key={x}>
          <Wash color="white" opacity={0.95} shift={0} d={`M${x} 64h80v62h-80z`} />
          <Ink d={`M${x} 64h80v62h-80zM${x} 95h80`} width={1.4} />
          <text x={x + 40} y={117} fontSize={50} textAnchor="middle" fill={PIGMENT.ink} style={HAND}>
            {i === 0 ? 3 : 2}
          </text>
          <Wash color={i === 0 ? "red" : "blue"} shift={0} d={`M${x + 6} 132h68v6h-68z`} />
        </g>
      ))}
      {[52, 248].map((x) => (
        <circle key={x} cx={x} cy={96} r={5} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1.2} />
      ))}
    </>
  ),

  "number-cards": ({ label }) => {
    const faces: { x: number; tilt: number; digit: string; color: Pigment }[] = [
      { x: 48, tilt: -5, digit: "3", color: "red" },
      { x: 104, tilt: 2, digit: "8", color: "blue" },
      { x: 160, tilt: -2, digit: "5", color: "sap" },
    ];
    return (
      <>
        <Ground x={150} y={189} rx={116} />
        {faces.map(({ x, tilt, digit, color }) => (
          <Tilt key={x} deg={tilt} cx={x + 27} cy={160}>
            <Wash color="paper" opacity={0.98} d={handBox(x, 56, 54, 104, 0.8)} />
            <Ink d={handBox(x, 56, 54, 104, 0.8)} />
            <Ink d={`M${x + 5} 61h44v94h-44z`} width={0.9} strokeOpacity={0.4} />
            <text x={x + 27} y={126} fontSize={56} textAnchor="middle" fill={PIGMENT[color]} style={HAND}>
              {digit}
            </text>
          </Tilt>
        ))}
        {/* The fourth card shows the story's number, or lies face down if there is none. */}
        <Tilt deg={4} cx={243} cy={160}>
          <Wash color={label ? "paper" : "violet"} opacity={label ? 0.98 : 0.8} d={handBox(216, 56, 54, 104, 0.8)} />
          <Ink d={handBox(216, 56, 54, 104, 0.8)} />
          {label ? (
            <Note text={label} x={243} y={118} size={36} room={46} />
          ) : (
            <Ink d="M222 62l42 42M222 90l42 42M222 118l36 36M236 62l28 28M250 62l14 14M264 62l-42 42M264 90l-42 42M264 118l-36 36M250 62l-28 28M236 62l-14 14" width={1} strokeOpacity={0.5} />
          )}
        </Tilt>
        {/* The wooden rack the cards stand in. */}
        <Wash color="brown" d="M34 156h236l6 32H28z" />
        <Ink d="M34 156h236l6 32H28zM36 164h232" />
        <Shine d="M44 172h80" opacity={0.35} />
      </>
    );
  },

  "balance-scale": ({ label }) => {
    const panLeft = 64;
    const panRight = 236;
    const panY = 120;
    const pan = (cx: number) => `M${cx - 38} ${panY}c4 10 18 14 38 14s34-4 38-14z`;
    const cube = (x: number, y: number, k: string) => (
      <g key={k}>
        <Wash color="ochre" shift={0.6} d={`M${x} ${y}h14v14h-14z`} />
        <Ink d={`M${x} ${y}h14v14h-14z`} width={1.3} />
      </g>
    );
    return (
      <>
        <Ground x={150} y={189} rx={104} />
        {/* The beam lies dead level: both sides weigh the same. */}
        <Tube d="M150 172V46" color="stone" width={5} />
        <Wash color="brown" d="M104 162h92l10 26H94z" />
        <Ink d="M104 162h92l10 26H94z" />
        {label && <Note text={label} x={150} y={182} size={18} room={96} color="white" />}
        <Tube d={`M${panLeft} 46H${panRight}`} color="ochre" width={5} />
        <circle cx={150} cy={46} r={7} fill={PIGMENT.ochre} stroke={PIGMENT.ink} strokeWidth={1.6} />
        {/* The pointer standing straight up over its little scale. */}
        <Ink d="M150 40V18" width={2} stroke={PIGMENT.red} />
        <Ink d="M138 22c8-6 16-6 24 0M150 14v4" width={1.2} />
        {[panLeft, panRight].map((cx) => (
          <g key={cx}>
            <Ink d={`M${cx} 46L${cx - 36} ${panY}M${cx} 46L${cx + 36} ${panY}M${cx} 46V${panY}`} width={1} strokeOpacity={0.7} />
            <circle cx={cx} cy={46} r={3} fill={PIGMENT.ink} />
          </g>
        ))}
        {/* Left: the unknown, a wrapped parcel, with two blocks. Right: five blocks. */}
        <Wash color="violet" opacity={0.85} d="M34 88h32v32H34z" />
        <Ink d="M34 88h32v32H34zM50 88v32" />
        <Ink d="M50 88c-6-8-12-8-12-3 0 4 8 3 12 3 4 0 12 1 12-3 0-5-6-5-12 3" width={1.3} />
        {cube(70, 106, "l1")}
        {cube(76, 92, "l2")}
        {cube(208, 106, "r1")}
        {cube(222, 106, "r2")}
        {cube(236, 106, "r3")}
        {cube(215, 92, "r4")}
        {cube(229, 92, "r5")}
        {[panLeft, panRight].map((cx) => (
          <g key={`pan${cx}`}>
            <Wash color="stone" d={pan(cx)} />
            <Ink d={pan(cx)} />
          </g>
        ))}
      </>
    );
  },

  "stacked-cups": ({ label }) => {
    const nested = 7;
    const lip = 9;
    const cupHeight = 44;
    const pyramid: [number, number][] = [[202, 152], [236, 152], [270, 152], [219, 116], [253, 116], [236, 80]];
    return (
      <>
        <Ground x={160} y={189} rx={118} />
        {/* Cups nested in a tower: each one adds only its lip to the height. Drawn top cup first, as the lower cups' rims sit in front. */}
        {Array.from({ length: nested }, (_, i) => nested - 1 - i).map((k) => (
          <Cup key={k} cx={70} top={188 - cupHeight - k * lip} height={cupHeight} rim={24} foot={17} color="red" />
        ))}
        {/* The height of the tower, measured beside it. */}
        {label && (
          <>
            <Ink d={`M112 ${188 - cupHeight - (nested - 1) * lip}V186M106 ${188 - cupHeight - (nested - 1) * lip}h12M106 186h12`} width={1.2} />
            <Note text={label} x={124} y={124} size={18} room={58} anchor="start" />
          </>
        )}
        {/* The same cups built into a pyramid. */}
        {pyramid.map(([x, top]) => (
          <Cup key={`${x}-${top}`} cx={x} top={top} height={36} rim={17} foot={12} color="sky" />
        ))}
      </>
    );
  },

  staircase: ({ label }) => {
    const size = 28;
    const depth = { x: 12, y: -10 };
    const left = 66;
    const floor = 186;
    const columns = [1, 2, 3, 4, 5];
    const tint: Pigment[] = ["lemon", "ochre", "orange", "red", "rose"];
    return (
      <>
        <Ground x={150} y={189} rx={106} />
        {columns.map((blocks, i) => {
          const x = left + i * size;
          const top = floor - blocks * size;
          const front = `M${x} ${top}h${size}v${blocks * size}h-${size}z`;
          const lid = `M${x} ${top}l${depth.x} ${depth.y}h${size}l-${depth.x} ${-depth.y}z`;
          const side = `M${x + size} ${top}l${depth.x} ${depth.y}v${blocks * size}l-${depth.x} ${-depth.y}z`;
          return (
            <g key={blocks}>
              {i === columns.length - 1 && (
                <>
                  <Wash color={tint[i]} opacity={0.6} d={side} />
                  <Ink d={side} />
                </>
              )}
              <Wash color={tint[i]} d={front} />
              <Wash color={tint[i]} opacity={0.5} d={lid} />
              <Ink d={`${front}${lid}`} />
              {Array.from({ length: blocks - 1 }, (_, b) => (
                <Ink key={b} d={`M${x} ${top + (b + 1) * size}h${size}`} width={1.1} strokeOpacity={0.7} />
              ))}
            </g>
          );
        })}
        {/* A little flag planted on the top step. */}
        <Ink d={`M${left + 4 * size + 18} ${floor - 5 * size - 4}v-26`} width={1.4} />
        <path d={`M${left + 4 * size + 18} ${floor - 5 * size - 30}l16 5-16 5z`} fill={PIGMENT.sap} stroke={PIGMENT.ink} strokeWidth={1.1} strokeLinejoin="round" />
        {label && (
          <>
            <Ink d={`M232 ${floor - 5 * size}V${floor}M226 ${floor - 5 * size}h12M226 ${floor}h12`} width={1.2} />
            <Note text={label} x={244} y={122} size={20} room={52} anchor="start" />
          </>
        )}
      </>
    );
  },

  "snail-wall": ({ label }) => {
    const courses = Array.from({ length: 12 }, (_, i) => 30 + i * 13);
    return (
      <>
        <Ground x={196} y={189} rx={80} />
        {/* A garden wall of brick courses, every other one offset by half a brick, with a stone coping. */}
        <Wash color="red" opacity={0.65} d="M156 30h90v158h-90z" />
        {courses.map((y, row) => (
          <Ink key={y} d={`M156 ${y}h90${Array.from({ length: 4 }, (_, b) => `M${156 + (row % 2 ? 11 : 22) + b * 22} ${y}v13`).join("")}`} width={1} strokeOpacity={0.55} />
        ))}
        <Ink d="M156 30h90v158h-90z" />
        <Wash color="stone" d="M150 20h102v10H150z" />
        <Ink d="M150 20h102v10H150z" />
        {/* The snail on the wall's face, heading up, its silver trail below. */}
        <Ink d="M213 186c-1-14 1-28 0-42" width={4} stroke={PIGMENT.white} strokeOpacity={0.6} />
        <g transform="translate(212 142) scale(1.4) translate(-201 -130)" style={{ transformOrigin: "0 0" }}>
        <Tilt deg={-90} cx={201} cy={130}>
          <Wash color="sap" opacity={0.85} d="M201 130c0-4 4-6 10-6h36c6 0 9-4 10-9 1-3 4-4 6-2 1 2 0 6-1 9-3 6-8 10-16 10h-40c-3 0-5-1-5-2z" />
          <Ink d="M201 130c0-4 4-6 10-6h36c6 0 9-4 10-9 1-3 4-4 6-2 1 2 0 6-1 9-3 6-8 10-16 10h-40c-3 0-5-1-5-2z" />
          <Ink d="M259 113c0-5-1-8-3-11M263 113c1-5 3-8 5-10" width={1.3} />
          <Dot x={256} y={101} r={1.8} />
          <Dot x={268} y={102} r={1.8} />
          <Wash color="ochre" d="M210 124c-6-8-4-22 6-27 11-6 25-2 29 8 4 10-1 19-10 19z" />
          <Ink d="M210 124c-6-8-4-22 6-27 11-6 25-2 29 8 4 10-1 19-10 19z" />
          <Ink d="M235 124c7-2 10-9 7-15-2-7-11-10-18-7-7 3-8 12-4 16 3 4 9 4 12 1 3-3 2-8-2-9" width={1.5} />
        </Tilt>
        </g>
        {/* Up by day, back a little by night. */}
        <Ink d="M262 150c6-14 6-30 0-44M256 112l6-8 6 8" width={2} stroke={PIGMENT.sap} />
        <Ink d="M274 104c4 8 4 18 0 26M268 124l6 8 6-8" width={2} stroke={PIGMENT.blue} />
        {/* The wall's height, measured beside it. */}
        {label && (
          <>
            <Ink d="M138 20V188M132 20h12M132 188h12" width={1.2} />
            <Note text={label} x={128} y={110} size={20} room={110} anchor="end" />
          </>
        )}
        <path d={`${grass(150, 189)}${grass(240, 189)}`} fill="none" stroke={PIGMENT.sap} strokeWidth={1.6} strokeLinecap="round" />
      </>
    );
  },
};
