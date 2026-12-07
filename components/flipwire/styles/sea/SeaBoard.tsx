"use client";

/*
 * Glow Sea: every switch is a jellyfish. A lit lamp is a jellyfish glowing
 * and gently pulsing; a dark one is a pale, see-through bell. Proven wires
 * are trails of light wavering like tentacles (violet for the echo); wiring in
 * plain sight is a faint current. The ghost is a deep-sea creature that is
 * only a shadow until it is caught, and glows only while its lamp is lit. On
 * a solve a wave of light ripples through every creature and a shoal of tiny
 * lights swirls round the board.
 *
 * The bob and pulse of each creature are CSS animations, so an idle board
 * needs no React rendering at all.
 */

import { useMemo, useRef } from "react";
import type { BoardScene, StyleProps } from "../style";
import { cubicPath, type Cubic, pointOn } from "../timeline";
import { ghostPresence, lampLevel, layoutStage, nodeAt, revealOf, solveWave, STAGE, type StageLayout, stageAnimating } from "../common/stage";
import { useBoardPointer } from "../common/usePointer";
import styles from "./SeaBoard.module.css";

const GLOWS = ["#5ff3ff", "#ff7ad9", "#9dff8a", "#ffd166", "#8fa8ff", "#ff9f6b"];
const ECHO_GLOW = "#c18bff";
const TRAIL_GLOW = "#9ff6ff";
const GHOST_GLOW = "#b6ffea";
const SHOAL = 46;

type Look = { dark: boolean; reducedMotion: boolean };

export function SeaBoard({ scene, time, dark, reducedMotion, inert, onPress, onMark }: StyleProps) {
  const layout = useMemo(() => layoutStage(scene.circuit, { x: 110, y: 250, width: 1380, height: 470 }, 74), [scene.circuit]);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointer = useBoardPointer(svgRef, (at) => nodeAt(layout, at.x, at.y), scene, inert, onPress, onMark);
  const wave = solveWave(scene, layout, time, reducedMotion);
  const look = { dark, reducedMotion };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
      role="img"
      aria-label={`${scene.title}: ${scene.lamps.filter((on, i) => on && !scene.circuit.switches[i].ghost).length} creatures glowing, ${scene.presses} presses`}
      data-style="glow-sea"
      className={reducedMotion ? styles.still : undefined}
      style={{ width: "100%", height: "100%", display: "block", touchAction: inert ? undefined : "none", cursor: inert ? "default" : "pointer" }}
      onPointerDown={pointer.down}
      onPointerMove={pointer.move}
      onPointerUp={pointer.up}
      onPointerCancel={pointer.cancel}
    >
      <defs>
        {[...GLOWS, GHOST_GLOW].map((glow, k) => (
          <radialGradient key={glow} id={`sea-halo-${k}`}>
            <stop offset="0" stopColor={glow} stopOpacity="0.55" />
            <stop offset="0.4" stopColor={glow} stopOpacity="0.16" />
            <stop offset="1" stopColor={glow} stopOpacity="0" />
          </radialGradient>
        ))}
        {GLOWS.map((glow, k) => (
          <radialGradient key={glow} id={`sea-bell-${k}`} cx="0.5" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="0.5" stopColor={glow} stopOpacity="0.85" />
            <stop offset="1" stopColor={glow} stopOpacity="0.35" />
          </radialGradient>
        ))}
      </defs>
      <Header scene={scene} look={look} />
      {scene.proven.map((w) => (
        <Trail key={`${w.layer}-${w.from}-${w.to}`} wire={w} layout={layout} time={time} look={look} boost={wave.all} />
      ))}
      {scene.circuit.switches.map((s, i) =>
        s.ghost ? (
          <DeepOne key={i} index={i} scene={scene} layout={layout} time={time} look={look} />
        ) : (
          <Jelly key={i} index={i} scene={scene} layout={layout} time={time} look={look} flare={wave.flare(i)} hovered={pointer.hover === i} />
        ),
      )}
      {scene.pencil.map((m) => (
        <Bubbles key={`${m.from}-${m.to}`} layout={layout} from={m.from} to={m.to} wrong={m.verdict === "wrong"} dark={dark} />
      ))}
      {(pointer.draft ?? scene.drafting) && <Draft draft={(pointer.draft ?? scene.drafting)!} layout={layout} dark={dark} />}
      {wave.since >= 0 && !reducedMotion && <Shoal layout={layout} since={wave.since} />}
    </svg>
  );
}

