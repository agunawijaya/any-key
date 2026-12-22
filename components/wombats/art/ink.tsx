import type { ReactNode, SVGProps } from "react";

/*
 * The book's drawing kit: watercolour washes and ink lines in SVG. A wash is
 * a flat pigment with a darker pool along its edge, the way paint gathers
 * where it dries; ink is a sepia line with round ends. Objects, people and
 * places are drawn with these alone, so the whole book shares one hand.
 *
 * No SVG filters here: dozens of counted objects bob and sway on a page, and
 * a filter would repaint them all every frame. The hand-drawn feel comes
 * from the paths themselves (slightly uneven, never ruler-straight), the
 * offset between wash and line, and the paper underneath.
 */

/** Pigments, as CSS variables the book sets for its light and dark rooms. */
export const PIGMENT = {
  ink: "var(--wb-ink)",
  paper: "var(--wb-paper)",
  red: "var(--wb-red)",
  rose: "var(--wb-rose)",
  orange: "var(--wb-orange)",
  ochre: "var(--wb-ochre)",
  lemon: "var(--wb-lemon)",
  green: "var(--wb-green)",
  sap: "var(--wb-sap)",
  teal: "var(--wb-teal)",
  blue: "var(--wb-blue)",
  sky: "var(--wb-sky)",
  violet: "var(--wb-violet)",
  brown: "var(--wb-brown)",
  sienna: "var(--wb-sienna)",
  grey: "var(--wb-grey)",
  stone: "var(--wb-stone)",
  white: "var(--wb-white)",
  skin1: "var(--wb-skin1)",
  skin2: "var(--wb-skin2)",
  skin3: "var(--wb-skin3)",
  skin4: "var(--wb-skin4)",
  skin5: "var(--wb-skin5)",
} as const;

export type Pigment = keyof typeof PIGMENT;

/** The darker shade a pigment dries to at the edge of a wash. */
export const pooled = (color: Pigment) => `color-mix(in oklab, ${PIGMENT[color]} 66%, #2b1a10)`;

type WashProps = { d: string; color: Pigment; opacity?: number; pool?: boolean; shift?: number } & Omit<SVGProps<SVGPathElement>, "d" | "color">;

/**
 * A watercolour wash: the pigment laid a little off the line (the painter
 * never quite follows the ink), a lighter bloom where the water sat longest,
 * and, unless `pool` is false, a darker edge where it dried.
 */
export function Wash({ d, color, opacity = 0.82, pool = true, shift = 1.3, ...rest }: WashProps) {
  return (
    <g transform={`translate(${shift} ${shift * 0.8})`}>
      <path d={d} fill={PIGMENT[color]} fillOpacity={opacity} stroke="none" {...rest} />
      {pool && <path d={d} fill="none" stroke={pooled(color)} strokeOpacity={0.42} strokeWidth={2.4} strokeLinejoin="round" />}
    </g>
  );
}

type InkProps = { d: string; width?: number } & Omit<SVGProps<SVGPathElement>, "d">;

/** An ink line: sepia, round ends, no fill. */
export function Ink({ d, width = 1.7, ...rest }: InkProps) {
  return <path d={d} fill="none" stroke={PIGMENT.ink} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" {...rest} />;
}

/** A dab of light on a shiny surface. */
export function Shine({ d, opacity = 0.75 }: { d: string; opacity?: number }) {
  return <path d={d} fill="none" stroke={PIGMENT.white} strokeOpacity={opacity} strokeWidth={2.4} strokeLinecap="round" />;
}

/** A dot of ink: an eye, a seed, a rivet. */
export function Dot({ x, y, r = 1.8, color = "ink" }: { x: number; y: number; r?: number; color?: Pigment }) {
  return <circle cx={x} cy={y} r={r} fill={PIGMENT[color]} />;
}

/** The soft grey pool every object stands in, so things sit on the page rather than float. */
export function Ground({ x = 50, y = 94, rx = 30 }: { x?: number; y?: number; rx?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.12} fill={PIGMENT.ink} fillOpacity={0.12} />;
}

/** Groups an object's parts; every object art is drawn in a 100 × 100 box standing on y = 94. */
export const Art = ({ children }: { children: ReactNode }) => <g>{children}</g>;
