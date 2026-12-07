import { memo, type ReactNode } from "react";
import { FONT_STACKS } from "../fonts";
import { glint, star } from "./geometry";
import type { Inks } from "./inks";
import { CardBack } from "./Props";

/*
 * The deck for 21 Cards: twenty-one curiosities from a magician's trunk (and
 * six more for the 27-card version), our own designs, each a cream picture stamped on a disc of one of the seven
 * card inks. No suits and no numbers, so nobody needs to know a real deck to
 * remember the card they chose.
 */

export const PICTURE_CARD = { w: 96, h: 136 };

export const CURIOSITIES = [
  "Top Hat",
  "Rabbit",
  "Dove",
  "Moon",
  "Sun",
  "Key",
  "Teacup",
  "Crown",
  "Owl",
  "Fish",
  "Anchor",
  "Rose",
  "Lantern",
  "Bell",
  "Kite",
  "Pocket Watch",
  "Umbrella",
  "Cat",
  "Balloon",
  "Wand",
  "Ship",
  // Six more for the 27-card version.
  "Feather",
  "Compass",
  "Hourglass",
  "Mushroom",
  "Snail",
  "Acorn",
] as const;

export type Curiosity = (typeof CURIOSITIES)[number];

/** The colours an icon is drawn in: ink lines, a cream body and a gold detail, on the card's own ink. */
type Palette = { ink: string; body: string; gold: string; ground: string };

const line = (p: Palette) => ({ stroke: p.ink, strokeWidth: 2.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });

/** A thick line with an ink edge: a stroke of ink under a narrower stroke of colour. */
function Bar({ d, p, colour, width }: { d: string; p: Palette; colour: string; width: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={p.ink} strokeWidth={width + 4.4} />
      <path d={d} stroke={colour} strokeWidth={width} />
    </g>
  );
}

