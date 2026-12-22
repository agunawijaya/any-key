"use client";

import type { ObjectGroup, Prop, Scene as SceneData } from "@/lib/wombats/types";
import { PROP_H, PROP_W, PropSprite } from "../art/props";
import { Backdrop, BACKDROP_H, BACKDROP_W, FLOOR_Y, SKY_TOP } from "../art/backdrops";
import { Ink, Wash } from "../art/ink";
import { ObjectSprite } from "../art/objects";
import { PersonFigure, costumeFor } from "../art/people";
import { OBJECTS } from "@/lib/wombats/objects";
import { worldOf } from "@/lib/wombats/worlds";

/*
 * The story picture: the world behind, the people at the sides, and in the
 * middle the things the problem counts, counted out. Seven wombats are
 * seven wombats; equal groups sit in boxes, bags or holes, so a Primary
 * problem can be seen before it is solved. When the numbers are too big to
 * draw, a few stand for the many and the caption says how many.
 */

/* The counted things stand in the foreground across the whole page; the people stand a step behind them. */
const STAGE = { left: 46, right: 554, top: 10, floor: BACKDROP_H - 16 };

type Placed = { id: string; label?: string; x: number; y: number; size: number; gone?: boolean };
type Holder = { kind: ObjectGroup["arrangement"]; x: number; y: number; w: number; h: number };

export function Scene({ scene, still = false, title }: { scene: SceneData; still?: boolean; title: string }) {
  const { placed, holders } = layout(scene.groups);
  const world = worldOf(scene.world);
  const [first, second] = scene.people;
  return (
    <svg viewBox={`0 ${SKY_TOP} ${BACKDROP_W} ${BACKDROP_H - SKY_TOP}`} role="img" aria-label={title} preserveAspectRatio="xMidYMax slice">
      <Backdrop world={scene.world} />
      {first && <PersonFigure person={first} x={80} y={FLOOR_Y + 16} height={176} facing="right" pose="point" still={still} />}
      {second && <PersonFigure person={second} x={520} y={FLOOR_Y + 16} height={170} facing="left" pose="stand" costume={costumeFor(scene.world, world.cast.find((c) => c.name === second.name)?.role ?? "")} still={still} />}
      <Props props={scene.props ?? []} behindCounting={scene.groups.length > 0} />
      {holders.map((h, i) => (
        <HolderBack key={`b${i}`} holder={h} />
      ))}
      {placed.map((p, i) => (
        <ObjectSprite key={i} id={p.id} label={p.label} x={p.x} y={p.y} size={p.size} phase={i} gone={p.gone} still={still} />
      ))}
      {holders.map((h, i) => (
        <HolderFront key={`f${i}`} holder={h} />
      ))}
      {!scene.groups.length && (scene.countable && scene.caption && scene.keepsakes?.length && !scene.props?.length ? (
        <Crowd thing={scene.keepsakes[0]} still={still} />
      ) : (
        <Keepsakes world={scene.world} things={scene.keepsakes ?? []} still={still} beside={!!scene.props?.length} />
      ))}
      {scene.caption && scene.groups.length === 0 && scene.countable && <Caption text={scene.caption} />}
    </svg>
  );
}

/* ---------- Laying things out ---------- */

function layout(groups: ObjectGroup[]): { placed: Placed[]; holders: Holder[] } {
  if (!groups.length) return { placed: [], holders: [] };
  const grouped = groups.find((g) => g.groups && g.groups > 1);
  if (grouped) return layoutContainers(grouped);
  return { placed: layoutRows(groups), holders: [] };
}

/**
 * Loose things on the floor. Two or three small groups each get a row of
 * their own (the first at the back), so "8, then 9 more" reads as two rows;
 * a single group or a big one fills rows in turn. Neighbours overlap a
 * little, as things huddled together do.
 */
