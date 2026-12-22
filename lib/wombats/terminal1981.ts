import { FRESH_SEED, nextRandom, single } from "../mugwump-co/msbasic";

/*
 * The 1981 mode: the word-problem program from Creative Computing, October 1981,
 * as it ran on an IBM PC, played turn for turn on an 80 by 25 text screen. Every
 * line it prints here is written fresh; what it does is its own, quirks and all:
 *
 * - the keyboard routine swaps the case of every letter, so a name has to be
 *   typed with its capital small and the rest in capitals;
 * - the "nonsense" detector counts only small vowels, so it rejects what the
 *   keyboard routine itself produced from honest typing;
 * - "he" and "she" must arrive in small letters, which means typing them in capitals;
 * - a capital Z is not a capital (the test is ASCII below 90), and anything
 *   starting with a digit or a symbol is;
 * - the player's own object goes into a slot between 0 and 4 of a list that is
 *   read from 1 to 5, and the chance that the program uses it at all is a mistake
 *   in an ON ... GOTO that makes it certain;
 * - a roll of 17 to 20 for the next object falls past a second table meant for
 *   it and lands on the first fixed object;
 * - the last roll of a story is rounded, not cut, so a sixth story that does not
 *   exist falls through to the first;
 * - the first hint after a wrong first number prints a variable nobody ever set;
 * - after the first forced hint, the count of unaided tries is past three for good;
 * - the delete key prints a glyph and a wrong key at the operation question
 *   leaves one behind, because PRINT never treats character 8 as a backspace;
 * - an integer answer past 32767 stops the program with an overflow;
 * - leaving a round early leaves the last problem out of the inventory.
 *
 * The engine is a pure state machine. `boot1981` starts the program with the
 * clock's seconds, `type1981` gives it keys (or a typed line, with "\r" for
 * Enter), `resume1981` ends a pause. Each step returns the screen as 25 rows,
 * what happened as data (for the checks, which compare it with the unmodified
 * program run in a GW-BASIC interpreter), and the next state.
 */

export type Op = 1 | 2 | 3 | 4;

export type WordPurpose = "set-object" | "player" | "person" | "sex" | "object";

export type Event1981 =
  | { kind: "menu"; choice: number }
  | { kind: "limit"; value: number; accepted: boolean }
  | { kind: "word"; purpose: WordPurpose; text: string; verdict: "ok" | "nonsense" | "too-long"; rule?: "no-vowel" | "too-few-vowels" }
  | { kind: "capital"; ok: boolean }
  | { kind: "person"; name: string; pronoun: string }
  | { kind: "turn"; op: Op; asksNames: boolean }
  | { kind: "pick"; roll: number }
  | { kind: "stored"; slot: number }
  | { kind: "problem"; number: number; op: Op; n1: number; n2: number; answer: number; object: string; story: number }
  | { kind: "try"; typed: number; answer: number }
  | { kind: "right" }
  | { kind: "wrong"; wrong: number; unassisted: number }
  | { kind: "unassisted"; count: number }
  | { kind: "help-accepted" }
  | { kind: "help-step"; step: "start" | "second" | "operation"; typed: number; ok: boolean }
  | { kind: "help-step"; step: "confirm"; ok: boolean }
  | { kind: "final"; typed: number; answer: number }
  | { kind: "help-end"; code: number; right: number; wrong: number }
  | { kind: "solved"; right: number }
  | { kind: "record"; row: number; n1: number; sign: string; n2: number; answer: number; code: number; object: string }
  | { kind: "quit" }
  | { kind: "score"; right: number; wrong: number; percent: number; last: number }
  | { kind: "more" }
  | { kind: "farewell" }
  | { kind: "left" }
  | { kind: "crash"; error: "overflow"; line: number };

type LineThen = "limit" | "answer" | "help-start" | "help-second" | "help-confirm";

type Wait =
  | { kind: "choice" }
  | { kind: "line"; then: LineThen; prompt: string; text: string }
  | { kind: "word"; purpose: WordPurpose; text: string }
  | { kind: "intro" }
  | { kind: "wrong-key" }
  | { kind: "operation-key" }
  | { kind: "digits"; text: string; ended: boolean; first: boolean }
  | { kind: "next" }
  | { kind: "more" }
  | { kind: "delay"; ms: number; then: "record" | "leave" }
  | { kind: "ended" }
  | { kind: "crashed" };

export type Screen1981 = { rows: string[]; row: number; col: number };

export type State1981 = {
  seed: number;
  screen: Screen1981;
  wait: Wait;
  /** How many operations the player allows (NL): 1 add, 2 up to subtract, 3 up to multiply, 4 all. */
  operations: number;
  largest: number;
  /** RO$: the five set objects at 1 to 5; slot 0 only ever receives the player's strays. */
  setObjects: string[];
  slot: number;
  player: string;
  person: string;
  possessive: string;
  pronoun: string;
  right: number;
  wrong: number;
  row: number;
  code: number;
  unassisted: number;
  op: Op;
  n1: number;
  n2: number;
  answer: number;
  object: string;
  story: number;
  first: string;
  second: string;
  clue: string;
  question: string;
  /** The inventory lines, R$(0) to R$(9). */
  inventory: string[];
  last: number;
};

export type Step1981 = { state: State1981; lines: string[]; events: Event1981[] };

export const SCREEN_ROWS = 25;
export const SCREEN_COLS = 80;

/** The most the program lets a player ask for. */
export const LARGEST_ALLOWED = 443;

/** How long the program's counting loops keep it busy on a 4.77 MHz PC (an estimate; the original has no timer). */
export const PAUSE_AFTER_HELP_MS = 450;
export const PAUSE_BEFORE_LEAVING_MS = 220;

/** The glyph a PC draws for character 8, which PRINT does not treat as a backspace. */
export const BACKSPACE_GLYPH = "◘";

const MAX_INTEGER = 32767;

/* ---------- Microsoft BASIC's numbers ---------- */

/** The state RANDOMIZE leaves for a whole number: the old low byte, one step, then the number in strides. */
function randomizeInteger(n: number, state: number): number {
  const stepped = ((state & 255) * 214013 + 2531011) % 2 ** 24;
  return (((stepped + n * 4455680) % 2 ** 24) + 2 ** 24) % 2 ** 24;
}