/** Each curiosity, drawn in a box 48 wide centred on the origin. */
const ICONS: Record<Curiosity, (p: Palette) => ReactNode> = {
  "Top Hat": (p) => (
    <g {...line(p)}>
      <path d="M-12 12V-15Q-12 -19 -8 -19H8Q12 -19 12 -15V12Z" fill={p.body} />
      <rect x={-12} y={2} width={24} height={6} fill={p.gold} />
      <ellipse cy={13} rx={21} ry={5} fill={p.body} />
      <path d="M-8 -14V-2" stroke={p.ground} strokeWidth={2} opacity={0.5} />
    </g>
  ),
  Rabbit: (p) => (
    <g {...line(p)}>
      <ellipse cx={-7} cy={-11} rx={5} ry={13} transform="rotate(-14 -7 -11)" fill={p.body} />
      <ellipse cx={7} cy={-11} rx={5} ry={13} transform="rotate(14 7 -11)" fill={p.body} />
      <path d="M-7 -19V-6M7 -19V-6" stroke={p.gold} strokeWidth={2.4} transform="translate(0 2)" />
      <circle cy={8} r={13} fill={p.body} />
      <circle cx={-5} cy={5} r={1.9} fill={p.ink} />
      <circle cx={5} cy={5} r={1.9} fill={p.ink} />
      <path d="M-2.5 10h5l-2.5 3Z" fill={p.gold} />
      <path d="M-4 12l-11 -1M-4 14l-10 3M4 12l11 -1M4 14l10 3" strokeWidth={1.4} />
    </g>
  ),
  Dove: (p) => (
    <g {...line(p)}>
      <path d="M-21 2Q-12 -4 -2 0Q6 -2 10 -6L20 -9L16 -2Q16 10 2 13Q-12 15 -17 8L-23 9Z" fill={p.body} />
      <path d="M-4 1Q0 -16 12 -21Q12 -6 4 4Z" fill={p.body} />
      <path d="M-1 -4Q3 -12 9 -15" strokeWidth={1.6} />
      <path d="M20 -9l4 1l-4 2" fill={p.gold} />
      <circle cx={14} cy={-5} r={1.6} fill={p.ink} />
      <path d="M-22 6l-3 -4M-22 8l-4 1" strokeWidth={1.8} />
    </g>
  ),
  Moon: (p) => (
    <g {...line(p)}>
      <path d="M6 -20A20 20 0 1 0 6 20A15 15 0 1 1 6 -20Z" fill={p.body} transform="translate(-4 0)" />
      <path d={star(13, -9, 6, 2.6)} fill={p.gold} />
      <path d={star(16, 10, 3.6, 1.6)} fill={p.gold} />
      <circle cx={-12} cy={-2} r={1.6} fill={p.ink} />
      <path d="M-14 6q3 3 6 1" strokeWidth={1.6} fill="none" />
    </g>
  ),
  Sun: (p) => (
    <g {...line(p)}>
      <path d={star(0, 0, 23, 15, 12, 0)} fill={p.gold} />
      <circle r={13} fill={p.body} />
      <circle cx={-4.5} cy={-2} r={1.7} fill={p.ink} />
      <circle cx={4.5} cy={-2} r={1.7} fill={p.ink} />
      <path d="M-5 4q5 5 10 0" fill="none" />
    </g>
  ),
  Key: (p) => (
    <g {...line(p)} transform="rotate(-30)">
      <circle cx={-13} r={10} fill={p.gold} />
      <circle cx={-13} r={4} fill={p.ground} />
      <rect x={-4} y={-3} width={27} height={6} rx={2} fill={p.gold} />
      <path d="M15 3v7h4v-7M8 3v5h4v-5" fill={p.gold} />
    </g>
  ),
  Teacup: (p) => (
    <g {...line(p)}>
      <path d="M-6 -12q-3 -4 0 -8M2 -12q-3 -4 0 -8" stroke={p.body} strokeWidth={2.2} fill="none" />
      <Bar d="M11 -2Q21 -2 19 6Q17 10 10 8" p={p} colour={p.body} width={3} />
      <path d="M-16 -6H12V2Q12 13 -2 13Q-16 13 -16 2Z" fill={p.body} />
      <path d="M-14 -1H10" stroke={p.gold} strokeWidth={2.4} />
      <ellipse cy={15} rx={21} ry={4.5} fill={p.gold} />
    </g>
  ),
  Crown: (p) => (
    <g {...line(p)}>
      <path d="M-20 8L-21 -12L-10 0L0 -18L10 0L21 -12L20 8Z" fill={p.gold} />
      <rect x={-20} y={8} width={40} height={8} rx={2} fill={p.body} />
      <circle cx={-21} cy={-13} r={2.6} fill={p.body} />
      <circle cx={0} cy={-19} r={2.6} fill={p.body} />
      <circle cx={21} cy={-13} r={2.6} fill={p.body} />
      <circle cx={0} cy={12} r={2.4} fill={p.ground} />
      <circle cx={-11} cy={12} r={1.8} fill={p.ground} />
      <circle cx={11} cy={12} r={1.8} fill={p.ground} />
    </g>
  ),
  Owl: (p) => (
    <g {...line(p)}>
      <path d="M-15 -12L-13 -22L-6 -15M15 -12L13 -22L6 -15" fill={p.body} />
      <ellipse cy={3} rx={16} ry={19} fill={p.body} />
      <path d="M-11 9q4 4 0 8M0 11q4 4 0 8M11 9q-4 4 0 8" strokeWidth={1.4} fill="none" />
      <circle cx={-7} cy={-5} r={7} fill={p.gold} />
      <circle cx={7} cy={-5} r={7} fill={p.gold} />
      <circle cx={-7} cy={-5} r={3} fill={p.ink} />
      <circle cx={7} cy={-5} r={3} fill={p.ink} />
      <path d="M-2 1h4l-2 4Z" fill={p.gold} />
      <path d="M-6 21h4M2 21h4" stroke={p.gold} strokeWidth={3} />
    </g>
  ),
  Fish: (p) => (
    <g {...line(p)}>
      <path d="M13 0L23 -10V10Z" fill={p.gold} />
      <path d="M-21 0Q-6 -16 14 0Q-6 16 -21 0Z" fill={p.body} />
      <path d="M-4 -6q3 6 0 12M3 -6q3 6 0 12" strokeWidth={1.4} fill="none" />
      <circle cx={-13} cy={-2} r={2} fill={p.ink} />
      <path d="M-6 -11L0 -18L4 -9" fill={p.gold} />
    </g>
  ),
  Anchor: (p) => (
    <g>
      <Bar d="M0 -13V17" p={p} colour={p.body} width={4.6} />
      <Bar d="M-10 -9H10" p={p} colour={p.body} width={4} />
      <Bar d="M-17 5Q-15 18 0 18Q15 18 17 5" p={p} colour={p.body} width={4} />
      <circle cy={-18} r={4.6} fill="none" stroke={p.ink} strokeWidth={6} />
      <circle cy={-18} r={4.6} fill="none" stroke={p.gold} strokeWidth={2.4} />
      <path d="M-21 8l4 -8l4 6ZM21 8l-4 -8l-4 6Z" fill={p.body} stroke={p.ink} strokeWidth={2} strokeLinejoin="round" />
    </g>
  ),
  Rose: (p) => (
    <g {...line(p)}>
      <Bar d="M0 4V22" p={p} colour={p.gold} width={2.6} />
      <path d="M0 14Q-12 8 -16 14Q-8 20 0 14ZM0 18Q12 12 16 18Q8 24 0 18Z" fill={p.gold} />
      <circle cy={-6} r={13} fill={p.body} />
      <path d="M0 -6q4 -4 0 -7q-6 0 -6 6q0 7 8 7q8 0 8 -9" fill="none" strokeWidth={1.8} />
      <path d="M-11 -12q-4 8 4 14M11 -13q4 8 -2 15" fill="none" strokeWidth={1.6} />
    </g>
  ),
  Lantern: (p) => (
    <g {...line(p)}>
      <circle cy={-21} r={3.6} fill="none" />
      <path d="M-9 -12L-5 -17H5L9 -12Z" fill={p.gold} />
      <rect x={-11} y={-12} width={22} height={26} rx={4} fill={p.body} />
      <path d="M0 -6Q6 2 0 8Q-6 2 0 -6Z" fill={p.gold} />
      <path d="M-11 1H11M-4 -12V14M4 -12V14" strokeWidth={1.2} opacity={0.6} />
      <path d="M-12 14H12L9 19H-9Z" fill={p.gold} />
    </g>
  ),
  Bell: (p) => (
    <g {...line(p)}>
      <circle cy={-19} r={3.2} fill="none" />
      <path d="M-16 10Q-15 -15 0 -16Q15 -15 16 10Z" fill={p.gold} />
      <rect x={-19} y={9} width={38} height={5} rx={2.4} fill={p.body} />
      <circle cy={17} r={4} fill={p.body} />
      <path d="M-8 -6Q-9 2 -10 6" stroke={p.body} strokeWidth={2.6} />
    </g>
  ),
  Kite: (p) => (
    <g {...line(p)}>
      <path d="M2 8Q-7 13 0 17Q7 21 -3 25" fill="none" strokeWidth={1.8} />
      <path d="M-2 14.5l-6 -3.6v7.2ZM-2 14.5l6 -3.6v7.2Z" fill={p.gold} strokeWidth={1.4} />
      <path d="M2 -22L17 -6L2 8L-13 -6Z" fill={p.body} />
      <path d="M2 -22L17 -6L2 -6Z" fill={p.gold} />
      <path d="M2 -22V8M-13 -6H17" strokeWidth={1.4} />
    </g>
  ),
  "Pocket Watch": (p) => (
    <g {...line(p)}>
      <circle cy={-20} r={3.4} fill="none" />
      <rect x={-3.5} y={-17} width={7} height={5} rx={1.4} fill={p.gold} />
      <circle cy={3} r={18} fill={p.gold} />
      <circle cy={3} r={14} fill={p.body} />
      {[0, 3, 6, 9].map((h) => {
        const a = (h / 12) * Math.PI * 2;
        return <path key={h} d={`M${(Math.sin(a) * 10).toFixed(1)} ${(3 - Math.cos(a) * 10).toFixed(1)}L${(Math.sin(a) * 12.5).toFixed(1)} ${(3 - Math.cos(a) * 12.5).toFixed(1)}`} strokeWidth={1.6} />;
      })}
      <path d="M0 3V-6M0 3L6 7" strokeWidth={2} />
      <circle cy={3} r={1.6} fill={p.ink} />
    </g>
  ),
  Umbrella: (p) => (
    <g {...line(p)}>
      <Bar d="M0 -4V15Q0 20 -5 20Q-9 20 -9 16" p={p} colour={p.gold} width={2.6} />
      <path d="M-22 -2Q-22 -20 0 -20Q22 -20 22 -2Q16 -7 11 -2Q5 -7 0 -2Q-5 -7 -11 -2Q-16 -7 -22 -2Z" fill={p.body} />
      <path d="M0 -20Q-6 -12 -11 -2M0 -20Q6 -12 11 -2" fill="none" strokeWidth={1.4} />
      <path d="M-1.5 -23h3" stroke={p.gold} strokeWidth={3} />
    </g>
  ),
  Cat: (p) => (
    <g {...line(p)}>
      <path d="M-15 14Q-19 -2 -14 -8L-16 -21L-5 -13Q0 -15 5 -13L16 -21L14 -8Q19 -2 15 14Q0 20 -15 14Z" fill={p.body} />
      <path d="M-13 -17l3 5M13 -17l-3 5" stroke={p.gold} strokeWidth={2.4} />
      <path d="M-11 -1Q-7 -6 -3 -1Q-7 3 -11 -1ZM11 -1Q7 -6 3 -1Q7 3 11 -1Z" fill={p.gold} strokeWidth={1.6} />
      <path d="M-7 -4V2M7 -4V2" strokeWidth={1.8} />
      <path d="M-2 5h4l-2 2.6Z" fill={p.ink} />
      <path d="M-4 9l-13 -1M-4 11l-12 3M4 9l13 -1M4 11l12 3" strokeWidth={1.2} />
    </g>
  ),
  Balloon: (p) => (
    <g {...line(p)}>
      <path d="M-6 12L-5 17M6 12L5 17" strokeWidth={1.4} />
      <rect x={-6} y={16} width={12} height={7} rx={1.6} fill={p.gold} />
      <path d="M0 -23Q19 -23 19 -5Q19 7 6 12H-6Q-19 7 -19 -5Q-19 -23 0 -23Z" fill={p.body} />
      <path d="M0 -23Q-8 -10 -6 12M0 -23Q8 -10 6 12" fill="none" strokeWidth={1.6} />
      <path d="M0 -23Q-8 -10 -6 12H6Q8 -10 0 -23Z" fill={p.gold} opacity={0.85} />
      <path d="M-18 -6H18" strokeWidth={1.4} />
    </g>
  ),
  Wand: (p) => (
    <g>
      <Bar d="M-17 17L8 -8" p={p} colour={p.ink} width={4} />
      <path d="M-17 17L-12 12" stroke={p.body} strokeWidth={4} strokeLinecap="round" />
      <path d={star(11, -11, 11, 4.6)} fill={p.gold} stroke={p.ink} strokeWidth={2.2} strokeLinejoin="round" />
      <path d={glint(-6, -14, 5)} fill={p.body} />
      <path d={glint(16, 9, 4)} fill={p.body} />
    </g>
  ),
  Ship: (p) => (
    <g {...line(p)}>
      <path d="M-1 -22V8" strokeWidth={2.2} />
      <path d="M1 -20L17 4H1Z" fill={p.body} />
      <path d="M-3 -14L-15 4H-3Z" fill={p.body} />
      <path d="M-1 -22l8 3l-8 3" fill={p.gold} />
      <path d="M-21 7H21L15 17H-15Z" fill={p.gold} />
      <path d="M-22 21q4 -3 8 0t8 0t8 0t8 0t8 0" fill="none" stroke={p.body} strokeWidth={2} />
    </g>
  ),
  Feather: (p) => (
    <g {...line(p)}>
      <path d="M-15 20Q-6 4 4 -6Q14 -16 18 -22Q20 -8 12 4Q4 14 -8 16Z" fill={p.body} />
      <path d="M-18 23L10 -10" strokeWidth={2} />
      <path d="M-4 8l-6 -3M2 1l-6 -4M8 -6l-5 -4M0 11l5 2M6 4l5 2M11 -3l5 1" strokeWidth={1.4} />
      <path d="M-18 23l-3 3" stroke={p.gold} strokeWidth={3} />
    </g>
  ),
  Compass: (p) => (
    <g {...line(p)}>
      <circle r={19} fill={p.gold} />
      <circle r={14.5} fill={p.body} />
      <path d="M0 -12L4 0L0 12L-4 0Z" fill={p.ground} />
      <path d="M0 -12L4 0H-4Z" fill={p.gold} />
      <path d="M0 -19V-23M0 19V23M-19 0H-23M19 0H23" strokeWidth={2} />
      <circle r={1.8} fill={p.ink} />
    </g>
  ),
  Hourglass: (p) => (
    <g {...line(p)}>
      <path d="M-13 -18H13M-13 18H13" stroke={p.gold} strokeWidth={5} />
      <path d="M-11 -16Q-11 -2 0 0Q11 -2 11 -16ZM-11 16Q-11 2 0 0Q11 2 11 16Z" fill={p.body} />
      <path d="M-6 -9Q0 -4 6 -9Z" fill={p.gold} strokeWidth={1.4} />
      <path d="M-7 15Q0 6 7 15Z" fill={p.gold} strokeWidth={1.4} />
      <path d="M0 0V9" stroke={p.gold} strokeWidth={1.6} />
    </g>
  ),
  Mushroom: (p) => (
    <g {...line(p)}>
      <path d="M-7 2Q-9 16 -6 20H6Q9 16 7 2Z" fill={p.body} />
      <path d="M-22 4Q-22 -20 0 -20Q22 -20 22 4Q12 0 0 1Q-12 0 -22 4Z" fill={p.gold} />
      <circle cx={-10} cy={-9} r={3.2} fill={p.body} />
      <circle cx={6} cy={-13} r={2.6} fill={p.body} />
      <circle cx={13} cy={-3} r={2.4} fill={p.body} />
    </g>
  ),
  Snail: (p) => (
    <g {...line(p)}>
      <path d="M-22 16H16Q22 16 22 10Q18 12 14 10L12 4" fill={p.body} />
      <path d="M14 10Q18 -2 16 -10M18 10Q24 0 24 -8" fill="none" strokeWidth={1.8} />
      <circle cx={16} cy={-11} r={2} fill={p.ink} />
      <circle cx={24} cy={-9} r={2} fill={p.ink} />
      <circle cx={-3} cy={0} r={15} fill={p.gold} />
      <path d="M-3 0m0 -10a10 10 0 1 1 -9 6a7 7 0 1 1 12 -1a4 4 0 1 1 -4 -2" fill="none" strokeWidth={1.8} />
    </g>
  ),
  Acorn: (p) => (
    <g {...line(p)}>
      <path d="M-12 -2Q-13 16 0 22Q13 16 12 -2Z" fill={p.body} />
      <path d="M-16 -2Q-16 -16 0 -16Q16 -16 16 -2Z" fill={p.gold} />
      <path d="M-11 -9h22M-13 -4h26" strokeWidth={1.2} />
      <path d="M0 -16Q1 -21 5 -23" strokeWidth={2.6} />
    </g>
  ),
};

