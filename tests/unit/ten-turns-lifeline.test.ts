import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/kit/rng";
import { type Cell, kingDistance, same } from "@/lib/ten-turns/geometry";
import {
  dangerTiles,
  footprints,
  isDanger,
  type LifelineEvent,
  lifelineMedals,
  type LifelinePit,
  type LifelineRabbitPlan,
  type LifelineState,
  movesOf,
  playLifelineTurn,
  reachOf,
  rimOf,
  ropeCell,
  safeMoves,
  startLifeline,
  YANK_BACKOFF,
} from "@/lib/ten-turns/lifeline";
import { LIFELINE_PITS } from "@/lib/ten-turns/lifelinePits";
import { carelessPlayer, riskTaker, sensiblePlayer } from "@/lib/ten-turns/lifelinePolicy";

const c = (x: number, y: number): Cell => ({ x, y });

function pit(rabbits: LifelineRabbitPlan[], over: Partial<LifelinePit> = {}): LifelinePit {
  return {
    id: "test",
    chapter: 1,
    title: "Test",
    note: "",
    radius: 5,
    turns: 10,
    seed: "test",
    rocks: [],
    start: c(0, -3),
    rabbits,
    rescuer: { rope: c(5, 0), heading: 1, pace: 1, stumble: 0, jumpy: true },
    ...over,
  };
}

const hopper = (start: Cell, extra: Partial<LifelineRabbitPlan> = {}): LifelineRabbitPlan => ({ kind: "hopper", temperament: "plain", start, ...extra });

/** A state with the rope moved to a given rim cell. */
function ropeAt(state: LifelineState, cell: Cell): LifelineState {
  return { ...state, rescuer: { ...state.rescuer, at: state.board.rim.findIndex((r) => same(r, cell)) } };
}

const hops = (events: LifelineEvent[]) => events.filter((e): e is Extract<LifelineEvent, { kind: "hop" }> => e.kind === "hop");

/** Plays many games of every draft pit with every stand-in player, handing each turn to `look`. */
function everyTurn(look: (before: LifelineState, after: LifelineState, events: LifelineEvent[]) => void, games = 12) {
  for (const p of LIFELINE_PITS) {
    for (const player of [sensiblePlayer, riskTaker, carelessPlayer]) {
      for (let g = 0; g < games; g++) {
        const rng = createRng(`unit/${p.id}/${g}`);
        let s = startLifeline(p);
        while (!s.outcome) {
          const { state, events } = playLifelineTurn(s, player(s, rng));
          look(s, state, events);
          s = state;
        }
      }
    }
  }
}