/** Assigning a single to an integer variable rounds, halves away from zero. */
const toInteger = (x: number) => (x < 0 ? -Math.floor(-x + 0.5) : Math.floor(x + 0.5));

function draw(m: State1981): number {
  const next = nextRandom(m.seed);
  m.seed = next.seed;
  return next.value;
}

/** INT(a * RND + 1) and its relatives, every step rounded to single precision. */
const scaled = (factor: number, r: number) => single(factor * r);

/** What the program prints for a number: a space where the sign goes, and one after. */
const shown = (n: number) => `${n < 0 ? "-" : " "}${Math.abs(n)} `;

/** What STR$ gives: the sign space, no trailing space. */
const strung = (n: number) => `${n < 0 ? "-" : " "}${Math.abs(n)}`;

/** How the interpreter reads a line typed at INPUT into an integer variable. */
export type IntegerReading = { kind: "ok"; value: number } | { kind: "redo" } | { kind: "overflow" };

export function readInteger(typed: string): IntegerReading {
  const text = typed.replace(/ /g, "");
  if (text.includes(",")) return { kind: "redo" };
  const match = /^([+-]?)(\d*)(\.\d*)?(?:[eEdD]([+-]?\d*))?(.*)$/.exec(text);
  if (!match) return { kind: "redo" };
  const [, sign, whole, fraction, exponent, rest] = match;
  if (rest !== "" && !/^[.\d]*$/.test(rest)) return { kind: "redo" };
  const digits = `${whole || "0"}${fraction && fraction.length > 1 ? fraction : ""}`;
  const exponentValue = exponent && /\d/.test(exponent) ? Number(exponent) : 0;
  const magnitude = single(Number(`${digits}e${exponentValue}`));
  const value = toInteger(sign === "-" ? -magnitude : magnitude);
  return value > MAX_INTEGER || value < -MAX_INTEGER - 1 ? { kind: "overflow" } : { kind: "ok", value };
}

