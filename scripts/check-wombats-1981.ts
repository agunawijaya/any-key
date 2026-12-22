/*
 * The 1981 mode of Wombats & Other Problems, checked against the program it plays.
 *
 *   npx tsx scripts/check-wombats-1981.ts          the checks (exits 1 if one fails)
 *
 * Replay: every session in tests/fixtures/wombats-1981.json (typed at the
 * unmodified listing run in PC-BASIC 2.0.8, one event per decision) goes through
 * the engine, and every event has to match: the menu, the limit, the words and
 * the rule that rejected them, the sum and its numbers, the object roll, the
 * story, each hint step, the error code, the inventory and the score.
 *
 * Arithmetic: why 443 is the ceiling the program sets, and what a larger
 * number would do to a 16-bit integer.
 *
 * Division: in a few thousand played problems, a division always comes out whole.
 *
 * Objects: the roll table, read off played problems, is the one the listing's
 * two ON ... GOTO lines make: one fixed object for every roll above 16.
 */

import fixture from "../tests/fixtures/wombats-1981.json";
import { boot1981, resume1981, type1981, type Event1981, type State1981 } from "../lib/wombats/terminal1981";

let failures = 0;
const fail = (message: string) => {
  failures++;
  console.log(`FAIL ${message}`);
};

/* ---------- Replaying the recorded sessions ---------- */

type Session = { name: string; seconds: number; keys: string; events: unknown[] };

function playKeys(seconds: number, keys: string): Event1981[] {
  const booted = boot1981(seconds);
  const events = [...booted.events];
  const typed = type1981(booted.state, keys);
  events.push(...typed.events);
  let state = typed.state;
  while (state.wait.kind === "delay") {
    const resumed = resume1981(state);
    events.push(...resumed.events);
    state = resumed.state;
  }
  return events;
}

function checkReplay() {
  let total = 0;
  for (const session of fixture.sessions as Session[]) {
    const got = playKeys(session.seconds, session.keys);
    total += session.events.length;
    const length = Math.max(got.length, session.events.length);
    for (let i = 0; i < length; i++) {
      if (JSON.stringify(got[i]) !== JSON.stringify(session.events[i])) {
        fail(`${session.name}: event ${i} is ${JSON.stringify(got[i])}, the program gave ${JSON.stringify(session.events[i])}`);
        break;
      }
    }
  }
  console.log(`replay: ${fixture.sessions.length} sessions, ${total} events compared`);
}

/* ---------- Why 443 ---------- */

const LARGEST_DRAW = Math.fround(1 - 2 ** -24);
const INTEGER_TOP = 32767;

/** The biggest the program's own expressions can make for a limit: INT(limit/2 * RND) and INT(limit/3 * RND). */
function biggestFactors(limit: number) {
  const first = Math.floor(Math.fround(Math.fround(limit / 2) * LARGEST_DRAW));
  const second = Math.floor(Math.fround(Math.fround(limit / 3) * LARGEST_DRAW));
  return { first, second, product: first * second, shared: first * (second + 1) };
}

function checkCeiling() {
  const at = (limit: number) => biggestFactors(limit);
  if (at(443).product > INTEGER_TOP || at(443).shared > INTEGER_TOP) fail("443 should fit a 16-bit integer");
  if (at(444).product > INTEGER_TOP || at(444).shared > INTEGER_TOP) fail("444 should still fit (INT of 222 * RND never reaches 222)");
  if (at(445).product <= INTEGER_TOP) fail("445 should be able to overflow (222 times 148)");
  const { first, second, product } = at(445);
  console.log(`ceiling: 443 gives at most ${at(443).first} x ${at(443).second} = ${at(443).product}; 444 gives ${at(444).first} x ${at(444).second}; 445 gives ${first} x ${second} = ${product}`);
}

/* ---------- Playing games to look at what they deal ---------- */

const swapped = (text: string) =>
  [...text].map((ch) => (ch >= "a" && ch <= "z" ? ch.toUpperCase() : ch >= "A" && ch <= "Z" ? ch.toLowerCase() : ch)).join("");