/** The ink a curiosity's card is printed in. */
export const curiosityInk = (inks: Inks, card: number) => inks.suits[(card * 3) % inks.suits.length];

/** The curiosity on its own, for the playbill or a hint. */
export function CuriosityIcon({ inks, card, ground }: { inks: Inks; card: number; ground?: string }) {
  const palette = { ink: inks.ink, body: inks.cardFace, gold: inks.gold, ground: ground ?? curiosityInk(inks, card) };
  return <>{ICONS[CURIOSITIES[card]](palette)}</>;
}

/** One card of the deck, centred on its middle; its back when `face` is false. Memoised: cards fly, but never change. */
export const PictureCard = memo(function PictureCard({ inks, card, face = true }: { inks: Inks; card: number; face?: boolean }) {
  const { w, h } = PICTURE_CARD;
  if (!face) return <CardBack inks={inks} w={w} h={h} />;
  const ground = curiosityInk(inks, card);
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={9} fill={inks.cardFace} stroke={inks.ink} strokeWidth={3.4} />
      <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} rx={6} fill="none" stroke={ground} strokeWidth={2.2} />
      <rect x={-w / 2 + 9} y={-h / 2 + 9} width={w - 18} height={h - 18} rx={4} fill="none" stroke={ground} strokeWidth={0.9} />
      {/* The corner index, top left and (turned) bottom right, so a fanned card still says what it is. */}
      {[0, 180].map((turn) => (
        <g key={turn} transform={`rotate(${turn}) translate(${-w / 2 + 17} ${-h / 2 + 17})`}>
          <circle r={11.5} fill={ground} stroke={inks.ink} strokeWidth={2} />
          <g transform="scale(0.4)">
            <CuriosityIcon inks={inks} card={card} />
          </g>
        </g>
      ))}
      <g transform="translate(0 -12)">
        <circle r={33} fill={ground} stroke={inks.ink} strokeWidth={3} />
        <circle r={28} fill="none" stroke={inks.goldLight} strokeWidth={1.4} strokeDasharray="2 4" />
        <CuriosityIcon inks={inks} card={card} />
      </g>
      <text y={38} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={13} fill={inks.cardText}>
        {CURIOSITIES[card]}
      </text>
    </g>
  );
});

