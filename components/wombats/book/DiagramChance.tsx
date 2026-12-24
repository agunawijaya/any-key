import { shown } from "@/lib/wombats/numbers";
import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { Ink, PIGMENT, Wash, type Pigment } from "../art/ink";
import { Arrow, DIAGRAM_H, DIAGRAM_W, Label, niceStep, r1, stepsBetween, type Ctx, type Pt } from "./DiagramKit";
import styles from "./Book.module.css";

/*
 * Chance, data and systems: the probability tree, the bar chart and the
 * augmented matrix. All three are mostly lettering, so the drawing keeps out
 * of the way: thin ink, a little wash, and room round every label.
 */

type TreeData = Extract<DiagramData, { kind: "tree" }>;
type ChartData = Extract<DiagramData, { kind: "chart" }>;
type MatrixData = Extract<DiagramData, { kind: "matrix" }>;

/** How wide a run of hand lettering comes out, near enough to keep labels apart. */
const letteringWidth = (text: string, size: number) => text.length * size * 0.46;

/* ---------- Probability tree ---------- */

const TREE = { rootX: 34, firstEnd: 176, secondStart: 236, secondEnd: 372, top: 22, bottom: 232 };

/**
 * A probability written above a branch, a share `t` of the way along it,
 * lifted clear of the line. At t = 1 it sits over the branch's very end, just
 * before the leaf's name, where a fan of three branches is widest apart.
 */
function BranchP({ from, to, t, text, refId, ctx, size }: { from: Pt; to: Pt; t: number; text: string; refId?: string; ctx: Ctx; size: number }) {
  if (t >= 1) return <Label x={r1(to[0] - 4)} y={r1(to[1] - 6)} text={text} ctx={ctx} refId={refId} anchor="end" size={size} halo />;
  const x = from[0] + (to[0] - from[0]) * t;
  const y = from[1] + (to[1] - from[1]) * t;
  // Going down, the label sits up and to the right of the line; going up, up and to the left, so it never straddles it.
  const slope = (to[1] - from[1]) / (to[0] - from[0] || 1);
  const shift = Math.abs(slope) < 0.08 ? 0 : slope > 0 ? 8 : -8;
  return <Label x={r1(x + shift)} y={r1(y - 7)} text={text} ctx={ctx} refId={refId} size={size} halo />;
}

