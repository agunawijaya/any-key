import { memo, useId } from "react";
import { cardHead, cardNumbers, SHOW_CARDS } from "@/lib/great-remainder/mind-cards";
import { FONT_STACKS } from "../fonts";
import { glint, polar, star, sunburst, type Point } from "./geometry";
import type { Inks } from "./inks";

/*
 * Act two's apparatus: the Mind Cards, each headed by a power of two and
 * printed with every number that needs that power; the seal at each card's
 * foot that reads it as a binary digit; and the brass combination lock whose
 * tumblers take those digits and spring open on the number.
 */

export const MIND_CARD = { w: 150, h: 212 };

const uidOf = (raw: string) => raw.replace(/[^a-zA-Z0-9_-]/g, "");

/**
 * How a card stands in the reveal: `chosen` cards flare gold and read 1,
 * `passed` cards (the player's number is not on them) dim and read 0.
 */
export type CardLook = "plain" | "chosen" | "passed";

type MindCardProps = {
  inks: Inks;
  /** Which power of two heads the card: 0 for the 1-card, 5 for the 32-card. */
  place: number;
  cards?: number;
  look?: CardLook;
  /** 0 to 1: how far the card has gone into its look. */
  amount?: number;
};

/** One Mind Card, centred on its own middle. Only its look changes from frame to frame, so it is memoised. */
export const MindCard = memo(function MindCard({ inks, place, cards = SHOW_CARDS, look = "plain", amount = 1 }: MindCardProps) {
  const { w, h } = MIND_CARD;
  const suit = inks.suits[place];
  const head = String(cardHead(place));
  const chosen = look === "chosen";
  return (
    <g>
      {chosen && <rect x={-w / 2 - 8} y={-h / 2 - 8} width={w + 16} height={h + 16} rx={16} fill={inks.gold} stroke={inks.ink} strokeWidth={3.4} opacity={amount} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={inks.cardFace} stroke={inks.ink} strokeWidth={3.6} />
      <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} rx={7} fill="none" stroke={suit} strokeWidth={2} />
      {/* The head band, in the card's own ink, with its power of two in a gold seal. */}
      <path d={`M${-w / 2 + 5} ${-h / 2 + 56}V${-h / 2 + 12}q0 -7 7 -7H${w / 2 - 12}q7 0 7 7V${-h / 2 + 56}Z`} fill={suit} stroke={inks.ink} strokeWidth={2.4} />
      {[-1, 1].map((s) => (
        <path key={s} d={star(s * (w / 2 - 22), -h / 2 + 31, 9, 3.6, 4)} fill={inks.goldLight} opacity={0.85} />
      ))}
      <circle cx={0} cy={-h / 2 + 31} r={25} fill={inks.gold} stroke={inks.ink} strokeWidth={3} />
      <circle cx={0} cy={-h / 2 + 31} r={20} fill="none" stroke={inks.goldShade} strokeWidth={1.6} strokeDasharray="2 4" />
      <text
        x={0}
        y={-h / 2 + 32}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily={FONT_STACKS.banner}
        fontSize={head.length > 1 ? 25 : 30}
        fill={inks.red}
        stroke={inks.ink}
        strokeWidth={1.4}
        paintOrder="stroke"
      >
        {head}
      </text>
      <CardGrid inks={inks} place={place} cards={cards} />
      {look === "passed" && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={inks.dimmer} opacity={0.4 * amount} />}
      {look !== "plain" && <DigitSeal inks={inks} y={h / 2 + 4} on={chosen} amount={amount} />}
    </g>
  );
});

/** A card's 32 (or 64) numbers: the same for the card's whole life, drawn once. */
const CardGrid = memo(function CardGrid({ inks, place, cards }: { inks: Inks; place: number; cards: number }) {
  const { w, h } = MIND_CARD;
  const suit = inks.suits[place];
  const numbers = cardNumbers(place, cards);
  const rows = 8;
  const columns = numbers.length / rows;
  const grid = { left: -w / 2 + 12, top: -h / 2 + 64, width: w - 24, height: h - 84 };
  const cell = { w: grid.width / columns, h: grid.height / rows };
  return (
    <g>
      {numbers.map((n, i) => {
        const col = i % columns;
        const row = Math.floor(i / columns);
        return (
          <text
            key={n}
            x={grid.left + cell.w * (col + 0.5)}
            y={grid.top + cell.h * (row + 0.5)}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={FONT_STACKS.banner}
            fontSize={columns > 4 ? 10 : 14}
            fill={i === 0 ? suit : inks.cardText}
          >
            {n}
          </text>
        );
      })}
    </g>
  );
});