describe("Lifeline rabbits", () => {
  it("land only on their own pattern of cells", () => {
    const state = startLifeline(pit([hopper(c(0, 0))]));
    const offsets = (kind: "hopper" | "knight" | "long-ear") => reachOf(state.board, kind, c(0, 0), false).map((x) => `${x.x},${x.y}`);
    expect(offsets("hopper")).toHaveLength(16);
    expect(reachOf(state.board, "hopper", c(0, 0), false).every((x) => kingDistance(x, c(0, 0)) === 2)).toBe(true);
    expect(offsets("knight").sort()).toEqual(["-1,-2", "-1,2", "-2,-1", "-2,1", "1,-2", "1,2", "2,-1", "2,1"].sort());
    expect(offsets("long-ear").sort()).toEqual(["-3,-3", "-3,0", "-3,3", "0,-3", "0,3", "3,-3", "3,0", "3,3"].sort());
  });

  it("can't land outside the pit or on a rock", () => {
    const state = startLifeline(pit([hopper(c(4, 0))], { rocks: [c(2, 0)] }));
    const cells = reachOf(state.board, "hopper", c(4, 0), false);
    expect(cells.every((x) => x.x * x.x + x.y * x.y <= 25)).toBe(true);
    expect(cells.some((x) => same(x, c(2, 0)))).toBe(false);
  });

  it("add the eight cells round them to their reach only while crouched", () => {
    const state = startLifeline(pit([hopper(c(0, 0))]));
    expect(reachOf(state.board, "hopper", c(0, 0), true)).toHaveLength(24);
    const crouched = { ...state, rabbits: state.rabbits.map((r) => ({ ...r, crouched: true })) };
    expect(dangerTiles(crouched)[0].nip).toHaveLength(8);
    expect(dangerTiles(state)[0].nip).toHaveLength(0);
  });

  it("land on you whenever you stand on a danger tile, and never anywhere else", () => {
    everyTurn((before, _after, events) => {
      const you = events[0].kind === "step" ? events[0].to : before.player;
      const danger = isDanger(before, you);
      const landedOnYou = hops(events).some((h) => same(h.to, you));
      if (!danger) expect(landedOnYou).toBe(false);
      if (danger && before.rabbits.length === 1) expect(landedOnYou).toBe(true);
    });
  });

  it("a Hopper never lands one cell away unless it crouched the turn before", () => {
    everyTurn((before, _after, events) => {
      for (const h of hops(events)) {
        if (before.rabbits[h.rabbit].kind !== "hopper" || h.result === "bonk") continue;
        const step = kingDistance(h.from, h.to);
        if (step === 1) expect(before.rabbits[h.rabbit].crouched).toBe(true);
        else expect(step).toBe(2);
      }
    });
  });

  it("only crouch where you still have a safe step", () => {
    everyTurn((_before, after) => {
      if (!after.outcome && after.rabbits.some((r) => r.crouched)) expect(safeMoves(after).length).toBeGreaterThan(0);
    });
  });

  it("replay the same way for the same steps", () => {
    const p = LIFELINE_PITS[1];
    const run = () => {
      const rng = createRng("replay");
      let s = startLifeline(p);
      const log: string[] = [];
      while (!s.outcome) {
        const r = playLifelineTurn(s, sensiblePlayer(s, rng));
        log.push(JSON.stringify(r.events));
        s = r.state;
      }
      return log;
    };
    expect(run()).toEqual(run());
  });
});

describe("Lifeline friend on the rim", () => {
  it("walks a closed ring of rim cells, each next to the one before", () => {
    for (const radius of [4, 5, 6]) {
      const rim = rimOf(radius);
      rim.forEach((cell, i) => expect(kingDistance(cell, rim[(i + 1) % rim.length])).toBe(1));
    }
  });

  it("shows the next three rope cells, and walks onto the first", () => {
    const state = startLifeline(pit([hopper(c(-3, 3))], { rescuer: { rope: c(5, 0), heading: 1, pace: 1, stumble: 0, jumpy: false } }));
    const next = footprints(state, 3);
    const { state: after } = playLifelineTurn(state, state.player);
    expect(ropeCell(after)).toEqual(next[0]);
  });

  it("walks the way its footprints showed, and turns round only after a warning", () => {
    everyTurn((before, after, events) => {
      const n = before.board.rim.length;
      for (const e of events) {
        if (e.kind !== "walk") continue;
        expect((e.to - e.from + n * 4) % n).toBe((before.rescuer.heading * before.board.pit.rescuer.pace + n * 4) % n);
      }
      if (!after.outcome && after.rescuer.heading !== before.rescuer.heading) expect(after.rescuer.whoa).toBe(true);
    });
  });

  it("yanks the rope exactly when a rabbit ends its hop next to the rope cell, and backs off two cells", () => {
    let yanks = 0;
    everyTurn((before, after, events) => {
      if (after.outcome === "caught") return;
      const rope = ropeCell(before);
      const close = after.rabbits.some((r) => kingDistance(r.at, rope) <= 1);
      const yank = events.find((e) => e.kind === "yank");
      expect(Boolean(yank)).toBe(before.board.pit.rescuer.jumpy && close);
      if (yank?.kind === "yank") {
        yanks++;
        const n = before.board.rim.length;
        expect((yank.to - yank.from + n * 4) % n).toBe((before.rescuer.heading * YANK_BACKOFF + n * 4) % n);
        expect(after.rescuer.ropeUp).toBe(true);
      }
    });
    expect(yanks).toBeGreaterThan(0);
  });

  it("does not count a rabbit two cells from the rope", () => {
    // A Hopper two cells from the rope, the player far away on the other side: it lands lined up on the player.
    const base = ropeAt(startLifeline(pit([hopper(c(3, 0))], { start: c(-3, 0) })), c(5, 0));
    const { state, events } = playLifelineTurn(base, c(-3, 0));
    const landing = hops(events)[0].to;
    expect(events.some((e) => e.kind === "yank")).toBe(kingDistance(landing, c(5, 0)) <= 1);
    expect(state.outcome).toBeNull();
  });
});

