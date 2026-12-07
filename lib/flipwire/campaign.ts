/*
 * Hidden Circuits: thirty boards in six chapters. Each chapter brings one new
 * idea, and the player has to find it from the lamps alone; the chapter's
 * title is the only hint.
 *
 * The wiring is written out by hand below, one "from>to" per wire, using the
 * labels engraved on the panel. The first boards of each chapter are the
 * gentlest. `scripts/check-flipwire.ts` proves every board solvable and pins
 * its par.
 */

import type { Circuit, Link, Shape, SwitchSpec } from "./circuit";
import { par } from "./solver";

export type ChapterId = "pairs" | "ghost" | "echo" | "rings" | "webs" | "mixed";

type Layout = { kind: "row"; size: number } | { kind: "ring"; size: number } | { kind: "grid"; cols: number; rows: number };

export type CampaignSpec = {
  id: string;
  name: string;
  layout: Layout;
  ghosts?: number;
  /** Hidden main wiring, "1>5 2>4": each wire from the switch pressed to the lamp it also flips. */
  main: string;
  /** Echo wiring, used on a repeat press. */
  echo?: string;
  /** Neighbours wired in plain sight, as on a Light Board. */
  visible?: boolean;
};

export type Chapter = { id: ChapterId; number: number; title: string; boards: CampaignSpec[] };