function layoutRows(groups: ObjectGroup[]): Placed[] {
  const width = STAGE.right - STAGE.left;
  const ownRows = groups.length > 1 && groups.length <= 3 && groups.every((g) => g.count <= 12);
  const rows: ObjectGroup[][] = ownRows ? groups.map((g) => [g]) : splitIntoRows(groups);
  const widest = Math.max(...rows.map((r) => r.reduce((n, g) => n + g.count, 0)));
  const overlap = 0.8;
  const size = Math.min(104, width / (widest * overlap + (1 - overlap)), (STAGE.floor - STAGE.top - 60) / (rows.length * 0.7 + 0.3));
  const placed: Placed[] = [];
  rows.forEach((row, r) => {
    const items = row.flatMap((g) => Array.from({ length: g.count }, () => g));
    const depth = rows.length - 1 - r;
    const scale = 1 - depth * 0.07;
    const s = size * scale;
    const rowWidth = (items.length - 1) * s * overlap + s;
    const left = STAGE.left + (width - rowWidth) / 2;
    items.forEach((g, i) => placed.push({ id: g.object, label: g.label, x: left + i * s * overlap, y: STAGE.floor - s - depth * size * 0.7, size: s, gone: g.gone }));
  });
  return placed.sort((a, b) => a.y + a.size - (b.y + b.size));
}

/** One group, or many things, poured into rows of at most nine or so. */
function splitIntoRows(groups: ObjectGroup[]): ObjectGroup[][] {
  const total = groups.reduce((n, g) => n + g.count, 0);
  const perRow = total <= 7 ? total : Math.ceil(total / Math.ceil(total / 9));
  const rows: ObjectGroup[][] = [[]];
  let room = perRow;
  for (const g of groups) {
    let left = g.count;
    while (left > 0) {
      const take = Math.min(left, room);
      rows[rows.length - 1].push({ ...g, count: take });
      left -= take;
      room -= take;
      if (room === 0 && (left > 0 || g !== groups[groups.length - 1])) {
        rows.push([]);
        room = perRow;
      }
    }
  }
  return rows.filter((r) => r.length);
}

/**
 * Equal groups: a row (or two) of containers, each holding its things in a
 * heap that rises a little above the rim, the way a full sack or crate looks.
 */
function layoutContainers(group: ObjectGroup): { placed: Placed[]; holders: Holder[] } {
  const n = group.groups ?? 1;
  const perRow = n <= 5 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / perRow);
  const width = STAGE.right - STAGE.left;
  const gap = 12;
  const w = Math.min(116, (width - (perRow - 1) * gap) / perRow);
  const rowHeight = (STAGE.floor - STAGE.top) / rows;
  const h = Math.min(w * 0.62, rowHeight * 0.5);
  const holders: Holder[] = [];
  const placed: Placed[] = [];
  const across = Math.min(group.count, Math.max(2, Math.ceil(Math.sqrt(group.count * 1.8))));
  const down = Math.ceil(group.count / across);
  const size = Math.min((w * 1.05) / across / 0.78, (rowHeight - h * 0.35) / (down * 0.62 + 0.45), 72);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const inRow = Math.min(perRow, n - row * perRow);
    const x = STAGE.left + (width - (inRow * w + (inRow - 1) * gap)) / 2 + col * (w + gap);
    const rim = STAGE.floor - (rows - 1 - row) * rowHeight - h;
    holders.push({ kind: group.arrangement, x, y: rim, w, h });
    for (let k = 0; k < group.count; k++) {
      const r = Math.floor(k / across);
      const c = k % across;
      const inThisRow = Math.min(across, group.count - r * across);
      const step = size * 0.78;
      const left = x + w / 2 - ((inThisRow - 1) * step + size) / 2;
      // The bottom layer sits down in the container; each layer above rides higher.
      const top = rim + h * 0.55 - size - r * size * 0.62;
      placed.push({ id: group.object, label: group.label, x: left + c * step, y: top, size, gone: group.gone });
    }
  }
  return { placed: placed.sort((a, b) => a.y - b.y), holders };
}

/* ---------- Containers ---------- */

/** The back of a container, drawn behind its contents. */
function HolderBack({ holder: { kind, x, y, w, h } }: { holder: Holder }) {
  switch (kind) {
    case "holes":
      return <Wash color="brown" opacity={0.8} d={`M${x} ${y + h * 0.5}c0-${h * 0.45} ${w * 0.25}-${h * 0.6} ${w / 2}-${h * 0.6}s${w / 2} ${h * 0.15} ${w / 2} ${h * 0.6}c0 ${h * 0.35}-${w * 0.25} ${h * 0.5}-${w / 2} ${h * 0.5}s-${w / 2}-${h * 0.15}-${w / 2}-${h * 0.5}z`} />;
    case "bags":
      return <Wash color="stone" opacity={0.8} d={`M${x + w * 0.1} ${y}c-${w * 0.14} ${h * 0.5}-${w * 0.12} ${h} ${w * 0.08} ${h}h${w * 0.64}c${w * 0.2} 0 ${w * 0.22}-${h * 0.5} ${w * 0.08}-${h}z`} />;
    case "plates":
      return null;
    case "cans":
      return <Wash color="grey" opacity={0.55} d={`M${x + w * 0.08} ${y}h${w * 0.84}v${h}H${x + w * 0.08}z`} />;
    default:
      return <Wash color="ochre" opacity={0.55} d={`M${x} ${y - h * 0.15}h${w}v${h * 1.15}H${x}z`} />;
  }
}