function Header({ scene, look }: { scene: BoardScene; look: Look }) {
  const ink = look.dark ? "#d9fbff" : "#06404d";
  const font = { fontFamily: "var(--fw-sea), sans-serif" };
  return (
    <g aria-hidden="true">
      {look.dark && (
        <text x={800} y={120} textAnchor="middle" fontSize={78} fontWeight={700} fill="none" stroke="#5ff3ff" strokeWidth={14} opacity={0.15} style={font}>
          Flipwire
        </text>
      )}
      <text x={800} y={120} textAnchor="middle" fontSize={78} fontWeight={700} fill={ink} style={font}>
        Flipwire
      </text>
      <text x={800} y={160} textAnchor="middle" fontSize={20} letterSpacing={3} fill={ink} opacity={0.8} style={font}>
        {scene.subtitle.toLowerCase().replace(/\s+/g, " ")}
      </text>
      {[
        { x: 230, text: `presses ${scene.presses}` },
        { x: 1370, text: `${scene.targetLabel.toLowerCase()} ${scene.target}` },
      ].map((b) => (
        <g key={b.x}>
          <rect x={b.x - 95} y={86} width={190} height={46} rx={23} fill={look.dark ? "rgb(20 60 80 / 0.55)" : "rgb(255 255 255 / 0.45)"} stroke={look.dark ? "#3fb8cc" : "#ffffff"} />
          <text x={b.x} y={117} textAnchor="middle" fontSize={24} fontWeight={700} fill={ink} style={font}>
            {b.text}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A jellyfish: a scalloped bell over a skirt of tentacles, bobbing on its own rhythm. */
function Jelly({ index, scene, layout, time, look, flare, hovered }: { index: number; scene: BoardScene; layout: StageLayout; time: number; look: Look; flare: number; hovered: boolean }) {
  const n = layout.nodes[index];
  const spec = scene.circuit.switches[index];
  const level = Math.min(1.5, lampLevel(scene, index, time, look.reducedMotion) + flare * 0.9);
  const glow = GLOWS[index % GLOWS.length];
  const r = n.size;
  const bell = `M${-r} 0C${-r} ${-r * 1.15} ${r} ${-r * 1.15} ${r} 0` + scallops(r);
  const focused = scene.cursor === index;
  const suggested = scene.suggested?.includes(index);
  return (
    <g transform={`translate(${n.x} ${n.y})`} data-switch={spec.label} data-lever={spec.label} data-lit={scene.lamps[index] ? "1" : "0"}>
      <g className={styles.bob} style={{ animationDelay: `${-(index * 0.73) % 4}s` }}>
        {level > 0.02 && <circle r={r * 2.6} fill={`url(#sea-halo-${index % GLOWS.length})`} opacity={Math.min(1, level) * (look.dark ? 1 : 0.7)} className={styles.pulse} />}
        <Tentacles r={r} colour={level > 0.1 ? glow : look.dark ? "#3b6f80" : "#ffffff"} level={level} dark={look.dark} />
        <path d={bell} fill={look.dark ? "rgb(120 200 230 / 0.12)" : "rgb(255 255 255 / 0.42)"} stroke={look.dark ? "#5aa8bd" : "#ffffff"} strokeOpacity={0.7} strokeWidth={2} />
        {level > 0.02 && <path d={bell} fill={`url(#sea-bell-${index % GLOWS.length})`} opacity={Math.min(1, level)} />}
        <path d={`M${-r * 0.55} ${-r * 0.5}Q0 ${-r * 0.95} ${r * 0.55} ${-r * 0.5}`} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
        <text y={-r * 0.22} textAnchor="middle" fontSize={r * (spec.label.length > 2 ? 0.48 : 0.6)} fontWeight={700} fill={level > 0.3 ? "#05323d" : look.dark ? "#9fd9e6" : "#0b5566"} style={{ fontFamily: "var(--fw-sea), sans-serif" }}>
          {spec.label}
        </text>
      </g>
      {(focused || suggested || hovered) && <circle cy={-r * 0.1} r={r * 1.35} fill="none" stroke={focused ? (look.dark ? "#ffffff" : "#0b3d91") : look.dark ? "#ffe9a8" : "#05323d"} strokeWidth={focused ? 4 : 2.5} strokeDasharray={focused ? undefined : "8 8"} />}
    </g>
  );
}

/** The bell's rim: a row of soft scallops back to where it started. */
function scallops(r: number) {
  const count = 6;
  let d = "";
  for (let k = count; k > 0; k--) {
    const x0 = -r + (2 * r * k) / count;
    const x1 = -r + (2 * r * (k - 1)) / count;
    d += `Q${(x0 + x1) / 2} ${r * 0.16} ${x1} 0`;
  }
  return `${d}Z`;
}

function Tentacles({ r, colour, level, dark }: { r: number; colour: string; level: number; dark: boolean }) {
  return (
    <g fill="none" strokeLinecap="round" className={styles.sway}>
      {[-0.6, -0.25, 0.1, 0.45, 0.75].map((k, i) => {
        const x = k * r;
        const length = r * (1.3 + (i % 3) * 0.35);
        const d = `M${x} ${r * 0.08}C${x + r * 0.25} ${length * 0.35} ${x - r * 0.25} ${length * 0.65} ${x + r * 0.1} ${length}`;
        return (
          <g key={k}>
            {level > 0.1 && <path d={d} stroke={colour} strokeWidth={6} opacity={0.22 * Math.min(1, level)} />}
            <path d={d} stroke={colour} strokeWidth={2} opacity={level > 0.1 ? 0.9 : dark ? 0.45 : 0.75} />
          </g>
        );
      })}
    </g>
  );
}

/** The ghost: an anglerfish-like shadow from the deep, its lure glowing only once caught and lit. */
function DeepOne({ index, scene, layout, time, look }: { index: number; scene: BoardScene; layout: StageLayout; time: number; look: Look }) {
  const n = layout.nodes[index];
  const spec = scene.circuit.switches[index];
  const presence = ghostPresence(scene, index, time, look.reducedMotion);
  const level = presence * lampLevel(scene, index, time, look.reducedMotion);
  const r = n.size;
  const body = `M${-r} 0C${-r * 0.8} ${-r * 0.8} ${r * 0.5} ${-r * 0.9} ${r * 0.9} ${-r * 0.1}L${r * 1.35} ${-r * 0.5}L${r * 1.3} ${r * 0.45}L${r * 0.9} ${r * 0.1}C${r * 0.5} ${r * 0.8} ${-r * 0.8} ${r * 0.8} ${-r} 0Z`;
  const outline = look.dark ? "#2c4b57" : "#1f5966";
  return (
    <g transform={`translate(${n.x} ${n.y})`} data-switch={spec.label} data-lit={scene.lamps[index] ? "1" : "0"} opacity={0.3 + presence * 0.7}>
      {level > 0.02 && <circle cx={-r * 1.35} cy={-r * 0.95} r={r * 2.2} fill={`url(#sea-halo-${GLOWS.length})`} opacity={level} />}
      <path d={body} fill={look.dark ? "#06121a" : "#164a55"} stroke={level > 0.05 ? GHOST_GLOW : outline} strokeOpacity={0.4 + level * 0.6} strokeWidth={2} />
      <path d={`M${-r * 0.55} ${-r * 0.45}Q${-r * 1.0} ${-r * 1.3} ${-r * 1.35} ${-r * 0.95}`} fill="none" stroke={outline} strokeWidth={2} />
      <circle cx={-r * 1.35} cy={-r * 0.95} r={r * 0.14} fill={level > 0.05 ? GHOST_GLOW : outline} />
      <circle cx={-r * 0.5} cy={-r * 0.15} r={r * 0.09} fill={level > 0.05 ? "#ffffff" : "#3d6d78"} />
      <path d={`M${-r * 0.95} ${r * 0.05}l${r * 0.12} ${-r * 0.12}l${r * 0.12} ${r * 0.12}l${r * 0.12} ${-r * 0.12}l${r * 0.12} ${r * 0.12}`} fill="none" stroke={level > 0.05 ? GHOST_GLOW : "#3d6d78"} strokeWidth={1.6} />
      {presence > 0.5 && (
        <text y={r * 1.15} textAnchor="middle" fontSize={r * 0.42} fontWeight={700} fill={look.dark ? "#b6ffea" : "#06404d"} style={{ fontFamily: "var(--fw-sea), sans-serif" }}>
          {spec.label}
        </text>
      )}
    </g>
  );
}

/** A trail of light following the wire's curve, wavering like a tentacle. */
function wavyPath(curve: Cubic, amplitude: number, waves: number, phase: number) {
  const steps = 48;
  let d = "";
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const p = pointOn(curve, t);
    const q = pointOn(curve, Math.min(1, t + 0.01));
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = -(q.y - p.y) / len;
    const ny = (q.x - p.x) / len;
    const off = Math.sin(t * Math.PI * 2 * waves + phase) * amplitude * Math.sin(t * Math.PI);
    d += `${k ? "L" : "M"}${(p.x + nx * off).toFixed(1)} ${(p.y + ny * off).toFixed(1)}`;
  }
  return d;
}

function Trail({ wire, layout, time, look, boost }: { wire: BoardScene["proven"][number]; layout: StageLayout; time: number; look: Look; boost: number }) {
  const curve = layout.curve(wire.from, wire.to, wire.layer, wire.shown);
  if (wire.shown) return <path d={cubicPath(curve)} fill="none" stroke={look.dark ? "#4f8ea0" : "#ffffff"} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" opacity={0.7} />;
  const shown = revealOf(wire, time, look.reducedMotion);
  const colour = wire.layer === "echo" ? ECHO_GLOW : TRAIL_GLOW;
  // About one waver every 130 units of trail, so short trails ripple and long ones undulate.
  const length = Math.hypot(curve[6] - curve[0], curve[7] - curve[1]);
  const d = wavyPath(curve, Math.min(9, length / 16), Math.max(1, Math.round(length / 130)), wire.to);
  const dash = { pathLength: 1, strokeDasharray: `${shown} 1` };
  const level = 0.8 + boost * 0.3;
  const head = pointOn(curve, shown);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={colour} strokeWidth={12} opacity={(look.dark ? 0.18 : 0.25) * level} {...dash} />
      <path d={d} stroke={colour} strokeWidth={4} opacity={0.6 * level} {...dash} />
      <path d={d} stroke={look.dark ? "#ffffff" : "#e9ffff"} strokeWidth={1.6} opacity={level} {...dash} />
      {shown > 0 && shown < 1 && <circle cx={head.x} cy={head.y} r={9} fill="#ffffff" />}
    </g>
  );
}

function Bubbles({ layout, from, to, wrong, dark }: { layout: StageLayout; from: number; to: number; wrong: boolean; dark: boolean }) {
  const a = layout.nodes[from];
  const b = layout.nodes[to];
  const dots = Math.max(5, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 34));
  return (
    <g opacity={wrong ? 0.4 : 0.85} fill="none" stroke={dark ? "#cfefff" : "#ffffff"} strokeWidth={2}>
      {Array.from({ length: dots + 1 }, (_, k) => {
        const t = k / dots;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 60;
        return <circle key={k} cx={x} cy={y} r={3 + (k % 3) * 2} />;
      })}
      {wrong && <path d={`M${(a.x + b.x) / 2 - 14} ${(a.y + b.y) / 2 + 46}l28 28m0 -28l-28 28`} strokeWidth={4} />}
    </g>
  );
}

function Draft({ draft, layout, dark }: { draft: NonNullable<BoardScene["drafting"]>; layout: StageLayout; dark: boolean }) {
  const a = layout.nodes[draft.from];
  const end = draft.to !== null ? layout.nodes[draft.to] : draft.point;
  if (!end) return null;
  return <path d={`M${a.x} ${a.y}L${end.x} ${end.y}`} stroke={dark ? "#cfefff" : "#ffffff"} strokeWidth={3} strokeDasharray="4 9" strokeLinecap="round" />;
}

/** A shoal of tiny lights that sweeps round the board after a solve, then scatters. */
function Shoal({ layout, since }: { layout: StageLayout; since: number }) {
  const xs = layout.nodes.map((n) => n.x);
  const ys = layout.nodes.map((n) => n.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const t = since / 1000;
  if (t > 5) return null;
  const fade = Math.min(1, t * 2) * Math.max(0, 1 - (t - 3.5) / 1.5);
  return (
    <g opacity={fade} pointerEvents="none">
      {Array.from({ length: SHOAL }, (_, k) => {
        const angle = t * 1.6 + (k / SHOAL) * Math.PI * 2 + Math.sin(k * 7.3) * 0.3;
        const radius = 240 + Math.sin(k * 3.1 + t * 2) * 60 + t * 40;
        return <circle key={k} cx={cx + Math.cos(angle) * radius * 1.5} cy={cy + Math.sin(angle) * radius * 0.6} r={2.5 + (k % 3)} fill={k % 4 ? "#bffcff" : "#ffd6f5"} />;
      })}
    </g>
  );
}

export const seaAnimating = (scene: BoardScene, time: number, _dark: boolean, reducedMotion: boolean) =>
  stageAnimating(scene, time, reducedMotion, false) || (!reducedMotion && scene.solvedAt !== undefined && time - scene.solvedAt < 5200);