export const CHAPTERS: Chapter[] = [
  {
    id: "pairs",
    number: 1,
    title: "Pairs",
    boards: [
      { id: "pairs-1", name: "Hello, Neighbour", layout: { kind: "row", size: 6 }, main: "1>2 2>1 3>4 4>3 5>6 6>5" },
      { id: "pairs-2", name: "Across the Way", layout: { kind: "row", size: 6 }, main: "1>4 2>5 3>6 4>1 5>2 6>3" },
      { id: "pairs-3", name: "Party Line", layout: { kind: "row", size: 8 }, main: "1>5 2>5 3>5 4>8 5>6 6>1 7>6 8>6" },
      { id: "pairs-4", name: "Crossed Lines", layout: { kind: "row", size: 8 }, main: "1>6 2>4 3>5 4>6 5>4 6>1 7>1 8>3" },
      { id: "pairs-5", name: "Full Exchange", layout: { kind: "row", size: 10 }, main: "1>5 2>3 3>10 4>9 5>2 6>1 7>4 8>4 9>5 10>5" },
    ],
  },
  {
    id: "ghost",
    number: 2,
    title: "The Ghost",
    boards: [
      { id: "ghost-1", name: "Odd One Out", layout: { kind: "row", size: 7 }, ghosts: 1, main: "1>6 2>G1 3>1 4>3 5>4 6>1 7>3" },
      { id: "ghost-2", name: "Knock Twice", layout: { kind: "row", size: 7 }, ghosts: 1, main: "1>7 2>3 3>5 4>G1 5>7 6>3 7>5" },
      { id: "ghost-3", name: "Cold Spot", layout: { kind: "row", size: 9 }, ghosts: 1, main: "1>2 2>9 3>7 4>G1 5>8 6>1 7>9 8>6 9>6" },
      { id: "ghost-4", name: "Two in the Attic", layout: { kind: "row", size: 9 }, ghosts: 2, main: "1>4 2>8 3>6 4>G1 5>2 6>7 7>G2 8>7 9>3" },
      { id: "ghost-5", name: "Haunted Exchange", layout: { kind: "row", size: 9 }, ghosts: 2, main: "1>G2 2>3 3>2 4>2 5>9 6>G1 7>G1 8>2 9>4" },
    ],
  },
  {
    id: "echo",
    number: 3,
    title: "Echo",
    boards: [
      { id: "echo-1", name: "Say It Again", layout: { kind: "row", size: 6 }, main: "1>3 2>6 3>5 4>6 5>3 6>2", echo: "1>4 2>4 3>2 4>2 5>1 6>4" },
      { id: "echo-2", name: "Second Thoughts", layout: { kind: "row", size: 8 }, main: "1>5 2>4 3>1 4>3 5>4 6>7 7>8 8>6", echo: "1>7 2>8 3>6 4>6 5>2 6>3 7>6 8>4" },
      { id: "echo-3", name: "Double Take", layout: { kind: "row", size: 8 }, main: "1>8 2>6 3>4 4>6 5>4 6>5 7>1 8>7", echo: "1>4 2>3 3>7 4>2 5>8 6>7 7>2 8>3" },
      { id: "echo-4", name: "Whispering Gallery", layout: { kind: "row", size: 9 }, ghosts: 1, main: "1>9 2>G1 3>8 4>3 5>6 6>3 7>9 8>3 9>6", echo: "1>7 2>5 3>G1 4>9 5>3 6>5 7>6 8>1 9>3" },
      { id: "echo-5", name: "Hall of Echoes", layout: { kind: "row", size: 10 }, ghosts: 1, main: "1>6 2>G1 3>9 4>G1 5>2 6>8 7>10 8>1 9>8 10>5", echo: "1>5 2>6 3>4 4>9 5>G1 6>9 7>4 8>10 9>1 10>9" },
    ],
  },
  {
    id: "rings",
    number: 4,
    title: "Rings",
    boards: [
      { id: "rings-1", name: "Round Table", layout: { kind: "ring", size: 6 }, main: "1>5 2>1 3>1 4>5 5>2 6>4" },
      { id: "rings-2", name: "Clockwork", layout: { kind: "ring", size: 8 }, main: "1>4 2>3 3>8 4>6 5>1 6>7 7>2 8>5" },
      { id: "rings-3", name: "Spokes", layout: { kind: "ring", size: 8 }, main: "1>3 1>5 2>6 2>1 3>8 4>2 5>8 5>6 6>8 6>5 7>3 7>4 8>2 8>5" },
      { id: "rings-4", name: "Carousel at Midnight", layout: { kind: "ring", size: 9 }, ghosts: 1, main: "1>8 2>9 3>G1 4>1 5>3 6>G1 7>8 8>9 9>3" },
      { id: "rings-5", name: "Star Map", layout: { kind: "ring", size: 10 }, main: "1>6 1>3 2>5 2>6 3>1 3>6 4>2 5>10 6>10 7>8 7>10 8>2 9>6 10>3 10>8" },
    ],
  },
  {
    id: "webs",
    number: 5,
    title: "Webs",
    boards: [
      { id: "webs-1", name: "Cat's Cradle", layout: { kind: "grid", cols: 3, rows: 3 }, main: "A1>C3 A1>B1 A2>A3 A2>B3 A3>A1 A3>B2 B1>A2 B1>C1 B2>C3 B2>A1 B3>C2 B3>B2 C1>B1 C1>B3 C2>B1 C2>C1 C3>C1 C3>B1" },
      { id: "webs-2", name: "Spider's Parlour", layout: { kind: "grid", cols: 3, rows: 3 }, main: "A1>B2 A1>C1 A1>B3 A2>B2 A2>B3 A3>B1 A3>B3 B1>C2 B1>A1 B2>C3 B2>B3 B2>A1 B3>B1 B3>A3 B3>A1 C1>C2 C1>A2 C1>A3 C2>B2 C2>C1 C3>C2 C3>B2 C3>A2" },
      {
        id: "webs-3",
        name: "Fishing Net",
        layout: { kind: "grid", cols: 4, rows: 3 },
        main: "A1>C2 A1>C1 A2>A3 A2>B1 A3>B4 A3>A4 A3>C3 A4>C3 A4>A1 B1>C3 B1>B4 B1>C1 B2>C4 B2>B1 B3>A2 B3>B2 B4>A3 B4>C4 B4>A1 C1>B4 C1>B1 C1>C4 C2>B2 C2>C4 C2>A3 C3>A1 C3>B3 C3>A4 C4>B1 C4>C3 C4>B3",
      },
      {
        id: "webs-4",
        name: "Telegraph Office",
        layout: { kind: "grid", cols: 4, rows: 3 },
        main: "A1>B1 A1>A4 A1>C2 A2>C1 A2>C4 A2>C3 A3>B4 A3>B1 A3>A2 A4>B1 A4>B4 A4>A1 B1>C3 B1>C4 B1>B3 B2>A3 B2>B1 B2>C4 B3>C2 B3>B4 B3>A1 B4>C2 B4>A2 B4>A4 C1>A2 C1>A4 C1>A1 C2>A1 C2>C1 C2>B1 C3>A1 C3>B1 C3>B4 C4>C1 C4>B4 C4>A4",
      },
      {
        id: "webs-5",
        name: "The Great Web",
        layout: { kind: "grid", cols: 4, rows: 4 },
        main: "A1>A4 A1>B2 A1>B4 A2>C2 A2>A1 A3>C1 A3>B4 A3>D2 A4>D2 A4>C3 B1>B3 B1>A3 B1>C4 B2>B1 B2>A2 B2>D4 B3>A3 B3>C2 B3>C1 B4>C2 B4>C4 B4>B2 C1>C3 C1>D1 C2>D1 C2>B4 C2>D3 C3>C4 C3>C2 C3>A4 C4>A3 C4>C2 D1>A4 D1>A1 D1>C3 D2>D3 D2>C1 D2>B2 D3>C1 D3>D2 D3>C2 D4>B1 D4>A3",
      },
    ],
  },
  {
    id: "mixed",
    number: 6,
    title: "Mixed",
    boards: [
      { id: "mixed-1", name: "Open Secrets", layout: { kind: "grid", cols: 3, rows: 3 }, visible: true, main: "A1>C3 A2>C3 A3>C1 B1>A3 B2>A1 B3>C1 C1>A1 C2>B1 C3>C1" },
      { id: "mixed-2", name: "Under the Floorboards", layout: { kind: "grid", cols: 4, rows: 3 }, visible: true, main: "A1>B3 A2>B1 A3>C1 A4>A2 B1>C4 B2>B4 B3>C1 B4>A1 C1>B3 C2>C4 C3>B4 C4>C2" },
      { id: "mixed-3", name: "The Ghost Next Door", layout: { kind: "grid", cols: 3, rows: 3 }, ghosts: 1, visible: true, main: "A1>C3 A2>C2 A3>C1 B1>A3 B2>G1 B3>G1 C1>C3 C2>B3 C3>A1" },
      { id: "mixed-4", name: "Ring of Voices", layout: { kind: "ring", size: 8 }, visible: true, main: "1>6 2>5 3>6 4>2 5>1 6>3 7>5 8>3", echo: "1>5 2>4 3>7 4>1 5>2 6>2 7>1 8>4" },
      { id: "mixed-5", name: "The Grand Switchboard", layout: { kind: "row", size: 10 }, ghosts: 1, visible: true, main: "1>G1 2>9 3>6 4>2 5>1 6>8 7>G1 8>5 9>1 10>3", echo: "1>3 2>10 3>7 4>G1 5>3 6>G1 7>9 8>G1 9>5 10>8" },
    ],
  },
];

