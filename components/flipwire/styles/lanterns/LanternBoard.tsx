"use client";

/*
 * Paper Lanterns: a festival garden where every switch is a paper lantern
 * hung on a string from a bamboo pole. A lit lamp glows from inside; a dark
 * one is plain paper by day and a shadow by night. Proven wires are red
 * threads tied from lantern to lantern (gold for the echo); wiring in plain
 * sight is garden twine. The ghost is a lantern tucked away among leaves,
 * which part when it is caught. On a solve every lantern rises a little on
 * its string and they sway together.
 */

import { useMemo, useRef } from "react";
import type { BoardScene, StyleProps } from "../style";
import { cubicPath, type Cubic, pointOn } from "../timeline";
import { ghostPresence, lampLevel, layoutStage, nodeAt, revealOf, solveWave, STAGE, type StageLayout, stageAnimating } from "../common/stage";
import { mixHex } from "../common/colour";
import { useBoardPointer } from "../common/usePointer";

/** Paper colours, by switch. */
const PAPERS = ["#d8432f", "#e9a23b", "#c7344f", "#f0c86a", "#d95f2a", "#b9375e"];
const POLE_Y = 150;

type Look = { dark: boolean; reducedMotion: boolean };

/** How a lantern hangs right now: lifted and swinging on a solve. */
type Hang = { lift: number; swing: number };

export function LanternBoard({ scene, time, dark, reducedMotion, inert, onPress, onMark }: StyleProps) {
  const layout = useMemo(() => layoutStage(scene.circuit, { x: 120, y: 330, width: 1360, height: 400 }, 72), [scene.circuit]);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointer = useBoardPointer(svgRef, (at) => nodeAt(layout, at.x, at.y), scene, inert, onPress, onMark);
  const wave = solveWave(scene, layout, time, reducedMotion);
  const look = { dark, reducedMotion };
  const hang = (i: number): Hang => {
    if (wave.since < 0 || reducedMotion) return { lift: 0, swing: 0 };
    const settle = Math.max(0, 1 - wave.since / 4000);
    // A long string swings through a smaller angle, so every lantern travels about as far.
    const reach = Math.min(1, 240 / Math.max(1, layout.nodes[i].y - POLE_Y));
    return { lift: -16 * Math.min(1, wave.all * 1.5) + -10 * wave.flare(i), swing: 7 * reach * settle * Math.sin(wave.since / 380) * wave.all };
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
      role="img"
      aria-label={`${scene.title}: ${scene.lamps.filter((on, i) => on && !scene.circuit.switches[i].ghost).length} lanterns lit, ${scene.presses} presses`}
      data-style="lanterns"
      style={{ width: "100%", height: "100%", display: "block", touchAction: inert ? undefined : "none", cursor: inert ? "default" : "pointer" }}
      onPointerDown={pointer.down}
      onPointerMove={pointer.move}
      onPointerUp={pointer.up}
      onPointerCancel={pointer.cancel}
    >
      <defs>
        <radialGradient id="lantern-glow">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.75" />
          <stop offset="0.35" stopColor="#ffb347" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ff9a2a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lantern-ghost-glow">
          <stop offset="0" stopColor="#b8ffe0" stopOpacity="0.7" />
          <stop offset="1" stopColor="#7fe6bd" stopOpacity="0" />
        </radialGradient>
        {PAPERS.map((paper, k) => (
          <radialGradient key={paper} id={`lantern-lit-${k}`} cx="0.5" cy="0.45" r="0.6">
            <stop offset="0" stopColor="#fff6cf" />
            <stop offset="0.45" stopColor="#ffd27a" />
            <stop offset="1" stopColor={paper} />
          </radialGradient>
        ))}
      </defs>
      <Pole />
      {/* Every string first, so a lower lantern's string passes behind the lanterns above it. */}
      {layout.nodes.map((n, i) => {
        const h = hang(i);
        return <path key={i} d={`M${n.x} ${POLE_Y + 8}V${n.y + h.lift - n.size * 0.95}`} stroke={dark ? "#4b4236" : "#5b4630"} strokeWidth={1.6} transform={`rotate(${h.swing} ${n.x} ${POLE_Y})`} />;
      })}
      <Header scene={scene} look={look} />
      {scene.proven.map((w) => (
        <Thread key={`${w.layer}-${w.from}-${w.to}`} wire={w} layout={layout} time={time} look={look} hang={hang} />
      ))}
      {scene.circuit.switches.map((s, i) => (
        <Lantern key={i} index={i} scene={scene} layout={layout} time={time} look={look} hang={hang(i)} flare={wave.flare(i)} hovered={pointer.hover === i} />
      ))}
      {scene.pencil.map((m) => (
        <Pencil key={`${m.from}-${m.to}`} layout={layout} from={m.from} to={m.to} wrong={m.verdict === "wrong"} dark={dark} />
      ))}
      {(pointer.draft ?? scene.drafting) && <Draft draft={(pointer.draft ?? scene.drafting)!} layout={layout} dark={dark} />}
    </svg>
  );
}

