import { beforeAll, describe, expect, it } from "vitest";
import { createRng } from "@/lib/kit/rng";
import { arenaPlan, LAYOUTS, startArena, stepArena } from "@/lib/ten-turns/arena";
import { createArenaBot, HUMAN } from "@/lib/ten-turns/arenaBot";
import { createDemo } from "@/components/ten-turns/play/demo";
import { ArenaPresenter } from "@/components/ten-turns/play/arenaScene";
import type { SceneFrame } from "@/components/ten-turns/scene/view";
import { STYLES } from "@/components/ten-turns/styles";
import type { PitStyle } from "@/components/ten-turns/styles/style";

/*
 * The styles are looks and nothing else. A canvas that draws nothing stands
 * in for the browser's; every style draws the same seeded games frame by
 * frame, and the games come out identical whichever style drew them, while
 * every style gets through every kind of moment without falling over.
 */

/** A 2D context that accepts every call and draws nothing. */
function fakeContext(canvas: object): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => {} };
  const target: Record<string | symbol, unknown> = {};
  return new Proxy(target, {
    get(t, key) {
      if (key === "canvas") return canvas;
      if (key === "measureText") return () => ({ width: 10 });
      if (key === "createLinearGradient" || key === "createRadialGradient" || key === "createConicGradient" || key === "createPattern") return () => gradient;
      if (key === "getTransform") return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (key === "createImageData" || key === "getImageData") return (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) });
      if (key in t) return t[key];
      return () => {};
    },
    set(t, key, value) {
      t[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

function fakeCanvas() {
  const canvas: { width: number; height: number; getContext: () => CanvasRenderingContext2D } = { width: 300, height: 150, getContext: () => context };
  const context = fakeContext(canvas);
  return canvas;
}

beforeAll(() => {
  (globalThis as { document?: unknown }).document = { createElement: () => fakeCanvas() };
});

function styleFor(id: (typeof STYLES)[number]["id"]): PitStyle {
  const entry = STYLES.find((s) => s.id === id)!;
  const style = entry.create!(fakeCanvas().getContext(), { shout: "serif", book: "serif" });
  style.resize(1280, 720, 1);
  return style;
}

const ready = STYLES.filter((s) => s.create);

/** The attract loop's frames, which play Tactics' engine through the choreography. */
function demoFrames(seed: string, count: number): SceneFrame[] {
  const demo = createDemo(seed, false);
  return Array.from({ length: count }, (_, i) => demo(i / 30, 1 / 30));
}

describe("Ten Turns styles", () => {
  it("offers all four looks", () => {
    expect(ready.map((s) => s.id)).toEqual(["storybook", "arena", "graph-paper", "lab"]);
  });

  it("plays the same seeded pit to the same states in every style", () => {
    const runs = ready.map((entry) => {
      const style = styleFor(entry.id);
      const demo = createDemo("same-pit", false);
      const seen: string[] = [];
      for (let i = 0; i < 360; i++) {
        const frame = demo(i / 30, 1 / 30);
        if (i === 0) style.setBoard(frame.board);
        style.setNight(i > 180);
        style.render(frame);
        seen.push(JSON.stringify({ kid: frame.kid?.at, rabbits: frame.rabbits.map((r) => r.at), board: frame.board.carrots }));
      }
      return seen;
    });
    for (const run of runs.slice(1)) expect(run).toEqual(runs[0]);
  }, 60_000);

  it("plays the same Arena game in every style, and draws every Arena frame by day and by night", () => {
    const runs = ready.map((entry) => {
      const style = styleFor(entry.id);
      const rng = createRng("arena-same");
      const state = startArena(arenaPlan("survival", "fierce", LAYOUTS[3]), rng.float);
      const bot = createArenaBot(HUMAN, createRng("arena-same/bot").float);
      const presenter = new ArenaPresenter(false);
      let boardSet = false;
      for (let tick = 0; tick < 120 * 30 && !state.outcome; tick++) {
        presenter.hear(stepArena(state, bot(state), rng.float), state);
        if (tick % 8) continue;
        presenter.advance(1 / 15, state);
        const frame = presenter.frame(state, tick / 120);
        if (!boardSet) {
          style.setBoard(frame.board);
          boardSet = true;
        }
        style.setNight(tick > 120 * 15);
        style.render(frame);
      }
      return JSON.stringify({ at: state.player.at, round: state.round, outcome: state.outcome, stats: state.stats });
    });
    for (const run of runs.slice(1)) expect(run).toBe(runs[0]);
  }, 60_000);

  it("draws the release, the drop, a squish and a page turn in every style", () => {
    for (const entry of ready) {
      const style = styleFor(entry.id);
      for (const night of [false, true]) {
        style.setNight(night);
        for (let k = 0; k <= 10; k++) style.renderRelease({ time: k, ladder: k / 10, climb: k / 10, cheer: Math.max(0, k / 10 - 0.5), rise: k / 10, hat: k % 2 === 0 });
        const [frame] = demoFrames("moments", 1);
        style.setBoard(frame.board);
        style.render({ ...frame, effects: { ...frame.effects, pageTurn: { amount: 0.5, title: "Squish!", line: "The pit is yours.", picture: "squish" }, blackout: 0.5, burp: { at: { x: 0, y: 0 }, age: 0.5 } } });
      }
    }
  }, 60_000);
});