/* ---------- The column banners ---------- */

/**
 * A narrow velvet banner hung from the flies, which holds one dealt column
 * of cards and wears the column's numeral on a gold seal at its tail.
 */
export function ColumnBanner({ inks, x, top, bottom, numeral, lit = 0 }: { inks: Inks; x: number; top: number; bottom: number; numeral: string; lit?: number }) {
  const half = 56;
  const tail = 30;
  const body = `M${x - half} ${top}H${x + half}V${bottom}L${x} ${bottom + tail}L${x - half} ${bottom}Z`;
  return (
    <g>
      {lit > 0 && <path d={body} fill="none" stroke={inks.goldLight} strokeWidth={26} opacity={0.55 * lit} strokeLinejoin="round" />}
      <path d={body} fill={inks.banner} stroke={inks.ink} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${x - half + 8} ${top}V${bottom - 4}L${x} ${bottom + tail - 10}L${x + half - 8} ${bottom - 4}V${top}`} fill="none" stroke={inks.gold} strokeWidth={2.4} />
      <path d={`M${x - half + 18} ${top}V${bottom - 10}M${x + half - 18} ${top}V${bottom - 10}`} stroke={inks.bannerShade} strokeWidth={8} opacity={0.8} />
      <circle cx={x} cy={bottom + 4} r={24} fill={inks.gold} stroke={inks.ink} strokeWidth={3.4} />
      <circle cx={x} cy={bottom + 4} r={19} fill="none" stroke={inks.goldShade} strokeWidth={1.4} strokeDasharray="2 4" />
      <text x={x} y={bottom + 5} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={20} fill={inks.red}>
        {numeral}
      </text>
    </g>
  );
}

/* ---------- The table and the pile ---------- */

/** A round table under a fringed velvet cloth, its top centred on the origin. */
export const MagicTable = memo(function MagicTable({ inks, width = 360 }: { inks: Inks; width?: number }) {
  const half = width / 2;
  const drop = 170;
  const swags = 5;
  const hem: string[] = [];
  for (let i = 0; i < swags; i++) {
    const x0 = -half - 14 + ((width + 28) * i) / swags;
    const x1 = -half - 14 + ((width + 28) * (i + 1)) / swags;
    hem.push(`Q${((x0 + x1) / 2).toFixed(1)} ${drop + 22} ${x1.toFixed(1)} ${drop}`);
  }
  const fringe = Array.from({ length: Math.round(width / 9) }, (_, i) => -half - 10 + i * 9.4);
  return (
    <g>
      <ellipse cy={drop + 30} rx={half + 30} ry={18} fill="#000000" opacity={0.25} />
      <path d={`M${-half} 0Q${-half - 16} ${drop * 0.6} ${-half - 14} ${drop}${hem.join("")}Q${half + 16} ${drop * 0.6} ${half} 0Z`} fill={inks.velvet} stroke={inks.ink} strokeWidth={4.5} />
      {[-0.55, -0.15, 0.25, 0.62].map((k) => (
        <path key={k} d={`M${k * half} 18Q${k * half * 1.08} ${drop * 0.6} ${k * half * 1.12} ${drop + 6}`} stroke={inks.velvetShade} strokeWidth={14} fill="none" opacity={0.75} strokeLinecap="round" />
      ))}
      {[-0.4, 0.05, 0.45].map((k) => (
        <path key={k} d={`M${k * half} 18Q${k * half * 1.06} ${drop * 0.6} ${k * half * 1.1} ${drop + 6}`} stroke={inks.velvetLight} strokeWidth={5} fill="none" opacity={0.5} strokeLinecap="round" />
      ))}
      <path d={fringe.map((x) => `M${x.toFixed(1)} ${drop + 4 + Math.sin(x * 0.07) * 6}v16`).join("")} stroke={inks.gold} strokeWidth={3.2} />
      <ellipse rx={half + 6} ry={30} fill={inks.velvetLight} stroke={inks.ink} strokeWidth={4.5} />
      <ellipse rx={half - 14} ry={22} fill="none" stroke={inks.gold} strokeWidth={3} strokeDasharray="10 6" />
    </g>
  );
});

/**
 * A squared pile of cards lying on the table, seen from the front and a
 * little above: the top card's back, and the edges of the rest. `gap` opens a
 * glowing slit after that many cards from the top, where a card is leaving.
 */
export function Pile({ inks, count = 21, gap = null, glow = 1 }: { inks: Inks; count?: number; gap?: number | null; glow?: number }) {
  const w = 150;
  const depth = 44;
  const edge = 2;
  const thick = count * edge;
  const inset = 18;
  return (
    <g>
      <path d={`M${-w / 2} 0H${w / 2}V${thick}H${-w / 2}Z`} fill={inks.cardFace} stroke={inks.ink} strokeWidth={3} />
      <path d={Array.from({ length: count - 1 }, (_, i) => `M${-w / 2 + 2} ${(i + 1) * edge}H${w / 2 - 2}`).join("")} stroke={inks.cardText} strokeWidth={0.6} opacity={0.5} />
      {gap !== null && (
        <g opacity={glow}>
          <ellipse cy={gap * edge} rx={w * 0.7} ry={14} fill={inks.goldLight} opacity={0.55} />
          <path d={`M${-w / 2} ${gap * edge}H${w / 2}`} stroke={inks.lamp} strokeWidth={3.4} />
        </g>
      )}
      <path d={`M${-w / 2} 0L${-w / 2 + inset} ${-depth}H${w / 2 - inset}L${w / 2} 0Z`} fill={inks.red} stroke={inks.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${-w / 2 + 10} -5L${-w / 2 + inset + 7} ${-depth + 6}H${w / 2 - inset - 7}L${w / 2 - 10} -5Z`} fill="none" stroke={inks.goldLight} strokeWidth={1.8} />
      <path d={star(0, 0, 16, 7, 8)} fill={inks.goldLight} stroke={inks.ink} strokeWidth={1.6} transform={`translate(0 ${-depth / 2}) scale(1 0.42)`} />
    </g>
  );
}

