import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { Dot, Ink, PIGMENT, Shine, Wash, type Pigment } from "../art/ink";
import { Arrow, DimensionLine, Label, r1, useSvgId, type Ctx, type Pt } from "./DiagramKit";

/*
 * Fractions side by side, similar shapes and solids. None of these is drawn
 * to the story's numbers: stacked fraction bars share one length so the eye
 * can compare them, similar shapes are drawn small and large at one fixed
 * ratio, and a solid is a solid. The labels carry the numbers.
 */

type FractionData = Extract<DiagramData, { kind: "fraction" }>;
type SimilarData = Extract<DiagramData, { kind: "similar" }>;
type SolidData = Extract<DiagramData, { kind: "solid" }>;
type Mark = { label: string; ref?: string };

/* ---------- Stacked fraction bars ---------- */

const BAR_COLOURS: Pigment[] = ["orange", "sky", "sap", "rose"];

export function FractionBars({ d, ctx }: { d: FractionData; ctx: Ctx }) {
  const bars = (d.bars ?? []).slice(0, 4);
  const left = 150;
  const width = 330;
  const gap = 16;
  const room = d.total ? 176 : 206;
  const height = Math.min(44, (room - gap * (bars.length - 1)) / Math.max(bars.length, 1));
  const top = 20 + (room - (height + gap) * bars.length + gap) / 2;
  const bottom = top + (height + gap) * bars.length - gap;
  // A bar that is a fraction "of" an earlier bar spans only that bar's shaded part.
  const spans: number[] = [];
  bars.forEach((bar, i) => {
    const parent = bar.of !== undefined && bar.of >= 0 && bar.of < i ? bars[bar.of] : undefined;
    spans.push(parent ? (spans[bar.of as number] * parent.shaded) / Math.max(parent.parts, 1) : width);
  });
  return (
    <>
      {bars.map((bar, row) => {
        const y = r1(top + row * (height + gap));
        const span = spans[row];
        const cell = span / Math.max(bar.parts, 1);
        const taken = clampNumber(bar.taken ?? 0, 0, bar.shaded);
        return (
          <g key={row}>
            {/* A part of a part keeps a faint outline of the whole beside it, so its size reads against the bar above. */}
            {span < width && <Ink d={`M${left} ${y}h${width}v${r1(height)}H${left}z`} width={1} strokeDasharray="4 5" strokeOpacity={0.4} />}
            {Array.from({ length: bar.parts }, (_, i) => {
              const x = r1(left + i * cell);
              const box = `M${x} ${y}h${r1(cell)}v${r1(height)}H${x}z`;
              // The last `taken` shaded pieces are used up: a paler wash with a cross through it.
              const gone = i < bar.shaded && i >= bar.shaded - taken;
              return (
                <g key={i}>
                  {i < bar.shaded && <Wash color={BAR_COLOURS[row % BAR_COLOURS.length]} opacity={gone ? 0.22 : 0.6} d={box} shift={0.6} />}
                  <Ink d={box} width={1.5} />
                  {gone && <Ink d={`M${x + 4} ${y + 4}l${r1(cell - 8)} ${r1(height - 8)}M${r1(x + cell - 4)} ${y + 4}l${r1(-(cell - 8))} ${r1(height - 8)}`} width={1.4} stroke={PIGMENT.red} />}
                </g>
              );
            })}
            <Label x={left - 14} y={r1(y + height / 2 + 7)} text={bar.label ?? `${bar.shaded}/${bar.parts}`} ctx={ctx} refId={bar.ref} anchor="end" size={20} />
          </g>
        );
      })}
      {d.total && <Label x={left + width / 2} y={r1(bottom + 34)} text={d.total.label} ctx={ctx} refId={d.total.ref} size={21} />}
    </>
  );
}

/* ---------- Similar shapes ---------- */

/** How much bigger the large shape is drawn than the small: fixed, since the story's own factor is a label. */
const ENLARGE = 1.8;

export function Similar({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  switch (d.scene) {
    case "triangles":
      return <SimilarTriangles d={d} ctx={ctx} />;
    case "shadows":
      return <Shadows d={d} ctx={ctx} />;
    case "photo":
      return <Photos d={d} ctx={ctx} />;
    case "map":
      return <MapAndGround d={d} ctx={ctx} />;
    case "ramp":
      return <Ramp d={d} ctx={ctx} />;
    case "plan":
      return <Plan d={d} ctx={ctx} />;
    case "model":
      return <Model d={d} ctx={ctx} />;
    case "sign":
      return <Photos d={d} ctx={ctx} plain />;
    case "tins":
      return <Tins d={d} ctx={ctx} />;
  }
}

/** The scale factor, on a curved arrow from the small shape over to the large. */
function FactorArrow({ from, to, mark, ctx }: { from: Pt; to: Pt; mark?: Mark; ctx: Ctx }) {
  if (!mark) return null;
  const mid: Pt = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 22];
  return (
    <>
      <Ink d={`M${from[0]} ${from[1]}Q${mid[0]} ${mid[1] - 10} ${to[0] - 8} ${to[1] - 2}`} width={1.5} />
      <Arrow from={[to[0] - 16, to[1] - 5]} to={to} width={1.5} head={9} />
      <Label x={r1(mid[0])} y={r1(mid[1] - 2)} text={mark.label} ctx={ctx} refId={mark.ref} size={19} halo />
    </>
  );
}

/** One triangle of a similar pair: its base on y = ground from x, apex a share along and up; the matching angles marked. */
function SimilarTriangle({ x, ground, base, marks, ctx, colour }: { x: number; ground: number; base: number; marks: SimilarData["small"]; ctx: Ctx; colour: Pigment }) {
  const apex: Pt = [r1(x + base * 0.32), r1(ground - base * 0.78)];
  const right: Pt = [r1(x + base), ground];
  const shape = `M${x} ${ground}L${right[0]} ${right[1]}L${apex[0]} ${apex[1]}z`;
  const arc = (at: Pt, toward: Pt[], r: number) => {
    const angles = toward.map((p) => Math.atan2(p[1] - at[1], p[0] - at[0]));
    const [a1, a2] = angles;
    return `M${r1(at[0] + Math.cos(a1) * r)} ${r1(at[1] + Math.sin(a1) * r)}A${r} ${r} 0 0 ${a2 > a1 ? 1 : 0} ${r1(at[0] + Math.cos(a2) * r)} ${r1(at[1] + Math.sin(a2) * r)}`;
  };
  const slantMid: Pt = [(apex[0] + right[0]) / 2, (apex[1] + right[1]) / 2];
  return (
    <>
      <Wash color={colour} opacity={0.4} d={shape} />
      <Ink d={shape} width={2} />
      {/* Matching angles: one arc at the left corner, two at the right, so the pair reads as similar. */}
      <Ink d={arc([x, ground], [right, apex], 16) + arc(right, [apex, [x, ground]], 14) + arc(right, [apex, [x, ground]], 19)} width={1.3} />
      {marks.height && (
        <>
          <Ink d={`M${apex[0]} ${apex[1]}V${ground}M${apex[0]} ${ground - 9}h9v9`} width={1.2} strokeDasharray="4 4" strokeOpacity={0.7} />
          <Label x={apex[0] + 8} y={r1(ground - (ground - apex[1]) * 0.28 + 6)} text={marks.height.label} ctx={ctx} refId={marks.height.ref} anchor="start" size={18} halo />
        </>
      )}
      {marks.base && <Label x={r1(x + base / 2)} y={ground + 26} text={marks.base.label} ctx={ctx} refId={marks.base.ref} size={18} />}
      {marks.slant && <Label x={r1(slantMid[0] + 12)} y={r1(slantMid[1] - 4)} text={marks.slant.label} ctx={ctx} refId={marks.slant.ref} anchor="start" size={18} halo />}
    </>
  );
}

