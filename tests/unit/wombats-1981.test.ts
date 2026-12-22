import { describe, expect, it } from "vitest";
import fixture from "@/tests/fixtures/wombats-1981.json";
import { nextRandom } from "@/lib/mugwump-co/msbasic";
import {
  BACKSPACE_GLYPH,
  boot1981,
  judgeWord,
  readInteger,
  resume1981,
  startsWithCapital,
  type1981,
  type Event1981,
  type State1981,
} from "@/lib/wombats/terminal1981";

/** What a typist presses so that, after the program swaps every letter's case, `text` arrives. */
const typed = (text: string) => [...text].map((ch) => (ch >= "a" && ch <= "z" ? ch.toUpperCase() : ch >= "A" && ch <= "Z" ? ch.toLowerCase() : ch)).join("");

type Game = { state: State1981; events: Event1981[] };

function give(game: Game, keys: string): Game {
  const step = type1981(game.state, keys);
  return { state: step.state, events: [...game.events, ...step.events] };
}

function start(seconds: number): Game {
  const step = boot1981(seconds);
  return { state: step.state, events: step.events };
}

/** The standard game, up to the program asking what to call the player. */
function atNamePrompt(seconds = 7): Game {
  return give(start(seconds), "0\r");
}

/** Answers every prompt that is not the question itself, until the program waits for an answer. */
function untilQuestion(game: Game): Game {
  let current = game;
  for (let guard = 0; guard < 200; guard++) {
    const wait = current.state.wait;
    if (wait.kind === "line" && wait.then === "answer") return current;
    if (wait.kind === "delay") {
      const step = resume1981(current.state);
      current = { state: step.state, events: [...current.events, ...step.events] };
    } else if (wait.kind === "word") {
      const words = { "set-object": "lamp", player: "Dana", person: "Perry", sex: "he", object: "kettle" };
      current = give(current, `${typed(words[wait.purpose])}\r`);
    } else if (wait.kind === "intro") current = give(current, "\r");
    else throw new Error(`stuck at ${wait.kind}`);
  }
  throw new Error("no question came");
}

const words = (events: Event1981[]) => events.filter((e): e is Extract<Event1981, { kind: "word" }> => e.kind === "word");

describe("the keyboard routine's case swap", () => {
  it("turns an honest 'Sienna' into 'sIENNA', which the nonsense rule then rejects", () => {
    const game = give(atNamePrompt(), "Sienna\r");
    expect(game.state.screen.rows.some((row) => row.includes(">sIENNA"))).toBe(true);
    expect(words(game.events)).toEqual([{ kind: "word", purpose: "player", text: "sIENNA", verdict: "nonsense", rule: "too-few-vowels" }]);
  });

  it("lets a name through only when its capital is typed small and the rest in capitals", () => {
    const game = give(atNamePrompt(), "sIENNA\r");
    expect(words(game.events)[0]).toMatchObject({ text: "Sienna", verdict: "ok" });
    expect(game.events).toContainEqual({ kind: "capital", ok: true });
  });

  it("turns a typed small 'he' into capitals, so the answer has to be typed in capitals", () => {
    let game = give(start(0), "0\r");
    for (let seconds = 0; seconds < 60 && !game.events.some((e) => e.kind === "turn" && e.asksNames); seconds++) {
      game = give(start(seconds), "0\r");
      game = give(game, "dANA\r");
    }
    expect(game.state.wait).toMatchObject({ kind: "word", purpose: "person" });
    game = give(game, `${typed("Perry")}\rhe\r`);
    expect(words(game.events).at(-1)).toMatchObject({ purpose: "sex", text: "HE" });
    expect(game.state.wait).toMatchObject({ kind: "word", purpose: "sex" });
    game = give(game, "HE\r");
    expect(game.events).toContainEqual({ kind: "person", name: "Perry", pronoun: "he" });
  });

  it("treats the delete key as a character 8 on screen, and takes it out of the word", () => {
    const game = give(atNamePrompt(), "xy\b\bBo\r");
    expect(game.state.screen.rows.some((row) => row.includes(`>XY${BACKSPACE_GLYPH}${BACKSPACE_GLYPH}bO`))).toBe(true);
    expect(words(game.events)[0].text).toBe("bO");
  });
});

describe("the nonsense rule", () => {
  it("rejects 17 characters or more, whatever they are", () => {
    expect(judgeWord("a".repeat(16)).verdict).toBe("ok");
    expect(judgeWord("a".repeat(17)).verdict).toBe("too-long");
  });

  it("wants one vowel under five letters and a vowel for every four from five up", () => {
    expect(judgeWord("tsk")).toEqual({ verdict: "nonsense", rule: "no-vowel" });
    expect(judgeWord("")).toEqual({ verdict: "nonsense", rule: "no-vowel" });
    expect(judgeWord("tsku").verdict).toBe("ok");
    expect(judgeWord("grxzt")).toEqual({ verdict: "nonsense", rule: "too-few-vowels" });
    expect(judgeWord("grxza").verdict).toBe("ok");
    expect(judgeWord("abcdfghj").verdict).toBe("nonsense");
    expect(judgeWord("abcdfgha").verdict).toBe("ok");
    expect(judgeWord("abcdfghja").verdict).toBe("ok");
  });

  it("counts only small vowels, so what the keyboard made of a capitalised word has none", () => {
    expect(judgeWord("sIENNA").verdict).toBe("nonsense");
    expect(judgeWord("Sienna").verdict).toBe("ok");
  });
});

describe("the capital check", () => {
  it("is a code below 90: a digit or a symbol is a capital, a Z is not", () => {
    expect(startsWithCapital("Zed")).toBe(false);
    expect(startsWithCapital("Yves")).toBe(true);
    expect(startsWithCapital("9lives")).toBe(true);
    expect(startsWithCapital("dana")).toBe(false);
  });
});

