"use client";

/*
 * Neon Tubes: every switch is its own number bent from glass tube and hung
 * on a brick wall. A lit lamp is a tube that buzzes on and glows; a dark one
 * is cold glass. Proven wires are thin tubes that light from end to end; the
 * ghost is a cracked tube that only flickers once caught. By night the wet
 * floor below holds a reflection of everything that glows.
 *
 * The glow is drawn as stacked strokes (wide and faint to narrow and bright),
 * not SVG filters, so a full board stays cheap at 60 fps.
 */

import { useMemo, useRef } from "react";
import type { BoardScene, StyleProps } from "../style";
import { cubicPath, flicker, pointOn } from "../timeline";
import { ghostPresence, lampLevel, layoutStage, nodeAt, revealOf, solveWave, STAGE, type StageLayout, stageAnimating } from "../common/stage";
import { mixHex } from "../common/colour";
import { useBoardPointer } from "../common/usePointer";

/** Tube colours, a different gas in each switch so neighbours read apart. */
const GASES = ["#ff4fae", "#41e8ff", "#ffe14a", "#7dff6a", "#ff8a3d", "#c08bff"];
const GHOST_GAS = "#d8ccff";
const ECHO_GAS = "#6fd3ff";
const WIRE_GAS = "#ffb0dc";

type Look = { dark: boolean; reducedMotion: boolean };

export function NeonBoard({ scene, time, dark, reducedMotion, inert, onPress, onMark }: StyleProps) {
  const layout = useMemo(() => layoutStage(scene.circuit, { x: 110, y: 220, width: 1380, height: 450 }, 78), [scene.circuit]);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointer = useBoardPointer(svgRef, (at) => nodeAt(layout, at.x, at.y), scene, inert, onPress, onMark);
  const wave = solveWave(scene, layout, time, reducedMotion);
  const look = { dark, reducedMotion };
  const lit = scene.lamps.filter(Boolean).length / scene.lamps.length;
  // The floor line sits just under the lowest tube; the reflection is mirrored about it and squashed.
  const floor = Math.max(...layout.nodes.map((n) => n.y + n.size * 0.95)) + 24;

  const glowing = (
    <>
      {scene.proven.map((w) => (
        <Wire key={`${w.layer}-${w.from}-${w.to}`} wire={w} layout={layout} time={time} look={look} boost={wave.all} />
      ))}
      {scene.circuit.switches.map((s, i) =>
        s.ghost ? (
          <Ghost key={i} index={i} scene={scene} layout={layout} time={time} look={look} />
        ) : (
          <Glyph key={i} index={i} scene={scene} layout={layout} time={time} look={look} flare={wave.flare(i) + wave.all * 0.4} hovered={pointer.hover === i} />
        ),
      )}
    </>
  );

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
      role="img"
      aria-label={`${scene.title}: ${scene.lamps.filter((on, i) => on && !scene.circuit.switches[i].ghost).length} tubes lit, ${scene.presses} presses`}
      data-style="neon"
      style={{ width: "100%", height: "100%", display: "block", touchAction: inert ? undefined : "none", cursor: inert ? "default" : "pointer" }}
      onPointerDown={pointer.down}
      onPointerMove={pointer.move}
      onPointerUp={pointer.up}
      onPointerCancel={pointer.cancel}
    >
      <defs>
        {[...GASES, GHOST_GAS].map((gas, k) => (
          <radialGradient key={gas} id={`neon-halo-${k}`}>
            <stop offset="0" stopColor={gas} stopOpacity="0.5" />
            <stop offset="0.35" stopColor={gas} stopOpacity="0.18" />
            <stop offset="1" stopColor={gas} stopOpacity="0" />
          </radialGradient>
        ))}
        <linearGradient id="neon-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="neon-reflect-mask" maskUnits="userSpaceOnUse" x="0" y={floor} width={STAGE.width} height={STAGE.height - floor}>
          <rect x="0" y={floor} width={STAGE.width} height={STAGE.height - floor} fill="url(#neon-fade)" />
        </mask>
      </defs>
      <Sign scene={scene} look={look} time={time} solved={wave.all} lit={lit} />
      {glowing}
      {scene.pencil.map((m) => (
        <Chalk key={`${m.from}-${m.to}`} layout={layout} from={m.from} to={m.to} wrong={m.verdict === "wrong"} dark={dark} />
      ))}
      {(scene.drafting ?? pointer.draft) && <Draft draft={(pointer.draft ?? scene.drafting)!} layout={layout} dark={dark} />}
      {dark && (
        // The wet floor: everything that glows, upside down, squashed and fading.
        <g mask="url(#neon-reflect-mask)" pointerEvents="none" aria-hidden="true">
          <g opacity={0.32} transform={`translate(0 ${floor}) scale(1 -0.55) translate(0 ${-floor})`}>
            {glowing}
          </g>
        </g>
      )}
    </svg>
  );
}