/** The front of a container, drawn over its contents so they sit inside it. */
function HolderFront({ holder: { kind, x, y, w, h } }: { holder: Holder }) {
  switch (kind) {
    case "holes":
      return (
        <>
          <Wash color="sienna" opacity={0.85} d={`M${x - 4} ${y + h * 0.55}c${w * 0.25} ${h * 0.5} ${w * 0.8} ${h * 0.5} ${w + 8} 0l-3 ${h * 0.3}c-${w * 0.3} ${h * 0.35}-${w * 0.75} ${h * 0.35}-${w + 2} 0z`} />
          <Ink d={`M${x - 4} ${y + h * 0.55}c${w * 0.25} ${h * 0.5} ${w * 0.8} ${h * 0.5} ${w + 8} 0`} width={1.4} />
        </>
      );
    case "bags":
      return (
        <>
          <Wash color="stone" d={`M${x + w * 0.02} ${y + h * 0.45}h${w * 0.96}c0 ${h * 0.3}-${w * 0.04} ${h * 0.5}-${w * 0.1} ${h * 0.55}H${x + w * 0.12}c-${w * 0.06}-${h * 0.05}-${w * 0.1}-${h * 0.25}-${w * 0.1}-${h * 0.55}z`} />
          <Ink d={`M${x + w * 0.02} ${y + h * 0.45}h${w * 0.96}c0 ${h * 0.3}-${w * 0.04} ${h * 0.5}-${w * 0.1} ${h * 0.55}H${x + w * 0.12}c-${w * 0.06}-${h * 0.05}-${w * 0.1}-${h * 0.25}-${w * 0.1}-${h * 0.55}`} width={1.5} />
          <Ink d={`M${x + w * 0.2} ${y + h * 0.75}l${w * 0.08}-${h * 0.06}M${x + w * 0.62} ${y + h * 0.8}l${w * 0.1}-${h * 0.05}`} width={1} strokeOpacity={0.5} />
        </>
      );
    case "plates":
      return (
        <>
          <Wash color="white" d={`M${x - 4} ${y + h * 0.55}c0 ${h * 0.3} ${w * 0.2} ${h * 0.45} ${w / 2 + 4} ${h * 0.45}s${w / 2 + 4}-${h * 0.15} ${w / 2 + 4}-${h * 0.45}z`} />
          <Ink d={`M${x - 4} ${y + h * 0.55}c0 ${h * 0.3} ${w * 0.2} ${h * 0.45} ${w / 2 + 4} ${h * 0.45}s${w / 2 + 4}-${h * 0.15} ${w / 2 + 4}-${h * 0.45}z`} width={1.4} />
        </>
      );
    case "cans":
      return (
        <>
          <Wash color="grey" d={`M${x + w * 0.04} ${y + h * 0.4}h${w * 0.92}v${h * 0.6}H${x + w * 0.04}z`} />
          <Wash color="red" opacity={0.6} pool={false} d={`M${x + w * 0.04} ${y + h * 0.55}h${w * 0.92}v${h * 0.25}H${x + w * 0.04}z`} />
          <Ink d={`M${x + w * 0.04} ${y + h * 0.4}h${w * 0.92}v${h * 0.6}H${x + w * 0.04}zM${x + w * 0.04} ${y + h * 0.4}c${w * 0.3}-${h * 0.12} ${w * 0.62}-${h * 0.12} ${w * 0.92} 0`} width={1.5} />
        </>
      );
    default:
      return (
        <>
          <Wash color="ochre" d={`M${x - 3} ${y + h * 0.4}h${w + 6}v${h * 0.6}H${x - 3}z`} />
          <Ink d={`M${x - 3} ${y + h * 0.4}h${w + 6}v${h * 0.6}H${x - 3}zM${x} ${y - h * 0.15}v${h * 0.55}M${x + w} ${y - h * 0.15}v${h * 0.55}M${x + 4} ${y + h * 0.7}h${w - 8}`} width={1.5} />
        </>
      );
  }
}

