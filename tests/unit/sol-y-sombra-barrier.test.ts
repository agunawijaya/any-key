import { describe, expect, it } from "vitest";
import { around, BURLADEROS, inGate, inToril, PLAZA } from "@/lib/sol-y-sombra/plaza";
import { barrierAt, clearance } from "@/lib/sol-y-sombra/rig/barrier";
import { Bull, type BullPose } from "@/lib/sol-y-sombra/rig/bull";
import { BullRun } from "@/lib/sol-y-sombra/rig/bullActs";
import { TICK } from "@/lib/sol-y-sombra/rig/choreography";
import type { Ring } from "@/lib/sol-y-sombra/rig/ring";
import { headingOf, type Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import { playAfternoon, type PlayStyle } from "./sol-y-sombra-afternoons";

/*
 * The barrier holds. The bull is judged by its real pose, every part with
 * its thickness (the barrel, the neck, the head, the horns, the legs, the
 * tail), not by the box the planner steers with.
 */

/** Every part of the bull's pose with how thick it is there. */
function bullParts(b: BullPose): [Vec3, number][] {
  const parts: [Vec3, number][] = [];
  for (const p of b.spine) parts.push([p, 0.36]);
  parts.push([b.withers, 0.36], [b.belly, 0.36], [b.brisket, 0.3], [b.neckBase, 0.28], [b.crest, 0.24], [b.poll, 0.16], [b.muzzle, 0.12], [b.jaw, 0.12]);
  for (const e of b.ears) parts.push([e, 0.05]);
  for (const horn of b.horns) for (const p of horn) parts.push([p, 0.04]);
  for (const leg of Object.values(b.legs)) for (const p of [leg.root, leg.mid, leg.knee, leg.fetlock, leg.hoof]) parts.push([p, 0.08]);
  for (const p of b.tail) parts.push([p, 0.04]);
  for (const p of b.dewlap) parts.push([p, 0.08]);
  return parts;
}

/** How far the nearest part of the bull is from the boards (negative: through them). */
const bullGap = (b: BullPose, torilOpen: boolean) => Math.min(...bullParts(b).map(([p, r]) => clearance(p, torilOpen) - r));

/** A bull standing 8 m out from the middle at an azimuth, run straight out at the boards along it. */
function runAtTheBoards(azimuth: number, topSpeed: number, torilOpen = false, to = 27) {
  const start = around(azimuth, 8);
  const bull = new Bull(start, headingOf(start));
  const run = new BullRun(bull, [around(azimuth, 14), around(azimuth, to)], 0, { topSpeed, torilOpen });
  let least = Infinity;
  // The most of its going that was along the boards rather than into them, while it was by them and moving.
  let along = 0;
  for (let t = 0; t <= run.until; t += TICK) {
    const before = bull.front;
    bull.step(TICK, run.cue(t), torilOpen ? "toril" : "boards");
    const gap = bullGap(bull.current, torilOpen);
    least = Math.min(least, gap);
    const moved = { x: bull.front.x - before.x, z: bull.front.z - before.z };
    const speed = Math.hypot(moved.x, moved.z) / TICK;
    if (gap < 0.8 && speed > 0.8) {
      const r = Math.hypot(bull.front.x, bull.front.z);
      const outward = (moved.x * bull.front.x + moved.z * bull.front.z) / r / (speed * TICK);
      along = Math.max(along, 1 - Math.abs(outward));
    }
  }
  return { bull, run, least, along };
}

describe("Sol y Sombra barrier: a bull run at the boards", () => {
  for (const [pace, speed] of [
    ["walk", 1.2],
    ["trot", 2.6],
    ["gallop", 6.4],
  ] as const) {
    it(`at a ${pace}, never crosses them, and is turned to run along them`, () => {
      const { bull, run, least, along } = runAtTheBoards(0.9, speed);
      expect(run.track.boards).not.toBeNull();
      expect(least).toBeGreaterThanOrEqual(0);
      expect(along).toBeGreaterThan(0.9);
      // It needed no last resort: the run itself was planned clear of the boards.
      expect(bull.slid).toBe(0);
      expect(Math.hypot(bull.front.x, bull.front.z)).toBeLessThan(PLAZA.ring);
    });
  }

  it("meets a burladero's face before the boards behind it", () => {
    const at = BURLADEROS.azimuths[1];
    const { least, run } = runAtTheBoards(at, 6.4);
    expect(barrierAt(at)).toBeLessThan(PLAZA.ring - 0.7);
    expect(least).toBeGreaterThanOrEqual(0);
    expect(run.track.boards).not.toBeNull();
  });

  it("goes through the bulls' door while it stands open, and is turned along the boards while it is shut", () => {
    const open = runAtTheBoards(PLAZA.torilAzimuth, 4, true, PLAZA.ring + 3.6);
    expect(Math.hypot(open.bull.front.x, open.bull.front.z)).toBeGreaterThan(PLAZA.ring + 2);
    expect(open.least).toBeGreaterThanOrEqual(0);
    const shut = runAtTheBoards(PLAZA.torilAzimuth, 4, false, PLAZA.ring + 3.6);
    expect(Math.hypot(shut.bull.front.x, shut.bull.front.z)).toBeLessThan(PLAZA.ring);
    expect(shut.least).toBeGreaterThanOrEqual(0);
  });
});

describe("Sol y Sombra barrier: whole afternoons", () => {
  /**
   * Afternoons played on the rig as the game plays them, without the cloth
   * (it only follows the bodies). The bull's whole body stays on the sand
   * except through the bulls' door while it stands open; nobody stands in
   * the boards.
   */
  function afternoons(style: PlayStyle, seeds: string[]) {
    const seen = { bull: Infinity, people: Infinity, slid: 0, doorShutOnBull: 0, boards: 0 };
    for (const seed of seeds) {
      let lastHit = -1;
      const { ring } = playAfternoon(
        seed,
        style,
        (r: Ring) => {
          if (r.boardsHit && r.boardsHit.ringTick !== lastHit) {
            lastHit = r.boardsHit.ringTick;
            seen.boards++;
          }
          for (const person of r.people) {
            const s = person.skeleton;
            for (const p of [s.head, s.pelvis, s.handTipL, s.handTipR, s.elbowL, s.elbowR, s.footL.toe, s.footR.toe, s.footL.heel, s.footR.heel]) {
              const az = Math.atan2(p.z, p.x);
              // The paseo comes in through the open great gate.
              if (!inGate(az, PLAZA.ring)) seen.people = Math.min(seen.people, barrierAt(az) - Math.hypot(p.x, p.z));
            }
          }
          if (!r.bullPresent) return;
          const doorWay = r.beatKind === "bull-enters" || r.beatKind === "bull-leaves";
          const pose = r.bullPose;
          seen.bull = Math.min(seen.bull, bullGap(pose, doorWay));
          // Any part of it in the door's gap, in the line of the boards: the door must stand open.
          const inTheGap = bullParts(pose).some(([p, radius]) => {
            const d = Math.hypot(p.x, p.z);
            return inToril(Math.atan2(p.z, p.x)) && d + radius > PLAZA.ring && d - radius < PLAZA.ring + 0.1;
          });
          if (inTheGap && r.toril < 0.98) seen.doorShutOnBull++;
        },
        false,
      );
      seen.slid += ring.slidTicks;
    }
    return seen;
  }

  for (const style of ["classic", "arena"] as const) {
    it(
      `${style}: the bull never leaves the sand but through the open door, and nobody stands in the boards`,
      () => {
        const seen = afternoons(style, [`barrier/${style}/1`, `barrier/${style}/2`]);
        console.log(
          `${style}: the bull's body came within ${(seen.bull * 100).toFixed(1)} cm of the boards, people within ${(seen.people * 100).toFixed(0)} cm; the bull met the boards ${seen.boards} times`,
        );
        expect(seen.bull).toBeGreaterThanOrEqual(0);
        expect(seen.people).toBeGreaterThan(0.2);
        expect(seen.slid).toBe(0);
        expect(seen.doorShutOnBull).toBe(0);
      },
      300_000,
    );
  }
});