/** A player who types what the program wants and always answers right, for `problems` problems. */
function playProblems(seconds: number, menu: string, limit: number, problems: number): Event1981[] {
  const booted = boot1981(seconds);
  let state: State1981 = booted.state;
  const events: Event1981[] = [];
  const give = (keys: string) => {
    const step = type1981(state, keys);
    state = step.state;
    events.push(...step.events);
  };
  let answered = 0;
  for (let guard = 0; guard < 20000 && state.wait.kind !== "ended"; guard++) {
    const wait = state.wait;
    if (wait.kind === "delay") {
      const step = resume1981(state);
      state = step.state;
      events.push(...step.events);
    } else if (wait.kind === "choice") give(menu);
    else if (wait.kind === "line") give(wait.then === "limit" ? `${limit}\r` : `${wait.then === "answer" ? state.answer : 0}\r`);
    else if (wait.kind === "word") {
      const words = { "set-object": "lamp", player: "Dana", person: "Perry", sex: "he", object: "kettle" };
      give(`${swapped(words[wait.purpose])}\r`);
    } else if (wait.kind === "intro") give("\r");
    else if (wait.kind === "next") give(++answered >= problems ? "x" : "\r");
    else if (wait.kind === "more") give("Q");
    else break;
  }
  return events;
}

function problemsOf(events: Event1981[]) {
  return events.filter((event): event is Extract<Event1981, { kind: "problem" }> => event.kind === "problem");
}

function checkDivision() {
  let problems = 0;
  for (const limit of [1, 2, 3, 9, 50, 100, 221, 300, 443]) {
    for (let seconds = 0; seconds < 60; seconds += 7) {
      for (const problem of problemsOf(playProblems(seconds, "4", limit, 10)).filter((p) => p.op === 4)) {
        problems++;
        if (problem.n1 % problem.n2 !== 0 || problem.answer * problem.n2 !== problem.n1) fail(`division ${problem.n1} / ${problem.n2} = ${problem.answer} is not whole`);
        if (problem.n1 > INTEGER_TOP || problem.n2 < 1) fail(`division numbers out of range: ${problem.n1} / ${problem.n2}`);
      }
    }
  }
  console.log(`division: ${problems} played problems, every one whole`);
}

function checkObjects() {
  const objectsByRoll = new Map<number, Set<string>>();
  let rolls = 0;
  for (let seconds = 0; seconds < 60; seconds++) {
    const events = playProblems(seconds, "0", 9, 12);
    events.forEach((event, i) => {
      if (event.kind !== "pick") return;
      const problem = events.slice(i).find((later) => later.kind === "problem");
      // The third division story swaps in its own object, whatever was rolled.
      if (problem?.kind !== "problem" || (problem.op === 4 && problem.story === 3)) return;
      rolls++;
      objectsByRoll.set(event.roll, (objectsByRoll.get(event.roll) ?? new Set()).add(problem.object));
    });
  }
  const fixedObjects = new Set<string>();
  for (let roll = 2; roll <= 16; roll += 2) {
    const names = objectsByRoll.get(roll);
    if (!names || names.size !== 1) fail(`roll ${roll} should always give one object, saw ${[...(names ?? [])].join(", ")}`);
    else fixedObjects.add([...names][0]);
  }
  const fallback = [...(objectsByRoll.get(2) ?? [])][0];
  for (let roll = 17; roll <= 20; roll++) {
    const names = objectsByRoll.get(roll);
    if (!names || names.size !== 1 || [...names][0] !== fallback) fail(`roll ${roll} should fall to the roll-2 object (${fallback}), saw ${[...(names ?? [])].join(", ")}`);
  }
  if (fixedObjects.size !== 8) fail(`the eight even rolls should give eight different objects, saw ${fixedObjects.size}`);
  console.log(`objects: ${rolls} rolls, the even ones fixed, 17 to 20 landing on the object of roll 2 (${fallback})`);
}

checkReplay();
checkCeiling();
checkDivision();
checkObjects();

if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll Wombats 1981 checks passed");
