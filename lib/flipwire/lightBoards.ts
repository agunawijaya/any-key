/*
 * Light Boards: boards whose wiring is in plain sight. Pressing a switch
 * flips its own lamp and its neighbours', where "neighbour" is the board's
 * own rule: the four around it on a grid, the two beside it on a ring, the
 * six around it on a honeycomb, the corners, or a knight's jump away.
 *
 * Each board starts with some lamps lit. The start is made by pressing a few
 * switches from "all lit", so every board can be solved; the solver then
 * works out the real par, which is often shorter than the presses used.
 */

import { createRng } from "@/lib/kit/rng";
import type { Circuit, Link, Shape, SwitchSpec } from "./circuit";
import { flipsOf } from "./circuit";
import { par } from "./solver";

export type Neighbourhood = "cross" | "corners" | "knight" | "ring" | "hex" | "row";

export type LightBoardSpec = {
  id: string;
  name: string;
  /** A line under the name on the board select. */
  note: string;
  shape: Shape;
  rule: Neighbourhood;
  /** Grid cells as rows of text: "#" a switch, "." a gap. Rings and honeycombs size themselves. */
  cells?: string[];
  ringSize?: number;
  hexRadius?: number;
  /** How many presses scramble the board from all lit. */
  scramble: number;
};

const OFFSETS: Record<"cross" | "corners" | "knight", [number, number][]> = {
  cross: [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  corners: [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ],
  knight: [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ],
};

const HEX_DIRECTIONS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
];

const ROWS = "ABCDEFGH";

type Placed = { switches: SwitchSpec[]; neighbours: number[][] };

function placeGrid(cells: string[], rule: "cross" | "corners" | "knight" | "row"): Placed {
  const at = new Map<string, number>();
  const switches: SwitchSpec[] = [];
  const oneRow = cells.length === 1;
  cells.forEach((line, y) =>
    [...line].forEach((ch, x) => {
      if (ch !== "#") return;
      at.set(`${x},${y}`, switches.length);
      switches.push({ x, y, label: oneRow ? String(switches.length + 1) : `${ROWS[y]}${x + 1}` });
    }),
  );
  const offsets = rule === "row" ? ([[1, 0], [-1, 0]] as [number, number][]) : OFFSETS[rule];
  const neighbours = switches.map((s) => offsets.flatMap(([dx, dy]) => at.get(`${s.x + dx},${s.y + dy}`) ?? []));
  return { switches, neighbours };
}

function placeRing(size: number): Placed {
  const switches = Array.from({ length: size }, (_, i) => {
    const angle = (i / size) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * 3, y: Math.sin(angle) * 3, label: String(i + 1) };
  });
  const neighbours = switches.map((_, i) => [(i + 1) % size, (i + size - 1) % size]);
  return { switches, neighbours };
}

function placeHex(radius: number): Placed {
  const at = new Map<string, number>();
  const switches: SwitchSpec[] = [];
  const axial: [number, number][] = [];
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (Math.abs(q + r) > radius) continue;
      at.set(`${q},${r}`, switches.length);
      axial.push([q, r]);
      // Pointy-top hexagons: rows offset by half a cell.
      switches.push({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2, label: `${ROWS[r + radius]}${q + radius + Math.min(0, r) + 1}` });
    }
  }
  const neighbours = axial.map(([q, r]) => HEX_DIRECTIONS.flatMap(([dq, dr]) => at.get(`${q + dq},${r + dr}`) ?? []));
  return { switches, neighbours };
}

function place(spec: LightBoardSpec): Placed {
  if (spec.rule === "ring") return placeRing(spec.ringSize ?? 8);
  if (spec.rule === "hex") return placeHex(spec.hexRadius ?? 2);
  return placeGrid(spec.cells ?? ["#####"], spec.rule);
}

export type LightBoard = Circuit & { spec: LightBoardSpec; par: number };

export function buildLightBoard(spec: LightBoardSpec): LightBoard {
  const { switches, neighbours } = place(spec);
  const links: Link[] = neighbours.flatMap((list, from) => list.map((to) => ({ from, to, layer: "main" as const, shown: true })));
  const plain: Circuit = { id: spec.id, name: spec.name, shape: spec.shape, switches, links, start: [] };

  // Scramble from all lit with presses the board itself allows, so it can always be put right.
  const rng = createRng(`flipwire/light/${spec.id}`);
  const lit = switches.map(() => true);
  for (const s of rng.shuffle([...switches.keys()]).slice(0, spec.scramble)) for (const lamp of flipsOf(plain, s, "main")) lit[lamp] = !lit[lamp];
  const circuit: Circuit = { ...plain, start: lit.flatMap((on, i) => (on ? [i] : [])) };
  const best = par(circuit);
  if (best === null) throw new Error(`light board ${spec.id} cannot be solved`);
  return { ...circuit, spec, par: best };
}

export const LIGHT_BOARD_SPECS: LightBoardSpec[] = [
  { id: "five-in-a-row", name: "Five in a Row", note: "Each lever flips its own lamp and the two beside it.", shape: "row", rule: "row", cells: ["#####"], scramble: 2 },
  { id: "noughts", name: "Noughts", note: "Three by three, neighbours above, below and beside.", shape: "grid", rule: "cross", cells: ["###", "###", "###"], scramble: 3 },
  { id: "carousel", name: "Carousel", note: "Eight lamps in a ring; every lever has two neighbours.", shape: "ring", rule: "ring", ringSize: 8, scramble: 3 },
  { id: "four-square", name: "Four Square", note: "Four by four: corners have fewer friends.", shape: "grid", rule: "cross", cells: ["####", "####", "####", "####"], scramble: 4 },
  { id: "plus", name: "The Plus", note: "A cross of thirteen lamps.", shape: "free", rule: "cross", cells: ["..#..", ".###.", "#####", ".###.", "..#.."], scramble: 4 },
  { id: "honeycomb", name: "Honeycomb", note: "Nineteen cells, six neighbours each.", shape: "hex", rule: "hex", hexRadius: 2, scramble: 5 },
  { id: "corner-shop", name: "Corner Shop", note: "Four by four, but levers reach the corners, not the sides.", shape: "grid", rule: "corners", cells: ["####", "####", "####", "####"], scramble: 5 },
  { id: "dozen-ring", name: "Clock Face", note: "Twelve in a ring. Not every pattern can be undone here.", shape: "ring", rule: "ring", ringSize: 12, scramble: 5 },
  { id: "knights", name: "Knight's Errand", note: "Every lever flips the lamps a knight's jump away.", shape: "grid", rule: "knight", cells: ["####", "####", "####", "####"], scramble: 5 },
  { id: "diamond", name: "Diamond", note: "A diamond of twenty-five lamps.", shape: "free", rule: "cross", cells: ["...#...", "..###..", ".#####.", "#######", ".#####.", "..###..", "...#..."], scramble: 6 },
  { id: "five-by-five", name: "The Big Board", note: "The five-by-five board that made the puzzle famous.", shape: "grid", rule: "cross", cells: ["#####", "#####", "#####", "#####", "#####"], scramble: 7 },
  { id: "six-by-six", name: "Six by Six", note: "Thirty-six lamps. Take your time.", shape: "grid", rule: "cross", cells: ["######", "######", "######", "######", "######", "######"], scramble: 9 },
];

let built: LightBoard[] | null = null;

/** Every shipped Light Board, in order, with its par. */
export function lightBoards(): LightBoard[] {
  built ??= LIGHT_BOARD_SPECS.map(buildLightBoard);
  return built;
}

export const lightBoardById = (id: string) => lightBoards().find((b) => b.id === id);