describe("Lifeline climbing out", () => {
  it("hauls you out after one rabbit hop on the rope cell", () => {
    const base = startLifeline(pit([hopper(c(-4, 0))], { start: c(4, 0), rescuer: { rope: c(5, 0), heading: 1, pace: 1, stumble: 0, jumpy: true } }));
    const { state, events } = playLifelineTurn(base, c(5, 0));
    expect(events.map((e) => e.kind)).toEqual(["step", "grab", "hop", "haul"]);
    expect(state.outcome).toBe("escaped");
  });

  it("drops you back on the cell when your friend yanks the rope while you hold it", () => {
    everyTurn((_before, after, events) => {
      if (!events.some((e) => e.kind === "grab")) return;
      const yank = events.find((e) => e.kind === "yank");
      if (yank && yank.kind === "yank") {
        expect(yank.dropped).toBe(true);
        expect(after.outcome).not.toBe("escaped");
      }
    });
  });

  it("ends at dusk when turn ten passes in the pit", () => {
    let s = startLifeline(pit([hopper(c(-4, 0))], { start: c(0, -1), rescuer: { rope: c(-5, 0), heading: 1, pace: 1, stumble: 0, jumpy: false } }));
    const rng = createRng("dusk");
    while (!s.outcome) {
      const moves = safeMoves(s).filter((m) => !same(m, ropeCell(s)));
      s = playLifelineTurn(s, moves.length ? rng.pick(moves) : rng.pick(movesOf(s))).state;
    }
    expect(s.outcome).toBe("dusk");
    expect(s.turn).toBe(10);
  });
});

describe("Lifeline bobble hat", () => {
  /** You at (0,-1), a Hopper at (0,1): stepping to (0,-1)... staying puts you two away, on its tile. */
  const setUp = (rabbits: LifelineRabbitPlan[]) => startLifeline(pit(rabbits, { start: c(0, -1), rescuer: { rope: c(-5, 0), heading: 1, pace: 1, stumble: 0, jumpy: false } }));

  it("takes the first landing: the rabbit bonks off it and springs back", () => {
    const state = setUp([hopper(c(0, 1))]);
    const { state: after, events } = playLifelineTurn(state, c(0, -1));
    const hop = hops(events)[0];
    expect(hop.result).toBe("bonk");
    expect(after.hat).toBe(false);
    expect(after.rabbits[0].at).toEqual(c(0, 1));
    expect(after.outcome).toBeNull();
  });

  it("is gone after one bonk: the next landing catches you", () => {
    const state = { ...setUp([hopper(c(0, 1))]), hat: false };
    const { state: after } = playLifelineTurn(state, c(0, -1));
    expect(after.outcome).toBe("caught");
  });

  it("saves you from one rabbit of two, never both", () => {
    const state = setUp([hopper(c(0, 1)), hopper(c(2, -1), { temperament: "plain" })]);
    const { state: after, events } = playLifelineTurn(state, c(0, -1));
    expect(hops(events).map((h) => h.result)).toEqual(["bonk", "caught"]);
    expect(after.outcome).toBe("caught");
  });

  it("decides the medals: Out, Quick with three turns to spare, Hat On", () => {
    const base = startLifeline(pit([hopper(c(-4, 0))], { start: c(4, 0) }));
    const { state } = playLifelineTurn(base, c(5, 0));
    expect(lifelineMedals(state)).toEqual({ out: true, quick: true, hatOn: true });
    expect(lifelineMedals({ ...state, hat: false })).toEqual({ out: true, quick: true, hatOn: false });
    expect(lifelineMedals({ ...state, turn: 8 }).quick).toBe(false);
    expect(lifelineMedals({ ...state, outcome: "dusk" })).toEqual({ out: false, quick: false, hatOn: false });
  });
});