function Pole() {
  return (
    <g aria-hidden="true">
      <rect x={60} y={POLE_Y - 9} width={1480} height={18} rx={9} fill="#b99b5a" />
      {Array.from({ length: 9 }, (_, k) => (
        <rect key={k} x={60 + k * 185} y={POLE_Y - 10} width={6} height={20} rx={2} fill="#8a6f3a" />
      ))}
      <rect x={60} y={POLE_Y - 9} width={1480} height={5} rx={3} fill="#e4cf93" opacity={0.6} />
    </g>
  );
}

function Header({ scene, look }: { scene: BoardScene; look: Look }) {
  const ink = look.dark ? "#f3e4c4" : "#3b2412";
  const brush = { fontFamily: "var(--fw-brush), cursive" };
  return (
    <g aria-hidden="true">
      {/* A painted board hung from the pole by two cords. */}
      <path d={`M690 ${POLE_Y}L700 ${POLE_Y + 36}M910 ${POLE_Y}L900 ${POLE_Y + 36}`} stroke="#6b4a2b" strokeWidth={2} />
      <rect x={640} y={POLE_Y + 34} width={320} height={64} rx={8} fill={look.dark ? "#3a2616" : "#c99a5b"} stroke="#6b4a2b" strokeWidth={2} />
      <text x={800} y={POLE_Y + 80} textAnchor="middle" fontSize={40} fontWeight={700} fill={look.dark ? "#ffd99a" : "#3b1f0c"} style={brush}>
        Flipwire
      </text>
      <text x={800} y={POLE_Y + 124} textAnchor="middle" fontSize={20} fill={ink} opacity={0.85} style={brush}>
        {scene.subtitle.replace(/\s+/g, " ").toLowerCase()}
      </text>
      {[
        { x: 200, text: `presses ${scene.presses}` },
        { x: 1400, text: `${scene.targetLabel.toLowerCase()} ${scene.target}` },
      ].map((tag) => (
        <g key={tag.x}>
          <path d={`M${tag.x} ${POLE_Y}V${POLE_Y + 26}`} stroke="#6b4a2b" strokeWidth={2} />
          <path d={`M${tag.x - 70} ${POLE_Y + 26}h140l-12 44h-116Z`} fill={look.dark ? "#2a2a33" : "#f6efdc"} stroke={look.dark ? "#555" : "#c9b68e"} />
          <text x={tag.x} y={POLE_Y + 58} textAnchor="middle" fontSize={24} fill={ink} style={brush}>
            {tag.text}
          </text>
        </g>
      ))}
    </g>
  );
}

