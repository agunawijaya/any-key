/*
 * The frosted glass between the lamps and the levers, and the copper wiring
 * behind it. Hidden wires are not drawn at all (only a murky tangle that
 * gives nothing away); a proven wire melts the frost along its path and
 * lights from end to end with a spark running ahead. Pencilled guesses are
 * drawn on the glass itself, like grease pencil.
 */

import { breathe, cubicPath, type Cubic, easeInOut, pointOn, progress } from "../timeline";
import type { BoardScene, PencilMark, ProvenWire } from "../style";
import type { Ids } from "./Defs";
import { type Geometry, type Rect, tangleIn } from "./layout";
import type { BrassPalette } from "./palette";
import { Screw } from "./Parts";

/** How long a newly proven wire takes to melt its frost and light up. */
export const REVEAL_MS = 1100;

type Props = {
  scene: BoardScene;
  geo: Geometry;
  time: number;
  id: Ids;
  p: BrassPalette;
  dark: boolean;
  reducedMotion: boolean;
  /** 0..1 after a solve: the whole diagram glowing as one circuit. */
  circuitGlow: number;
};

function revealOf(wire: ProvenWire, time: number, reducedMotion: boolean) {
  return reducedMotion ? 1 : easeInOut(progress(time, wire.at, REVEAL_MS));
}

export function Glass({ scene, geo, time, id, p, dark, reducedMotion, circuitGlow }: Props) {
  const glass = geo.glass;
  const wires = scene.proven.map((w) => ({ wire: w, curve: geo.curve(w.from, w.to, w.layer) }));
  return (
    <g>
      {/* Brass frame and the ebonite backing the wires run on. */}
      <rect x={glass.x - 14} y={glass.y - 14} width={glass.width + 28} height={glass.height + 28} rx={14} fill={`url(#${id.brass})`} stroke={p.brassEdge} strokeWidth={2} />
      <rect x={glass.x - 5} y={glass.y - 5} width={glass.width + 10} height={glass.height + 10} rx={8} fill={p.brassEdge} opacity={0.75} />
      <rect {...glass} rx={6} fill={`url(#${id.backing})`} />
      {circuitGlow > 0 && <rect {...glass} rx={6} fill={p.copperGlow} opacity={circuitGlow * (dark ? 0.16 : 0.1)} />}
      <Studs geo={geo} id={id} p={p} />

      {wires.map(({ wire, curve }) => (
        <Wire key={`${wire.layer}-${wire.from}-${wire.to}`} wire={wire} curve={curve} time={time} id={id} p={p} dark={dark} reducedMotion={reducedMotion} circuitGlow={circuitGlow} />
      ))}

      {geo.frosted && <Frost glass={glass} wires={wires} time={time} id={id} p={p} reducedMotion={reducedMotion} thaw={circuitGlow} />}
      {!geo.frosted && <Etching glass={glass} p={p} />}

      {scene.pencil.map((mark) => (
        <Pencil key={`${mark.from}-${mark.to}`} mark={mark} geo={geo} p={p} />
      ))}
      {scene.drafting && <Draft draft={scene.drafting} geo={geo} p={p} />}

      {/* Glare across the pane. */}
      <path d={`M${glass.x + 180} ${glass.y}l-120 ${glass.height}h46l120 -${glass.height}Z`} fill="#fff" opacity={dark ? 0.035 : 0.13} />
      <path d={`M${glass.x + 290} ${glass.y}l-120 ${glass.height}h14l120 -${glass.height}Z`} fill="#fff" opacity={dark ? 0.03 : 0.1} />
      <rect {...glass} rx={6} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={3} />
      {[
        [glass.x - 2, glass.y - 2],
        [glass.x + glass.width + 2, glass.y - 2],
        [glass.x - 2, glass.y + glass.height + 2],
        [glass.x + glass.width + 2, glass.y + glass.height + 2],
      ].map(([x, y], k) => (
        <Screw key={k} x={x} y={y} r={7} turn={k * 37} id={id} p={p} />
      ))}

      {/* By night, and all through a solve, sparks keep running along the proven wires. */}
      {!reducedMotion && (dark || circuitGlow > 0) && wires.map(({ wire, curve }) => <IdleSpark key={`idle-${wire.layer}-${wire.from}-${wire.to}`} wire={wire} curve={curve} time={time} id={id} />)}
    </g>
  );
}

