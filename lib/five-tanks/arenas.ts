/*
 * The battlefields, drawn as text. Every arena is 32 cells across and 18
 * down, each cell 50 units square, so the field is 1600 by 900: the same
 * 16:9 the screen has. Only the top half is written out; the bottom half is
 * the top turned half a circle, so whatever cover one side has, the other
 * has too, and the right player starts in the bottom-right corner just as
 * the left starts in the top-left (where the 1982 tanks started).
 *
 *   .  open ground      B  brick wall (cracks, then breaks)
 *   W  water            g  bushes (hide a tank, stop nothing)
 *   1  where the left player's tanks roll in
 */

export const COLS = 32;
export const ROWS = 18;
export const CELL = 50;
export const FIELD_W = COLS * CELL;
export const FIELD_H = ROWS * CELL;

export type Tile = "open" | "brick" | "water" | "bush";

export type ArenaId =
  | "flats"
  | "training-ground"
  | "hedgerows"
  | "brickyard"
  | "millpond"
  | "crossroads"
  | "orchard"
  | "ruins"
  | "canal"
  | "maze-works"
  | "twin-lakes"
  | "fortress"
  | "last-stand";

export type ArenaSpec = {
  id: ArenaId;
  name: string;
  /** One line for the menus: what makes this field play differently. */
  note: string;
  half: string[];
};

export type Point = { x: number; y: number };

export type Arena = {
  id: ArenaId;
  name: string;
  note: string;
  tiles: Tile[];
  /** Where each side's tanks roll in, in cell centres. */
  spawns: [Point[], Point[]];
};

const SPECS: ArenaSpec[] = [
  {
    id: "flats",
    name: "The Flats",
    note: "Open ground and nothing else, as in 1982",
    half: [
      "................................",
      ".1..............................",
      "................................",
      "................................",
      ".1..............................",
      "................................",
      "................................",
      "................................",
      "................................",
    ],
  },
  {
    id: "training-ground",
    name: "Training Ground",
    note: "A few bushes to learn the bank shot around",
    half: [
      "................................",
      ".1..........gg..................",
      "............gg..........BBB.....",
      "........................B.......",
      ".1.....gg.......................",
      "......ggg............gg.........",
      "....................ggg.........",
      "..........BBB...................",
      "..........B.....................",
    ],
  },
  {
    id: "hedgerows",
    name: "The Hedgerows",
    note: "Long lines of hedge to creep along",
    half: [
      "................................",
      ".1..............................",
      "....gggggggg........gggggggg....",
      "................................",
      ".1..............................",
      ".........gggggggggggggg.........",
      "................................",
      "...BB......................BB...",
      "...BB..........gg..........BB...",
    ],
  },
  {
    id: "brickyard",
    name: "The Brickyard",
    note: "Brick walls everywhere, and every one returns a shell",
    half: [
      "................................",
      ".1.......B......................",
      ".........B.........BBBBB........",
      ".........B......................",
      ".1.......B..............gg......",
      ".........B......gg......gg......",
      ".....................BBBBBBB....",
      "...gg...........................",
      "...gg......BBBB.................",
    ],
  },
  {
    id: "millpond",
    name: "Millpond",
    note: "A pond in the middle that shells fly over",
    half: [
      "................................",
      ".1..............................",
      "................................",
      "..........WWWW........gg........",
      ".1.......WWWWWWW......gg........",
      "........WWWWWWWWW...............",
      "...BB...WWWWWWWWWW..............",
      "...BB....WWWWWWWWWW.............",
      ".........gg.WWWWWWW.............",
    ],
  },
  {
    id: "crossroads",
    name: "The Crossroads",
    note: "Four walled yards and a crossing in the middle",
    half: [
      "................................",
      ".1..............................",
      ".....BBBBBB..........BBBBBB.....",
      ".....B....................B.....",
      ".1...B....................B.....",
      ".....B.......gg...........B.....",
      "................................",
      "................................",
      "...............BB...............",
    ],
  },
  {
    id: "orchard",
    name: "Orchard",
    note: "Rows of trees: you can hide, and so can they",
    half: [
      "................................",
      ".1..gg....gg....gg....gg....gg..",
      "................................",
      "......gg....gg....gg....gg......",
      ".1..............................",
      "..gg....gg....gg....gg....gg....",
      "................................",
      "......gg....gg....gg....gg......",
      "................................",
    ],
  },
  {
    id: "ruins",
    name: "Ruins",
    note: "Broken walls of a village, good for corners",
    half: [
      "................................",
      ".1.....BB.......B...............",
      ".......B........B......BBB......",
      "...............BB........B......",
      ".1..BBB.....................gg..",
      "....B..........gg......B....gg..",
      "...............gg......BB.......",
      ".........BBB....................",
      "...........B.......B............",
    ],
  },
  {
    id: "canal",
    name: "The Canal",
    note: "A canal down the middle, crossed by three bridges",
    half: [
      "...............WW...............",
      ".1.............WW...............",
      "...............WW.......gg......",
      "................................",
      ".1.............WW.....BB........",
      "......BB.......WW.....B.........",
      "......B........WW...............",
      "...............WW.........gg....",
      ".........gg....................",
    ],
  },
  {
    id: "maze-works",
    name: "Maze Works",
    note: "Corridors of brick where shells come round corners",
    half: [
      "................................",
      ".1....B........B........B.......",
      "......B........B........B.......",
      "......B....BBBBB....BBBBB....B..",
      ".1....B......................B..",
      "......BBBBB........B.........B..",
      "...................B....BBBBBB..",
      "..BBBBBB...BBBBB...B............",
      "...........B....................",
    ],
  },
  {
    id: "twin-lakes",
    name: "Twin Lakes",
    note: "Two lakes and a narrow neck of land between",
    half: [
      "................................",
      ".1..............................",
      "........WWWWWW..................",
      ".......WWWWWWWW.........gg......",
      ".1....WWWWWWWWW.........gg......",
      "......WWWWWWWW..................",
      ".......WWWWWW.....BB............",
      "..................BB.....WWW....",
      "..........gg............WWWWW...",
    ],
  },
  {
    id: "fortress",
    name: "The Fortress",
    note: "A brick fort in the centre with two gates",
    half: [
      "................................",
      ".1..............................",
      "................................",
      "..........BBBBBBBBBBBB..........",
      ".1........B..........B..........",
      "..........B...gg.....B..........",
      "..........B..........B..........",
      "...gg.....B..........B.....gg...",
      "...gg.....B.........BB.....gg...",
    ],
  },
  {
    id: "last-stand",
    name: "Last Stand",
    note: "Water, brick and hedge, all of it at once",
    half: [
      "................................",
      ".1.....gg......B.........WWW....",
      ".......gg......B........WWWWW...",
      "...............B.........WWW....",
      ".1..BBBB........................",
      "..........WW.......gggg.....BB..",
      ".........WWWW..............BB...",
      "..gg......WW......BBBB..........",
      "..gg............................",
    ],
  },
];