function Sign({ scene, look, time, solved, lit }: { scene: BoardScene; look: Look; time: number; solved: number; lit: number }) {
  const on = Math.min(1, 0.55 + lit * 0.45 + solved * 0.3);
  const buzz = look.reducedMotion || solved === 0 ? 1 : 0.85 + 0.15 * flicker((time / 900) % 1, 3);
  return (
    <g aria-hidden="true">
      <TubeText x={800} y={98} size={84} text="Flipwire" gas="#ff4fae" level={on * buzz} look={look} />
      <TubeText x={250} y={92} size={30} text={`presses ${String(scene.presses).padStart(2, "0")}`} gas="#41e8ff" level={0.9} look={look} />
      <TubeText x={1350} y={92} size={30} text={`${scene.targetLabel.toLowerCase()} ${scene.target}`} gas="#ffe14a" level={0.9} look={look} />
      <text x={800} y={146} textAnchor="middle" fontSize={20} letterSpacing={4} fill={look.dark ? "#d9cbbd" : "#3a2018"} opacity={0.85} style={{ fontFamily: "var(--fw-book), serif" }}>
        {scene.subtitle}
      </text>
    </g>
  );
}

/** Text bent from tube: a cold glass outline, and when lit three layers of glow over it. */
function TubeText({ x, y, size, text, gas, level, look }: { x: number; y: number; size: number; text: string; gas: string; level: number; look: Look }) {
  const common = { x, y, textAnchor: "middle" as const, fontSize: size, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, style: { fontFamily: "var(--fw-neon), sans-serif" } };
  return (
    <g>
      <text {...common} stroke={look.dark ? "#3b2f3a" : "#efe1e4"} strokeWidth={size * 0.075} opacity={look.dark ? 0.8 : 0.95}>
        {text}
      </text>
      {level > 0.02 && (
        <>
          <text {...common} stroke={gas} strokeWidth={size * 0.32} opacity={0.12 * level}>
            {text}
          </text>
          <text {...common} stroke={gas} strokeWidth={size * 0.14} opacity={0.35 * level}>
            {text}
          </text>
          <text {...common} stroke={mixHex(gas, "#ffffff", 0.55)} strokeWidth={size * 0.05} opacity={level}>
            {text}
          </text>
        </>
      )}
    </g>
  );
}

function Glyph({ index, scene, layout, time, look, flare, hovered }: { index: number; scene: BoardScene; layout: StageLayout; time: number; look: Look; flare: number; hovered: boolean }) {
  const n = layout.nodes[index];
  const spec = scene.circuit.switches[index];
  const gas = GASES[index % GASES.length];
  let level = lampLevel(scene, index, time, look.reducedMotion);
  // Buzzing on: a lit tube stutters for its first moments.
  const since = time - scene.changedAt[index];
  if (!look.reducedMotion && scene.lamps[index] && since >= 0 && since < 320) level *= flicker(since / 320, index);
  const glow = Math.min(1.6, level * (1 + flare * 0.8));
  const w = n.size * 1.55;
  const h = n.size * 1.75;
  const frame = `M${n.x - w / 2 + 14} ${n.y - h / 2}H${n.x + w / 2 - 14}Q${n.x + w / 2} ${n.y - h / 2} ${n.x + w / 2} ${n.y - h / 2 + 14}V${n.y + h / 2 - 14}Q${n.x + w / 2} ${n.y + h / 2} ${n.x + w / 2 - 14} ${n.y + h / 2}H${n.x - w / 2 + 14}Q${n.x - w / 2} ${n.y + h / 2} ${n.x - w / 2} ${n.y + h / 2 - 14}V${n.y - h / 2 + 14}Q${n.x - w / 2} ${n.y - h / 2} ${n.x - w / 2 + 14} ${n.y - h / 2}Z`;
  const focused = scene.cursor === index;
  const suggested = scene.suggested?.includes(index);
  return (
    <g data-switch={spec.label} data-lever={spec.label} data-lit={scene.lamps[index] ? "1" : "0"}>
      {glow > 0.02 && <circle cx={n.x} cy={n.y} r={n.size * 2.6} fill={`url(#neon-halo-${index % GASES.length})`} opacity={Math.min(1, (look.dark ? 0.9 : 0.5) * glow)} />}
      {/* Clips holding the tube to the bricks. */}
      {[-1, 1].map((side) => (
        <rect key={side} x={n.x + side * w * 0.3 - 4} y={n.y - h / 2 - 9} width={8} height={12} rx={2} fill={look.dark ? "#2a2a2e" : "#55565c"} />
      ))}
      <Tube d={frame} gas={gas} level={glow} width={5} look={look} />
      <TubeText x={n.x} y={n.y + n.size * 0.42} size={n.size * 1.15} text={spec.label} gas={gas} level={glow} look={look} />
      {(focused || suggested || hovered) && (
        <path d={frame} transform={`translate(${n.x} ${n.y}) scale(1.18) translate(${-n.x} ${-n.y})`} fill="none" stroke={focused ? (look.dark ? "#ffffff" : "#1f5fd1") : look.dark ? "#ffe9a8" : "#2a1c10"} strokeWidth={focused ? 4 : 2.5} strokeDasharray={focused ? undefined : "8 8"} />
      )}
    </g>
  );
}