function Studs({ geo, id, p }: { geo: Geometry; id: Ids; p: BrassPalette }) {
  return (
    <g>
      {geo.studs.map(({ x, y }, k) => (
        <circle key={k} cx={x} cy={y} r={6.2} fill={`url(#${id.brassDisc})`} stroke={p.brassEdge} strokeWidth={1} />
      ))}
    </g>
  );
}

function Wire({ wire, curve, time, id, p, dark, reducedMotion, circuitGlow }: { wire: ProvenWire; curve: Cubic; time: number; id: Ids; p: BrassPalette; dark: boolean; reducedMotion: boolean; circuitGlow: number }) {
  const shown = revealOf(wire, time, reducedMotion);
  const echo = wire.layer === "echo";
  const glowColour = echo ? p.echoGlow : p.copperGlow;
  const d = cubicPath(curve);
  const dash = { pathLength: 1, strokeDasharray: `${shown} 1` };
  const live = dark ? 0.75 + 0.25 * breathe(time, 2400, wire.from * 0.3) : 0.55;
  const glow = Math.min(1, live + circuitGlow * 0.6);
  const head = pointOn(curve, shown);
  if (wire.shown) {
    // Wiring in plain sight: plain brass strapping, quieter than a wire you had to find.
    return (
      <g opacity={0.85 + circuitGlow * 0.15}>
        <path d={d} fill="none" stroke={p.brassEdge} strokeWidth={4.5} strokeLinecap="round" opacity={0.6} />
        <path d={d} fill="none" stroke={p.brass[1]} strokeWidth={2.4} strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <path d={d} fill="none" stroke={glowColour} strokeWidth={dark ? 14 : 10} strokeLinecap="round" opacity={glow * (dark ? 0.55 : 0.35)} filter={`url(#${id.bloom})`} {...dash} />
      <path d={d} fill="none" stroke={`url(#${echo ? id.echo : id.copper})`} strokeWidth={5} strokeLinecap="round" {...dash} />
      <path d={d} fill="none" stroke={echo ? p.echo[1] : p.copper[1]} strokeWidth={1.4} strokeLinecap="round" opacity={0.9} {...dash} />
      {shown > 0 && shown < 1 && (
        <g>
          <circle cx={head.x} cy={head.y} r={34} fill={`url(#${id.spark})`} />
          <circle cx={head.x} cy={head.y} r={4} fill="#fff" />
        </g>
      )}
    </g>
  );
}

/** By night a small spark keeps travelling each proven wire, slowly. */
function IdleSpark({ wire, curve, time, id }: { wire: ProvenWire; curve: Cubic; time: number; id: Ids }) {
  // Wiring in plain sight is furniture, not a discovery: no sparks.
  if (wire.shown || time < wire.at + REVEAL_MS) return null;
  const t = (((time - wire.at - REVEAL_MS) / 3400 + wire.from * 0.13) % 1 + 1) % 1;
  const at = pointOn(curve, t);
  const fade = Math.sin(t * Math.PI);
  return <circle cx={at.x} cy={at.y} r={16} fill={`url(#${id.spark})`} opacity={0.75 * fade} />;
}

/** `thaw` 0..1: on a solve the last of the frost melts, and the whole diagram shows. */
function Frost({ glass, wires, time, id, p, reducedMotion, thaw }: { glass: Rect; wires: { wire: ProvenWire; curve: Cubic }[]; time: number; id: Ids; p: BrassPalette; reducedMotion: boolean; thaw: number }) {
  return (
    <g>
      <mask id={id.frostMask} maskUnits="userSpaceOnUse" x={glass.x} y={glass.y} width={glass.width} height={glass.height}>
        <rect {...glass} fill="#fff" />
        <g filter={`url(#${id.clearBlur})`}>
          {/* A half-melted margin around a fully clear channel: the frost thins before it gives way. */}
          {wires.map(({ wire, curve }) => {
            const dash = `${revealOf(wire, time, reducedMotion)} 1`;
            const d = cubicPath(curve);
            return (
              <g key={`${wire.layer}-${wire.from}-${wire.to}`}>
                <path d={d} fill="none" stroke="#999" strokeWidth={36} strokeLinecap="round" pathLength={1} strokeDasharray={dash} />
                <path d={d} fill="none" stroke="#000" strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray={dash} />
              </g>
            );
          })}
        </g>
      </mask>
      <g mask={`url(#${id.frostMask})`} opacity={1 - 0.8 * thaw}>
        {/* What waits behind the frost: shapes, never answers. */}
        <g opacity={0.5} filter={`url(#${id.clearBlur})`}>
          {tangleIn(glass).map((d, k) => (
            <path key={k} d={d} fill="none" stroke={p.copper[0]} strokeWidth={4} />
          ))}
        </g>
        <rect {...glass} fill={`url(#${id.frost})`} opacity={p.frostAlpha} />
        <rect {...glass} filter={`url(#${id.frostMottle})`} />
        <rect {...glass} filter={`url(#${id.frostNoise})`} opacity={0.5} />
        <Etching glass={glass} p={p} />
      </g>
    </g>
  );
}

/** A border etched into the frost, the way old office glass was decorated. */
function Etching({ glass, p }: { glass: Rect; p: BrassPalette }) {
  const inset = 16;
  const x0 = glass.x + inset;
  const y0 = glass.y + inset;
  const x1 = glass.x + glass.width - inset;
  const y1 = glass.y + glass.height - inset;
  const r = 22;
  const outline = `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 0 ${x1} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 0 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 0 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 0 ${x0 + r} ${y0}Z`;
  return (
    <g fill="none" stroke={p.frostSheen} strokeLinecap="round">
      <path d={outline} strokeWidth={2} opacity={0.55} />
      <path d={outline} strokeWidth={1} opacity={0.35} strokeDasharray="1 7" />
      {[
        [x0, y0, 1, 1],
        [x1, y0, -1, 1],
        [x0, y1, 1, -1],
        [x1, y1, -1, -1],
      ].map(([x, y, sx, sy], k) => (
        <path key={k} d={`M${x + sx * 30} ${y + sy * 10}q${sx * 14} ${sy * 4} ${sx * 18} ${sy * 18}q${sx * 4} ${sy * 14} ${sx * 18} ${sy * 18}M${x + sx * 42} ${y + sy * 24}a5 5 0 1 0 0.1 0`} strokeWidth={1.6} opacity={0.6} />
      ))}
    </g>
  );
}

function Pencil({ mark, geo, p }: { mark: PencilMark; geo: Geometry; p: BrassPalette }) {
  const { d, end, mid } = geo.pencil(mark.from, mark.to);
  const wrong = mark.verdict === "wrong";
  return (
    <g opacity={wrong ? 0.5 : 0.9}>
      <path d={d} fill="none" stroke={p.pencil} strokeWidth={3.2} strokeLinecap="round" strokeDasharray="13 8" />
      <path d={d} fill="none" stroke={p.pencil} strokeWidth={1.2} strokeLinecap="round" opacity={0.6} transform="translate(1.5 -1)" />
      <circle cx={end.x} cy={end.y} r={5} fill={p.pencil} />
      {wrong && <path d={`M${mid.x - 16} ${mid.y - 16}l32 32m0 -32l-32 32`} stroke={p.pencil} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

function Draft({ draft, geo, p }: { draft: NonNullable<BoardScene["drafting"]>; geo: Geometry; p: BrassPalette }) {
  if (draft.to !== null) {
    const { d } = geo.pencil(draft.from, draft.to);
    return <path d={d} fill="none" stroke={p.pencil} strokeWidth={3} strokeDasharray="6 8" strokeLinecap="round" opacity={0.8} />;
  }
  if (!draft.point) return null;
  const start = geo.pencilStart(draft.from);
  return <path d={`M${start.x} ${start.y}L${draft.point.x} ${draft.point.y}`} stroke={p.pencil} strokeWidth={3} strokeDasharray="6 8" strokeLinecap="round" opacity={0.8} />;
}