/** One lantern, swinging about the point where its string meets the pole. */
function Lantern({ index, scene, layout, time, look, hang, flare, hovered }: { index: number; scene: BoardScene; layout: StageLayout; time: number; look: Look; hang: Hang; flare: number; hovered: boolean }) {
  const n = layout.nodes[index];
  const spec = scene.circuit.switches[index];
  const ghost = !!spec.ghost;
  const presence = ghost ? ghostPresence(scene, index, time, look.reducedMotion) : 1;
  const level = Math.min(1.4, lampLevel(scene, index, time, look.reducedMotion) * (ghost ? presence : 1) + flare * 0.5);
  const r = n.size;
  const cx = n.x;
  const cy = n.y + hang.lift;
  const paper = PAPERS[index % PAPERS.length];
  const focused = scene.cursor === index;
  const suggested = scene.suggested?.includes(index);
  const body = `M${cx - r * 0.55} ${cy - r * 0.82}C${cx - r * 1.05} ${cy - r * 0.6} ${cx - r * 1.05} ${cy + r * 0.6} ${cx - r * 0.55} ${cy + r * 0.82}H${cx + r * 0.55}C${cx + r * 1.05} ${cy + r * 0.6} ${cx + r * 1.05} ${cy - r * 0.6} ${cx + r * 0.55} ${cy - r * 0.82}Z`;
  const paperOff = look.dark ? "#2b2622" : mixHex(paper, "#fff3e0", 0.62);
  return (
    <g data-switch={spec.label} data-lever={ghost ? undefined : spec.label} data-lit={scene.lamps[index] ? "1" : "0"} transform={`rotate(${hang.swing} ${cx} ${POLE_Y})`}>
      {level > 0.02 && <circle cx={cx} cy={cy} r={r * (look.dark ? 3.2 : 2.2)} fill={`url(#${ghost ? "lantern-ghost-glow" : "lantern-glow"})`} opacity={Math.min(1, level) * (look.dark ? 1 : 0.6)} />}
      <path d={body} fill={paperOff} stroke={look.dark ? "#1b1713" : mixHex(paper, "#000000", 0.25)} strokeWidth={1.5} />
      {level > 0.02 && <path d={body} fill={ghost ? "#c9ffe8" : `url(#lantern-lit-${index % PAPERS.length})`} opacity={Math.min(1, level)} />}
      {/* Ribs of the bamboo frame, showing through the paper. */}
      {[-0.55, -0.2, 0.2, 0.55].map((k) => (
        <path key={k} d={`M${cx + k * r * 0.9} ${cy - r * 0.8}Q${cx + k * r * 1.75} ${cy} ${cx + k * r * 0.9} ${cy + r * 0.8}`} fill="none" stroke={look.dark && level < 0.1 ? "#3d352c" : "#7a3a1a"} strokeOpacity={0.35 + level * 0.15} strokeWidth={1.4} />
      ))}
      <rect x={cx - r * 0.6} y={cy - r * 0.98} width={r * 1.2} height={r * 0.2} rx={r * 0.06} fill="#2e1d10" />
      <rect x={cx - r * 0.6} y={cy + r * 0.78} width={r * 1.2} height={r * 0.2} rx={r * 0.06} fill="#2e1d10" />
      <path d={`M${cx} ${cy + r * 0.98}v${r * 0.45}`} stroke="#b0242a" strokeWidth={3} strokeLinecap="round" />
      <circle cx={cx} cy={cy + r * 1.02} r={r * 0.07} fill="#d9b44a" />
      <text x={cx} y={cy + r * 0.2} textAnchor="middle" fontSize={r * (spec.label.length > 2 ? 0.5 : 0.62)} fontWeight={700} fill={look.dark && level < 0.1 ? "#7b6d5d" : "#3a1606"} style={{ fontFamily: "var(--fw-brush), cursive" }}>
        {ghost && presence < 0.5 ? "" : spec.label}
      </text>
      {ghost && <Leaves cx={cx} cy={cy} r={r} part={presence} dark={look.dark} />}
      {(focused || suggested || hovered) && (
        <ellipse cx={cx} cy={cy} rx={r * 1.12} ry={r * 1.2} fill="none" stroke={focused ? (look.dark ? "#ffffff" : "#1f5fd1") : look.dark ? "#ffe9a8" : "#2a1c10"} strokeWidth={focused ? 4 : 2.5} strokeDasharray={focused ? undefined : "8 8"} />
      )}
    </g>
  );
}

/** A clump of leaves hiding the ghost's lantern; `part` 0..1 pushes them aside. */
function Leaves({ cx, cy, r, part, dark }: { cx: number; cy: number; r: number; part: number; dark: boolean }) {
  return (
    <g opacity={1 - part * 0.85}>
      {Array.from({ length: 11 }, (_, k) => {
        const a = (k / 11) * Math.PI * 2;
        const spread = r * (0.35 + part * 1.2);
        const x = cx + Math.cos(a) * spread * (0.6 + (k % 3) * 0.2);
        const y = cy + Math.sin(a) * spread * (0.7 + (k % 2) * 0.3);
        return <ellipse key={k} cx={x} cy={y} rx={r * 0.62} ry={r * 0.27} transform={`rotate(${(a * 180) / Math.PI + 30} ${x} ${y})`} fill={dark ? (k % 2 ? "#0d1c12" : "#132619") : k % 2 ? "#4f8a3a" : "#6aa64a"} />;
      })}
    </g>
  );
}