/* ---------- The deal: three columns on their banners, and the pile on the table ---------- */

export const DEAL_LAYOUT = { columns: [618, 800, 982], top: 392, bannerTop: 300, table: { x: 800, y: 770 } };
export const PILE_AT = { x: DEAL_LAYOUT.table.x, y: DEAL_LAYOUT.table.y - 40 };
/** How far apart the rows of a column hang: closer when a column holds nine cards. */
export const rowStep = (size: number) => (size > 21 ? 34 : 44);
const CARD_SCALE = 0.86;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Where the card dealt at place `p` hangs. */
export function slotOf(p: number, size: number) {
  return { x: DEAL_LAYOUT.columns[p % 3], y: DEAL_LAYOUT.top + Math.floor(p / 3) * rowStep(size) };
}

type DealtTableProps = {
  inks: Inks;
  size: number;
  /** The pile being dealt, top card first: place p goes to column p mod 3. */
  pile: number[];
  /** Cards dealt so far, counting the one in the air as a fraction. */
  dealt: number;
  /** 0 the columns hang full, 1 every card back in the pile. */
  gather: number;
  /** The banner the volunteer pointed at, lit while it is chosen. */
  lit?: number | null;
  /** The card rising out of the pile at the end, how far it has risen and turned over. */
  rising?: { card: number; amount: number; turn: number } | null;
  /** Called with a column when its banner is clicked. */
  onColumn?: (column: number) => void;
  time: number;
};

