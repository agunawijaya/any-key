import { describe, expect, it } from "vitest";
import { DIORAMAS } from "@/components/hall/keyboard/dioramas";
import { GAME_KEYS, inKeyOrder, ROWS, WIDTH } from "@/components/hall/keyboard/layout";
import { games } from "@/lib/catalog";
import { isPlayable } from "@/lib/kit/manifest";

const playable = games.filter(isPlayable);
const labels = ROWS.flat().map((key) => key.label);

describe("the Hall's keyboard", () => {
  it("gives every playable game a key of its own", () => {
    const keys = playable.map((game) => GAME_KEYS[game.id]);
    expect(keys).not.toContain(undefined);
    expect(new Set(keys).size).toBe(playable.length);
    for (const key of keys) expect(labels).toContain(key);
  });

  it("has a diorama for every key it gives out", () => {
    expect(Object.keys(DIORAMAS).sort()).toEqual(Object.keys(GAME_KEYS).sort());
  });

  it("lists the games row by row", () => {
    const order = inKeyOrder(playable).map((entry) => labels.indexOf(entry.label));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("fills every row from edge to edge", () => {
    for (const row of ROWS) expect(row.reduce((sum, key) => sum + key.units, 0)).toBe(WIDTH);
  });
});