/** How INPUT reads a string variable: spaces trimmed, a quoted string kept whole, a comma outside quotes sends the question again. */
function readText(typed: string): string | null {
  const text = typed.trim();
  if (text.startsWith('"')) return text.slice(1).replace(/".*$/, "");
  return text.includes(",") ? null : text;
}

/** VAL of a string of digits (or of an Enter): what the answer reader assigns to NQ. */
function valueOfDigits(text: string): number | "overflow" {
  if (!/^\d/.test(text)) return 0;
  const value = Number(text.replace(/\D.*$/, ""));
  return value > MAX_INTEGER ? "overflow" : value;
}

/* ---------- The screen ---------- */

function blankScreen(): Screen1981 {
  return { rows: Array.from({ length: SCREEN_ROWS }, () => " ".repeat(SCREEN_COLS)), row: 0, col: 0 };
}

function clearScreen(m: State1981) {
  m.screen = blankScreen();
}

function lineFeed(s: Screen1981) {
  s.col = 0;
  s.row += 1;
  if (s.row >= SCREEN_ROWS) {
    s.rows.shift();
    s.rows.push(" ".repeat(SCREEN_COLS));
    s.row = SCREEN_ROWS - 1;
  }
}

function putGlyph(s: Screen1981, glyph: string) {
  if (s.col >= SCREEN_COLS) lineFeed(s);
  const row = s.rows[s.row];
  s.rows[s.row] = row.slice(0, s.col) + glyph + row.slice(s.col + 1);
  s.col += 1;
}

/** Writes text the way PRINT does: "\n" and "\r" end the line, character 8 is a glyph like any other. */
function write(m: State1981, text: string) {
  for (const ch of text) {
    if (ch === "\n" || ch === "\r") lineFeed(m.screen);
    else putGlyph(m.screen, ch === "\b" ? BACKSPACE_GLYPH : ch);
  }
}

function say(m: State1981, text = "") {
  write(m, `${text}\n`);
}

/** PRINT TAB(n): spaces up to column n, or the next line first when already past it. */
function tab(m: State1981, column: number) {
  if (m.screen.col >= column) lineFeed(m.screen);
  write(m, " ".repeat(column - 1 - m.screen.col));
}

/** What INPUT does with Backspace: the character left of the cursor goes. */
function eraseLeft(s: Screen1981) {
  if (s.col === 0) {
    if (s.row === 0) return;
    s.row -= 1;
    s.col = SCREEN_COLS;
  }
  s.col -= 1;
  const row = s.rows[s.row];
  s.rows[s.row] = row.slice(0, s.col) + " " + row.slice(s.col + 1);
}

/* ---------- The words, written fresh ---------- */

const TITLE = "*** WOMBATS & OTHER PROBLEMS ***";
const BORDER = "%".repeat(55);

const FIXED_OBJECTS: Record<number, string> = {
  2: "apple",
  4: "peanut",
  6: "wing nut",
  8: "ballet slipper",
  10: "sharp pencil",
  12: "red flower",
  14: "wombat",
  16: "sea urchin",
};

/** The two names at the end of the table, which no roll can reach. */
export const UNREACHABLE_OBJECTS = ["door knob", "doll shoe"];

/** The first fixed object, which every roll above 16 lands on. */
const FALLBACK_OBJECT = FIXED_OBJECTS[2];

const STANDARD_OBJECTS = ["snail", "bookend", "wood stove", "rocking chair", "tractor"];
const STANDARD_LARGEST = 9;
const STARTING_PERSON = { name: "Sienna", possessive: "her ", pronoun: "she" };

const SIGNS = ["+", "-", "*", "/"];
const MIN_VOWELS_DIVISOR = 4;
const WORD_TOO_LONG = 17;

/** The grammar every story leans on: the plural of the object, as the program adds it. */
const plural = (count: number, word: string) => (count === 1 ? word : `${word}s`);

/* ---------- What the keyboard routine does to a word ---------- */

/** A letter's case swapped, everything from space to the digits and signs left as typed. */
function swapCase(code: number): number {
  if (code > 31 && code < 65) return code;
  return code > 96 ? code - 32 : code + 32;
}

/** What a PC draws for the two codes the swap can push past the ASCII range (a typed underscore and a typed backtick). */
function glyphOf(code: number): string {
  return code === 127 ? "⌂" : code === 128 ? "Ç" : String.fromCharCode(code);
}

/** The keys the program can read as characters: printable ASCII, from space to tilde. */
function codeOfKey(key: string): number | null {
  if (key.length !== 1) return null;
  const code = key.charCodeAt(0);
  return code >= 32 && code <= 126 ? code : null;
}

/** The program's nonsense rule: NF as the routine ends (0 fine, 1 nonsense, 2 too long) and the rule that failed. */
export function judgeWord(text: string): { verdict: "ok" | "nonsense" | "too-long"; rule?: "no-vowel" | "too-few-vowels" } {
  if (text.length >= WORD_TOO_LONG) return { verdict: "too-long" };
  const vowels = [...text].filter((ch) => "aeiou".includes(ch)).length;
  if (text.length < 5) return vowels > 0 ? { verdict: "ok" } : { verdict: "nonsense", rule: "no-vowel" };
  return vowels >= Math.floor(text.length / MIN_VOWELS_DIVISOR) ? { verdict: "ok" } : { verdict: "nonsense", rule: "too-few-vowels" };
}

/** The capital check: the first character's code is below 90, so a Z fails and a digit passes. */
export function startsWithCapital(text: string): boolean {
  return text.charCodeAt(0) < 90;
}

/* ---------- Starting up ---------- */

function emptyState(seed: number): State1981 {
  return {
    seed,
    screen: blankScreen(),
    wait: { kind: "choice" },
    operations: 4,
    largest: STANDARD_LARGEST,
    setObjects: ["", ...STANDARD_OBJECTS],
    slot: 1,
    player: "",
    person: STARTING_PERSON.name,
    possessive: STARTING_PERSON.possessive,
    pronoun: STARTING_PERSON.pronoun,
    right: 0,
    wrong: 0,
    row: 0,
    code: 0,
    unassisted: 0,
    op: 1,
    n1: 0,
    n2: 0,
    answer: 0,
    object: "",
    story: 0,
    first: "",
    second: "",
    clue: "",
    question: "",
    inventory: Array.from({ length: 10 }, () => ""),
    last: 0,
  };
}

/**
 * The program as it starts: RANDOMIZE VAL(RIGHT$(TIME$,2)) twice, with the
 * clock's seconds (0 to 59), then the menu. VAL of a string of digits is a whole
 * number in this BASIC, and RANDOMIZE treats whole numbers differently from
 * singles, so the seed uses the integer rule.
 */
export function boot1981(seconds: number): Step1981 {
  const second = ((Math.trunc(seconds) % 60) + 60) % 60;
  const seed = randomizeInteger(second, randomizeInteger(second, FRESH_SEED));
  const m = emptyState(seed);
  showMenu(m);
  return finish(m, []);
}

function banner(m: State1981) {
  clearScreen(m);
  tab(m, 20);
  say(m, TITLE);
}

function showMenu(m: State1981) {
  banner(m);
  tab(m, 12);
  say(m, "A story-problem maker. You bring the cast, it brings the sums.");
  say(m);
  say(m);
  say(m, "  Each problem is built from one of the sums you switch on, with numbers kept");
  say(m, "under a ceiling that you name.");
  say(m);
  tab(m, 5);
  say(m, "1=ADDING  2=+SUBTRACTING  3=+MULTIPLYING  4=+DIVIDING  0=STANDARD GAME");
  say(m);
  tab(m, 18);
  write(m, "CHOOSE WITH A KEY: ");
  m.wait = { kind: "choice" };
}

function finish(m: State1981, events: Event1981[]): Step1981 {
  return { state: m, lines: m.screen.rows.map((row) => row.trimEnd()), events };
}

/* ---------- Giving the program keys ---------- */

/** Splits what a caller passes into keys: the two named keys, or a typed line where "\r" is Enter and "\b" Backspace. */
function keysOf(input: string): string[] {
  if (input === "Enter" || input === "Backspace") return [input];
  return [...input].map((ch) => (ch === "\r" || ch === "\n" ? "Enter" : ch === "\b" ? "Backspace" : ch));
}

/**
 * Gives the program a key, or a typed line. A pause that is still running is
 * allowed to finish first, as the keys would sit in the keyboard buffer until
 * the program looked again.
 */
export function type1981(state: State1981, input: string): Step1981 {
  const m = structuredClone(state);
  const events: Event1981[] = [];
  for (const key of keysOf(input)) {
    if (m.wait.kind === "delay") leaveDelay(m, events);
    press(m, key, events);
  }
  return finish(m, events);
}

/** The pause is over: the program carries on, with whatever it prints next. */
export function resume1981(state: State1981): Step1981 {
  const m = structuredClone(state);
  const events: Event1981[] = [];
  if (m.wait.kind === "delay") leaveDelay(m, events);
  return finish(m, events);
}

function leaveDelay(m: State1981, events: Event1981[]) {
  if (m.wait.kind !== "delay") return;
  const { then } = m.wait;
  if (then === "record") recordProblem(m, events);
  else {
    events.push({ kind: "left" });
    m.wait = { kind: "ended" };
  }
}

function press(m: State1981, key: string, events: Event1981[]) {
  const wait = m.wait;
  switch (wait.kind) {
    case "choice":
      return chooseOperations(m, key, events);
    case "line":
      return typeIntoLine(m, wait, key, events);
    case "word":
      return typeIntoWord(m, wait, key, events);
    case "intro":
      if (key === "Enter") askPlayerName(m);
      return;
    case "wrong-key":
      return answerHelpOffer(m, key, events);
    case "operation-key":
      return chooseHelpOperation(m, key, events);
    case "digits":
      return typeDigit(m, wait, key, events);
    case "next":
      return key === "Enter" ? recordProblem(m, events) : quitEarly(m, events);
    case "more":
      return key === "Q" || key === "q" ? sayFarewell(m, events) : startAnotherRound(m, events);
    default:
      return;
  }
}

/** What PRINT shows for a key INKEY$ returned: Enter ends the line, Backspace is the glyph. */
function echoKey(m: State1981, key: string) {
  if (key === "Enter") write(m, "\n");
  else if (key === "Backspace") write(m, "\b");
  else write(m, key);
}

/** What INKEY$ hands back for a key, as the digit reader keeps it: Enter is a carriage return, Backspace a character 8. */
function charOf(key: string): string {
  return key === "Enter" ? "\r" : key === "Backspace" ? "\b" : key;
}

/* ---------- The menu, the limit and the five objects ---------- */

function chooseOperations(m: State1981, key: string, events: Event1981[]) {
  const choice = /^\d$/.test(key) ? Number(key) : 0;
  events.push({ kind: "menu", choice });
  say(m, ` ${choice} `);
  say(m);
  say(m);
  if (choice === 0) {
    m.operations = 4;
    m.largest = STANDARD_LARGEST;
    m.setObjects = ["", ...STANDARD_OBJECTS];
    return showIntro(m);
  }
  m.operations = Math.min(choice, 4);
  askLimit(m);
}

function askLimit(m: State1981) {
  tab(m, 10);
  askLine(m, "limit", "How big may a number get");
}

/** INPUT "prompt"; var: the prompt, a question mark, and a line to type into. */
function askLine(m: State1981, then: LineThen, prompt: string) {
  write(m, `${prompt}? `);
  m.wait = { kind: "line", then, prompt, text: "" };
}

function typeIntoLine(m: State1981, wait: Extract<Wait, { kind: "line" }>, key: string, events: Event1981[]) {
  if (key === "Enter") return submitLine(m, wait, events);
  if (key === "Backspace") {
    if (wait.text !== "") {
      eraseLeft(m.screen);
      wait.text = wait.text.slice(0, -1);
    }
    return;
  }
  if (codeOfKey(key) === null || wait.text.length >= 255) return;
  wait.text += key;
  write(m, key);
}

/** A numeric INPUT: text it cannot read sends the whole question again, a number too big stops the program. */
function submitLine(m: State1981, wait: Extract<Wait, { kind: "line" }>, events: Event1981[]) {
  write(m, "\n");
  if (wait.then === "help-confirm") {
    const reading = readText(wait.text);
    if (reading === null) {
      say(m, "?Redo from start");
      return askLine(m, wait.then, wait.prompt);
    }
    return confirmHelp(m, reading, events);
  }
  const reading = readInteger(wait.text);
  if (reading.kind === "overflow") return crash(m, INPUT_LINES[wait.then], events);
  if (reading.kind === "redo") {
    say(m, "?Redo from start");
    return askLine(m, wait.then, wait.prompt);
  }
  const typed = reading.value;
  if (wait.then === "limit") return setLimit(m, typed, events);
  if (wait.then === "answer") return judgeAnswer(m, typed, events);
  if (wait.then === "help-start") return judgeFirstNumber(m, typed, events);
  return judgeSecondNumber(m, typed, events);
}

const INPUT_LINES: Record<LineThen, number> = { limit: 1190, answer: 3680, "help-start": 1740, "help-second": 1760, "help-confirm": 2010 };

function crash(m: State1981, line: number, events: Event1981[]) {
  events.push({ kind: "crash", error: "overflow", line });
  say(m, `Overflow in ${line}`);
  say(m, "Ok");
  m.wait = { kind: "crashed" };
}

function setLimit(m: State1981, value: number, events: Event1981[]) {
  const accepted = value >= 1 && value <= LARGEST_ALLOWED;
  events.push({ kind: "limit", value, accepted });
  if (value > LARGEST_ALLOWED) {
    say(m, `The ceiling is ${LARGEST_ALLOWED}. Try again.`);
    return askLimit(m);
  }
  if (value < 1) {
    say(m, "Above zero, please. Try again.");
    return askLimit(m);
  }
  m.largest = value;
  say(m);
  tab(m, 15);
  say(m, "Name five things to count:");
  say(m);
  m.slot = 1;
  askSetObject(m);
}

function askSetObject(m: State1981) {
  tab(m, 20);
  write(m, ` ${m.slot}:`);
  startWord(m, "set-object");
}

/* ---------- The keyboard routine ---------- */

function startWord(m: State1981, purpose: WordPurpose) {
  write(m, ">");
  m.wait = { kind: "word", purpose, text: "" };
}

function typeIntoWord(m: State1981, wait: Extract<Wait, { kind: "word" }>, key: string, events: Event1981[]) {
  if (key === "Enter") return endWord(m, wait, events);
  if (key === "Backspace") {
    write(m, "\b");
    wait.text = wait.text.slice(0, -1);
    return;
  }
  const code = codeOfKey(key);
  if (code === null || wait.text.length >= 255) return;
  const swapped = swapCase(code);
  write(m, glyphOf(swapped));
  wait.text += String.fromCharCode(swapped);
}

function endWord(m: State1981, wait: Extract<Wait, { kind: "word" }>, events: Event1981[]) {
  const { purpose, text } = wait;
  const judged = judgeWord(text);
  events.push({ kind: "word", purpose, text, verdict: judged.verdict, ...(judged.rule ? { rule: judged.rule } : {}) });
  if (judged.verdict === "too-long") {
    write(m, "\n");
    say(m, "That one will not fit in my menory. Shorter, please.");
  }
  say(m);
  const handler = WORD_HANDLERS[purpose];
  handler(m, text, judged.verdict, events);
}

const WORD_HANDLERS: Record<WordPurpose, (m: State1981, text: string, verdict: "ok" | "nonsense" | "too-long", events: Event1981[]) => void> = {
  "set-object": (m, text, verdict) => {
    m.setObjects[m.slot] = text;
    if (verdict !== "too-long") m.slot += 1;
    if (m.slot > 5) showIntro(m);
    else askSetObject(m);
  },
  player: (m, text, verdict, events) => {
    if (verdict !== "ok") return showRules(m);
    m.player = text;
    const ok = startsWithCapital(text);
    events.push({ kind: "capital", ok });
    if (ok) return newProblem(m, events);
    say(m);
    say(m, "Names of people start with a CAPITAL letterl You are a person,");
    say(m, "so hold down SHIFT for the first letter and give it to me");
    say(m, "again:5");
    say(m);
    askPlayerNameAgain(m);
  },
  person: (m, text, verdict, events) => {
    if (verdict !== "ok") {
      if (verdict === "nonsense") {
        say(m, `Hmm. "${text}" does not look like anyone's name.`);
        say(m, "One more go.");
      }
      return askPerson(m);
    }
    m.person = text;
    const ok = startsWithCapital(text);
    events.push({ kind: "capital", ok });
    if (ok) return askPronoun(m);
    say(m, "A person's name begins with a capital.");
    say(m, "Use SHIFT and try once more.");
    askPerson(m);
  },
  sex: (m, text, _verdict, events) => {
    if (text !== "he" && text !== "she") {
      say(m, `Only "he" or "she" will do, and "${text}" is neither.`);
      say(m, "Again, please.");
      return askPronoun(m);
    }
    m.pronoun = text;
    m.possessive = text === "he" ? "his " : "her ";
    events.push({ kind: "person", name: m.person, pronoun: m.pronoun });
    chooseNumbers(m, events);
  },
  object: (m, text, verdict, events) => {
    if (verdict === "nonsense") {
      say(m);
      say(m, `"${text}" is new to me, I am afraid.`);
      say(m, "Try another word...");
    }
    if (verdict !== "ok") return askObject(m);
    keepObject(m, text, events);
  },
};

/* ---------- The first screens ---------- */

function showIntro(m: State1981) {
  banner(m);
  say(m, "  Story problems are about to be written, and you are both the cast");
  say(m, "and the props. Expect questions about who and what goes into them.");
  showRules(m);
}

/** Lines 1310 to 1340: the rules and the wait for Enter, which a rejected name sends the player back to. */
function showRules(m: State1981) {
  say(m);
  say(m, "  Anything over 16 characters is turned away, and so is anything");
  write(m, "the program cannot ");
  say(m, "make words of.");
  say(m);
  say(m, "   Press ENTER to begin.");
  m.wait = { kind: "intro" };
}

function askPlayerName(m: State1981) {
  banner(m);
  askPlayerNameAgain(m);
}

function askPlayerNameAgain(m: State1981) {
  write(m, "Your name, please?  ");
  startWord(m, "player");
}

function askPerson(m: State1981) {
  write(m, "Who is in this one? Give me a name.  ");
  startWord(m, "person");
}

function askPronoun(m: State1981) {
  write(m, `Does ${m.person} go by he or she?   `);
  startWord(m, "sex");
}

function askObject(m: State1981) {
  write(m, "Name a thing for this one.   ");
  startWord(m, "object");
}

/* ---------- A problem ---------- */

/** Lines 1410 to 1440: pick the sum, and a one-in-three chance of asking for a new person. */
function newProblem(m: State1981, events: Event1981[]) {
  m.code = 0;
  m.op = Math.floor(single(scaled(m.operations, draw(m)) + 1)) as Op;
  const asksNames = Math.floor(scaled(3, draw(m))) + 1 === 1;
  events.push({ kind: "turn", op: m.op, asksNames });
  if (asksNames) askPerson(m);
  else chooseNumbers(m, events);
}

/** Lines 1520 to 1600. Every operation draws a first number; multiplication and division draw it again, smaller. */
function chooseNumbers(m: State1981, events: Event1981[]) {
  const { largest, op } = m;
  m.n1 = Math.floor(single(scaled(largest, draw(m)) + 1));
  if (op === 1) m.n2 = Math.floor(scaled(largest, draw(m)));
  else if (op === 2) m.n2 = Math.floor(scaled(m.n1, draw(m)));
  else {
    m.n1 = Math.floor(single(single(largest / 2) * draw(m)));
    m.n2 = Math.floor(single(single(largest / 3) * draw(m)));
    if (m.n2 === 0) m.n2 = 1;
    if (op === 4) m.n1 *= m.n2;
  }
  pickObject(m, events);
}

/** Lines 3130 to 3270: twenty rolls, most of them somewhere other than where the table meant. */
function pickObject(m: State1981, events: Event1981[]) {
  const roll = Math.floor(single(1 + scaled(20, draw(m))));
  events.push({ kind: "pick", roll });
  if (roll <= 16 && roll % 4 === 1) return askObject(m);
  if (roll <= 16 && roll % 4 === 3) {
    m.object = m.setObjects[1 + Math.floor(scaled(5, draw(m)))];
    return tellStory(m, events);
  }
  m.object = FIXED_OBJECTS[roll] ?? FALLBACK_OBJECT;
  tellStory(m, events);
}

/** Lines 1650 to 1670: the object the player gave is used, and stored where the list is read from only four times in five. */
function keepObject(m: State1981, text: string, events: Event1981[]) {
  draw(m);
  m.object = text;
  const slot = Math.floor(scaled(5, draw(m)));
  m.setObjects[slot] = text;
  events.push({ kind: "stored", slot });
  tellStory(m, events);
}

function tellStory(m: State1981, events: Event1981[]) {
  banner(m);
  write(m, "-------------------------");
  write(m, `(${shown(m.right + m.wrong + 1)})`);
  say(m, "---------------------------");
  say(m);
  composeStory(m);
  events.push({
    kind: "problem",
    number: m.right + m.wrong + 1,
    op: m.op,
    n1: m.n1,
    n2: m.n2,
    answer: m.answer,
    object: m.object,
    story: m.story,
  });
  say(m, m.first);
  say(m);
  say(m, m.second);
  askAnswer(m);
}

function askAnswer(m: State1981) {
  say(m);
  write(m, "    ");
  write(m, m.question);
  askLine(m, "answer", "");
}

/* ---------- The stories ---------- */

/** The roll that picks a story: cut for addition, rounded for the rest, where a sixth falls through to the first. */
function rollStory(m: State1981): number {
  if (m.op === 1) return Math.floor(single(1 + scaled(5, draw(m))));
  const rounded = toInteger(single(scaled(5, draw(m)) + 1));
  return rounded === 6 ? 1 : rounded;
}

function composeStory(m: State1981) {
  const { op } = m;
  m.story = rollStory(m);
  if (op === 1) addition(m);
  else if (op === 2) subtraction(m);
  else if (op === 3) multiplication(m);
  else division(m);
  const asksDirectly = op === 4 && m.story >= 3;
  m.question = asksDirectly ? `How many ${m.question}` : `How many ${m.object}s ${m.question} have now`;
}

function addition(m: State1981) {
  const { n1, n2, person: p, pronoun: sx, possessive: ps, object: ob, player } = m;
  m.answer = n1 + n2;
  const things = `${n1} ${plural(n1, ob)}`;
  if (m.story === 1) {
    m.first = `${p} is heading to the market stall today,\nso ${sx} carries ${things} in a basket.`;
    m.second = `Beside the road, ${sx} finds ${n2} more lying in the grass.`;
    m.clue = `${sx} takes ${n1}, then finds ${n2}`;
    m.question = `does ${p}`;
  } else if (m.story === 2) {
    m.first = `The shelf in your room holds ${things}.`;
    m.second = `${p} drops by with ${n2} more for you.`;
    m.clue = `you own ${n1}, then you are handed ${n2}`;
    m.question = "do you";
  } else if (m.story === 3) {
    m.first = `On Monday, ${p} set up a little workshop that turns out ${ob}s.\nBy evening it had made ${things}.`;
    m.second = `On Tuesday, ${sx} ran it again and got ${n2} more.`;
    m.clue = `${sx} made ${n1}, then makes ${n2}`;
    m.question = `does ${sx}`;
  } else if (m.story === 4) {
    m.first = `Last night,${p} picked up ${things} at the market.`;
    m.second = `This morning ${sx} went back and bought ${n2} more.`;
    m.clue = `${sx} bought ${n1}, then buys ${n2}`;
    m.question = `does ${p}`;
  } else {
    m.first = `Early today,${p} turned out ${ps}coat pockets and found ${things}.`;
    m.second = `Later, ${sx} won another ${n2} from ${player} (that is you) in a game.`;
    m.clue = `${p} found ${n1}, then won ${n2}`;
    m.question = `does ${sx}`;
  }
}

function subtraction(m: State1981) {
  const { n1, n2, person: p, pronoun: sx, possessive: ps, object: ob } = m;
  m.answer = n1 - n2;
  const things = `${n1} ${plural(n1, ob)}`;
  if (m.story === 1) {
    m.first = `${p} was given ${things} for ${ps}birthday.`;
    m.second = `By Sunday, ${sx} had lost ${n2} of them.`;
    m.clue = `${p} got ${n1}, then ${n2} are lost`;
    m.question = `does ${sx}`;
  } else if (m.story === 2) {
    m.first = `At craft club you made ${things}\nand packed them all in your bag.`;
    m.second = `On the bus home, you gave ${n2} of them to ${p}.`;
    m.clue = `you make ${n1}, then give away ${n2}`;
    m.question = "do you";
  } else if (m.story === 3) {
    m.first = `${p} balanced ${things} on a tray.`;
    m.second = `At the top of the stairs, ${sx} stumbled and ${n2} of them\nwent flying.`;
    m.clue = `${sx} had ${n2} fly off.`;
    m.question = `does ${sx}`;
  } else if (m.story === 4) {
    m.first = `${p} kept ${things} in a shoebox under ${ps}bed.`;
    m.second = `Bill, ${ps}big brother, borrowed ${n2} of them without asking.`;
    m.clue = `${p} kept ${n1} but Bill borrowed ${n2}`;
    m.question = `does ${p}`;
  } else {
    m.first = `${p} handed you ${things}, since ${sx} had more than enough.`;
    m.second = `Later you mislaid the lot, felt bad, and gave\n${n2} back.`;
    m.clue = `${p} gave you ${n1}, you gave back ${n2}`;
    m.question = "do you";
  }
}

function multiplication(m: State1981) {
  const { n1, n2, person: p, pronoun: sx, possessive: ps, object: ob } = m;
  m.answer = n1 * n2;
  const counted = (word: string) => `${n1} ${plural(n1, word)}`;
  if (m.story === 1) {
    m.first = `A parcel service delivers ${counted("carton")} from ${p}.`;
    m.second = `Every carton has ${n2} ${plural(n2, ob)} inside.`;
    m.clue = `${counted("carton")} ... ${n2} in each carton`;
    m.question = "do you";
  } else if (m.story === 2) {
    m.first = `${p} collected ${counted("raffle slip")}.`;
    m.second = `At the stall, ${sx} swapped each slip for ${n2} ${plural(n2, ob)}.`;
    m.clue = `${n1}slip${n1 === 1 ? "" : "s"} ... ${n2} for each slip`;
    m.question = `does ${sx}`;
  } else if (m.story === 3) {
    m.first = `A shiny soucer lands on the lawn and leaves ${counted("glass ball")}.`;
    m.second = `${p} cracks them open, and ${n2} ${plural(n2, ob)} tumble${n2 === 1 ? "s" : ""} out of each.`;
    m.clue = `${n1} ball ... ${n2} in every one`;
    m.question = "do you";
  } else if (m.story === 4) {
    m.first = `Digging in the garden, ${p} unearthed ${counted("tin")} packed with ${ob}s.`;
    m.second = n2 === 1 ? `Each tin held 1   ${ob}.` : `Each tin held ${n2} ${ob}s.`;
    m.clue = `${n1} tin ... ${n2} in each tin`;
    m.question = `does ${sx}`;
  } else {
    m.first = `${p} counted ${counted("burrow")} in ${ps}paddock.`;
    m.second = `Every burrow had ${n2} ${plural(n2, ob)} tucked inside.`;
    m.clue = `${counted("burrow")} ... ${n2} in each burrow`;
    m.question = `does ${p}`;
  }
}

/** Division: the story first adds the share to the total, so the person who hands it out counts as a sharer too. */
function division(m: State1981) {
  const { person: p, pronoun: sx, possessive: ps, object: ob } = m;
  m.answer = Math.round(m.n1 / m.n2);
  if (m.story === 1) {
    m.n1 += m.answer;
    m.answer = Math.round(m.n1 / (m.n2 + 1));
    m.first = `${p} opened a sack holding ${m.n1}  ${plural(m.n1, ob)}.`;
    m.second = `At the weekend, ${sx} divided them with ${ps}${m.n2} ${plural(m.n2, "cousin")}.`;
    m.clue = "every person gets";
    m.n2 += 1;
    m.question = "does each one";
  } else if (m.story === 2) {
    m.n1 += m.answer;
    m.answer = Math.round(m.n1 / (m.n2 + 1));
    m.first = `${p}'s aunt leaves a hamper on your doorstep, with ${m.n1}\n${ob}s inside.`;
    m.second = `You split them with ${m.n2} friends at a picnic.`;
    m.clue = "each friend gets";
    m.n2 += 1;
    m.question = "does each or you";
  } else if (m.story === 3) {
    m.object = "seeds";
    m.first = `${p} bought a pouch containing ${m.n1} ${plural(m.n1, "seed")}`;
    m.second = `In the vegetable bed, ${sx} drops ${m.n2} ${plural(m.n2, "seed")} into every hole.`;
    m.clue = `holes ${p} needs`;
    m.question = `holes does ${p} need`;
  } else if (m.story === 4) {
    m.first = `${p} spent ${m.n1} ${plural(m.n1, "day")} making ${ob}s by hand.`;
    m.second = `By the end, ${sx} had finished just ${m.n2}..`;
    m.clue = "days for each one";
    m.question = ` days does ${p} need for 1 ${ob}`;
  } else {
    m.first = `You and ${p} trapped ${m.n1} ${plural(m.n1, ob)} over the weekend.`;
    m.second = `You set out ${m.n2} ${plural(m.n2, "snare")}.`;
    m.clue = "each snare caught (on average)";
    m.question = "(on average) did each snare catch";
  }
}


/* ---------- A right answer, a wrong one, and the hints ---------- */

function judgeAnswer(m: State1981, typed: number, events: Event1981[]) {
  events.push({ kind: "try", typed, answer: m.answer });
  if (typed === m.answer) return rightAnswer(m, events);
  m.wrong += 1;
  events.push({ kind: "wrong", wrong: m.wrong, unassisted: m.unassisted });
  say(m);
  tab(m, 10);
  write(m, " ** NOT QUITE ** CARE FOR A HAND ? ");
  m.wait = { kind: "wrong-key" };
}

function rightAnswer(m: State1981, events: Event1981[]) {
  m.unassisted = 0;
  events.push({ kind: "right" });
  say(m);
  say(m, `Spot on, ${m.player}.`);
  m.right += 1;
  events.push({ kind: "solved", right: m.right });
  write(m, `That makes${shown(m.right)}`);
  say(m, m.right === 1 ? "in the bag." : "in the bag so far.");
  say(m);
  write(m, "---- ENTER: the next problem ---- ");
  say(m, "any other key: stop ----");
  m.wait = { kind: "next" };
}

/** Line 1690: only a capital N declines the help; every other key, a small n included, accepts it. */
function answerHelpOffer(m: State1981, key: string, events: Event1981[]) {
  echoKey(m, key);
  if (key !== "N") {
    events.push({ kind: "help-accepted" });
    say(m, "  ...OKay:");
    return askFirstNumber(m);
  }
  m.unassisted += 1;
  events.push({ kind: "unassisted", count: m.unassisted });
  if (m.unassisted === 3) {
    say(m);
    say(m, "That is your three trys without help. Here comes some.");
    return askFirstNumber(m);
  }
  m.wrong -= 1;
  say(m);
  say(m, "*".repeat(44));
  askAnswer(m);
}

function askFirstNumber(m: State1981) {
  askLine(m, "help-start", "   Which number comes first in the problem");
}

function judgeFirstNumber(m: State1981, typed: number, events: Event1981[]) {
  const ok = typed === m.n1;
  events.push({ kind: "help-step", step: "start", typed, ok });
  if (ok) return askSecondNumber(m);
  m.code += 1;
  say(m, "Not that one. Read tie first part once more:");
  say(m, "   ");
  askFirstNumber(m);
}

function askSecondNumber(m: State1981) {
  askLine(m, "help-second", "   And the number that goes with it");
}

function judgeSecondNumber(m: State1981, typed: number, events: Event1981[]) {
  const ok = typed === m.n2;
  events.push({ kind: "help-step", step: "second", typed, ok });
  if (ok) return askOperation(m);
  m.code += 10;
  say(m, "Not that one. Read the second part again:");
  say(m, `    ${m.second}`);
  askSecondNumber(m);
}

/** Lines 1780 to 1820: the list of operations stops where the player's own limit does. */
function askOperation(m: State1981) {
  write(m, "   How do you combine them: add");
  if (m.operations >= 2) write(m, ", subtract");
  if (m.operations >= 3) write(m, ",\n      multiply");
  if (m.operations >= 4) write(m, ",or divide");
  say(m, "?");
  m.wait = { kind: "operation-key" };
}

const OPERATION_KEYS: Record<string, { op: Op; rest: string }> = {
  A: { op: 1, rest: "dd" },
  S: { op: 2, rest: "ubtract" },
  M: { op: 3, rest: "ultiply" },
  D: { op: 4, rest: "ivide" },
};

function chooseHelpOperation(m: State1981, key: string, events: Event1981[]) {
  // On an addition problem a Y is read as an A: the one key the program quietly lets stand in for another.
  if (m.op === 1 && key === "Y") write(m, "A");
  else echoKey(m, key);
  const picked = m.op === 1 && key === "Y" ? OPERATION_KEYS.A : OPERATION_KEYS[key];
  if (!picked) {
    write(m, "\b");
    return;
  }
  say(m, picked.rest);
  const ok = picked.op === m.op;
  events.push({ kind: "help-step", step: "operation", typed: picked.op, ok });
  if (ok) return showSum(m);
  m.code += picked.op * 100;
  explainOperation(m);
}

function explainOperation(m: State1981) {
  const { n1, n2, clue } = m;
  write(m, "No. This problem calls for ");
  if (m.op === 1) {
    say(m, " adding.");
    say(m, `Clue: ${clue} more.`);
    write(m, "Does that not sound like an addition");
  } else if (m.op === 2) {
    say(m, " subtracting.");
    say(m, `Key words: ${clue}`);
    say(m, "So it is a subtraction, is it not");
  } else if (m.op === 3) {
    say(m, " multiplying.");
    say(m, `The phrase "${clue}" gives it away.`);
    say(m, "Equal groups, and you want the total: ");
    write(m, "would multiplying not be quicker");
  } else {
    say(m, "dividing.");
    say(m, `You want to know how many ${clue},`);
    write(m, `so you share${shown(n1)}out among${shown(n2)}groups ... agreed`);
  }
  askLine(m, "help-confirm", "");
}

function confirmHelp(m: State1981, typed: string, events: Event1981[]) {
  const ok = typed.startsWith("Y");
  events.push({ kind: "help-step", step: "confirm", ok });
  if (!ok) say(m, `Well, ${m.player}, I am afraid the answer is yes.`);
  showSum(m);
}

/** Lines 2030 to 2090: the sum again, worked out afresh from the numbers the story left behind. */
function showSum(m: State1981) {
  write(m, `  Work it out:  ${shown(m.n1)}`);
  const { op, n1, n2 } = m;
  m.answer = op === 1 ? n1 + n2 : op === 2 ? n1 - n2 : op === 3 ? n1 * n2 : Math.round(n1 / n2);
  write(m, `${SIGNS[op - 1]} `);
  write(m, `${shown(n2)}= ?`);
  m.wait = { kind: "digits", text: "", ended: false, first: true };
}

/**
 * Lines 2090 to 2130, which read an answer one key at a time. A first key of
 * Enter is printed and read as the answer, but the routine still waits for one
 * more key before it lets go; that key is thrown away.
 */
function typeDigit(m: State1981, wait: Extract<Wait, { kind: "digits" }>, key: string, events: Event1981[]) {
  const isDigit = /^\d$/.test(key);
  if (!isDigit && key !== "Enter") return;
  if (wait.first) {
    wait.first = false;
    wait.ended = key === "Enter";
    echoKey(m, key);
    wait.text = charOf(key);
    return;
  }
  if (key === "Enter") wait.ended = true;
  if (wait.ended) return finishDigits(m, wait.text, events);
  wait.text += key;
  write(m, key);
}

function finishDigits(m: State1981, text: string, events: Event1981[]) {
  const value = valueOfDigits(text);
  if (value === "overflow") return crash(m, 2130, events);
  events.push({ kind: "final", typed: value, answer: m.answer });
  if (value === m.answer) {
    say(m);
    write(m, "Yes, there you go!");
  } else {
    say(m);
    say(m);
    write(m, "   Your ");
    write(m, ["addition ", "subtraction ", "multiplication ", "division "][m.op - 1]);
    m.code += m.op * 1000;
    say(m, " facts could use some practice. ");
    say(m, `The answer was${shown(m.answer)}`);
  }
  events.push({ kind: "help-end", code: m.code, right: m.right, wrong: m.wrong });
  m.wait = { kind: "delay", ms: PAUSE_AFTER_HELP_MS, then: "record" };
}

/* ---------- Keeping the record, and the inventory ---------- */

/** Lines 2290 to 2380. */
function recordProblem(m: State1981, events: Event1981[]) {
  const sign = SIGNS[m.op - 1];
  const gap = " ".repeat(Math.max(0, 20 - m.object.length));
  events.push({ kind: "record", row: m.row, n1: m.n1, sign, n2: m.n2, answer: m.answer, code: m.code, object: m.object });
  let line = `${m.object}s :${gap}${strung(m.n1)}${sign}${strung(m.n2)} =${strung(m.answer)}`;
  if (m.code !== 0) line += `       <${strung(m.code)}`;
  m.inventory[m.row] = line;
  if (m.row === 9) {
    m.last = 9;
    return showInventory(m, events);
  }
  m.row += 1;
  say(m, "=".repeat(62));
  newProblem(m, events);
}

/** Line 2280: a key other than Enter ends the round, and the problem just answered never reaches the list. */
function quitEarly(m: State1981, events: Event1981[]) {
  events.push({ kind: "quit" });
  say(m);
  say(m, "Time to stop, you say. Fair enough.");
  m.last = m.row - 1;
  showInventory(m, events);
}

function showInventory(m: State1981, events: Event1981[]) {
  clearScreen(m);
  say(m);
  say(m, "Your inventory is comming up!");
  say(m);
  say(m, BORDER);
  for (let row = 0; row <= m.last; row += 1) say(m, m.inventory[row]);
  say(m);
  say(m, `${m.player} got${strung(m.right)} right and${strung(m.wrong)} wrong.`);
  const percent = Math.floor(single(100 * single(m.right / (m.right + m.wrong))));
  events.push({ kind: "score", right: m.right, wrong: m.wrong, percent, last: m.last });
  let verdict = `   good for${strung(percent)}%   `;
  if (percent >= 95) verdict += "very ";
  if (percent >= 90) verdict += `SPLENDID WORK, ${m.player}`;
  say(m, verdict);
  say(m, "%".repeat(53));
  say(m);
  say(m, "ENTER: another round");
  say(m, "Q: leave");
  m.wait = { kind: "more" };
}

function startAnotherRound(m: State1981, events: Event1981[]) {
  events.push({ kind: "more" });
  clearScreen(m);
  m.inventory = m.inventory.map(() => "");
  m.row = 0;
  newProblem(m, events);
}

function sayFarewell(m: State1981, events: Event1981[]) {
  events.push({ kind: "farewell" });
  say(m, `   Thanks for playing, ${m.player}.`);
  say(m, "Goodbye for now.");
  m.wait = { kind: "delay", ms: PAUSE_BEFORE_LEAVING_MS, then: "leave" };
}

/* ---------- For the screen ---------- */

/** Where the cursor sits, and whether the program is waiting for a key at all. */
export function cursorOf(state: State1981): { row: number; col: number; visible: boolean } {
  const visible = state.wait.kind !== "ended" && state.wait.kind !== "delay";
  return { row: state.screen.row, col: Math.min(state.screen.col, SCREEN_COLS - 1), visible };
}

/** True once a problem has been answered: the point from which leaving would throw a round away. */
export function roundInProgress(state: State1981): boolean {
  return state.right + state.wrong > 0;
}
