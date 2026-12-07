/*
 * The switchboard's hardware: filament lamps under glass domes, brass toggle
 * levers with porcelain knobs, screws, engraved plates and the press counter.
 */

import type { Ids } from "./Defs";
import type { BrassPalette } from "./palette";

type Paint = { id: Ids; p: BrassPalette; dark: boolean };

/** Letters cut into brass: dark in the cut, a bright lip below it. */
export function Engraved({ x, y, size, children, weight = 700, spacing = 0, anchor = "middle", p }: { x: number; y: number; size: number; children: React.ReactNode; weight?: number; spacing?: number; anchor?: "start" | "middle" | "end"; p: BrassPalette }) {
  const common = { x, textAnchor: anchor, fontSize: size, fontWeight: weight, letterSpacing: spacing, style: { fontFamily: "var(--fw-engraved), serif" } } as const;
  return (
    <g aria-hidden="true">
      <text {...common} y={y + size * 0.045} fill={p.engraveLight} opacity={0.75}>
        {children}
      </text>
      <text {...common} y={y} fill={p.engraveInk}>
        {children}
      </text>
    </g>
  );
}

export function Screw({ x, y, r = 6, turn = 30, id, p }: { x: number; y: number; r?: number; turn?: number } & Omit<Paint, "dark">) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <circle r={r + 1.2} fill={p.brassEdge} opacity={0.55} />
      <circle r={r} fill={`url(#${id.brassDisc})`} />
      <rect x={-r * 0.8} y={-0.9} width={r * 1.6} height={1.8} rx={0.9} fill={p.engraveInk} opacity={0.8} />
    </g>
  );
}

/** A brass plate with a bevelled edge. */
export function Plate({ x, y, width, height, radius = 8, id, p }: { x: number; y: number; width: number; height: number; radius?: number } & Omit<Paint, "dark">) {
  return (
    <g>
      <rect x={x} y={y + 3} width={width} height={height} rx={radius} fill="#000" opacity={0.28} />
      <rect x={x} y={y} width={width} height={height} rx={radius} fill={`url(#${id.brass})`} stroke={p.brassEdge} strokeWidth={1.5} />
      <rect x={x + 4} y={y + 4} width={width - 8} height={height - 8} rx={Math.max(2, radius - 3)} fill="none" stroke={p.brass[0]} strokeOpacity={0.55} strokeWidth={1.2} />
    </g>
  );
}

const bulbPath = (x: number, y: number) => `M${x - 19} ${y + 47}C${x - 19} ${y + 35} ${x - 40} ${y + 24} ${x - 40} ${y}A40 40 0 1 1 ${x + 40} ${y}C${x + 40} ${y + 24} ${x + 19} ${y + 35} ${x + 19} ${y + 47}Z`;

const coilPath = (x: number, y: number) => {
  // A drooping coil between the two support wires.
  let d = `M${x - 12} ${y + 2}`;
  for (let i = 0; i < 8; i++) {
    const cx = x - 12 + (i + 0.5) * 3;
    d += `Q${cx} ${y + (i % 2 ? -4 : 8)} ${x - 12 + (i + 1) * 3} ${y + 2 + Math.sin(((i + 1) / 8) * Math.PI) * 3}`;
  }
  return d;
};

export type LampLook = {
  /** 0 dark, 1 lit; a little over 1 while it flares. */
  level: number;
  /** Ghost lamps glow a cold white once caught. */
  ghost?: boolean;
  /** 0..1: how visible the whole lamp is (an uncaught ghost is nearly invisible). */
  presence?: number;
};

