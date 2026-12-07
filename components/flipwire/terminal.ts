/*
 * The 1970s terminal's conversation: the original's rules from
 * lib/flipwire/original.ts, printed line by line as a teletype would. Every
 * word here is new; the numbers, the order of things and the quirks are the
 * program's own.
 */

import { createRng } from "@/lib/kit/rng";
import { isLineSolved, nextPuzzle, newPuzzle, type OriginalGame, praised, PRAISE_LIMIT, pressOriginal, readEntry, resetLine, TEN } from "@/lib/flipwire/original";

export type DeskMode = "number" | "again" | "done";

export const PROMPTS: Record<DeskMode, string> = { number: "WHICH NUMBER? ", again: "ANOTHER LINE (Y/N)? ", done: "PRESS RETURN TO START AGAIN " };

export type DeskEvent = { solved?: { praised: boolean }; subscript?: boolean };

const HEADER = Array.from({ length: TEN }, (_, i) => String(i + 1)).join(" ");
const rowOf = (game: OriginalGame) => game.slots.slice(1).join(" ");

export class Desk1970s {
  lines: string[] = [];
  mode: DeskMode = "number";
  game: OriginalGame;
  /** True once a press has been made in the current line: leaving would lose it. */
  started = false;
  private rng = createRng(`flipwire/terminal/${Date.now()}`);

  constructor() {
    this.game = newPuzzle(this.drawQ());
    this.greet();
  }

  private drawQ() {
    // The program's own RND(1): a fraction strictly between 0 and 1.
    return Math.fround(this.rng.float() || 0.5);
  }

  private say(...lines: string[]) {
    this.lines.push(...lines);
  }

  private greet() {
    this.say(
      "                          FLIPWIRE  (1978 RULES)",
      "",
      "MAKE THIS LINE:      X X X X X X X X X X",
      "LOOK LIKE THIS:      O O O O O O O O O O",
      "",
      "TYPE A POSITION FROM 1 TO 10. SOME POSITIONS CHANGE ONE",
      "LETTER, OTHERS CHANGE TWO. TYPE 0 TO PUT THE X'S BACK,",
      "OR 11 FOR A FRESH PUZZLE.",
      "",
    );
    this.showLine("HERE IS YOUR LINE.");
  }

  private showLine(caption?: string) {
    if (caption) this.say(caption, "");
    this.say(HEADER, rowOf(this.game), "");
  }

  restart() {
    this.lines = [];
    this.mode = "number";
    this.game = nextPuzzle(this.game, this.drawQ());
    this.started = false;
    this.greet();
  }

  submit(raw: string): DeskEvent {
    const text = raw.trim();
    this.lines.push(PROMPTS[this.mode] + text);
    if (this.mode === "done") {
      this.restart();
      return {};
    }
    if (this.mode === "again") {
      if (text.toUpperCase().startsWith("N")) {
        this.say("", "THE LAMPS GO OUT. SO LONG.", "");
        this.mode = "done";
      } else {
        this.say("");
        this.game = nextPuzzle(this.game, this.drawQ());
        this.started = false;
        this.mode = "number";
        this.showLine("A NEW LINE, NEW WIRING.");
      }
      return {};
    }
    // The program read a number; anything it can't read counts as zero.
    const value = text === "" ? 0 : Number(text);
    const entry = readEntry(Number.isNaN(value) ? 0 : value);
    switch (entry.kind) {
      case "illegal":
        this.say("NOT A POSITION I KNOW. TRY AGAIN.");
        return {};
      case "subscript":
        this.say("", "?SUBSCRIPT OUT OF RANGE IN 400", "", "(IN 1978 THE PROGRAM STOPPED DEAD RIGHT HERE.", " THIS TERMINAL IS MORE FORGIVING: CARRY ON.)", "");
        return { subscript: true };
      case "new-puzzle":
        this.game = nextPuzzle(this.game, this.drawQ());
        this.started = false;
        this.say("");
        this.showLine("A NEW LINE, NEW WIRING.");
        return {};
      case "reset":
        this.game = resetLine(this.game);
        this.say("");
        this.showLine("X'S BACK IN PLACE. YOUR COUNT STANDS.");
        return {};
      case "press": {
        this.game = pressOriginal(this.game, entry.n).game;
        this.started = true;
        this.say(HEADER, rowOf(this.game), "");
        if (!isLineSolved(this.game)) return {};
        const good = praised(this.game);
        this.say(
          good ? `ALL O'S IN ${this.game.count} TRIES. A FINE PIECE OF WIRING.` : `ALL O'S, BUT IT TOOK ${this.game.count} TRIES. ${PRAISE_LIMIT} OR FEWER IS THE MARK.`,
          "",
        );
        this.mode = "again";
        this.started = false;
        return { solved: { praised: good } };
      }
    }
  }
}