/**
 * Too many to count out: a crowd of them filling the floor, back rows
 * smaller, so the page still feels like "lots", and the tag says how many.
 */
function Crowd({ thing, still }: { thing: string; still: boolean }) {
  const rows = [
    { count: 7, size: 50, y: FLOOR_Y - 34 },
    { count: 6, size: 62, y: FLOOR_Y - 18 },
    { count: 5, size: 74, y: FLOOR_Y },
  ];
  return (
    <>
      {rows.map((row, r) =>
        Array.from({ length: row.count }, (_, i) => {
          const span = (STAGE.right - STAGE.left - row.size) / (row.count - 1);
          const jitter = ((i * 37 + r * 11) % 9) - 4;
          return <ObjectSprite key={`${r}-${i}`} id={thing} x={STAGE.left + i * span + jitter} y={row.y - row.size + jitter * 0.5} size={row.size} phase={r * 7 + i} still={still} />;
        }),
      )}
    </>
  );
}

/** Too many to draw: a paper tag on the floor says how many. */
function Caption({ text }: { text: string }) {
  const width = Math.min(360, text.length * 10 + 40);
  return (
    <g transform={`translate(${BACKDROP_W / 2 - width / 2} ${FLOOR_Y + 12}) rotate(-2)`}>
      <Wash color="white" opacity={0.92} d={`M0 0h${width}v34H0z`} />
      <Ink d={`M0 0h${width}v34H0z`} width={1.2} />
      <text x={width / 2} y={23} textAnchor="middle" style={{ font: "19px var(--wb-hand), cursive", fill: "var(--wb-ink)" }}>
        {text}
      </text>
    </g>
  );
}

/**
 * When a problem has nothing to count, the picture still shows the story's
 * things: the player's own (a sled of tractors, a tank with a rocking chair)
 * or a few from the world, set on the floor between the people.
 */
function Keepsakes({ world, things, still, beside }: { world: SceneData["world"]; things: string[]; still: boolean; beside: boolean }) {
  // Beside a prop only the player's own things come in, small, at the front corners; alone, a few of the world's things fill the floor.
  if (beside) {
    const chosen = things.slice(0, 2);
    const size = 70;
    const spots = [150, 380];
    return (
      <>
        {chosen.map((id, i) => (
          <ObjectSprite key={i} id={id} x={spots[i]} y={BACKDROP_H - 6 - size} size={size} phase={i} still={still} />
        ))}
      </>
    );
  }
  const chosen = (things.length ? things : OBJECTS.filter((o) => o.worlds.includes(world) && o.small).map((o) => o.id)).slice(0, 3);
  const size = 84;
  const start = BACKDROP_W / 2 - (chosen.length * size * 0.9) / 2;
  return (
    <>
      {chosen.map((id, i) => (
        <ObjectSprite key={i} id={id} x={start + i * size * 0.9} y={FLOOR_Y + 22 - size - (i % 2) * 6} size={size} phase={i} still={still} />
      ))}
    </>
  );
}

/**
 * The story's props: the ladder and its wall, the pond, the price tag. Alone,
 * one prop stands large in the middle; two share the floor. Behind counted
 * things a prop steps back and up, so the counting stays in front.
 */
function Props({ props, behindCounting }: { props: Prop[]; behindCounting: boolean }) {
  if (!props.length) return null;
  const shown = props.slice(0, 2);
  const width = behindCounting ? 190 : shown.length === 1 ? 360 : 250;
  const height = (width * PROP_H) / PROP_W;
  const bottom = behindCounting ? FLOOR_Y - 20 : FLOOR_Y + 40;
  const centres = shown.length === 1 ? [BACKDROP_W / 2] : behindCounting ? [210, 390] : [190, 410];
  return (
    <>
      {shown.map((prop, i) => (
        <PropSprite key={i} prop={prop} x={centres[i] - width / 2} y={bottom - (height * 190) / PROP_H} width={width} />
      ))}
    </>
  );
}