/**
 * The glow behind a card that has the number on it. Drawn as its own layer,
 * under every card, so one card's light never washes over its neighbour.
 */
export function CardHalo({ inks, amount }: { inks: Inks; amount: number }) {
  const uid = uidOf(useId());
  const { w, h } = MIND_CARD;
  return (
    <g opacity={amount}>
      <defs>
        <radialGradient id={`${uid}halo`}>
          <stop offset="0.3" stopColor={inks.lamp} stopOpacity={0.9} />
          <stop offset="1" stopColor={inks.goldLight} stopOpacity={0} />
        </radialGradient>
      </defs>
      <path d={sunburst(0, 0, 130 + amount * 40, 24, amount * 0.4)} fill={inks.goldLight} opacity={inks.haloRays} />
      <ellipse rx={w * 0.95} ry={h * 0.75} fill={`url(#${uid}halo)`} />
    </g>
  );
}

/** The seal at a card's foot: a lit 1 when the number is on the card, a dark 0 when not. */
function DigitSeal({ inks, y, on, amount }: { inks: Inks; y: number; on: boolean; amount: number }) {
  return (
    <g transform={`translate(0 ${y}) scale(${0.6 + 0.4 * amount})`} opacity={Math.min(1, amount * 2)}>
      {on && <circle r={38} fill={inks.goldLight} opacity={0.6} />}
      <circle r={25} fill={on ? inks.lamp : inks.lampOff} stroke={inks.ink} strokeWidth={3.4} />
      <circle r={19} fill="none" stroke={on ? inks.gold : inks.lampOffText} strokeWidth={1.6} opacity={0.8} />
      <text y={2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={28} fill={on ? inks.red : inks.lampOffText}>
        {on ? "1" : "0"}
      </text>
    </g>
  );
}

/* ---------- The fan ---------- */

/** Where a card stands in a shallow arc of `count`, the biggest card on the left. */
export type CardSpot = { x: number; y: number; tilt: number };

export function fanSpots(count: number, centre: Point, spread: number, opts: { spacing?: number; sag?: number; tilt?: number } = {}): CardSpot[] {
  const spacing = opts.spacing ?? 150;
  const sag = opts.sag ?? 40;
  const tilt = opts.tilt ?? 12;
  return Array.from({ length: count }, (_, i) => {
    const k = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    return {
      x: centre.x + k * spacing * ((count - 1) / 2) * spread,
      y: centre.y + k * k * sag * spread,
      tilt: k * tilt * spread,
    };
  });
}

/** The foot of a card at `spot`, where its digit seal hangs, for a card drawn at `scale`. */
export function cardFoot(spot: CardSpot, scale: number, lift = 0): Point {
  const reach = (MIND_CARD.h / 2 + 4) * scale;
  const a = (spot.tilt * Math.PI) / 180;
  return { x: spot.x - Math.sin(a) * reach, y: spot.y - lift + Math.cos(a) * reach };
}

/* ---------- The stream of light from a card to the lock ---------- */

/** A ribbon of gold poured from a card's seal into a tumbler, `t` from 0 (none) to 1 (arrived). */
export function BitStream({ inks, from, to, t, fade = 1, seed = 1 }: { inks: Inks; from: Point; to: Point; t: number; fade?: number; seed?: number }) {
  if (t <= 0 || fade <= 0) return null;
  const control = { x: from.x + (to.x - from.x) * 0.1, y: Math.max(from.y, to.y) + 10 };
  const at = (u: number) => ({
    x: (1 - u) * (1 - u) * from.x + 2 * (1 - u) * u * control.x + u * u * to.x,
    y: (1 - u) * (1 - u) * from.y + 2 * (1 - u) * u * control.y + u * u * to.y,
  });
  const steps = 28;
  const points = Array.from({ length: steps + 1 }, (_, i) => at((i / steps) * t));
  const d = `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`;
  const head = at(t);
  const motes = Array.from({ length: 22 }, (_, i) => {
    const u = t * ((i * 0.618 + seed * 0.37) % 1);
    const p = at(u);
    return { x: p.x + Math.sin(i * 2.3 + seed) * 12, y: p.y + Math.cos(i * 1.7 + seed) * 9, r: 1.8 + ((i * 7) % 5) * 0.7 };
  });
  return (
    <g opacity={fade}>
      <path d={d} stroke={inks.goldLight} strokeWidth={34} strokeLinecap="round" fill="none" opacity={0.35} />
      <path d={d} stroke={inks.ink} strokeWidth={19} strokeLinecap="round" fill="none" />
      <path d={d} stroke={inks.gold} strokeWidth={12} strokeLinecap="round" fill="none" />
      <path d={d} stroke={inks.streamSpark} strokeWidth={4} strokeLinecap="round" fill="none" strokeDasharray="10 14" />
      {motes.map((m, i) => (
        <circle key={i} cx={m.x} cy={m.y} r={m.r} fill={i % 3 ? inks.goldLight : inks.gold} stroke={inks.goldShade} strokeWidth={0.8} />
      ))}
      {t < 1 && <path d={glint(head.x, head.y, 20)} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.2} />}
    </g>
  );
}