function SimilarTriangles({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  const ground = 206;
  const small = 124;
  const large = small * 1.68;
  return (
    <>
      <SimilarTriangle x={34} ground={ground} base={small} marks={d.small} ctx={ctx} colour="sky" />
      <SimilarTriangle x={276} ground={ground} base={large} marks={d.large} ctx={ctx} colour="lemon" />
      <FactorArrow from={[110, r1(ground - small * 0.78 - 10)]} to={[326, r1(ground - large * 0.78 + 6)]} mark={d.factor} ctx={ctx} />
    </>
  );
}

type Small = NonNullable<NonNullable<SimilarData["objects"]>["small"]>;
type Large = NonNullable<NonNullable<SimilarData["objects"]>["large"]>;

/** How far each subject reaches either side of its foot, so its height can be measured clear of it. */
const HALF_WIDTH: Record<Small | Large, number> = {
  pole: 4, person: 10, signpost: 22, clown: 12, tree: 34, tower: 16, giraffe: 30, mast: 10, flagpole: 4, room: 0, wall: 0, sofa: 0, carriage: 0, locomotive: 0,
};

/** One thing casting a shadow, standing on the ground at x, its top h above the ground at x. */
function Subject({ kind, x, ground, h }: { kind: Small | Large; x: number; ground: number; h: number }) {
  const top = r1(ground - h);
  const head = r1(clampNumber(h * 0.085, 5, 11));
  const person = (hat: boolean) => {
    const headY = r1(top + (hat ? h * 0.17 : 0) + head);
    const hip = r1(ground - h * 0.45);
    return (
      <>
        <Wash color={hat ? "violet" : "teal"} d={`M${x - 7} ${hip}l2 ${r1(-(hip - headY - head) + 2)}h10l2 ${r1(hip - headY - head - 2)}z`} shift={0.4} />
        <Ink d={`M${x} ${hip}L${x - 5} ${ground}M${x} ${hip}L${x + 5} ${ground}M${x - 7} ${hip}l2 ${r1(-(hip - headY - head) + 2)}h10l2 ${r1(hip - headY - head - 2)}z`} width={1.6} />
        <Wash color="skin2" d={`M${x - head} ${headY}a${head} ${head} 0 1 0 ${head * 2} 0a${head} ${head} 0 1 0 ${-head * 2} 0z`} shift={0} />
        <Ink d={`M${x - head} ${headY}a${head} ${head} 0 1 0 ${head * 2} 0a${head} ${head} 0 1 0 ${-head * 2} 0z`} width={1.4} />
        {hat && (
          <>
            <Wash color="red" d={`M${x - head} ${r1(headY - head + 2)}L${x} ${top}L${x + head} ${r1(headY - head + 2)}z`} shift={0.3} />
            <Ink d={`M${x - head} ${r1(headY - head + 2)}L${x} ${top}L${x + head} ${r1(headY - head + 2)}z`} width={1.3} />
            <Dot x={x + head} y={headY} r={2.4} color="red" />
          </>
        )}
      </>
    );
  };
  switch (kind) {
    case "pole":
      return (
        <>
          <Wash color="brown" d={`M${x - 3} ${ground}V${top}h6V${ground}z`} />
          <Ink d={`M${x - 3} ${ground}V${top}h6V${ground}`} width={1.4} />
        </>
      );
    case "person":
      return person(false);
    case "clown":
      return person(true);
    case "signpost":
      return (
        <>
          <Wash color="brown" d={`M${x - 3} ${ground}V${top}h6V${ground}z`} />
          <Wash color="ochre" d={`M${x - 20} ${r1(top + 6)}h34l8 8-8 8h-34z`} />
          <Ink d={`M${x - 3} ${ground}V${top}h6V${ground}M${x - 20} ${r1(top + 6)}h34l8 8-8 8h-34z`} width={1.4} />
        </>
      );
    case "tower":
      return (
        <>
          <Wash color="stone" d={`M${x - 16} ${ground}L${x - 11} ${r1(top + 10)}h22L${x + 16} ${ground}z`} />
          <Wash color="stone" d={`M${x - 14} ${r1(top + 10)}V${top}h6v4h5v-4h6v4h5v-4h6v10z`} />
          <Ink d={`M${x - 16} ${ground}L${x - 11} ${r1(top + 10)}h22L${x + 16} ${ground}M${x - 14} ${r1(top + 10)}V${top}h6v4h5v-4h6v4h5v-4h6v10M${x - 3} ${r1(top + 30)}v10h6v-10z`} width={1.4} />
        </>
      );
    case "giraffe": {
      const back = r1(ground - h * 0.5);
      return (
        <>
          <Wash color="ochre" d={`M${x - 30} ${back}h34q6 0 8-6L${x - 2} ${r1(top + 10)}l6 -8 10 6-6 6L${x + 22} ${back + 8}v16H${x - 30}z`} />
          <Ink d={`M${x - 30} ${back}h34q6 0 8-6L${x - 2} ${r1(top + 10)}l6 -8 10 6-6 6L${x + 22} ${back + 8}v16H${x - 30}zM${x - 26} ${back + 24}V${ground}M${x - 18} ${back + 24}V${ground}M${x + 10} ${back + 24}V${ground}M${x + 18} ${back + 24}V${ground}M${x + 2} ${r1(top + 2)}l-2 -6M${x + 6} ${r1(top + 3)}l1 -6`} width={1.5} />
          {[[-22, 8], [-8, 12], [6, 6], [10, -20], [6, -44]].map(([dx, dy], i) => (
            <Dot key={i} x={r1(x + dx)} y={r1(back + dy)} r={2.6} color="brown" />
          ))}
        </>
      );
    }
    case "mast":
      return (
        <>
          <Ink d={`M${x - 8} ${ground}L${x} ${top}L${x + 8} ${ground}${Array.from({ length: 6 }, (_, i) => {
            const y1 = ground - (h * i) / 6;
            const y2 = ground - (h * (i + 1)) / 6;
            const w = (y: number) => r1(8 * ((y - top) / h));
            return `M${r1(x - w(y1))} ${r1(y1)}L${r1(x + w(y2))} ${r1(y2)}`;
          }).join("")}`} width={1.3} />
          <Dot x={x} y={top} r={3} color="red" />
        </>
      );
    case "flagpole":
      return (
        <>
          <Ink d={`M${x} ${ground}V${top}`} width={3} stroke={PIGMENT.grey} />
          <Ink d={`M${x} ${ground}V${top}`} width={1} />
          <Wash color="red" d={`M${x} ${r1(top + 4)}h30l-6 8 6 8h-30z`} shift={0.4} />
          <Ink d={`M${x} ${r1(top + 4)}h30l-6 8 6 8h-30`} width={1.3} />
          <Dot x={x} y={top} r={3} color="ochre" />
        </>
      );
    default:
      return (
        <>
          <Wash color="brown" d={`M${x - 6} ${ground}l2 ${r1(-h * 0.55)}h8l2 ${r1(h * 0.55)}z`} />
          <Wash color="green" d={`M${x} ${top}c-26 6-34 30-26 48c-14 10-8 30 10 30h32c18 0 24-20 10-30c8-18 0-42-26-48z`} />
          <Ink d={`M${x - 6} ${ground}l2 ${r1(-h * 0.55)}M${x + 6} ${ground}l-2 ${r1(-h * 0.55)}M${x} ${top}c-26 6-34 30-26 48c-14 10-8 30 10 30h32c18 0 24-20 10-30c8-18 0-42-26-48z`} width={1.4} />
        </>
      );
  }
}

const clampNumber = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Something small and something tall, each with its shadow; the sun's rays over their tops are parallel. */
function Shadows({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  const ground = 200;
  // The rays fall at one slope, so each shadow is its object's height times the same share.
  const lean = 0.86;
  const smallKind: Small = d.objects?.small ?? "pole";
  const largeKind: Large = d.objects?.large ?? "tree";
  const small = { x: 74, h: 72, kind: smallKind as Small | Large };
  const large = { x: 262, h: 72 * ENLARGE * 1.1, kind: largeKind as Small | Large };
  const tip = (o: { x: number; h: number }): Pt => [r1(o.x + o.h * lean), ground];
  const rays = [small, large].map((o) => `M${r1(o.x - 30 * lean)} ${r1(ground - o.h - 30)}L${tip(o)[0]} ${ground}`).join("");
  return (
    <>
      {/* The sun, high on the left. */}
      <circle cx={30} cy={30} r={22} fill={PIGMENT.lemon} fillOpacity={0.3} />
      <Wash color="lemon" opacity={0.95} d="M18 30a12 12 0 1 0 24 0a12 12 0 1 0-24 0z" />
      <Ink d="M18 30a12 12 0 1 0 24 0a12 12 0 1 0-24 0z" width={1.4} />
      <Ink d={`M12 ${ground}H508`} width={1.8} />
      {[small, large].map((o) => (
        <Wash key={o.x} color="ink" opacity={0.22} pool={false} shift={0} d={`M${o.x} ${ground - 3}L${tip(o)[0]} ${ground}L${o.x} ${ground + 3}z`} />
      ))}
      <Ink d={rays} width={1.2} strokeDasharray="6 5" stroke={PIGMENT.orange} />
      <Subject kind={small.kind} x={small.x} ground={ground} h={small.h} />
      <Subject kind={large.kind} x={large.x} ground={ground} h={large.h} />
      {[
        { o: small, marks: d.small },
        { o: large, marks: d.large },
      ].map(({ o, marks }) => {
        // The height is measured clear of the subject's width (a tree's crown, a giraffe's body).
        const off = HALF_WIDTH[o.kind] + 14;
        return (
          <g key={o.x}>
            {marks.height && (
              <>
                <DimensionLine from={[o.x - off, ground]} to={[o.x - off, ground - o.h]} />
                <Label x={o.x - off - 8} y={r1(ground - o.h / 2 + 6)} text={marks.height.label} ctx={ctx} refId={marks.height.ref} anchor="end" size={18} halo />
              </>
            )}
            {marks.base && (
              <>
                <DimensionLine from={[o.x, ground + 16]} to={[tip(o)[0], ground + 16]} />
                <Label x={r1((o.x + tip(o)[0]) / 2)} y={ground + 40} text={marks.base.label} ctx={ctx} refId={marks.base.ref} size={18} halo />
              </>
            )}
            {marks.slant && <Label x={r1(o.x + (tip(o)[0] - o.x) / 2 + 10)} y={r1(ground - o.h / 2 - 4)} text={marks.slant.label} ctx={ctx} refId={marks.slant.ref} anchor="start" size={17} halo />}
          </g>
        );
      })}
      {d.factor && <Label x={490} y={40} text={d.factor.label} ctx={ctx} refId={d.factor.ref} anchor="end" size={19} />}
    </>
  );
}

/** One ramp: a right triangle rising to the right, a vertical strut inside it cutting off the small triangle at the foot. */
function Ramp({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  const ground = 186;
  const [foot, end, rise] = [50, 450, 118];
  const share = 0.3;
  const strutX = r1(foot + (end - foot) * share);
  const strutTop = r1(ground - rise * share);
  const ramp = `M${foot} ${ground}H${end}V${ground - rise}z`;
  return (
    <>
      <Wash color="sky" opacity={0.35} d={ramp} />
      <Wash color="lemon" opacity={0.6} d={`M${foot} ${ground}H${strutX}V${strutTop}z`} pool={false} shift={0} />
      <Ink d={ramp} width={2} />
      <Ink d={`M${strutX} ${ground}V${strutTop}`} width={3} stroke={PIGMENT.brown} />
      <Ink d={`M${end - 12} ${ground}v-12h12M${strutX - 10} ${ground}v-10h10`} width={1.2} />
      {d.small.base && (
        <>
          <DimensionLine from={[foot, ground + 14]} to={[strutX, ground + 14]} />
          <Label x={r1((foot + strutX) / 2)} y={ground + 32} text={d.small.base.label} ctx={ctx} refId={d.small.base.ref} size={17} halo />
        </>
      )}
      {d.large.base && (
        <>
          <DimensionLine from={[foot, ground + 42]} to={[end, ground + 42]} opacity={0.8} />
          <Label x={r1((strutX + end) / 2)} y={ground + 38} text={d.large.base.label} ctx={ctx} refId={d.large.base.ref} size={17} halo />
        </>
      )}
      {d.small.height && <Label x={strutX + 8} y={ground - 6} text={d.small.height.label} ctx={ctx} refId={d.small.height.ref} anchor="start" size={17} halo />}
      {d.large.height && <Label x={end + 10} y={r1(ground - rise / 2 + 6)} text={d.large.height.label} ctx={ctx} refId={d.large.height.ref} anchor="start" size={18} halo />}
      {d.large.slant && <Label x={r1((foot + end) / 2 - 10)} y={r1(ground - rise / 2 - 12)} text={d.large.slant.label} ctx={ctx} refId={d.large.slant.ref} anchor="end" size={17} rotate={r1((-Math.atan2(rise, end - foot) * 180) / Math.PI)} halo />}
      {d.factor && <Label x={40} y={40} text={d.factor.label} ctx={ctx} refId={d.factor.ref} anchor="start" size={19} />}
    </>
  );
}

/** A plan on squared paper beside the real thing: a room, a wall or a sofa. */
function Plan({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  const kind = d.objects?.large ?? "room";
  const sheet = { x: 24, y: 44, w: 190, h: 140 };
  let grid = "";
  for (let x = sheet.x + 10; x < sheet.x + sheet.w; x += 10) grid += `M${x} ${sheet.y}v${sheet.h}`;
  for (let y = sheet.y + 10; y < sheet.y + sheet.h; y += 10) grid += `M${sheet.x} ${y}h${sheet.w}`;
  const [a, b] = [sheet.x + 30, sheet.x + sheet.w - 30];
  const drawn =
    kind === "sofa"
      ? `M${a} 96h${b - a}v44H${a}zM${a} 96v-8h${b - a}v8M${a + 6} 104h${b - a - 12}v28H${a + 6}z`
      : kind === "wall"
        ? `M${a} 104h${b - a}v14H${a}z`
        : `M${a} 70h${b - a}v80H${a}zM${a + 40} 150v-6`;
  return (
    <>
      <Wash color="white" opacity={0.9} d={`M${sheet.x} ${sheet.y}h${sheet.w}v${sheet.h}H${sheet.x}z`} />
      <Ink d={grid} width={0.7} strokeOpacity={0.18} stroke={PIGMENT.blue} />
      <Ink d={`M${sheet.x} ${sheet.y}h${sheet.w}v${sheet.h}H${sheet.x}z`} width={1.6} />
      <Ink d={drawn} width={2} stroke={PIGMENT.blue} />
      {d.small.base && (
        <>
          <DimensionLine from={[a, 166]} to={[b, 166]} />
          <Label x={r1((a + b) / 2)} y={sheet.y + sheet.h + 22} text={d.small.base.label} ctx={ctx} refId={d.small.base.ref} size={18} halo />
        </>
      )}
      {d.factor && <Label x={sheet.x + sheet.w - 8} y={sheet.y + 18} text={d.factor.label} ctx={ctx} refId={d.factor.ref} anchor="end" size={15} halo />}
      {/* The real thing. */}
      <RealThing kind={kind} />
      {d.large.base && (
        <>
          <DimensionLine from={[264, 216]} to={[486, 216]} />
          <Label x={375} y={240} text={d.large.base.label} ctx={ctx} refId={d.large.base.ref} size={18} halo />
        </>
      )}
      {d.large.height && <Label x={496} y={130} text={d.large.height.label} ctx={ctx} refId={d.large.height.ref} anchor="end" size={17} halo />}
    </>
  );
}

/** The real room, wall or sofa on the right, from x = 264 to 486 along a floor at y = 200. */
function RealThing({ kind }: { kind: Large }) {
  if (kind === "sofa")
    return (
      <>
        <Wash color="rose" d="M264 200v-46q0-12 12-12h190q12 0 12 12v46zM264 150h-8v42h8zM486 150h8v42h-8z" />
        <Ink d="M264 200v-46q0-12 12-12h190q12 0 12 12v46zM256 150h8v42h-8zM486 150h8v42h-8zM276 170h198M375 142v28M270 200v8M480 200v8" width={1.7} />
      </>
    );
  if (kind === "wall") {
    let bricks = "";
    for (let y = 92, row = 0; y < 200; y += 12, row++) {
      bricks += `M264 ${y}H486`;
      for (let x = row % 2 ? 276 : 288; x < 486; x += 24) bricks += `M${x} ${y}v12`;
    }
    return (
      <>
        <Wash color="sienna" opacity={0.6} d="M264 80h222v120H264z" />
        <Ink d={bricks} width={0.9} strokeOpacity={0.45} />
        <Ink d="M264 80h222v120H264z" width={1.8} />
      </>
    );
  }
  return (
    <>
      <Wash color="ochre" opacity={0.5} d="M264 200h222l-30-40H294z" />
      <Wash color="stone" opacity={0.6} d="M294 160V60h162v100z" />
      <Wash color="stone" opacity={0.35} d="M264 200V90l30-30v100z" />
      <Ink d="M264 200h222l-30-40H294zM294 160V60h162v100M264 200V90l30-30M330 160v-62h36v62" width={1.6} />
    </>
  );
}

/** A model carriage or locomotive on a stretch of track, beside the real one on its rails. */
function Model({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  const loco = d.objects?.large === "locomotive";
  const vehicle = (x: number, y: number, s: number) => {
    const w = 120 * s;
    const h = 48 * s;
    const wheel = r1(7 * s);
    const body = loco
      ? `M${x} ${y}v${r1(-h * 0.7)}h${r1(w * 0.62)}v${r1(-h * 0.3)}h${r1(w * 0.3)}v${h}z`
      : `M${x} ${y}v${-h}h${w}v${h}z`;
    return (
      <>
        <Wash color={loco ? "green" : "red"} d={body} />
        {loco && <Ink d={`M${r1(x + w * 0.16)} ${r1(y - h * 0.7)}v${r1(-h * 0.3)}h${r1(w * 0.08)}v${r1(h * 0.3)}`} width={1.4} />}
        {!loco && <Wash color="sky" opacity={0.8} d={Array.from({ length: 4 }, (_, i) => `M${r1(x + w * (0.08 + i * 0.23))} ${r1(y - h * 0.8)}h${r1(w * 0.15)}v${r1(h * 0.35)}h${r1(-w * 0.15)}z`).join("")} pool={false} shift={0} />}
        <Ink d={body} width={1.7} />
        {[0.18, 0.82].map((t) => (
          <g key={t}>
            <Wash color="grey" d={`M${r1(x + w * t - wheel)} ${y}a${wheel} ${wheel} 0 1 0 ${wheel * 2} 0a${wheel} ${wheel} 0 1 0 ${-wheel * 2} 0z`} shift={0} />
            <Ink d={`M${r1(x + w * t - wheel)} ${y}a${wheel} ${wheel} 0 1 0 ${wheel * 2} 0a${wheel} ${wheel} 0 1 0 ${-wheel * 2} 0z`} width={1.3} />
          </g>
        ))}
      </>
    );
  };
  return (
    <>
      {/* The model on a little stretch of track on a table. */}
      <Wash color="brown" opacity={0.6} d="M24 168h176v8H24z" />
      <Ink d="M24 168h176v8H24zM34 176v30M190 176v30M40 164h144" width={1.5} />
      {vehicle(62, 158, 0.85)}
      {d.small.base && <Label x={113} y={198} text={d.small.base.label} ctx={ctx} refId={d.small.base.ref} size={17} halo />}
      {/* The real one on its rails. */}
      <Ink d={`M232 212H508M232 220H508${Array.from({ length: 12 }, (_, i) => `M${240 + i * 22} 208v16`).join("")}`} width={1.4} />
      {vehicle(246, 196, 2.1)}
      {d.large.base && (
        <>
          <DimensionLine from={[246, 236]} to={[498, 236]} />
          <Label x={372} y={234} text={d.large.base.label} ctx={ctx} refId={d.large.base.ref} size={17} halo />
        </>
      )}
      {d.large.height && <Label x={240} y={140} text={d.large.height.label} ctx={ctx} refId={d.large.height.ref} anchor="end" size={17} halo />}
      <FactorArrow from={[120, 100]} to={[300, 80]} mark={d.factor} ctx={ctx} />
    </>
  );
}

/** Two tins, small and large, their heights and widths measured. */
function Tins({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  const tin = (cx: number, rx: number, top: number, bottom: number) => {
    const ry = r1(rx * 0.24);
    return (
      <>
        <Wash color="grey" d={`M${cx - rx} ${top}V${bottom}a${rx} ${ry} 0 0 0 ${rx * 2} 0V${top}z`} />
        <Wash color="red" opacity={0.85} d={`M${cx - rx} ${r1(top + (bottom - top) * 0.2)}V${r1(top + (bottom - top) * 0.8)}a${rx} ${ry} 0 0 0 ${rx * 2} 0V${r1(top + (bottom - top) * 0.2)}a${rx} ${ry} 0 0 1 ${-rx * 2} 0z`} pool={false} shift={0} />
        <Ink d={`M${cx - rx} ${top}V${bottom}a${rx} ${ry} 0 0 0 ${rx * 2} 0V${top}M${cx - rx} ${top}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`} width={1.8} />
      </>
    );
  };
  const ground = 206;
  const small = { cx: 110, rx: 40, h: 84 };
  const large = { cx: 340, rx: 60, h: 126 };
  return (
    <>
      {tin(small.cx, small.rx, ground - small.h, ground)}
      {tin(large.cx, large.rx, ground - large.h, ground)}
      {[
        { t: small, marks: d.small },
        { t: large, marks: d.large },
      ].map(({ t, marks }) => (
        <g key={t.cx}>
          {marks.height && (
            <>
              <DimensionLine from={[t.cx + t.rx + 16, ground]} to={[t.cx + t.rx + 16, ground - t.h]} />
              <Label x={t.cx + t.rx + 24} y={r1(ground - t.h / 2 + 6)} text={marks.height.label} ctx={ctx} refId={marks.height.ref} anchor="start" size={18} halo />
            </>
          )}
          {marks.base && <Label x={t.cx} y={ground + 32} text={marks.base.label} ctx={ctx} refId={marks.base.ref} size={17} halo />}
        </g>
      ))}
      <FactorArrow from={[110, ground - small.h - 26]} to={[300, ground - large.h - 22]} mark={d.factor} ctx={ctx} />
    </>
  );
}

/** A framed picture: sky, a hill, a sun; the photo and its enlargement are the same picture. */
function Picture({ x, y, w, h, plain = false }: { x: number; y: number; w: number; h: number; plain?: boolean }) {
  const frame = `M${x} ${y}h${w}v${h}H${x}z`;
  if (plain)
    return (
      <>
        <Wash color="lemon" opacity={0.55} d={frame} />
        <Ink d={`${frame}M${x + 6} ${y + 6}h${w - 12}v${h - 12}H${x + 6}z`} width={1.6} />
      </>
    );
  return (
    <>
      <Wash color="white" opacity={0.9} d={`M${x - 6} ${y - 6}h${w + 12}v${h + 12}h${-w - 12}z`} />
      <Ink d={`M${x - 6} ${y - 6}h${w + 12}v${h + 12}h${-w - 12}z`} width={1.2} />
      <Wash color="sky" opacity={0.55} d={frame} pool={false} shift={0} />
      <Wash color="sap" opacity={0.85} d={`M${x} ${r1(y + h * 0.7)}c${r1(w * 0.25)} ${r1(-h * 0.3)} ${r1(w * 0.55)} ${r1(-h * 0.25)} ${w} ${r1(-h * 0.1)}V${y + h}H${x}z`} pool={false} shift={0} />
      <Dot x={r1(x + w * 0.78)} y={r1(y + h * 0.26)} r={r1(h * 0.1)} color="lemon" />
      <Ink d={frame} width={1.8} />
    </>
  );
}

function Photos({ d, ctx, plain = false }: { d: SimilarData; ctx: Ctx; plain?: boolean }) {
  // The pair keeps the story's own shape: tall for a portrait photo, square for a square sign.
  const aspect = clampNumber(d.aspect ?? (plain ? 1 : 1.5), 0.4, 2.5);
  const smallH = aspect >= 1 ? 112 / Math.max(aspect, 1.47) : 92;
  const smallW = smallH * aspect;
  // The large one stops short of the top, leaving the factor's arrow room above it.
  const scale = Math.min(ENLARGE, 140 / smallH, 230 / smallW);
  const small = { x: 70, y: 200 - smallH, w: smallW, h: smallH };
  const large = { x: 268, y: 200 - smallH * scale, w: smallW * scale, h: smallH * scale };
  return (
    <>
      {[
        { r: small, marks: d.small },
        { r: large, marks: d.large },
      ].map(({ r, marks }) => (
        <g key={r.x}>
          <Picture x={r1(r.x)} y={r1(r.y)} w={r1(r.w)} h={r1(r.h)} plain={plain} />
          {marks.base && <Label x={r1(r.x + r.w / 2)} y={r1(r.y + r.h + 30)} text={marks.base.label} ctx={ctx} refId={marks.base.ref} size={18} />}
          {marks.height && <Label x={r1(r.x - 14)} y={r1(r.y + r.h / 2 + 6)} text={marks.height.label} ctx={ctx} refId={marks.height.ref} anchor="end" size={18} halo />}
        </g>
      ))}
      <FactorArrow from={[r1(small.x + small.w / 2), r1(small.y - 14)]} to={[r1(large.x - 8), r1(large.y + 10)]} mark={d.factor} ctx={ctx} />
    </>
  );
}

function MapAndGround({ d, ctx }: { d: SimilarData; ctx: Ctx }) {
  const map = { x: 24, y: 52, w: 196, h: 128 };
  const routeY = 116;
  const [a, b] = [map.x + 34, map.x + map.w - 34];
  // The scale bar: alternate blocks, the way a printed map shows it.
  const blocks = Array.from({ length: 4 }, (_, i) => `M${map.x + 20 + i * 22} ${map.y + map.h - 22}h22v7h-22z`);
  return (
    <>
      <Wash color="lemon" opacity={0.4} d={`M${map.x} ${map.y}h${map.w}v${map.h}H${map.x}z`} />
      <Ink d={`M${map.x} ${map.y}h${map.w}v${map.h}H${map.x}z`} width={1.8} />
      <Ink d={`M${map.x + 20} ${map.y + 26}c30 10 50-8 80 4s50 6 70-6M${map.x + 12} ${map.y + 92}c40-8 90 10 170-4`} width={1} strokeOpacity={0.35} />
      <Ink d={`M${a} ${routeY}H${b}`} width={1.6} strokeDasharray="6 5" />
      <Dot x={a} y={routeY} r={4} color="red" />
      <Dot x={b} y={routeY} r={4} color="red" />
      {blocks.map((block, i) => (
        <path key={i} d={block} fill={i % 2 ? PIGMENT.paper : PIGMENT.ink} stroke={PIGMENT.ink} strokeWidth={1} />
      ))}
      {d.small.base && <Label x={r1((a + b) / 2)} y={routeY - 12} text={d.small.base.label} ctx={ctx} refId={d.small.base.ref} size={18} halo />}
      {d.factor && <Label x={map.x + 120} y={map.y + map.h - 14} text={d.factor.label} ctx={ctx} refId={d.factor.ref} anchor="start" size={15} halo />}
      {/* The ground itself: hills, and the same two places marked with flags. */}
      <Wash color="sap" opacity={0.55} d="M250 200c40-40 90-50 130-30s70 0 110-20v50H250z" />
      <Ink d="M250 200c40-40 90-50 130-30s70 0 110-20" width={1.4} />
      <Ink d="M250 200H500" width={1.8} />
      {[272, 476].map((x) => (
        <g key={x}>
          <Ink d={`M${x} 200V${x < 300 ? 158 : 130}`} width={1.6} />
          <Wash color="red" d={`M${x} ${x < 300 ? 158 : 130}l18 6-18 6z`} shift={0.4} />
        </g>
      ))}
      {d.large.base && (
        <>
          <DimensionLine from={[272, 216]} to={[476, 216]} />
          <Label x={374} y={240} text={d.large.base.label} ctx={ctx} refId={d.large.base.ref} size={18} halo />
        </>
      )}
      <Ink d={`M${map.x + map.w + 8} ${routeY}C240 ${routeY} 250 90 262 90`} width={1.2} strokeDasharray="3 4" strokeOpacity={0.6} />
    </>
  );
}

/* ---------- Solids ---------- */

const SOLID = { cx: 220, rx: 80, ry: 22 };

/** An ellipse seen from a little above: its whole outline, its near (lower) half, its far (upper) half. */
const ellipse = (cy: number, rx = SOLID.rx, ry = SOLID.ry) => {
  const { cx } = SOLID;
  return {
    full: `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}z`,
    near: `M${cx - rx} ${cy}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}`,
    far: `M${cx - rx} ${cy}A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`,
  };
};

/** Where each part of a solid sits on the page: the cylinder's top and bottom, the cap's peak, the base the radius is drawn on. */
function solidLayout(shape: Exclude<SolidData["shape"], "bowl" | "capsule">) {
  switch (shape) {
    case "cylinder":
      return { top: 62, bottom: 192, peak: 62, radiusAt: 62 };
    case "cone":
      return { top: 198, bottom: 198, peak: 34, radiusAt: 198 };
    case "sphere":
      return { top: 125, bottom: 125, peak: 125 - SOLID.rx - 12, radiusAt: 125 };
    case "hemisphere":
      return { top: 190, bottom: 190, peak: 190 - SOLID.rx - 10, radiusAt: 190 };
    case "cone-on-cylinder":
      return { top: 122, bottom: 206, peak: 30, radiusAt: 206 };
    case "hemisphere-on-cylinder":
      return { top: 126, bottom: 206, peak: 126 - SOLID.rx, radiusAt: 206 };
  }
}

/** A question that asks for the radius gets a radius line carrying the "r = ?", rather than a label in the corner. */
function withAskedRadius(d: SolidData): SolidData {
  if (!d.asked || d.radius || d.diameter || !/^r\s*[=≈:]/.test(d.asked.label.trim())) return d;
  return { ...d, radius: d.asked, asked: undefined };
}

export function Solid({ d: given, ctx }: { d: SolidData; ctx: Ctx }) {
  const d = withAskedRadius(given);
  return (
    <>
      <SolidBody d={d} ctx={ctx} />
      {d.note && <Label x={SOLID.cx} y={242} text={d.note.label} ctx={ctx} refId={d.note.ref} size={17} halo />}
    </>
  );
}

function SolidBody({ d, ctx }: { d: SolidData; ctx: Ctx }) {
  if (d.shape === "bowl") return <Bowl d={d} ctx={ctx} />;
  if (d.shape === "capsule") return <Capsule d={d} ctx={ctx} />;
  if (d.shape === "cone" && d.inverted) return <InvertedCone d={d} ctx={ctx} />;
  const { cx, rx, ry } = SOLID;
  const { top, bottom, peak, radiusAt } = solidLayout(d.shape);
  const hasCylinder = d.shape === "cylinder" || d.shape.endsWith("-on-cylinder");
  const hasCone = d.shape === "cone" || d.shape === "cone-on-cylinder";
  const hasDome = d.shape === "hemisphere" || d.shape === "hemisphere-on-cylinder";
  const sphereR = rx + 12;
  const dimX = cx + rx + (d.shape === "sphere" ? 34 : 24);
  const coneBase = hasCylinder ? top : bottom;
  const domeR = d.shape === "hemisphere" ? rx + 10 : rx;
  const domeRx = d.shape === "hemisphere" ? domeR : rx;
  const domeBase = d.shape === "hemisphere" ? bottom : top;
  const baseEllipse = ellipse(radiusAt, d.shape === "sphere" ? sphereR : d.shape === "hemisphere" ? domeRx : rx, d.shape === "sphere" || d.shape === "hemisphere" ? ry * 1.15 : ry);
  const baseRx = d.shape === "sphere" ? sphereR : d.shape === "hemisphere" ? domeRx : rx;
  return (
    <>
      {/* The body, washed, so the solid reads as one thing. */}
      {hasCylinder && <Wash color="sky" opacity={0.45} d={`M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}A${rx} ${ry} 0 0 0 ${cx - rx} ${top}z`} />}
      {hasCone && <Wash color="lemon" opacity={0.5} d={`M${cx} ${peak}L${cx - rx} ${coneBase}A${rx} ${ry} 0 0 0 ${cx + rx} ${coneBase}z`} />}
      {hasDome && <Wash color="rose" opacity={0.45} d={`M${cx - domeRx} ${domeBase}A${domeRx} ${domeR} 0 0 1 ${cx + domeRx} ${domeBase}A${domeRx} ${ry} 0 0 1 ${cx - domeRx} ${domeBase}z`} />}
      {d.shape === "sphere" && <Wash color="sky" opacity={0.45} d={`M${cx - sphereR} 125a${sphereR} ${sphereR} 0 1 0 ${sphereR * 2} 0a${sphereR} ${sphereR} 0 1 0 ${-sphereR * 2} 0z`} />}
      {d.level && (
        <Liquid
          level={d.level}
          ctx={ctx}
          top={d.shape === "sphere" ? 125 - sphereR : hasCone ? peak : hasDome ? domeBase - domeR : top}
          bottom={d.shape === "sphere" ? 125 + sphereR : bottom}
          outline={[
            ...(hasCylinder ? [`M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}z`] : []),
            ...(hasCone ? [`M${cx} ${peak}L${cx - rx} ${coneBase}A${rx} ${ry} 0 0 0 ${cx + rx} ${coneBase}z`] : []),
            ...(hasDome ? [`M${cx - domeRx} ${domeBase}A${domeRx} ${domeR} 0 0 1 ${cx + domeRx} ${domeBase}A${domeRx} ${ry} 0 0 1 ${cx - domeRx} ${domeBase}z`] : []),
            ...(d.shape === "sphere" ? [`M${cx - sphereR} 125a${sphereR} ${sphereR} 0 1 0 ${sphereR * 2} 0a${sphereR} ${sphereR} 0 1 0 ${-sphereR * 2} 0z`] : []),
          ]}
          halfWidth={(y) => {
            if (d.shape === "sphere") return Math.sqrt(Math.max(0, sphereR ** 2 - (y - 125) ** 2));
            if (hasCylinder && y >= top) return rx;
            if (hasCone) return (rx * (y - peak)) / (coneBase - peak || 1);
            return (Math.sqrt(Math.max(0, domeR ** 2 - (domeBase - y) ** 2)) * domeRx) / domeR;
          }}
          side={cx - Math.max(rx, d.shape === "sphere" ? sphereR : domeRx) - 24}
        />
      )}

      {/* Outlines: the near edges in ink, the far edges hidden behind the solid dashed. */}
      {d.shape === "cylinder" && <Ink d={ellipse(top).full} width={2} />}
      {hasCylinder && <Ink d={`M${cx - rx} ${top}V${bottom}${ellipse(bottom).near.replace("M", "M")}M${cx + rx} ${bottom}V${top}`} width={2} />}
      {hasCylinder && <Ink d={ellipse(bottom).far} width={1.2} strokeDasharray="5 5" strokeOpacity={0.6} />}
      {hasCylinder && d.shape !== "cylinder" && (
        <>
          <Ink d={ellipse(top).near} width={1.6} />
          <Ink d={ellipse(top).far} width={1.2} strokeDasharray="5 5" strokeOpacity={0.6} />
        </>
      )}
      {hasCone && <Ink d={`M${cx - rx} ${coneBase}L${cx} ${peak}L${cx + rx} ${coneBase}`} width={2} />}
      {d.shape === "cone" && (
        <>
          <Ink d={ellipse(bottom).near} width={2} />
          <Ink d={ellipse(bottom).far} width={1.2} strokeDasharray="5 5" strokeOpacity={0.6} />
        </>
      )}
      {hasDome && <Ink d={`M${cx - domeRx} ${domeBase}A${domeRx} ${domeR} 0 0 1 ${cx + domeRx} ${domeBase}`} width={2} />}
      {d.shape === "hemisphere" && (
        <>
          <Ink d={ellipse(bottom, domeRx, ry * 1.15).near} width={2} />
          <Ink d={ellipse(bottom, domeRx, ry * 1.15).far} width={1.2} strokeDasharray="5 5" strokeOpacity={0.6} />
        </>
      )}
      {d.shape === "sphere" && (
        <>
          <Ink d={`M${cx - sphereR} 125a${sphereR} ${sphereR} 0 1 0 ${sphereR * 2} 0a${sphereR} ${sphereR} 0 1 0 ${-sphereR * 2} 0z`} width={2} />
          <Ink d={baseEllipse.near} width={1.4} />
          <Ink d={baseEllipse.far} width={1.2} strokeDasharray="5 5" strokeOpacity={0.6} />
        </>
      )}
      <Shine d={`M${cx - rx + 14} ${d.shape === "cone" ? 160 : d.shape === "sphere" ? 90 : d.shape === "hemisphere" ? 150 : bottom - 30}c0-14 2-26 6-36`} opacity={0.55} />

      {/* The measurements. */}
      {(d.radius || d.diameter) && <Dot x={cx} y={radiusAt} r={2.8} />}
      {d.radius && (
        <>
          <Ink d={`M${cx} ${radiusAt}H${cx + baseRx}`} width={1.8} />
          <Label x={r1(cx + baseRx / 2)} y={radiusAt - 8} text={d.radius.label} ctx={ctx} refId={d.radius.ref} size={18} halo />
        </>
      )}
      {d.diameter && (
        <>
          <Ink d={`M${cx - baseRx} ${radiusAt}H${cx + baseRx}`} width={1.8} />
          <Label x={r1(cx - baseRx / 2)} y={radiusAt - 8} text={d.diameter.label} ctx={ctx} refId={d.diameter.ref} size={18} halo />
        </>
      )}
      {hasCone && <Ink d={`M${cx} ${peak}V${coneBase}M${cx} ${coneBase - 10}h10v10`} width={1.1} strokeDasharray={d.height || d.topHeight ? "4 4" : "2 6"} strokeOpacity={0.6} />}
      {d.height && (
        <Measure
          from={hasCylinder ? bottom : d.shape === "cone" ? bottom : d.shape === "hemisphere" ? bottom : 125 + sphereR}
          to={hasCylinder ? top : peak}
          x={dimX}
          mark={d.height}
          ctx={ctx}
        />
      )}
      {d.topHeight && d.shape !== "cylinder" && <Measure from={top} to={peak} x={dimX} mark={d.topHeight} ctx={ctx} />}
      {d.slant && hasCone && <Label x={r1((cx + cx + rx) / 2 + 12)} y={r1((peak + coneBase) / 2 - 4)} text={d.slant.label} ctx={ctx} refId={d.slant.ref} anchor="start" size={18} halo />}
      {d.asked && <Label x={28} y={40} text={d.asked.label} ctx={ctx} refId={d.asked.ref} anchor="start" size={21} />}
    </>
  );
}

/** A height measured on the right of the solid, with dashed lines out to it and its label beside. */
function Measure({ from, to, x, mark, ctx }: { from: number; to: number; x: number; mark: Mark; ctx: Ctx }) {
  return (
    <>
      <Ink d={`M${SOLID.cx} ${to}H${x + 4}`} width={1} strokeDasharray="3 4" strokeOpacity={0.45} />
      <DimensionLine from={[x, from]} to={[x, to]} />
      <Label x={x + 10} y={r1((from + to) / 2 + 6)} text={mark.label} ctx={ctx} refId={mark.ref} anchor="start" size={18} halo />
    </>
  );
}

/** A bowl: half a sphere open at the top, its rim an ellipse we look down into, its inside a shade darker. */
function Bowl({ d, ctx }: { d: SolidData; ctx: Ctx }) {
  const { cx } = SOLID;
  const r = 92;
  const rim = 74;
  const ry = 26;
  const rimEllipse = ellipse(rim, r, ry);
  return (
    <>
      <Wash color="rose" opacity={0.45} d={`M${cx - r} ${rim}A${r} ${r} 0 0 0 ${cx + r} ${rim}A${r} ${ry} 0 0 1 ${cx - r} ${rim}z`} />
      <Wash color="rose" opacity={0.35} d={rimEllipse.full} pool={false} shift={0} />
      {d.level && <Liquid level={d.level} ctx={ctx} top={rim} bottom={rim + r} outline={[`M${cx - r} ${rim}A${r} ${r} 0 0 0 ${cx + r} ${rim}z`]} halfWidth={(y) => Math.sqrt(Math.max(0, r * r - (y - rim) ** 2))} side={cx - r - 24} />}
      <path d={`M${cx - r + 10} ${rim + 4}A${r - 10} ${ry - 6} 0 0 0 ${cx + r - 10} ${rim + 4}`} fill="none" stroke={PIGMENT.ink} strokeOpacity={0.25} strokeWidth={6} />
      <Ink d={`${rimEllipse.full}M${cx - r} ${rim}A${r} ${r} 0 0 0 ${cx + r} ${rim}`} width={2} />
      <Shine d={`M${cx - r + 18} ${rim + 30}c6 18 18 32 34 40`} opacity={0.5} />
      {(d.radius || d.diameter) && <Dot x={cx} y={rim} r={2.8} />}
      {d.radius && (
        <>
          <Ink d={`M${cx} ${rim}H${cx + r}`} width={1.8} />
          <Label x={cx + r / 2} y={rim - 8} text={d.radius.label} ctx={ctx} refId={d.radius.ref} size={18} halo />
        </>
      )}
      {d.diameter && (
        <>
          <Ink d={`M${cx - r} ${rim}H${cx + r}`} width={1.8} />
          <Label x={cx - r / 2} y={rim - 8} text={d.diameter.label} ctx={ctx} refId={d.diameter.ref} size={18} halo />
        </>
      )}
      {d.height && <Measure from={rim + r} to={rim} x={cx + r + 24} mark={d.height} ctx={ctx} />}
      {d.height && <Ink d={`M${cx} ${rim + r}H${cx + r + 24}`} width={1} strokeDasharray="3 4" strokeOpacity={0.45} />}
      {d.asked && <Label x={28} y={40} text={d.asked.label} ctx={ctx} refId={d.asked.ref} anchor="start" size={21} />}
    </>
  );
}

/** A capsule lying on its side: a cylinder with half a sphere at each end, the joins drawn round it, the far halves dashed. */
function Capsule({ d, ctx }: { d: SolidData; ctx: Ctx }) {
  const cy = 118;
  const r = 56;
  const [a, b] = [170, 330];
  const joinRx = r * 0.3;
  const body = `M${a} ${cy - r}H${b}A${r} ${r} 0 0 1 ${b} ${cy + r}H${a}A${r} ${r} 0 0 1 ${a} ${cy - r}z`;
  const join = (x: number) => ({
    near: `M${x} ${cy - r}A${joinRx} ${r} 0 0 1 ${x} ${cy + r}`,
    far: `M${x} ${cy - r}A${joinRx} ${r} 0 0 0 ${x} ${cy + r}`,
  });
  const lengthY = cy + r + 22;
  return (
    <>
      <Wash color="sky" opacity={0.45} d={body} />
      <Wash color="white" opacity={0.35} pool={false} shift={0} d={`M${a} ${cy - r + 12}H${b}v14H${a}z`} />
      <Ink d={body} width={2} />
      {[a, b].map((x) => (
        <g key={x}>
          <Ink d={join(x).near} width={1.4} />
          <Ink d={join(x).far} width={1.1} strokeDasharray="5 5" strokeOpacity={0.55} />
        </g>
      ))}
      <Ink d={`M${a - r} ${cy}H${b + r}`} width={1} strokeDasharray="12 4 2 4" strokeOpacity={0.4} />
      {(d.radius || d.diameter) && (
        <>
          <Dot x={a} y={cy} r={2.8} />
          <Ink d={`M${a} ${cy}V${d.diameter ? cy + r : cy - r}${d.diameter ? `M${a} ${cy}V${cy - r}` : ""}`} width={1.8} />
          <Label x={a + 10} y={cy - r / 2 + 6} text={(d.radius ?? d.diameter)?.label ?? ""} ctx={ctx} refId={(d.radius ?? d.diameter)?.ref} anchor="start" size={18} halo />
        </>
      )}
      {d.height && (
        <>
          <Ink d={`M${a - r} ${cy}V${lengthY + 4}M${b + r} ${cy}V${lengthY + 4}`} width={1} strokeDasharray="3 4" strokeOpacity={0.45} />
          <DimensionLine from={[a - r, lengthY]} to={[b + r, lengthY]} />
          <Label x={(a + b) / 2} y={lengthY + 24} text={d.height.label} ctx={ctx} refId={d.height.ref} size={18} halo />
        </>
      )}
      {d.asked && <Label x={28} y={40} text={d.asked.label} ctx={ctx} refId={d.asked.ref} anchor="start" size={21} />}
    </>
  );
}

/**
 * Liquid standing in a solid up to a share of its height: the solid's inside
 * filled below the surface, the surface an ellipse as wide as the solid is
 * there, and the depth measured on the left from the bottom up to it.
 */
function Liquid({ level, ctx, top, bottom, outline, halfWidth, side }: { level: NonNullable<SolidData["level"]>; ctx: Ctx; top: number; bottom: number; outline: string[]; halfWidth: (y: number) => number; side: number }) {
  const clip = useSvgId("liquid");
  const y = r1(bottom - (bottom - top) * clampNumber(level.share, 0, 1));
  const w = r1(halfWidth(y));
  const { cx } = SOLID;
  return (
    <>
      <defs>
        <clipPath id={clip}>
          {outline.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </clipPath>
      </defs>
      <rect x={cx - 200} y={y} width={400} height={bottom - y + 40} fill={PIGMENT.blue} fillOpacity={0.4} clipPath={`url(#${clip})`} />
      {w > 2 && <Ink d={`M${r1(cx - w)} ${y}a${w} ${r1(w * 0.27)} 0 1 0 ${r1(w * 2)} 0a${w} ${r1(w * 0.27)} 0 1 0 ${r1(-w * 2)} 0z`} width={1.4} stroke={PIGMENT.blue} />}
      <Ink d={`M${r1(cx - w)} ${y}H${side - 4}`} width={1} strokeDasharray="3 4" strokeOpacity={0.5} />
      <DimensionLine from={[side, bottom]} to={[side, y]} />
      <Label x={side - 8} y={r1((y + bottom) / 2 + 6)} text={level.label} ctx={ctx} refId={level.ref} anchor="end" size={17} halo />
    </>
  );
}

/** A cone standing on its point: the open circle on top we look into, the tip at the bottom, liquid if any. */
function InvertedCone({ d, ctx }: { d: SolidData; ctx: Ctx }) {
  const { cx, rx, ry } = SOLID;
  const rim = 46;
  const tip = 206;
  const body = `M${cx - rx} ${rim}L${cx} ${tip}L${cx + rx} ${rim}A${rx} ${ry} 0 0 1 ${cx - rx} ${rim}z`;
  const rimEllipse = ellipse(rim);
  const dimX = cx + rx + 24;
  return (
    <>
      <Wash color="lemon" opacity={0.5} d={body} />
      {d.level && <Liquid level={d.level} ctx={ctx} top={rim} bottom={tip} outline={[body]} halfWidth={(y) => (rx * (tip - y)) / (tip - rim)} side={cx - rx - 24} />}
      <Wash color="lemon" opacity={0.35} d={rimEllipse.full} pool={false} shift={0} />
      <Ink d={`${rimEllipse.full}M${cx - rx} ${rim}L${cx} ${tip}L${cx + rx} ${rim}`} width={2} />
      <Ink d={`M${cx} ${rim}V${tip}`} width={1.1} strokeDasharray={d.height ? "4 4" : "2 6"} strokeOpacity={0.6} />
      {(d.radius || d.diameter) && <Dot x={cx} y={rim} r={2.8} />}
      {d.radius && (
        <>
          <Ink d={`M${cx} ${rim}H${cx + rx}`} width={1.8} />
          <Label x={cx + rx / 2} y={rim - 8} text={d.radius.label} ctx={ctx} refId={d.radius.ref} size={18} halo />
        </>
      )}
      {d.diameter && (
        <>
          <Ink d={`M${cx - rx} ${rim}H${cx + rx}`} width={1.8} />
          <Label x={cx - rx / 2} y={rim - 8} text={d.diameter.label} ctx={ctx} refId={d.diameter.ref} size={18} halo />
        </>
      )}
      {d.height && (
        <>
          <Ink d={`M${cx} ${tip}H${dimX + 4}`} width={1} strokeDasharray="3 4" strokeOpacity={0.45} />
          <Measure from={tip} to={rim} x={dimX} mark={d.height} ctx={ctx} />
        </>
      )}
      {d.slant && <Label x={r1(cx + rx / 2 + 14)} y={r1((rim + tip) / 2 + 6)} text={d.slant.label} ctx={ctx} refId={d.slant.ref} anchor="start" size={18} halo />}
      {d.asked && <Label x={28} y={40} text={d.asked.label} ctx={ctx} refId={d.asked.ref} anchor="start" size={21} />}
    </>
  );
}
