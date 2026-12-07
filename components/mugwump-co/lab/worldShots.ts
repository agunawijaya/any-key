import type { Probe, ToolId } from "@/lib/mugwump-co/creature";
import { creatureById } from "@/lib/mugwump-co/creatures";
import type { Cell } from "@/lib/mugwump-co/grid";
import { applyTool, createHunt, type Hunt } from "@/lib/mugwump-co/hunt";
import { applyAction, bestAction, createSafari, type Safari } from "@/lib/mugwump-co/safari";
import { huntFacts, safariFacts, sceneOf } from "../scene";
import type { Scene, WorldId } from "../worlds/world";

/*
 * Frames for the newer worlds, played by the real engine and painted by the
 * real world view: hunts with their hiding places set by hand and a few uses
 * of the tool at chosen moments, a find being admired, a lantern being set
 * down, a safari played by the careful bot. `still` is the moment a frame is
 * judged at; the live version loops.
 */

export type WorldShot = { world: WorldId; still: number; loop: number; scene(t: number): Scene };

type Use = { probe: Probe; at: number };
type Extras = { sketch?: Scene["sketch"]; plan?: Scene["plan"]; size?: number };

const PLACES: Record<string, string> = { "dusk-pond": "pond", "glow-forest": "forest" };

/** A hunt with its creatures placed by hand, then the given uses of its tool. */
function stagedHunt(creature: string, hidden: Cell[], uses: Probe[], size: number): Hunt {
  let hunt: Hunt = { ...createHunt({ creature, size, shy: false, seed: "lab" }), hidden, foundBy: hidden.map(() => null) };
  uses.forEach((probe) => (hunt = applyTool(hunt, probe)));
  return hunt;
}

/** The scene at `t`: every use made by then has happened, at its own time. */
function huntAt(world: WorldId, creature: string, hidden: Cell[], uses: Use[], t: number, extras: Extras = {}): Scene {
  const made = uses.filter((u) => u.at <= t);
  const hunt = stagedHunt(
    creature,
    hidden,
    made.map((u) => u.probe),
    extras.size ?? 10,
  );
  const facts = huntFacts(
    hunt,
    made.map((u) => u.at),
    PLACES[world],
  );
  const sketch = extras.sketch && t >= extras.sketch.time ? extras.sketch : null;
  return sceneOf(facts, { now: t, reduced: false, coordinates: true, assist: true, cursor: null, hover: null, typed: "", sketch, dimmed: false, reveal: false, plan: extras.plan ?? null });
}

/** A Wetlands safari played by the careful bot, one action every `gap` seconds, the last at 0. */
function safariAt(world: WorldId, actions: number, gap: number, t: number): Scene {
  let safari: Safari = createSafari("wetlands", "lab/safari");
  const times: number[] = [];
  for (let k = 0; k < actions; k++) {
    const at = (k - actions + 1) * gap;
    if (at > t) break;
    safari = applyAction(safari, bestAction(safari));
    times.push(at);
  }
  const last = safari.readings[safari.readings.length - 1];
  const tool: ToolId = last?.action.tool ?? creatureById(safari.config.members[0]).tool;
  return sceneOf(safariFacts(safari, times, tool, "Mixed Safari  ·  Wetlands", PLACES[world]), { now: t, reduced: false, coordinates: true, assist: true, cursor: null, hover: null, typed: "", sketch: null, dimmed: false, reveal: false });
}