/* ---------- The combination lock ---------- */

const LOCK = { w: 420, h: 236, shackleSpan: 128, shackleRise: 50, bar: 36 };

/** Where tumbler `i` (0 the leftmost, the biggest card's digit) sits, in the lock's own units. */
export const tumblerAt = (i: number, count: number): Point => ({ x: (i - (count - 1) / 2) * 58, y: -LOCK.h / 2 + 66 });

type LockProps = {
  inks: Inks;
  x: number;
  y: number;
  scale: number;
  /** The digits on the tumblers, the biggest card's first; null for a tumbler not yet turned. */
  digits: (0 | 1 | null)[];
  /** 0 shut, 1 the shackle sprung right out. */
  open: number;
  /** The number the lock gives up, and how far it has risen out of it (0 to 1). */
  number: number;
  rise: number;
  /** 0 to 1: the burst of light as the shackle springs. */
  burst?: number;
};

/** The brass combination lock, centred on its body. Its tumblers read the cards; it opens on the number. */
export function BinaryLock({ inks, x, y, scale, digits, open, number, rise, burst = 0 }: LockProps) {
  const uid = uidOf(useId());
  const { w, h, shackleSpan, shackleRise, bar } = LOCK;
  const count = digits.length;
  const lift = open * 58;
  const swing = open * -15;
  const hinge = { x: shackleSpan, y: -h / 2 };
  const top = -h / 2 - shackleRise;
  const shackle = `M${-shackleSpan} ${-h / 2 + 10}V${top}A${shackleSpan} ${shackleSpan} 0 0 1 ${shackleSpan} ${top}V${-h / 2 + 10}`;
  const sum = digits
    .map((d, i) => (d === 1 ? cardHead(count - 1 - i) : 0))
    .filter(Boolean)
    .join(" + ");
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`${uid}brass`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={inks.brass[0]} />
          <stop offset="0.45" stopColor={inks.brass[1]} />
          <stop offset="1" stopColor={inks.brass[2]} />
        </linearGradient>
        <linearGradient id={`${uid}steel`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={inks.steel[2]} />
          <stop offset="0.35" stopColor={inks.steel[0]} />
          <stop offset="0.6" stopColor={inks.steel[1]} />
          <stop offset="1" stopColor={inks.steel[2]} />
        </linearGradient>
        <radialGradient id={`${uid}burst`}>
          <stop offset="0" stopColor={inks.lamp} stopOpacity={1} />
          <stop offset="1" stopColor={inks.goldLight} stopOpacity={0} />
        </radialGradient>
      </defs>
      {burst > 0 && <Burst inks={inks} uid={uid} amount={burst} y={top - shackleSpan * 0.55} />}
      {/* The shackle, lifted out of its seat and swung on its long leg. */}
      <g transform={`translate(0 ${-lift}) rotate(${swing} ${hinge.x} ${hinge.y})`}>
        <path d={shackle} stroke={inks.ink} strokeWidth={bar + 9} fill="none" strokeLinecap="round" />
        <path d={shackle} stroke={`url(#${uid}steel)`} strokeWidth={bar} fill="none" strokeLinecap="round" />
        <path d={`M${-shackleSpan - 9} ${-h / 2 - 6}V${top}A${shackleSpan + 9} ${shackleSpan + 9} 0 0 1 ${-shackleSpan * 0.25} ${top - shackleSpan - 6}`} stroke="#ffffff" strokeWidth={5} fill="none" opacity={0.6} />
      </g>
      {/* The number climbs out of the lock's insides, into the loop of the open shackle. */}
      {rise > 0 && <RisingNumber inks={inks} text={String(number)} rise={rise} from={-h / 2 + 20} to={top - shackleSpan * 0.55 + 10} />}
      {/* The body. */}
      <rect x={-w / 2 + 12} y={-h / 2 + 16} width={w} height={h} rx={38} fill="#000000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={38} fill={`url(#${uid}brass)`} stroke={inks.ink} strokeWidth={6} />
      <rect x={-w / 2 + 13} y={-h / 2 + 13} width={w - 26} height={h - 26} rx={27} fill="none" stroke={inks.brass[0]} strokeWidth={3} opacity={0.85} />
      <rect x={-w / 2 + 20} y={-h / 2 + 20} width={w - 40} height={h - 40} rx={22} fill="none" stroke={inks.brass[2]} strokeWidth={1.6} strokeDasharray="3 6" opacity={0.7} />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sy]) => (
        <g key={`${sx}${sy}`}>
          <circle cx={sx * (w / 2 - 30)} cy={sy * (h / 2 - 30)} r={8} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={2.4} />
          <circle cx={sx * (w / 2 - 30) - 2.5} cy={sy * (h / 2 - 30) - 2.5} r={2.6} fill="#ffffff" opacity={0.75} />
        </g>
      ))}
      {/* The tumblers, one per card, with the card's value engraved under each. */}
      <rect x={-count * 29 - 14} y={-h / 2 + 28} width={count * 58 + 28} height={80} rx={12} fill={inks.brass[2]} stroke={inks.ink} strokeWidth={3.4} />
      {digits.map((digit, i) => {
        const p = tumblerAt(i, count);
        const set = digit === 1;
        return (
          <g key={i}>
            <rect x={p.x - 23} y={p.y - 30} width={46} height={60} rx={6} fill={set ? inks.cardFace : digit === 0 ? inks.lampOff : inks.lockWell} stroke={inks.ink} strokeWidth={2.8} />
            <path d={`M${p.x - 23} ${p.y - 16}H${p.x + 23}M${p.x - 23} ${p.y + 16}H${p.x + 23}`} stroke={inks.ink} strokeWidth={1.2} opacity={0.3} />
            {digit !== null && (
              <text x={p.x} y={p.y + 2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={38} fill={set ? inks.red : inks.lampOffText}>
                {digit}
              </text>
            )}
            <text x={p.x} y={p.y + 56} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={19} fill={inks.ink}>
              {cardHead(count - 1 - i)}
            </text>
          </g>
        );
      })}
      {/* The plate: the sum the tumblers spell, once they have all turned. */}
      <rect x={-150} y={h / 2 - 76} width={300} height={50} rx={10} fill={inks.cardFace} stroke={inks.ink} strokeWidth={3.4} />
      <text x={0} y={h / 2 - 50} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={28} fill={rise > 0 ? inks.red : inks.goldShade}>
        {rise > 0 ? `${sum} = ${number}` : "· · ·"}
      </text>
    </g>
  );
}

