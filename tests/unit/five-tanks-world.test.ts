import { describe, expect, it } from "vitest";
import { ARENA_IDS, arenaById, CELL, COLS, ROWS, tileAt } from "@/lib/five-tanks/arenas";
import { roadDistances } from "@/lib/five-tanks/sight";
import { BRICK_HP, IDLE, RULES_ARENA, RULES_CLASSIC, startWorld, stepWorld, TANKS_PER_SIDE, type Controls, type World } from "@/lib/five-tanks/world";

const hold = (world: World, left: Controls, right: Controls, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 120) stepWorld(world, [left, right]);
};

const fire: Controls = { dx: 0, dy: 0, fire: true };

/** Puts the two tanks where a test wants them, shields down. */
function place(world: World, left: { x: number; y: number; heading: number }, right: { x: number; y: number; heading: number }) {
  Object.assign(world.tanks[0]!, left, { wantHeading: left.heading, shield: 0, reload: 0 });
  Object.assign(world.tanks[1]!, right, { wantHeading: right.heading, shield: 0, reload: 0 });
}

describe("the arenas", () => {
  it("are all 32 by 18 and turned half a circle, so both sides get the same field", () => {
    for (const id of ARENA_IDS) {
      const arena = arenaById(id);
      expect(arena.tiles).toHaveLength(COLS * ROWS);
      for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) expect(tileAt(arena, col, row)).toBe(tileAt(arena, COLS - 1 - col, ROWS - 1 - row));
      expect(arena.spawns[0].length).toBeGreaterThan(0);
      expect(arena.spawns[0].length).toBe(arena.spawns[1].length);
    }
  });

  it("let a tank drive from its corner to the other side's", () => {
    for (const id of ARENA_IDS) {
      const world = startWorld(arenaById(id), RULES_ARENA);
      const roads = roadDistances(world, world.arena.spawns[0][0]);
      for (const spawn of world.arena.spawns[1]) expect(roads[Math.floor(spawn.y / CELL) * COLS + Math.floor(spawn.x / CELL)], id).toBeGreaterThan(0);
    }
  });
});

describe("driving", () => {
  it("turns to face the held direction before it drives, then goes that way", () => {
    const world = startWorld(arenaById("flats"), RULES_CLASSIC);
    const start = { ...world.tanks[0]! };
    hold(world, { dx: 0, dy: 1, fire: false }, IDLE, 0.05);
    expect(world.tanks[0]!.y).toBeCloseTo(start.y, 0);
    hold(world, { dx: 0, dy: 1, fire: false }, IDLE, 1);
    expect(world.tanks[0]!.heading).toBeCloseTo(Math.PI / 2, 3);
    expect(world.tanks[0]!.y).toBeGreaterThan(start.y + 120);
  });

  it("drives on the diagonal when two directions are held", () => {
    const world = startWorld(arenaById("flats"), RULES_CLASSIC);
    hold(world, { dx: 1, dy: 1, fire: false }, IDLE, 1);
    expect(world.tanks[0]!.heading).toBeCloseTo(Math.PI / 4, 3);
  });

  it("cannot drive into water or brick", () => {
    const world = startWorld(arenaById("millpond"), RULES_ARENA);
    place(world, { x: 7.5 * CELL, y: 5.5 * CELL, heading: 0 }, { x: 30 * CELL, y: 16 * CELL, heading: Math.PI });
    hold(world, { dx: 1, dy: 0, fire: false }, IDLE, 3);
    const tank = world.tanks[0]!;
    expect(tileAt(world.arena, Math.floor(tank.x / CELL), Math.floor(tank.y / CELL))).not.toBe("water");
  });
});