/** The same staged moments, for a world. */
function shotsFor(world: WorldId): Record<string, WorldShot> {
  const shot = (still: number, loop: number, scene: (t: number) => Scene): WorldShot => ({ world, still, loop, scene });
  const mugwumps: Cell[] = [
    { x: 3, y: 8 },
    { x: 0, y: 2 },
    { x: 9, y: 7 },
    { x: 6, y: 3 },
  ];
  const foundMugwumps: Cell[] = [
    { x: 4, y: 3 },
    { x: 8, y: 7 },
    { x: 1, y: 8 },
    { x: 7, y: 0 },
  ];
  const snark: Cell[] = [{ x: 7, y: 2 }];
  const lanterns: Use[] = [
    { probe: { at: { x: 2, y: 6 }, reach: 4 }, at: -30 },
    { probe: { at: { x: 6, y: 4 }, reach: 3 }, at: 0 },
  ];
  return {
    pebble: shot(0.75 + 0.6, 8, (t) =>
      huntAt(world, "mugwump", mugwumps, [
        { probe: { at: { x: 2, y: 5 } }, at: -30 },
        { probe: { at: { x: 5, y: 4 } }, at: 0 },
      ], t),
    ),
    find:
      world === "dusk-pond"
        ? shot(2.35, 8, (t) =>
            huntAt(
              world,
              "mugwump",
              foundMugwumps,
              [
                { probe: { at: { x: 1, y: 6 } }, at: -60 },
                { probe: { at: { x: 7, y: 3 } }, at: -30 },
                { probe: { at: { x: 4, y: 3 } }, at: 0 },
              ],
              t,
              { sketch: { individual: 0, creature: "mugwump", at: { x: 4, y: 3 }, time: 1.7, caption: "No. 1, as first seen at square (4, 3).", note: "Found with pebble 3." } },
            ),
          )
        : shot(2.2, 8, (t) =>
            huntAt(world, "snark", snark, [...lanterns.map((l) => ({ ...l, at: l.at - 30 })), { probe: { at: { x: 7, y: 2 }, reach: 0 }, at: 0 }], t, {
              sketch: { individual: 0, creature: "snark", at: { x: 7, y: 2 }, time: 1.7, caption: "As first seen, at square (7, 2), with try 3.", note: "Found with try 3." },
            }),
          ),
    lantern: shot(1.25, 7, (t) => huntAt(world, "snark", snark, lanterns, t)),
    plan: shot(0.6, 4, (t) => huntAt(world, "snark", snark, lanterns.slice(0, 1), t, { plan: { at: { x: 6, y: 4 }, reach: 3 } })),
    vane: shot(2.4, 7, (t) =>
      huntAt(world, "hurkle", [{ x: 8, y: 1 }], [
        { probe: { at: { x: 4, y: 5 } }, at: -30 },
        { probe: { at: { x: 7, y: 3 } }, at: 0 },
      ], t),
    ),
    thermometer: shot(2.3, 7, (t) =>
      huntAt(world, "muffle", [{ x: 7, y: 7 }], [
        { probe: { at: { x: 3, y: 2 } }, at: -60 },
        { probe: { at: { x: 2, y: 6 } }, at: -30 },
        { probe: { at: { x: 6, y: 5 } }, at: 0 },
      ], t),
    ),
    steps: shot(1.7, 6, (t) =>
      huntAt(world, "rootle", [{ x: 6, y: 7 }], [
        { probe: { at: { x: 2, y: 2 } }, at: -30 },
        { probe: { at: { x: 5, y: 5 } }, at: 0 },
      ], t),
    ),
    safari: shot(1.6, 6, (t) => safariAt(world, 5, 30, t)),
    big: shot(1.6, 7, (t) =>
      huntAt(world, "mugwump", [
        { x: 4, y: 15 },
        { x: 17, y: 3 },
        { x: 9, y: 9 },
        { x: 1, y: 1 },
        { x: 14, y: 12 },
        { x: 6, y: 18 },
      ], [
        { probe: { at: { x: 5, y: 6 } }, at: -30 },
        { probe: { at: { x: 12, y: 8 } }, at: 0 },
      ], t, { size: 20 }),
    ),
  };
}

export const WORLD_SHOTS: Record<string, WorldShot> = Object.fromEntries(
  (["dusk-pond", "glow-forest"] as WorldId[]).flatMap((world) => Object.entries(shotsFor(world)).map(([name, shot]) => [`${world}/${name}`, shot])),
);