/** The number lifting out of the open lock, gold, outlined and with a hard shadow, as the Boomerang's number flies. */
function RisingNumber({ inks, text, rise, from, to }: { inks: Inks; text: string; rise: number; from: number; to: number }) {
  const grow = 0.6 + 0.4 * rise;
  return (
    <g transform={`translate(0 ${(from + (to - from) * rise).toFixed(1)}) scale(${grow.toFixed(3)})`}>
      <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={150} fill={inks.ink} transform="translate(8 9)">
        {text}
      </text>
      <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={150} fill={inks.gold} stroke={inks.ink} strokeWidth={6} paintOrder="stroke">
        {text}
      </text>
      <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={150} fill="none" stroke={inks.goldLight} strokeWidth={2.2} transform="translate(-3 -4)" opacity={0.85}>
        {text}
      </text>
      <path d={glint(-70, -58, 24)} fill="#fffbe8" />
    </g>
  );
}

function Burst({ inks, uid, amount, y }: { inks: Inks; uid: string; amount: number; y: number }) {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const inner = polar(80 + amount * 30, a, 0, y);
    const outer = polar(120 + amount * 90 + (i % 2) * 40, a, 0, y);
    return `M${inner.x.toFixed(1)} ${inner.y.toFixed(1)}L${outer.x.toFixed(1)} ${outer.y.toFixed(1)}`;
  });
  return (
    <g opacity={Math.min(1, amount * 1.4)}>
      <circle cx={0} cy={y} r={130 + amount * 90} fill={`url(#${uid}burst)`} opacity={0.8} />
      <path d={rays.join("")} stroke={inks.goldShade} strokeWidth={9} strokeLinecap="round" />
      <path d={rays.join("")} stroke={inks.gold} strokeWidth={5} strokeLinecap="round" />
      {[-200, 205, -150, 160].map((dx, i) => (
        <path key={dx} d={glint(dx, y + 20 - (i % 2) * 90, 18 + (i % 2) * 8)} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.2} />
      ))}
    </g>
  );
}