describe("shells", () => {
  it("destroy the tank they reach, and the next one rolls in a moment later", () => {
    const world = startWorld(arenaById("flats"), RULES_CLASSIC);
    place(world, { x: 300, y: 450, heading: 0 }, { x: 900, y: 450, heading: Math.PI });
    hold(world, fire, IDLE, 1);
    expect(world.left[1]).toBe(TANKS_PER_SIDE - 1);
    expect(world.stats[0].hits).toBe(1);
    expect(world.wrecks).toHaveLength(1);
    hold(world, IDLE, IDLE, 2);
    expect(world.tanks[1]).not.toBeNull();
    expect(world.tanks[1]!.shield).toBeGreaterThan(0);
  });

  it("leave only along one of the eight headings", () => {
    const world = startWorld(arenaById("flats"), RULES_CLASSIC);
    world.tanks[0]!.heading = 0.6;
    world.tanks[0]!.shield = 0;
    world.tanks[0]!.reload = 0;
    stepWorld(world, [fire, IDLE]);
    const shell = world.shells[0];
    expect(Math.atan2(shell.vy, shell.vx)).toBeCloseTo(Math.PI / 4, 5);
  });

  it("are one at a time per tank", () => {
    const world = startWorld(arenaById("flats"), RULES_CLASSIC);
    world.tanks[0]!.reload = 0;
    hold(world, fire, IDLE, 0.6);
    expect(world.shells.filter((s) => s.side === 0)).toHaveLength(1);
  });

  it("stop at the field's edge on the open field, and come back off it in the arenas", () => {
    const open = startWorld(arenaById("flats"), RULES_CLASSIC);
    place(open, { x: 300, y: 100, heading: 0 }, { x: 1500, y: 800, heading: Math.PI });
    open.tanks[0]!.heading = -Math.PI / 2;
    hold(open, fire, IDLE, 0.4);
    expect(open.shells).toHaveLength(0);

    const arena = startWorld(arenaById("training-ground"), RULES_ARENA);
    place(arena, { x: 300, y: 100, heading: -Math.PI / 4 }, { x: 1500, y: 800, heading: Math.PI });
    stepWorld(arena, [fire, IDLE]);
    hold(arena, IDLE, IDLE, 0.25);
    expect(arena.shells).toHaveLength(1);
    expect(arena.shells[0].vy).toBeGreaterThan(0);
  });

  it("count a kill off a wall as a bank shot", () => {
    // Up and to the right off the top edge: the shell comes down to the right onto a tank level with the gun.
    const world = startWorld(arenaById("flats"), RULES_ARENA);
    place(world, { x: 300, y: 450, heading: -Math.PI / 4 }, { x: 1200, y: 450, heading: Math.PI });
    hold(world, fire, IDLE, 2);
    expect(world.stats[0].bankHits).toBe(1);
    expect(world.left[1]).toBe(TANKS_PER_SIDE - 1);
  });

  it("can come back off a wall and take their own tank", () => {
    const world = startWorld(arenaById("flats"), RULES_ARENA);
    place(world, { x: 800, y: 80, heading: -Math.PI / 2 }, { x: 1500, y: 800, heading: Math.PI });
    hold(world, fire, IDLE, 0.6);
    expect(world.left[0]).toBe(TANKS_PER_SIDE - 1);
    expect(world.stats[0].ownHits).toBe(1);
    expect(world.stats[1].hits).toBe(0);
  });

  it("crack brick, and break it on the third hit", () => {
    const world = startWorld(arenaById("brickyard"), RULES_CLASSIC);
    // A brick wall stands in column 9 from row 1 to row 8; fire at it from the left along row 3.
    place(world, { x: 6.5 * CELL, y: 3.5 * CELL, heading: 0 }, { x: 30 * CELL, y: 16 * CELL, heading: Math.PI });
    const index = 3 * COLS + 9;
    expect(world.bricks[index]).toBe(BRICK_HP);
    for (let shot = 1; shot <= BRICK_HP; shot++) hold(world, fire, IDLE, 0.7);
    expect(world.bricks[index]).toBe(0);
    expect(world.stats[0].bricks).toBe(1);
  });

  it("stop each other when they meet", () => {
    const world = startWorld(arenaById("flats"), RULES_CLASSIC);
    place(world, { x: 300, y: 450, heading: 0 }, { x: 1300, y: 450, heading: Math.PI });
    hold(world, fire, fire, 1.2);
    expect(world.shellsMet).toBe(1);
    expect(world.left).toEqual([TANKS_PER_SIDE, TANKS_PER_SIDE]);
  });
});

describe("a battle", () => {
  it("is over when one side has lost all five", () => {
    const world = startWorld(arenaById("flats"), RULES_CLASSIC);
    for (let kill = 0; kill < TANKS_PER_SIDE; kill++) {
      hold(world, IDLE, IDLE, 2);
      place(world, { x: 300, y: 450, heading: 0 }, { x: 900, y: 450, heading: Math.PI });
      hold(world, fire, IDLE, 1);
    }
    expect(world.winner).toBe(0);
    expect(world.left).toEqual([TANKS_PER_SIDE, 0]);
  });
});