function Tube({ d, gas, level, width, look }: { d: string; gas: string; level: number; width: number; look: Look }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={look.dark ? "#3b2f3a" : "#efe1e4"} strokeWidth={width} opacity={0.9} />
      {level > 0.02 && (
        <>
          <path d={d} stroke={gas} strokeWidth={width * 5} opacity={0.12 * level} />
          <path d={d} stroke={gas} strokeWidth={width * 2.2} opacity={0.35 * level} />
          <path d={d} stroke={mixHex(gas, "#ffffff", 0.55)} strokeWidth={width * 0.8} opacity={Math.min(1, level)} />
        </>
      )}
    </g>
  );
}

function Ghost({ index, scene, layout, time, look }: { index: number; scene: BoardScene; layout: StageLayout; time: number; look: Look }) {
  const n = layout.nodes[index];
  const spec = scene.circuit.switches[index];
  const presence = ghostPresence(scene, index, time, look.reducedMotion);
  const lit = lampLevel(scene, index, time, look.reducedMotion);
  // A cracked tube: before it is caught it shows only as a broken outline; caught, it sputters into light.
  const sputter = presence > 0 && presence < 1 && !look.reducedMotion ? flicker(presence, index + 2) : 1;
  const level = presence * sputter * Math.max(0.35, lit);
  const w = n.size * 1.4;
  const h = n.size * 1.6;
  const frame = `M${n.x - w / 2} ${n.y - h / 2}H${n.x + w / 2}V${n.y + h / 2}H${n.x - w / 2}Z`;
  return (
    <g opacity={0.35 + presence * 0.65} data-switch={spec.label} data-lit={scene.lamps[index] ? "1" : "0"}>
      <g strokeDasharray={`${h * 0.9} ${h * 0.25} ${h * 1.3} ${h * 0.4}`}>
        <Tube d={frame} gas={GHOST_GAS} level={level} width={4} look={look} />
      </g>
      <TubeText x={n.x} y={n.y + n.size * 0.38} size={n.size} text={presence > 0.5 ? spec.label : "?"} gas={GHOST_GAS} level={level} look={look} />
    </g>
  );
}

function Wire({ wire, layout, time, look, boost }: { wire: BoardScene["proven"][number]; layout: StageLayout; time: number; look: Look; boost: number }) {
  const curve = layout.curve(wire.from, wire.to, wire.layer, wire.shown);
  const d = cubicPath(curve);
  if (wire.shown) return <path d={d} fill="none" stroke={look.dark ? "#4a4650" : "#3a3a40"} strokeWidth={3} strokeLinecap="round" opacity={0.75} />;
  const shown = revealOf(wire, time, look.reducedMotion);
  const gas = wire.layer === "echo" ? ECHO_GAS : WIRE_GAS;
  const dash = { pathLength: 1, strokeDasharray: `${shown} 1` };
  const level = 0.75 + boost * 0.4;
  const head = pointOn(curve, shown);
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={gas} strokeWidth={14} opacity={0.12 * level} {...dash} />
      <path d={d} stroke={gas} strokeWidth={6} opacity={0.35 * level} {...dash} />
      <path d={d} stroke={mixHex(gas, "#ffffff", 0.6)} strokeWidth={2.2} opacity={level} {...dash} />
      {shown > 0 && shown < 1 && <circle cx={head.x} cy={head.y} r={10} fill="#fff" opacity={0.9} />}
    </g>
  );
}

function Chalk({ layout, from, to, wrong, dark }: { layout: StageLayout; from: number; to: number; wrong: boolean; dark: boolean }) {
  const a = layout.nodes[from];
  const b = layout.nodes[to];
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - 30;
  return (
    <g opacity={wrong ? 0.45 : 0.85} stroke={dark ? "#f2ece1" : "#ffffff"} fill="none" strokeLinecap="round">
      <path d={`M${a.x} ${a.y + a.size}Q${mx} ${my + 80} ${b.x} ${b.y + b.size}`} strokeWidth={3.5} strokeDasharray="12 9" />
      <circle cx={b.x} cy={b.y + b.size} r={5} fill={dark ? "#f2ece1" : "#ffffff"} />
      {wrong && <path d={`M${mx - 14} ${my + 26}l28 28m0 -28l-28 28`} strokeWidth={4} />}
    </g>
  );
}

function Draft({ draft, layout, dark }: { draft: NonNullable<BoardScene["drafting"]>; layout: StageLayout; dark: boolean }) {
  const a = layout.nodes[draft.from];
  const end = draft.to !== null ? layout.nodes[draft.to] : draft.point;
  if (!end) return null;
  return <path d={`M${a.x} ${a.y}L${end.x} ${end.y}`} stroke={dark ? "#f2ece1" : "#ffffff"} strokeWidth={3} strokeDasharray="6 8" strokeLinecap="round" />;
}


/** The tubes keep their gentle life by night; by day they rest when nothing changes. */
export const neonAnimating = (scene: BoardScene, time: number, dark: boolean, reducedMotion: boolean) => stageAnimating(scene, time, reducedMotion, false) || (dark && scene.solvedAt !== undefined && !reducedMotion);
