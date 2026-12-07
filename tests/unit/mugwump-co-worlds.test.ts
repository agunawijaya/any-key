import { describe, expect, it } from "vitest";
import { carefulPolicy } from "@/lib/mugwump-co/bots";
import { applyTool, createHunt, creatureOf } from "@/lib/mugwump-co/hunt";
import { applyAction, bestAction, createSafari, medalFor } from "@/lib/mugwump-co/safari";
import { huntFacts, safariFacts } from "@/components/mugwump-co/scene";
import { cellQuad, cellUnder, pondCamera, project, toUnits } from "@/components/mugwump-co/worlds/duskPond/camera";
import { layoutPage } from "@/components/mugwump-co/worlds/fieldGuide/layout";
import { cellCentre, cellUnderFloor } from "@/components/mugwump-co/worlds/glowForest/swarm";

/*
 * The newer worlds: on the Dusk Pond's tilted water every square stays big
 * enough to point at and a click always lands on the square under the
 * pointer; the Glow Forest's floor maps points to squares the same way; and
 * whichever world is chosen, a seeded hunt or safari says exactly the same
 * things and ends the same way (only the title names a different place).
 */

const SIZES = [10, 15, 20];
const SMALL = { width: 1280, height: 720 };

const span = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(b.x - a.x, b.y - a.y);

/** A square's width at its narrower (far) edge and its height on the screen. */
function measure(size: number, x: number, y: number) {
  const cam = pondCamera(layoutPage(SMALL.width, SMALL.height, size), size, false);
  const [nearLeft, farLeft, farRight, nearRight] = cellQuad(cam, { x, y });
  return { width: Math.min(span(farLeft, farRight), span(nearLeft, nearRight)), height: nearLeft.y - farLeft.y };
}

describe("Dusk Pond squares at 1280 by 720", () => {
  it.each(SIZES)("every square of %i is at least 28 px across", (size) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) expect(measure(size, x, y).width).toBeGreaterThanOrEqual(28);
  });

  it.each([15, 20])("the far squares of %i are tall enough and at least 70%% of the near ones", (size) => {
    const near = measure(size, 0, 0);
    const far = measure(size, 0, size - 1);
    expect(far.height).toBeGreaterThanOrEqual(28);
    expect(far.width / near.width).toBeGreaterThanOrEqual(0.7);
    expect(far.height / near.height).toBeGreaterThanOrEqual(0.7);
  });

  it("the classic grid keeps its slant", () => {
    const near = measure(10, 0, 0);
    const far = measure(10, 0, 9);
    expect(far.height / near.height).toBeLessThan(0.6);
  });
});

describe("a click lands on the square under the pointer", () => {
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [390, 844],
  ]) {
    it.each(SIZES)(`on the pond, ${width} by ${height}, grid %i`, (size) => {
      const cam = pondCamera(layoutPage(width, height, size), size, false);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          // The centre and four points just inside the corners.
          const inside = [
            [0.5, 0.5],
            [0.08, 0.08],
            [0.92, 0.08],
            [0.08, 0.92],
            [0.92, 0.92],
          ].map(([fx, fy]) => project(cam, toUnits(cam, x + fx), toUnits(cam, y + fy)));
          inside.forEach((p) => expect(cellUnder(cam, p.x, p.y)).toEqual({ x, y }));
        }
      }
      const corner = project(cam, -0.2, -0.2);
      expect(cellUnder(cam, corner.x, corner.y)).toBeNull();
    });

    it.each(SIZES)(`on the forest floor, ${width} by ${height}, grid %i`, (size) => {
      const layout = layoutPage(width, height, size);
      const c = layout.mapSide / size;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const centre = cellCentre(layout, { x, y });
          expect(cellUnderFloor(layout, centre.x, centre.y)).toEqual({ x, y });
          expect(cellUnderFloor(layout, centre.x - c * 0.42, centre.y + c * 0.42)).toEqual({ x, y });
        }
      }
      expect(cellUnderFloor(layout, layout.mapX - 2, layout.mapY + 2)).toBeNull();
    });
  }
});

describe("the worlds only change the look", () => {
  const PLACES = ["marsh", "pond", "forest"];

  /** Everything a world is handed, minus the title that names its place. */
  const strip = (facts: ReturnType<typeof huntFacts>) => ({ ...facts, margin: { ...facts.margin, title: "" } });

  it("a seeded hunt hands every world the same clues, candidates and finds", () => {
    let hunt = createHunt({ creature: "mugwump", size: 10, shy: false, seed: "worlds/hunt" });
    const times: number[] = [];
    for (let k = 0; k < 6 && hunt.status === "on"; k++) {
      hunt = applyTool(hunt, carefulPolicy(hunt, creatureOf(hunt)));
      times.push(k * 3);
      const seen = PLACES.map((place) => huntFacts(hunt, times, place));
      seen.forEach((facts) => expect(strip(facts)).toEqual(strip(seen[0])));
      expect(seen.map((f) => f.margin.title)).toEqual(["Four in the marsh", "Four in the pond", "Four in the forest"]);
    }
  });

  it("the same seeded Mixed Safari plays out the same in every world", () => {
    const outcomes = PLACES.map((place) => {
      let safari = createSafari("wetlands", "worlds/safari");
      const times: number[] = [];
      const said: unknown[] = [];
      while (safari.status === "on") {
        safari = applyAction(safari, bestAction(safari));
        times.push(times.length * 3);
        const facts = safariFacts(safari, times, safari.readings[safari.readings.length - 1].action.tool, "Mixed Safari", place);
        said.push(facts.probes[facts.probes.length - 1].marks, facts.candidates, facts.margin.safari);
      }
      return { said, status: safari.status, used: safari.readings.length, medal: medalFor(safari.status === "won", safari.readings.length, safari.config.par) };
    });
    outcomes.forEach((o) => expect(o).toEqual(outcomes[0]));
    expect(outcomes[0].status).toBe("won");
  });
});