/** A thread tied from lantern to lantern, sagging between them; tops for the echo, bottoms for the main wiring. */
function threadCurve(layout: StageLayout, from: number, to: number, layer: "main" | "echo", hang: (i: number) => Hang): Cubic {
  const a = layout.nodes[from];
  const b = layout.nodes[to];
  const side = layer === "main" ? 1 : -1;
  const ya = a.y + hang(from).lift + side * a.size * 0.9;
  const yb = b.y + hang(to).lift + side * b.size * 0.9;
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  const sag = (layer === "main" ? 1 : 0.45) * (30 + span * 0.18);
  return [a.x, ya, a.x + (b.x - a.x) * 0.25, Math.max(ya, yb) + sag, b.x - (b.x - a.x) * 0.25, Math.max(ya, yb) + sag, b.x, yb];
}

function Thread({ wire, layout, time, look, hang }: { wire: BoardScene["proven"][number]; layout: StageLayout; time: number; look: Look; hang: (i: number) => Hang }) {
  const curve = threadCurve(layout, wire.from, wire.to, wire.layer, hang);
  const d = cubicPath(curve);
  if (wire.shown) return <path d={d} fill="none" stroke={look.dark ? "#6b5a40" : "#9c7f52"} strokeWidth={2} opacity={0.8} />;
  const shown = revealOf(wire, time, look.reducedMotion);
  const colour = wire.layer === "echo" ? "#e8c04a" : look.dark ? "#ff5a4a" : "#c4161c";
  const head = pointOn(curve, shown);
  return (
    <g fill="none" strokeLinecap="round">
      {look.dark && <path d={d} stroke={colour} strokeWidth={8} opacity={0.18} pathLength={1} strokeDasharray={`${shown} 1`} />}
      <path d={d} stroke={colour} strokeWidth={3} pathLength={1} strokeDasharray={`${shown} 1`} />
      {shown >= 1 && (
        <>
          <circle cx={curve[0]} cy={curve[1]} r={4.5} fill={colour} />
          <circle cx={curve[6]} cy={curve[7]} r={4.5} fill={colour} />
        </>
      )}
      {shown > 0 && shown < 1 && <circle cx={head.x} cy={head.y} r={6} fill="#fff3d6" />}
    </g>
  );
}

function Pencil({ layout, from, to, wrong, dark }: { layout: StageLayout; from: number; to: number; wrong: boolean; dark: boolean }) {
  const a = layout.nodes[from];
  const b = layout.nodes[to];
  const mx = (a.x + b.x) / 2;
  const my = Math.max(a.y, b.y) + 70;
  return (
    <g opacity={wrong ? 0.45 : 0.85} stroke={dark ? "#e9e1d0" : "#4a3a2a"} fill="none" strokeLinecap="round">
      <path d={`M${a.x} ${a.y + a.size}Q${mx} ${my + 40} ${b.x} ${b.y + b.size}`} strokeWidth={2.5} strokeDasharray="10 9" />
      {wrong && <path d={`M${mx - 12} ${my}l24 24m0 -24l-24 24`} strokeWidth={3.5} />}
    </g>
  );
}

function Draft({ draft, layout, dark }: { draft: NonNullable<BoardScene["drafting"]>; layout: StageLayout; dark: boolean }) {
  const a = layout.nodes[draft.from];
  const end = draft.to !== null ? layout.nodes[draft.to] : draft.point;
  if (!end) return null;
  return <path d={`M${a.x} ${a.y}L${end.x} ${end.y}`} stroke={dark ? "#e9e1d0" : "#4a3a2a"} strokeWidth={2.5} strokeDasharray="6 8" strokeLinecap="round" />;
}


export const lanternsAnimating = (scene: BoardScene, time: number, _dark: boolean, reducedMotion: boolean) =>
  stageAnimating(scene, time, reducedMotion, false) || (!reducedMotion && scene.solvedAt !== undefined && time - scene.solvedAt < 4500);