const TILE_OF: Record<string, Tile> = { ".": "open", "1": "open", B: "brick", W: "water", g: "bush" };

const centreOf = (col: number, row: number): Point => ({ x: (col + 0.5) * CELL, y: (row + 0.5) * CELL });

/** Turns a half-written arena into the whole field, the bottom half the top turned round. */
export function buildArena(spec: ArenaSpec): Arena {
  if (spec.half.length !== ROWS / 2) throw new Error(`${spec.id}: needs ${ROWS / 2} rows`);
  const tiles: Tile[] = new Array(COLS * ROWS).fill("open");
  const spawns: [Point[], Point[]] = [[], []];
  spec.half.forEach((line, row) => {
    const padded = line.padEnd(COLS, ".");
    for (let col = 0; col < COLS; col++) {
      const mark = padded[col];
      const tile = TILE_OF[mark] ?? "open";
      const turnedRow = ROWS - 1 - row;
      const turnedCol = COLS - 1 - col;
      tiles[row * COLS + col] = tile;
      tiles[turnedRow * COLS + turnedCol] = tile;
      if (mark === "1") {
        spawns[0].push(centreOf(col, row));
        spawns[1].push(centreOf(turnedCol, turnedRow));
      }
    }
  });
  return { id: spec.id, name: spec.name, note: spec.note, tiles, spawns };
}

export const ARENA_SPECS: readonly ArenaSpec[] = SPECS;
export const ARENA_IDS = SPECS.map((spec) => spec.id);

const built = new Map<ArenaId, Arena>();

export function arenaById(id: ArenaId): Arena {
  let arena = built.get(id);
  if (!arena) {
    const spec = SPECS.find((s) => s.id === id);
    if (!spec) throw new Error(`No arena ${id}`);
    arena = buildArena(spec);
    built.set(id, arena);
  }
  return arena;
}

export const tileAt = (arena: Pick<Arena, "tiles">, col: number, row: number): Tile =>
  col < 0 || row < 0 || col >= COLS || row >= ROWS ? "brick" : arena.tiles[row * COLS + col];