export function Lamp({ x, y, look, id, p, dark }: { x: number; y: number; look: LampLook } & Paint) {
  const level = Math.max(0, look.level);
  const lit = Math.min(1, level);
  const glow = look.ghost ? id.ghostGlow : id.glow;
  const presence = look.presence ?? 1;
  return (
    <g opacity={presence}>
      {level > 0.01 && <circle cx={x} cy={y} r={(dark ? 170 : 120) * (0.85 + 0.15 * level)} fill={`url(#${glow})`} opacity={Math.min(1, level * p.glowAlpha)} />}
      {/* Socket: a ribbed brass cup on a collar. */}
      <rect x={x - 21} y={y + 44} width={42} height={30} fill={`url(#${id.brassSide})`} />
      {[50, 57, 64].map((dy) => (
        <path key={dy} d={`M${x - 21} ${y + dy}h42`} stroke={p.brassEdge} strokeOpacity={0.55} strokeWidth={1.6} />
      ))}
      <rect x={x - 29} y={y + 70} width={58} height={12} rx={4} fill={`url(#${id.brass})`} stroke={p.brassEdge} strokeWidth={1} />
      {/* Glass, then the light inside it. */}
      <path d={bulbPath(x, y)} fill={`url(#${id.glassOff})`} stroke={dark ? "#6d665c" : "#a59d8f"} strokeOpacity={0.7} strokeWidth={1.4} />
      {lit > 0 && <path d={bulbPath(x, y)} fill={look.ghost ? p.ghostGlow : `url(#${id.glassOn})`} opacity={look.ghost ? lit * 0.55 : lit * 0.92} />}
      <path d={`M${x - 7} ${y + 46}L${x - 12} ${y + 3}M${x + 7} ${y + 46}L${x + 12} ${y + 3}`} stroke={dark ? "#5b5045" : "#7a6c5c"} strokeWidth={1.4} fill="none" />
      <path d={`M${x - 9} ${y + 46}h18`} stroke={dark ? "#3a332b" : "#8e8578"} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
      <path d={coilPath(x, y)} fill="none" stroke={p.filamentOff} strokeWidth={1.8} strokeLinecap="round" />
      {lit > 0 && (
        <>
          <path d={coilPath(x, y)} fill="none" stroke={look.ghost ? p.ghostGlow : p.glowOn} strokeWidth={7} strokeLinecap="round" opacity={lit * 0.7} filter={`url(#${id.bloom})`} />
          <path d={coilPath(x, y)} fill="none" stroke={look.ghost ? "#f4faff" : p.filamentOn} strokeWidth={2.2} strokeLinecap="round" opacity={lit} />
        </>
      )}
      {/* Reflections on the glass. */}
      <ellipse cx={x - 17} cy={y - 16} rx={7} ry={15} transform={`rotate(28 ${x - 17} ${y - 16})`} fill="#fff" opacity={dark ? 0.16 + lit * 0.2 : 0.62} />
      <path d={`M${x + 22} ${y - 26}A32 32 0 0 1 ${x + 31} ${y + 2}`} stroke="#fff" strokeOpacity={dark ? 0.12 : 0.45} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </g>
  );
}

/**
 * A toggle lever, seen from the front: up when its lamp is lit, down when
 * dark. `position` runs from -1 (up) to 1 (down); through 0 it points
 * straight out at the player, so the knob passes over the pivot.
 */