/* ---------- The whole act on stage ---------- */

export type SpreadProps = {
  inks: Inks;
  /** Six cards for the Show, seven for the apprentice's range to 127. */
  cards?: number;
  /** For each card, the biggest first: true (the number is on it), false (it isn't) or null (not yet known). */
  marks: (boolean | null)[];
  /** How far each card has lit up or dimmed, the biggest first, 0 to 1. */
  flare: number[];
  /** How far each lit card's stream has poured into the lock. */
  pour: number[];
  /** The card being shown to the player, raised out of the fan; null for none. */
  showing?: number | null;
  /** 0 the cards stacked, 1 fanned out. */
  spread?: number;
  centre?: Point;
  cardScale?: number;
  /** The lock under the fan; leave out to draw the cards alone. */
  lock?: { x: number; y: number; scale: number; open: number; rise: number; burst: number; number: number };
  streamFade?: number;
};

/**
 * The fan of cards, their glows, the streams and the lock, in one piece, so
 * the Show, the Reveal, the Apprentice and Perform all draw the act alike.
 */
export function MindCardSpread({ inks, cards = SHOW_CARDS, marks, flare, pour, showing = null, spread = 1, centre = { x: 858, y: 444 }, cardScale = 0.84, lock, streamFade = 1 }: SpreadProps) {
  const spacing = cards > SHOW_CARDS ? 104 : 120;
  const spots = fanSpots(cards, centre, spread, { spacing, sag: 30, tilt: 11 });
  const lift = (i: number) => (marks[i] ? flare[i] * 18 : 0);
  const look = (i: number): CardLook => (marks[i] === null || flare[i] <= 0 ? "plain" : marks[i] ? "chosen" : "passed");
  // Lit cards come forward, and the card being shown comes forward of all.
  const order = spots.map((_, i) => i).sort((a, b) => Number(marks[a] === true) - Number(marks[b] === true) + (a === showing ? 10 : 0) - (b === showing ? 10 : 0));
  const digits = marks.map((m, i) => (m === null || flare[i] < 0.5 ? null : m ? 1 : 0)).map((d, i) => (d === 1 && pour[i] < 1 ? null : d)) as (0 | 1 | null)[];
  const place = (i: number) => cards - 1 - i;
  return (
    <g>
      {lock &&
        spots.map((s, i) => {
          if (!marks[i]) return null;
          const t = tumblerAt(i, cards);
          const to = { x: lock.x + t.x * lock.scale, y: lock.y + (t.y - 30) * lock.scale };
          return <BitStream key={i} inks={inks} from={cardFoot(s, cardScale, lift(i))} to={to} t={pour[i]} fade={streamFade} seed={i + 1} />;
        })}
      {spots.map((s, i) =>
        marks[i] && flare[i] > 0 ? (
          <g key={i} transform={`translate(${s.x.toFixed(1)} ${(s.y - lift(i)).toFixed(1)}) rotate(${s.tilt.toFixed(2)}) scale(${cardScale})`}>
            <CardHalo inks={inks} amount={flare[i]} />
          </g>
        ) : null,
      )}
      {order.map((i) => {
        const s = spots[i];
        // The card being shown leaves the fan and stands, big and square, in front of it.
        const raised = showing === i;
        const at = raised ? { x: centre.x - 30, y: centre.y + 70 } : { x: s.x, y: s.y - lift(i) };
        return (
          <g key={i} transform={`translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${(raised ? 0 : s.tilt).toFixed(2)}) scale(${(cardScale * (raised ? 1.6 : 1)).toFixed(3)})`}>
            <MindCard inks={inks} place={place(i)} cards={cards} look={look(i)} amount={flare[i]} />
          </g>
        );
      })}
      {lock && <BinaryLock inks={inks} x={lock.x} y={lock.y} scale={lock.scale} digits={digits} open={lock.open} number={lock.number} rise={lock.rise} burst={lock.burst} />}
    </g>
  );
}
