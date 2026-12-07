/*
 * The paints the switchboard is drawn with: brass, walnut, porcelain, glass
 * and glow, as SVG gradients and filters. Every id carries the board's own
 * prefix, so two boards on one page never borrow each other's paint.
 */

import type { BrassPalette } from "./palette";

export const ids = (prefix: string) => ({
  brass: `${prefix}-brass`,
  brassSide: `${prefix}-brass-side`,
  brassDisc: `${prefix}-brass-disc`,
  walnut: `${prefix}-walnut`,
  frameWood: `${prefix}-frame-wood`,
  grain: `${prefix}-grain`,
  frostNoise: `${prefix}-frost-noise`,
  frostMask: `${prefix}-frost-mask`,
  frost: `${prefix}-frost`,
  frostMottle: `${prefix}-frost-mottle`,
  clearBlur: `${prefix}-clear-blur`,
  glow: `${prefix}-glow`,
  ghostGlow: `${prefix}-ghost-glow`,
  bloom: `${prefix}-bloom`,
  glassOff: `${prefix}-glass-off`,
  glassOn: `${prefix}-glass-on`,
  porcelain: `${prefix}-porcelain`,
  backing: `${prefix}-backing`,
  copper: `${prefix}-copper`,
  echo: `${prefix}-echo`,
  softShadow: `${prefix}-soft-shadow`,
  engrave: `${prefix}-engrave`,
  spark: `${prefix}-spark`,
});

export type Ids = ReturnType<typeof ids>;

export function Defs({ id, p }: { id: Ids; p: BrassPalette }) {
  return (
    <defs>
      <linearGradient id={id.brass} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.brass[0]} />
        <stop offset="0.22" stopColor={p.brass[1]} />
        <stop offset="0.55" stopColor={p.brass[2]} />
        <stop offset="0.8" stopColor={p.brass[3]} />
        <stop offset="1" stopColor={p.brass[4]} />
      </linearGradient>
      <linearGradient id={id.brassSide} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={p.brass[3]} />
        <stop offset="0.3" stopColor={p.brass[1]} />
        <stop offset="0.45" stopColor={p.brass[0]} />
        <stop offset="0.7" stopColor={p.brass[2]} />
        <stop offset="1" stopColor={p.brass[3]} />
      </linearGradient>
      <radialGradient id={id.brassDisc} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor={p.brass[0]} />
        <stop offset="0.35" stopColor={p.brass[1]} />
        <stop offset="0.75" stopColor={p.brass[2]} />
        <stop offset="1" stopColor={p.brass[3]} />
      </radialGradient>
      <linearGradient id={id.walnut} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor={p.walnut[0]} />
        <stop offset="0.55" stopColor={p.walnut[1]} />
        <stop offset="1" stopColor={p.walnut[2]} />
      </linearGradient>
      <linearGradient id={id.frameWood} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.walnut[1]} />
        <stop offset="1" stopColor={p.frame} />
      </linearGradient>
      <radialGradient id={id.porcelain} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor={p.porcelain[0]} />
        <stop offset="0.55" stopColor={p.porcelain[1]} />
        <stop offset="1" stopColor={p.porcelain[2]} />
      </radialGradient>
      <linearGradient id={id.backing} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.backing[0]} />
        <stop offset="1" stopColor={p.backing[1]} />
      </linearGradient>
      <linearGradient id={id.copper} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={p.copper[0]} />
        <stop offset="0.5" stopColor={p.copper[1]} />
        <stop offset="1" stopColor={p.copper[0]} />
      </linearGradient>
      <linearGradient id={id.echo} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={p.echo[0]} />
        <stop offset="0.5" stopColor={p.echo[1]} />
        <stop offset="1" stopColor={p.echo[0]} />
      </linearGradient>
      <radialGradient id={id.glassOff} cx="0.36" cy="0.34" r="0.78">
        <stop offset="0" stopColor={p.glassOff[0]} stopOpacity="0.55" />
        <stop offset="0.7" stopColor={p.glassOff[1]} stopOpacity="0.32" />
        <stop offset="1" stopColor={p.glassOff[1]} stopOpacity="0.6" />
      </radialGradient>
      <radialGradient id={id.glassOn} cx="0.5" cy="0.52" r="0.62">
        <stop offset="0" stopColor="#fffbea" />
        <stop offset="0.35" stopColor={p.filamentOn} stopOpacity="0.95" />
        <stop offset="0.8" stopColor={p.glowOn} stopOpacity="0.55" />
        <stop offset="1" stopColor={p.glowOn} stopOpacity="0.35" />
      </radialGradient>
      <radialGradient id={id.glow}>
        <stop offset="0" stopColor={p.glowOn} stopOpacity="0.9" />
        <stop offset="0.3" stopColor={p.glowOn} stopOpacity="0.38" />
        <stop offset="0.65" stopColor={p.glowOn} stopOpacity="0.1" />
        <stop offset="1" stopColor={p.glowOn} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id.ghostGlow}>
        <stop offset="0" stopColor={p.ghostGlow} stopOpacity="0.95" />
        <stop offset="0.35" stopColor={p.ghostGlow} stopOpacity="0.35" />
        <stop offset="1" stopColor={p.ghostGlow} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id.spark}>
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.25" stopColor={p.spark} stopOpacity="0.95" />
        <stop offset="0.6" stopColor={p.copperGlow} stopOpacity="0.35" />
        <stop offset="1" stopColor={p.copperGlow} stopOpacity="0" />
      </radialGradient>

      {/* Walnut grain: long, stretched noise, darkened into the wood colour. */}
      <filter id={id.grain} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.11" numOctaves="4" seed="7" result="noise" />
        <feColorMatrix
          in="noise"
          type="matrix"
          values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 ${-3.2 * p.grainAlpha} 0 ${1.55 * p.grainAlpha}`}
          result="streaks"
        />
        <feFlood floodColor={p.grainTint} />
        <feComposite in2="streaks" operator="in" />
      </filter>

      <linearGradient id={id.frost} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor={p.frostSheen} />
        <stop offset="0.45" stopColor={p.frost} />
        <stop offset="1" stopColor={p.frost} stopOpacity="0.92" />
      </linearGradient>

      {/* Frost is never even: soft clouds of thicker and thinner ice. */}
      <filter id={id.frostMottle} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.011 0.018" numOctaves="3" seed="11" result="clouds" />
        <feColorMatrix in="clouds" type="matrix" values={`0 0 0 0 ${p.frostCloud[0]}  0 0 0 0 ${p.frostCloud[1]}  0 0 0 0 ${p.frostCloud[2]}  0 0 0 1.6 -0.62`} />
      </filter>

      {/* Frosted glass: fine speckle over the pane. */}
      <filter id={id.frostNoise} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="speck" />
        <feColorMatrix in="speck" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.32" />
      </filter>

      {/* The melt along a proven wire: a soft-edged path cut out of the frost. */}
      <filter id={id.clearBlur} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4" />
      </filter>

      <filter id={id.bloom} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="6" />
      </filter>

      <filter id={id.softShadow} x="-20%" y="-20%" width="140%" height="160%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
        <feOffset dy="5" />
        <feComponentTransfer>
          <feFuncA type="linear" slope="0.45" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}