export function Lever({ x, y, position, id, p, dark }: { x: number; y: number; position: number } & Paint) {
  const reach = 62;
  const tipY = y + position * reach;
  const foreshorten = 1 - Math.abs(position);
  const knobR = 17 + foreshorten * 5;
  const w0 = 7;
  const w1 = 4.5;
  return (
    <g>
      {/* Rosette */}
      <circle cx={x} cy={y + 4} r={40} fill="#000" opacity={dark ? 0.5 : 0.25} />
      <circle cx={x} cy={y} r={39} fill={`url(#${id.brassDisc})`} stroke={p.brassEdge} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={30} fill="none" stroke={p.brass[3]} strokeOpacity={0.6} strokeWidth={2} />
      <circle cx={x} cy={y} r={28.5} fill="none" stroke={p.brass[0]} strokeOpacity={0.5} strokeWidth={1} />
      <Screw x={x - 31} y={y + 22} r={4.2} turn={20} id={id} p={p} />
      <Screw x={x + 31} y={y - 22} r={4.2} turn={-40} id={id} p={p} />
      <rect x={x - 6.5} y={y - 23} width={13} height={46} rx={6.5} fill={dark ? "#0b0703" : "#2b1b08"} />
      <rect x={x - 6.5} y={y - 23} width={13} height={46} rx={6.5} fill="none" stroke={p.brass[0]} strokeOpacity={0.35} />
      {/* Arm shadow, arm, knob. */}
      <path d={`M${x - w0} ${y + 6}L${x - w1 + 5} ${tipY + 10}L${x + w1 + 5} ${tipY + 10}L${x + w0 + 5} ${y + 6}Z`} fill="#000" opacity={0.25 * (1 - foreshorten * 0.6)} />
      <path d={`M${x - w0} ${y}L${x - w1} ${tipY}L${x + w1} ${tipY}L${x + w0} ${y}Z`} fill={`url(#${id.brassSide})`} stroke={p.brassEdge} strokeWidth={0.8} />
      <circle cx={x} cy={y} r={9} fill={`url(#${id.brassDisc})`} stroke={p.brassEdge} strokeWidth={1} />
      <ellipse cx={x + 3} cy={tipY + 5} rx={knobR} ry={knobR * 0.92} fill="#000" opacity={0.3} />
      <ellipse cx={x} cy={tipY} rx={knobR} ry={knobR * 0.92} fill={`url(#${id.porcelain})`} stroke={p.porcelain[2]} strokeWidth={1} />
      <ellipse cx={x - knobR * 0.32} cy={tipY - knobR * 0.36} rx={knobR * 0.36} ry={knobR * 0.22} fill="#fff" opacity={0.85} />
    </g>
  );
}

/** The number plate under a lever; an uncaught ghost's plate is blank, and its number is cut in when it is caught. */
export function NumberPlate({ x, y, label, engraved = 1, id, p }: { x: number; y: number; label: string; engraved?: number } & Omit<Paint, "dark">) {
  const width = label.length > 1 ? 70 : 60;
  const clip = `${id.brass}-plate-${Math.round(x)}-${Math.round(y)}`;
  const text = (
    <Engraved x={x} y={y + 10} size={label.length > 1 ? 25 : 28} p={p}>
      {label}
    </Engraved>
  );
  return (
    <g>
      <Plate x={x - width / 2} y={y - 22} width={width} height={44} radius={7} id={id} p={p} />
      <Screw x={x - width / 2 + 9} y={y} r={3.2} id={id} p={p} turn={70} />
      <Screw x={x + width / 2 - 9} y={y} r={3.2} id={id} p={p} turn={-15} />
      {engraved >= 1 && text}
      {engraved > 0 && engraved < 1 && (
        <>
          <clipPath id={clip}>
            <rect x={x - width / 2} y={y - 22} width={width * engraved} height={44} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>{text}</g>
        </>
      )}
    </g>
  );
}

/** The press counter: two number drums behind a window, a label cut above. */
export function Counter({ x, y, value, label, id, p }: { x: number; y: number; value: number; label: string } & Omit<Paint, "dark">) {
  const digits = String(Math.min(99, value)).padStart(2, "0").split("");
  return (
    <g>
      <Plate x={x - 92} y={y - 36} width={184} height={74} radius={10} id={id} p={p} />
      <Engraved x={x} y={y - 12} size={13} spacing={3.5} p={p}>
        {label}
      </Engraved>
      <rect x={x - 38} y={y - 4} width={76} height={34} rx={4} fill={p.counterFace} stroke={p.brassEdge} strokeWidth={1.5} />
      {digits.map((d, i) => (
        <g key={i}>
          <rect x={x - 34 + i * 36} y={y - 1} width={32} height={28} rx={2} fill={p.counterFace} />
          <text x={x - 18 + i * 36} y={y + 22} textAnchor="middle" fontSize={24} fontWeight={700} fill={p.counterInk} style={{ fontFamily: "var(--fw-engraved), serif" }}>
            {d}
          </text>
        </g>
      ))}
      <rect x={x - 38} y={y - 4} width={76} height={11} rx={3} fill="#fff" opacity={0.08} />
      <Screw x={x - 78} y={y + 14} r={4} id={id} p={p} />
      <Screw x={x + 78} y={y + 14} r={4} id={id} p={p} turn={-60} />
    </g>
  );
}