export function Tree({ d, ctx }: { d: TreeData; ctx: Ctx }) {
  const firsts = d.branches.slice(0, 3);
  // Every leaf gets an even share of the page's height; a first branch with no second ones is a leaf itself.
  const leafCounts = firsts.map((b) => Math.max(1, Math.min(3, b.then?.length ?? 0)));
  const leaves = leafCounts.reduce((n, c) => n + c, 0);
  const gap = (TREE.bottom - TREE.top) / leaves;
  const crowded = leaves > 6;
  const pSize = crowded ? 15 : 17;
  const leafSize = crowded ? 16 : 18;
  const root: Pt = [TREE.rootX, (TREE.top + TREE.bottom) / 2];
  // The leaves move left when their names and outcomes need the room, as far as the branches allow.
  const need = Math.max(
    0,
    ...firsts.flatMap((b) => (b.then ?? []).map((s) => letteringWidth(s.label, leafSize) + (s.outcome ? 22 + letteringWidth(ctx.found[s.outcome.ref ?? ""] ?? s.outcome.label, leafSize - 1) : 0))),
  );
  const shift = Math.min(70, Math.max(0, TREE.secondEnd + 14 + need - (DIAGRAM_W - 6)));
  const firstEnd = TREE.firstEnd - shift * 0.5;
  const secondStart = TREE.secondStart - shift * 0.5;
  const secondEnd = TREE.secondEnd - shift;
  let next = 0;
  const layout = firsts.map((b, i) => {
    const ys = Array.from({ length: leafCounts[i] }, () => TREE.top + gap * (next++ + 0.5));
    const node: Pt = [firstEnd, ys.reduce((n, y) => n + y, 0) / ys.length];
    return { b, node, ys };
  });
  return (
    <>
      <circle cx={root[0]} cy={root[1]} r={4.5} fill={PIGMENT.ink} />
      {layout.map(({ b, node, ys }, i) => {
        const seconds = (b.then ?? []).slice(0, 3);
        const fork: Pt = [secondStart, node[1]];
        return (
          <g key={i}>
            <Ink d={`M${root[0]} ${r1(root[1])}L${node[0]} ${r1(node[1])}`} width={1.8} />
            <BranchP from={root} to={node} t={0.55} text={b.p} refId={b.ref} ctx={ctx} size={18} />
            <Label x={node[0] + 8} y={r1(node[1] + 6)} text={b.label} ctx={ctx} anchor="start" size={18} />
            {seconds.map((s, j) => {
              const leaf: Pt = [secondEnd, ys[j]];
              const outcomeX = leaf[0] + 8 + letteringWidth(s.label, leafSize) + 14;
              // When even then the outcome won't fit after the leaf's name, the outcome (which names it) stands alone.
              const outcomeText = s.outcome ? ctx.found[s.outcome.ref ?? ""] ?? s.outcome.label : "";
              const fits = outcomeX + letteringWidth(outcomeText, leafSize - 1) <= DIAGRAM_W - 6;
              return (
                <g key={j}>
                  <Ink d={`M${fork[0]} ${r1(fork[1])}L${leaf[0]} ${r1(leaf[1])}`} width={1.6} />
                  <BranchP from={fork} to={leaf} t={seconds.length > 2 ? 1 : 0.55} text={s.p} refId={s.ref} ctx={ctx} size={pSize} />
                  {(fits || !s.outcome) && <Label x={leaf[0] + 8} y={r1(leaf[1] + 6)} text={s.label} ctx={ctx} anchor="start" size={leafSize} />}
                  {s.outcome && (
                    <>
                      {fits && <Ink d={`M${r1(outcomeX - 9)} ${r1(leaf[1])}h5`} width={1} strokeOpacity={0.4} />}
                      <Label x={r1(fits ? outcomeX : leaf[0] + 8)} y={r1(leaf[1] + 6)} text={s.outcome.label} ctx={ctx} refId={s.outcome.ref} anchor="start" size={leafSize - 1} />
                    </>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </>
  );
}

/* ---------- Bar chart ---------- */

const CHART = { left: 70, right: 488, top: 26, bottom: 192 };
const BAR_COLOURS: Pigment[] = ["sky", "rose", "lemon", "sap", "orange", "violet"];

export function Chart({ d, ctx }: { d: ChartData; ctx: Ctx }) {
  // An asked bar is not drawn at its true height (that would show the answer): it stands a little above its
  // neighbour, its top broken off, and the scale is set by the bars the reader is given.
  const isAsked = (b: ChartData["bars"][number]) => (b.missing ?? b.shown === "?") && !(b.ref && ctx.found[b.ref]);
  const known = d.bars.filter((b) => !isAsked(b)).map((b) => b.value);
  const most = Math.max(...known, d.line?.at ?? 0, 1e-9);
  const shownValue = (i: number) => {
    if (!isAsked(d.bars[i])) return d.bars[i].value;
    const neighbour = [d.bars[i - 1], d.bars[i + 1]].find((b) => b && !isAsked(b));
    return Math.min((neighbour?.value ?? most * 0.6) * 1.3, most);
  };
  const step = niceStep(most, 4);
  const yMax = Math.ceil((most * 1.08) / step) * step;
  const py = (v: number) => CHART.bottom - (v / yMax) * (CHART.bottom - CHART.top);
  const ticks = stepsBetween(0, yMax, step);
  // A line across keeps a strip clear at the right for its name.
  const barsRight = d.line ? CHART.right - 74 : CHART.right;
  const slot = (barsRight - CHART.left - 10) / Math.max(d.bars.length, 1);
  const barW = Math.min(64, slot * 0.62);
  const labelSize = slot < 60 ? 14 : 16;
  const bars = d.bars.map((b, i) => {
    const cx = CHART.left + 10 + slot * (i + 0.5);
    const top = py(shownValue(i));
    const asked = isAsked(b);
    // A broken top: a zigzag where the bar would go on, so it reads as "some height, not this one".
    const lid = asked ? `l${r1(barW / 4)} -6l${r1(barW / 4)} 6l${r1(barW / 4)} -6l${r1(barW / 4)} 6` : `h${r1(barW)}`;
    const bar = `M${r1(cx - barW / 2)} ${CHART.bottom}V${r1(top)}${lid}V${CHART.bottom}`;
    return { b, cx, top, bar, asked };
  });
  return (
    <>
      <Ink d={ticks.slice(1).map((v) => `M${CHART.left} ${r1(py(v))}H${CHART.right}`).join("")} width={0.8} strokeOpacity={0.14} />
      {bars.map(({ b, cx, bar, asked }, i) => (
        <g key={i}>
          <Wash color={asked ? "lemon" : BAR_COLOURS[i % BAR_COLOURS.length]} opacity={asked ? 0.4 : 0.6} d={`${bar}z`} shift={0.8} />
          <Ink d={bar} width={1.6} strokeDasharray={asked ? "6 5" : undefined} />
          <Label x={r1(cx)} y={CHART.bottom + 20} text={b.label} ctx={ctx} size={labelSize} />
        </g>
      ))}
      {d.line && (
        <>
          <path d={`M${CHART.left} ${r1(py(d.line.at))}H${CHART.right}`} stroke={PIGMENT.red} strokeWidth={1.8} strokeDasharray="9 6" strokeLinecap="round" />
          <Label x={CHART.right} y={r1(py(d.line.at) - 7)} text={d.line.label} ctx={ctx} refId={d.line.ref} anchor="end" size={17} halo />
        </>
      )}
      {bars.map(({ b, cx, top }, i) => b.shown && <Label key={i} x={r1(cx)} y={r1(top - 8)} text={b.shown} ctx={ctx} refId={b.ref} size={17} halo />)}
      <Arrow from={[CHART.left, CHART.bottom]} to={[CHART.right + 14, CHART.bottom]} width={1.6} head={8} />
      <Arrow from={[CHART.left, CHART.bottom]} to={[CHART.left, CHART.top - 16]} width={1.6} head={8} />
      <Ink d={ticks.map((v) => `M${CHART.left - 4} ${r1(py(v))}h8`).join("")} width={1.2} />
      {ticks.map((v) => (
        <text key={v} x={CHART.left - 9} y={r1(py(v) + 5)} textAnchor="end" fontSize={14} className={styles.diagramText} opacity={0.8}>
          {shown(v)}
        </text>
      ))}
      {d.marker && <ChartMarker marker={d.marker} bars={bars.map(({ b, cx }) => ({ label: b.label, cx }))} slot={slot} ctx={ctx} />}
      <Label x={r1((CHART.left + CHART.right) / 2)} y={DIAGRAM_H - 8} text={d.x} ctx={ctx} size={16} />
      <Label x={20} y={r1((CHART.top + CHART.bottom) / 2)} text={d.y} ctx={ctx} size={16} rotate={-90} />
    </>
  );
}

/**
 * A value along the x axis (a mean number of goals) as an upright dashed line between the bars: placed by value
 * when the bars are labelled with numbers, else by bar position.
 */
function ChartMarker({ marker, bars, slot, ctx }: { marker: NonNullable<ChartData["marker"]>; bars: { label: string; cx: number }[]; slot: number; ctx: Ctx }) {
  const values = bars.map((b) => Number(b.label.replace(/−/g, "-")));
  const numeric = values.length > 1 && values.every(Number.isFinite);
  let x = (bars[0]?.cx ?? CHART.left) + marker.at * slot;
  if (numeric) {
    const step = (values[values.length - 1] - values[0]) / (values.length - 1) || 1;
    x = bars[0].cx + ((marker.at - values[0]) / step) * slot;
  }
  x = Math.min(Math.max(x, CHART.left + 4), CHART.right);
  return (
    <>
      <path d={`M${r1(x)} ${CHART.bottom}V${CHART.top - 20}`} stroke={PIGMENT.red} strokeWidth={1.8} strokeDasharray="9 6" strokeLinecap="round" />
      <Label x={r1(x + 6)} y={CHART.top - 8} text={marker.label} ctx={ctx} refId={marker.ref} anchor={x > CHART.right - 100 ? "end" : "start"} size={17} halo />
    </>
  );
}

/* ---------- Augmented matrix ---------- */

/** A tall square bracket from `top` to `bottom`, its serifs turned towards `facing` (1 to the right, −1 to the left). */
const bracket = (x: number, top: number, bottom: number, facing: 1 | -1) => `M${x + facing * 9} ${top}H${x}V${bottom}H${x + facing * 9}`;

export function Matrix({ d, ctx }: { d: MatrixData; ctx: Ctx }) {
  const rows = d.rows;
  const cols = Math.max(...rows.map((r) => r.length), 1);
  const hasRhs = !!d.rhs?.length;
  const rowH = rows.length > 3 ? 36 : 42;
  const size = rows.length > 3 ? 20 : 23;
  const widest = Math.max(...rows.flat().map((t) => t.length), ...(d.rhs ?? []).map((t) => t.length), 1);
  const cellW = Math.max(54, widest * size * 0.5 + 18);
  const askedW = d.asked ? letteringWidth(ctx.found[d.asked.ref ?? ""] ?? d.asked.label, 20) + 30 : 0;
  const gridW = cellW * (cols + (hasRhs ? 1 : 0)) + (hasRhs ? 14 : 0);
  const left = r1(Math.max(28, (DIAGRAM_W - gridW - askedW) / 2));
  const top = r1((DIAGRAM_H - rowH * rows.length) / 2 + (d.unknowns ? 12 : 0));
  const bottom = top + rowH * rows.length;
  const colX = (c: number) => left + cellW * (c + 0.5) + (hasRhs && c >= cols ? 14 : 0);
  const barX = r1(left + cellW * cols + 7);
  const right = r1(left + gridW);
  return (
    <>
      <Wash color="sky" opacity={0.16} pool={false} shift={0} d={`M${left} ${top - 6}H${right}V${bottom + 6}H${left}z`} />
      {hasRhs && <Wash color="lemon" opacity={0.3} pool={false} shift={0} d={`M${barX} ${top - 6}H${right}V${bottom + 6}H${barX}z`} />}
      <Ink d={`${bracket(left - 6, top - 8, bottom + 8, 1)}${bracket(right + 6, top - 8, bottom + 8, -1)}`} width={2.2} />
      {hasRhs && <Ink d={`M${barX} ${top - 2}V${bottom + 2}`} width={1.6} />}
      {d.unknowns?.slice(0, cols).map((u, c) => (
        <text key={c} x={r1(colX(c))} y={top - 18} textAnchor="middle" fontSize={17} fontStyle="italic" className={styles.diagramText} opacity={0.75}>
          {u}
        </text>
      ))}
      {rows.map((row, r) =>
        [...row, ...(hasRhs ? [d.rhs?.[r] ?? ""] : [])].map((entry, c) => {
          const column = c < row.length ? c : cols;
          return (
            <text key={`${r}-${c}`} x={r1(colX(column))} y={r1(top + rowH * (r + 0.5) + size * 0.34)} textAnchor="middle" fontSize={size} className={styles.diagramText}>
              {entry}
            </text>
          );
        }),
      )}
      {d.asked && <Label x={right + 30} y={r1((top + bottom) / 2 + 7)} text={d.asked.label} ctx={ctx} refId={d.asked.ref} anchor="start" size={20} />}
    </>
  );
}
