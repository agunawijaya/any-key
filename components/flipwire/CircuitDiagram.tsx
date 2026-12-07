"use client";

import { boardsOf, CHAPTERS, type CampaignBoard, type ChapterId, hiddenWires, wireKey } from "@/lib/flipwire/campaign";
import type { Progress } from "@/lib/flipwire/progress";
import panel from "./panel.module.css";
import styles from "./CircuitDiagram.module.css";

/*
 * A chapter's Circuit Diagram: every lit board's wiring as an engineer would
 * draw it, from what the player has traced. Lamps are circles, wires are
 * arrows from the switch that drives them to the lamp they flip; echo wires
 * are dashed green, ghosts are hollow, wiring in plain sight is thin.
 * Untraced wires stay off the page.
 */

export function CircuitDiagram({ progress, chapter, onBack }: { progress: Progress; chapter: ChapterId; onBack: () => void }) {
  const info = CHAPTERS.find((c) => c.id === chapter)!;
  return (
    <section className={`${panel.panel} ${panel.wide}`} aria-labelledby="fw-diagram">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Hidden Circuits
      </button>
      <p className={panel.kicker}>Circuit diagram · chapter {info.number}</p>
      <h2 id="fw-diagram" className={panel.title}>
        {info.title}
      </h2>
      <ol className={styles.sheet}>
        {boardsOf(chapter).map((board, i) => {
          const record = progress.campaign[board.id];
          const traced = new Set(record?.proven ?? []);
          const wires = hiddenWires(board);
          const done = wires.filter((w) => traced.has(wireKey(w))).length;
          return (
            <li key={board.id} className={styles.card}>
              <p className={styles.caption}>
                <b>
                  Fig. {info.number}.{i + 1}
                </b>{" "}
                {board.name}
              </p>
              {record?.solved ? <Schematic board={board} traced={traced} /> : <div className={styles.blank}>Not lit yet</div>}
              <p className={styles.legend}>{record?.solved ? `${done} of ${wires.length} hidden wires traced` : " "}</p>
            </li>
          );
        })}
      </ol>
      <p className={styles.key}>
        <span className={styles.keyMain}>switch to lamp</span>
        <span className={styles.keyEcho}>second press</span>
        <span className={styles.keyShown}>in plain sight</span>
        <span className={styles.keyGhost}>ghost</span>
      </p>
    </section>
  );
}

function Schematic({ board, traced }: { board: CampaignBoard; traced: Set<string> }) {
  const xs = board.switches.map((s) => s.x);
  const ys = board.switches.map((s) => s.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1;
  const spanY = Math.max(...ys) - minY;
  const width = 300;
  const height = board.shape === "row" ? 120 : 220;
  const unit = Math.min((width - 40) / spanX, spanY ? (height - 40) / spanY : Infinity);
  const ox = (width - spanX * unit) / 2 - minX * unit;
  const oy = (height - spanY * unit) / 2 - minY * unit;
  const at = (i: number) => ({ x: ox + board.switches[i].x * unit, y: oy + board.switches[i].y * unit });
  const r = Math.min(11, unit * 0.28);
  const drawn = board.links.filter((l) => l.shown || traced.has(wireKey(l)));
  return (
    <svg className={styles.schematic} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${board.name}: ${drawn.length} wires drawn`}>
      <defs>
        <marker id={`arrow-${board.id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10Z" className={styles.arrowHead} />
        </marker>
      </defs>
      {drawn.map((l, k) => {
        const a = at(l.from);
        const b = at(l.to);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy) || 1;
        // On a row, wires going right bow above the lamps and wires going left below, echo wires further out, so none hide another.
        const side = board.shape === "row" ? (l.to > l.from ? -1 : 1) : 1;
        const reach = l.layer === "echo" ? 1.5 : 1;
        const bow = board.shape === "row" ? side * reach * Math.min(36, 10 + length * 0.16) : (l.layer === "main" ? 0.18 : -0.18) * length;
        const nx = board.shape === "row" ? 0 : -dy / length;
        const ny = board.shape === "row" ? 1 : dx / length;
        const mx = (a.x + b.x) / 2 + nx * bow;
        const my = (a.y + b.y) / 2 + ny * bow;
        const end = { x: b.x - (dx / length) * (r + 2), y: b.y - (dy / length) * (r + 2) };
        const cls = l.shown ? styles.shown : l.layer === "echo" ? styles.echo : styles.main;
        return <path key={k} d={`M${a.x} ${a.y}Q${mx} ${my} ${end.x} ${end.y}`} className={cls} markerEnd={l.shown ? undefined : `url(#arrow-${board.id})`} />;
      })}
      {board.switches.map((s, i) => {
        const p = at(i);
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={r} className={s.ghost ? styles.ghostLamp : styles.lamp} />
            <text x={p.x} y={p.y + r * 0.38} textAnchor="middle" fontSize={r * 1.05} className={styles.label}>
              {s.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