const ROW_LETTERS = "ABCD";

function placeSwitches(layout: Layout, ghosts: number): SwitchSpec[] {
  const switches: SwitchSpec[] = [];
  if (layout.kind === "row") for (let i = 0; i < layout.size; i++) switches.push({ x: i, y: 0, label: String(i + 1) });
  if (layout.kind === "ring")
    for (let i = 0; i < layout.size; i++) {
      const angle = (i / layout.size) * Math.PI * 2 - Math.PI / 2;
      switches.push({ x: Math.cos(angle) * 3, y: Math.sin(angle) * 3, label: String(i + 1) });
    }
  if (layout.kind === "grid") for (let y = 0; y < layout.rows; y++) for (let x = 0; x < layout.cols; x++) switches.push({ x, y, label: `${ROW_LETTERS[y]}${x + 1}` });
  // Ghosts sit off the panel: past the end of a row, outside a ring, to the right of a grid.
  for (let g = 0; g < ghosts; g++) {
    const spread = g - (ghosts - 1) / 2;
    const x = layout.kind === "row" ? layout.size + g : layout.kind === "ring" ? 4.6 : layout.cols + 0.7;
    const y = layout.kind === "row" ? 0 : layout.kind === "ring" ? spread * 1.6 : (layout.rows - 1) / 2 + spread * 1.2;
    switches.push({ x, y, label: `G${g + 1}`, ghost: true });
  }
  return switches;
}

function visibleNeighbours(layout: Layout, switches: SwitchSpec[], from: number): number[] {
  if (layout.kind === "ring") return [(from + 1) % layout.size, (from + layout.size - 1) % layout.size];
  const here = switches[from];
  return switches.flatMap((s, i) => (!s.ghost && i !== from && Math.abs(s.x - here.x) + Math.abs(s.y - here.y) === 1 ? [i] : []));
}

function parseWires(text: string, switches: SwitchSpec[], layer: Link["layer"]): Link[] {
  const index = new Map(switches.map((s, i) => [s.label, i]));
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((wire) => {
      const [from, to] = wire.split(">");
      if (!index.has(from) || !index.has(to)) throw new Error(`campaign wire ${wire} names a switch that isn't there`);
      return { from: index.get(from)!, to: index.get(to)!, layer, shown: false };
    });
}

const SHAPE: Record<Layout["kind"], Shape> = { row: "row", ring: "ring", grid: "grid" };

export type CampaignBoard = Circuit & { spec: CampaignSpec; chapter: ChapterId; par: number };

export function buildCampaignBoard(spec: CampaignSpec, chapter: ChapterId): CampaignBoard {
  const switches = placeSwitches(spec.layout, spec.ghosts ?? 0);
  const panel = switches.filter((s) => !s.ghost).length;
  const visible: Link[] = spec.visible ? [...Array(panel).keys()].flatMap((from) => visibleNeighbours(spec.layout, switches, from).map((to) => ({ from, to, layer: "main" as const, shown: true }))) : [];
  const links = [...visible, ...parseWires(spec.main, switches, "main"), ...parseWires(spec.echo ?? "", switches, "echo")];
  const circuit: Circuit = { id: spec.id, name: spec.name, shape: SHAPE[spec.layout.kind], switches, links, start: [] };
  const best = par(circuit);
  if (best === null) throw new Error(`campaign board ${spec.id} cannot be solved`);
  return { ...circuit, spec, chapter, par: best };
}

let built: CampaignBoard[] | null = null;

/** Every campaign board in play order, with its par. */
export function campaignBoards(): CampaignBoard[] {
  built ??= CHAPTERS.flatMap((chapter) => chapter.boards.map((spec) => buildCampaignBoard(spec, chapter.id)));
  return built;
}

export const campaignBoardById = (id: string) => campaignBoards().find((b) => b.id === id);

export const boardsOf = (chapter: ChapterId) => campaignBoards().filter((b) => b.chapter === chapter);

/** A wire's key in the save: "main:3>7", by switch index. */
export const wireKey = (l: Pick<Link, "layer" | "from" | "to">) => `${l.layer}:${l.from}>${l.to}`;

/** The hidden wires a board has to offer: what "fully traced" means. */
export const hiddenWires = (c: Circuit) => c.links.filter((l) => !l.shown);