describe("the ceiling of 443", () => {
  it("turns away 444 and welcomes 443", () => {
    const menu = give(start(3), "2");
    const refused = give(menu, "444\r");
    expect(refused.events.at(-1)).toEqual({ kind: "limit", value: 444, accepted: false });
    expect(refused.state.wait).toMatchObject({ kind: "line", then: "limit" });
    const taken = give(refused, "443\r");
    expect(taken.events.at(-1)).toEqual({ kind: "limit", value: 443, accepted: true });
    expect(taken.state.wait).toMatchObject({ kind: "word", purpose: "set-object" });
  });

  it("is one under what the 16-bit arithmetic needs: 444 still fits, 445 can reach 222 x 148", () => {
    const factors = (limit: number) => {
      const largest = Math.fround(1 - 2 ** -24);
      return [Math.floor(Math.fround(Math.fround(limit / 2) * largest)), Math.floor(Math.fround(Math.fround(limit / 3) * largest))];
    };
    const [a444, b444] = factors(444);
    const [a445, b445] = factors(445);
    expect(a444 * b444).toBeLessThanOrEqual(32767);
    expect(a445 * b445).toBeGreaterThan(32767);
  });

  it("stops the program with an overflow when a limit is past a 16-bit integer", () => {
    const game = give(start(3), "2" + "40000\r");
    expect(game.events.at(-1)).toEqual({ kind: "crash", error: "overflow", line: 1190 });
    expect(game.state.wait.kind).toBe("crashed");
  });
});

describe("the random numbers", () => {
  it("start from the clock's seconds as a whole number, twice over, like the listing's two RANDOMIZE lines", () => {
    // The draws after the first, from the listing run in PC-BASIC with RANDOMIZE VAL("07") twice.
    const known: Record<number, number[]> = { 0: [255885, 970483, 308805, 534990], 7: [456126, 166635, 329725, 644106], 59: [372203, 480905, 199415, 597536] };
    for (const [seconds, draws] of Object.entries(known)) {
      let seed = boot1981(Number(seconds)).state.seed;
      seed = nextRandom(seed).seed;
      const got = draws.map(() => {
        const next = nextRandom(seed);
        seed = next.seed;
        return Math.floor(next.value * 1_000_000);
      });
      expect(got).toEqual(draws);
    }
  });
});

describe("the hints", () => {
  /** Answers wrong with an N each time, as often as asked. */
  function declineTimes(game: Game, times: number): Game {
    let current = untilQuestion(game);
    for (let i = 0; i < times; i++) {
      current = give(current, `${current.state.answer + 1}\rN`);
      if (current.state.wait.kind === "line" && current.state.wait.then === "help-start") break;
    }
    return current;
  }

  it("gives three tries without a hand, and only a capital N declines", () => {
    let game = give(start(7), "1" + "5\r");
    game = give(game, `${typed("lamp")}\r`.repeat(5));
    game = give(game, "\r" + `${typed("Dana")}\r`);
    game = declineTimes(game, 3);
    expect(game.events.filter((e) => e.kind === "unassisted")).toEqual([
      { kind: "unassisted", count: 1 },
      { kind: "unassisted", count: 2 },
      { kind: "unassisted", count: 3 },
    ]);
    expect(game.state.wait).toMatchObject({ kind: "line", then: "help-start" });
  });

  it("never forces a hand again once the third try has been used, until a right answer", () => {
    let game = give(start(7), "1" + "5\r");
    game = give(game, `${typed("lamp")}\r`.repeat(5));
    game = give(game, "\r" + `${typed("Dana")}\r`);
    game = declineTimes(game, 3);
    expect(game.state.unassisted).toBe(3);
    game = give(game, `${game.state.n1}\r${game.state.n2}\rA`);
    game = give(game, `${game.state.answer}\r`);
    game = untilQuestion(game);
    game = give(game, `${game.state.answer + 1}\rN`);
    expect(game.state.unassisted).toBe(4);
    expect(game.state.wait).toMatchObject({ kind: "line", then: "answer" });
  });
});

describe("the recorded sessions", () => {
  const sessions = fixture.sessions as { name: string; seconds: number; keys: string; events: unknown[] }[];

  it.each(sessions.map((s) => [s.name, s] as const))("replays %s event for event", (_name, session) => {
    const booted = boot1981(session.seconds);
    const events = [...booted.events];
    let step = type1981(booted.state, session.keys);
    events.push(...step.events);
    while (step.state.wait.kind === "delay") {
      step = resume1981(step.state);
      events.push(...step.events);
    }
    expect(events).toEqual(session.events);
  });
});

describe("reading what INPUT is given", () => {
  it("rounds a number to a whole one, half away from zero", () => {
    expect(readInteger("2.5")).toEqual({ kind: "ok", value: 3 });
    expect(readInteger("-2.5")).toEqual({ kind: "ok", value: -3 });
    expect(readInteger("")).toEqual({ kind: "ok", value: 0 });
    expect(readInteger("1 2")).toEqual({ kind: "ok", value: 12 });
  });

  it("asks again for letters and commas, and stops for what a 16-bit integer cannot hold", () => {
    expect(readInteger("abc")).toEqual({ kind: "redo" });
    expect(readInteger("5,6")).toEqual({ kind: "redo" });
    expect(readInteger("32767")).toEqual({ kind: "ok", value: 32767 });
    expect(readInteger("32768")).toEqual({ kind: "overflow" });
    expect(readInteger("-32768")).toEqual({ kind: "ok", value: -32768 });
  });
});