/** The whole act on stage: banners, the columns of cards flying out of and back into the pile, and the finale. */
export function DealtTable({ inks, size, pile, dealt, gather, lit = null, rising = null, onColumn, time }: DealtTableProps) {
  const rows = size / 3;
  const bottom = DEAL_LAYOUT.top + (rows - 1) * rowStep(size) + 74;
  // Each card takes three deal-beats to fly, so several are in the air at once.
  const flight = (p: number) => smooth(clamp01((dealt - p) / 3));
  // Gathering: the columns go back one after another, each card from the bottom row up.
  const back = (p: number) => {
    const order = (p % 3) * rows + (rows - 1 - Math.floor(p / 3));
    return smooth(clamp01(gather * 1.8 - (order / size) * 0.8));
  };
  const inPile = pile.filter((_, p) => flight(p) <= 0 || back(p) >= 1).length - (rising ? 1 : 0);
  return (
    <g>
      <g transform={`translate(${DEAL_LAYOUT.table.x} ${DEAL_LAYOUT.table.y + 30})`}>
        <MagicTable inks={inks} width={440} />
      </g>
      {DEAL_LAYOUT.columns.map((x, c) => (
        <g key={c} onClick={onColumn ? () => onColumn(c) : undefined} style={onColumn ? { cursor: "pointer" } : undefined}>
          <ColumnBanner inks={inks} x={x} top={DEAL_LAYOUT.bannerTop} bottom={bottom} numeral={["I", "II", "III"][c]} lit={lit === c ? 1 : 0} />
        </g>
      ))}
      {inPile > 0 && (
        <g transform={`translate(${PILE_AT.x} ${PILE_AT.y}) scale(1.1)`}>
          <Pile inks={inks} count={Math.max(4, Math.round(inPile))} gap={rising && rising.amount < 0.6 ? Math.floor(inPile / 2) : null} glow={rising ? 1 - rising.amount : 0} />
        </g>
      )}
      {pile.map((card, p) => {
        const out = flight(p);
        const home = back(p);
        if (out <= 0 || home >= 1) return null;
        const slot = slotOf(p, size);
        const from = { x: PILE_AT.x, y: PILE_AT.y - 20 };
        const t = home > 0 ? 1 - home : out;
        const arc = Math.sin(t * Math.PI) * 130;
        const x = from.x + (slot.x - from.x) * t;
        const y = from.y + (slot.y - from.y) * t - arc * (home > 0 ? 0.5 : 1);
        const spin = (1 - t) * (p % 2 ? 160 : -160);
        return (
          <g key={card} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${spin.toFixed(1)}) scale(${(CARD_SCALE * (0.7 + 0.3 * t)).toFixed(3)})`} aria-hidden>
            <PictureCard inks={inks} card={card} face={t > 0.4} />
          </g>
        );
      })}
      {rising && <RisingCard inks={inks} card={rising.card} amount={rising.amount} turn={rising.turn} time={time} />}
    </g>
  );
}

/** The chosen card climbing out of the middle of the pile, turning face up in a burst of gold. */
export function RisingCard({ inks, card, amount, turn, time }: { inks: Inks; card: number; amount: number; turn: number; time: number }) {
  const at = { x: PILE_AT.x - 10, y: PILE_AT.y - 40 - amount * 240, scale: 0.9 + amount * 0.85 };
  const flip = Math.max(0.04, Math.abs(Math.cos(turn * Math.PI)));
  return (
    <g>
      <path d={`M${PILE_AT.x - 60} ${PILE_AT.y + 20}L${at.x - 70} ${at.y}L${at.x + 70} ${at.y}L${PILE_AT.x + 60} ${PILE_AT.y + 20}Z`} fill={inks.lamp} opacity={0.35 * amount * (1 - amount * 0.5)} />
      <g transform={`translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`}>
        <path d={sunburstPath(210 + amount * 80, time * 0.3)} fill={inks.goldLight} opacity={inks.haloRays * amount} />
        <circle r={170} fill={inks.lamp} opacity={0.35 * amount} />
        <path d={star(0, 0, 150 * amount, 122 * amount, 18, time * 0.2)} fill={inks.gold} stroke={inks.ink} strokeWidth={4} opacity={0.95} />
        <path d={star(0, 0, 126 * amount, 106 * amount, 18, time * 0.2 + Math.PI / 18)} fill={inks.goldLight} opacity={0.9} />
        <g transform={`rotate(${(-6 + amount * 4).toFixed(1)}) scale(${(at.scale * flip).toFixed(3)} ${at.scale.toFixed(3)})`}>
          <PictureCard inks={inks} card={card} face={turn >= 0.5} />
        </g>
        {[
          [-130, -90, 22],
          [120, -120, 16],
          [150, 40, 20],
          [-140, 70, 14],
        ].map(([dx, dy, r], i) => (
          <path key={i} d={glint(dx, dy, r * amount)} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.2} />
        ))}
      </g>
    </g>
  );
}

const sunburstPath = (reach: number, turn: number) => {
  let d = "";
  const count = 28;
  const step = (Math.PI * 2) / count;
  for (let i = 0; i < count; i += 2) {
    const a0 = turn + i * step;
    const a1 = a0 + step;
    d += `M0 0L${(Math.cos(a0) * reach).toFixed(1)} ${(Math.sin(a0) * reach).toFixed(1)}L${(Math.cos(a1) * reach).toFixed(1)} ${(Math.sin(a1) * reach).toFixed(1)}Z`;
  }
  return d;
};

/* ---------- The Reveal's instruments ---------- */

/**
 * A rack with one slot per place in the pile, the middle marked in gold, the
 * card's place shown by its own little picture, and the band of places it
 * could still be in lit up.
 */
export function PlaceLadder({ inks, x, top, size, place, card, band }: { inks: Inks; x: number; top: number; size: number; place: number; card: number; band: [number, number] }) {
  const slot = Math.min(22, 560 / size);
  const middle = (size - 1) / 2;
  return (
    <g>
      <rect x={x - 46} y={top - 16} width={92} height={size * slot + 32} rx={14} fill={inks.walnut} stroke={inks.ink} strokeWidth={4} />
      <rect x={x - 40} y={top + band[0] * slot} width={80} height={(band[1] - band[0] + 1) * slot} rx={8} fill={inks.goldLight} opacity={0.35} />
      {Array.from({ length: size }, (_, p) => (
        <g key={p}>
          <rect x={x - 30} y={top + p * slot + 2} width={60} height={slot - 4} rx={3} fill={p === middle ? inks.gold : inks.cardFace} stroke={inks.ink} strokeWidth={1.4} opacity={p === middle ? 1 : 0.8} />
          {(p === 0 || p === middle || p === size - 1) && (
            <text x={x - 56} y={top + p * slot + slot / 2} textAnchor="end" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={16} fill={inks.boardText}>
              {p + 1}
            </text>
          )}
        </g>
      ))}
      <g transform={`translate(${x + 72} ${top + place * slot + slot / 2})`}>
        <path d="M-30 0l16 -10v20Z" fill={inks.red} stroke={inks.ink} strokeWidth={2} />
        <g transform="scale(0.42)">
          <PictureCard inks={inks} card={card} />
        </g>
      </g>
    </g>
  );
}

/**
 * Three brass windows showing the card's place as three digits. Balanced:
 * an up-arrow for "above the middle", a bar for "level", a down-arrow for
 * "below". Plain: the digits 0, 1 and 2, worth nine, three and one.
 */
export function TritRegister({ inks, x, y, digits, balanced, labels, fresh = null }: { inks: Inks; x: number; y: number; digits: number[]; balanced: boolean; labels: string[]; fresh?: number | null }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-150} y={-56} width={300} height={124} rx={16} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={4} />
      <rect x={-142} y={-48} width={284} height={108} rx={11} fill="none" stroke={inks.brass[0]} strokeWidth={2} />
      {digits.map((d, i) => {
        const cx = (i - 1) * 88;
        return (
          <g key={i} transform={`translate(${cx} -6)`}>
            <rect x={-34} y={-36} width={68} height={72} rx={8} fill={i === fresh ? inks.lamp : inks.cardFace} stroke={inks.ink} strokeWidth={3} />
            {balanced ? (
              d === 0 ? (
                <rect x={-18} y={-5} width={36} height={10} rx={4} fill={inks.ink} />
              ) : (
                <path d={d < 0 ? "M0 -20L20 14H-20Z" : "M0 20L20 -14H-20Z"} fill={d < 0 ? inks.red : inks.suits[0]} stroke={inks.ink} strokeWidth={3} strokeLinejoin="round" />
              )
            ) : (
              <text y={2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={44} fill={inks.red}>
                {d}
              </text>
            )}
            <text y={52} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={17} fill={inks.ink}>
              {labels[i]}
            </text>
          </g>
        );
      })}
    </g>
  );
}
