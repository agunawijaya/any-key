import { describe, expect, it } from "vitest";
import { addHeads, binaryDigits, cardNumbers, cardsHolding, mindCardsEngine } from "@/lib/great-remainder/mind-cards";
import { balancedDigits, deal, columnOf, gather, middlePlace, placeAfter, slotsFor, twentyOneEngine, MIDDLE_SLOT } from "@/lib/great-remainder/twenty-one";
import { CHAIN_1978, formula1978, fraction, readFraction, runChain, show, staysWhole1978, undo, undoInWrongOrder } from "@/lib/great-remainder/undo";
import { basicPrint, UndoMachine1978 } from "@/lib/great-remainder/undo-1978";

/*
 * Acts two, three and four (prompt 05b): the mathematics each trick rests
 * on, and the 1978 Undo program's golden behaviours.
 */

describe("Mind Cards", () => {
  it("the 1-card holds the odd numbers and the 32-card holds 32 to 63", () => {
    expect(cardNumbers(0)).toEqual(Array.from({ length: 32 }, (_, i) => 2 * i + 1));
    expect(cardNumbers(5)).toEqual(Array.from({ length: 32 }, (_, i) => 32 + i));
  });

  it("45 is on the 1, 4, 8 and 32 cards, and their heads add back to 45", () => {
    expect(cardsHolding(45)).toEqual([0, 2, 3, 5]);
    expect(addHeads([0, 2, 3, 5])).toBe(45);
    expect(binaryDigits(45)).toEqual([1, 0, 1, 1, 0, 1]);
  });

  it("every number from 1 to 127 comes back from seven cards", () => {
    for (let n = 1; n <= 127; n++) expect(addHeads(cardsHolding(n, 7))).toBe(n);
  });

  it("calls a reply one card out close", () => {
    const given = { cards: 6, chosen: [0, 2, 3, 5] };
    expect(mindCardsEngine.judge(given, 45, 45)).toEqual({ correct: true });
    expect(mindCardsEngine.judge(given, 45, 41).near).toBe(true);
    expect(mindCardsEngine.judge(given, 45, 12).near).toBe(false);
  });
});

describe("The Undo Machine", () => {
  it("brings every start from -50 to 200 home through the 1978 chain run backwards", () => {
    for (let start = -50; start <= 200; start++) {
      const result = runChain(fraction(start), CHAIN_1978).at(-1)!;
      expect(undo(result, CHAIN_1978)).toEqual(fraction(start));
      expect(formula1978(result.n / result.d)).toBeCloseTo(start, 9);
    }
  });

  it("keeps only 22, 47, 72 and 97 whole all the way, of 1 to 100", () => {
    expect(Array.from({ length: 100 }, (_, i) => i + 1).filter(staysWhole1978)).toEqual([22, 47, 72, 97]);
    expect(runChain(fraction(22), CHAIN_1978).map(show)).toEqual(["22", "25", "5", "40", "8", "13", "12"]);
    expect(runChain(fraction(7), CHAIN_1978).map(show)).toEqual(["7", "10", "2", "16", "3.2", "8.2", "7.2"]);
  });

  it("reads typed answers exactly, decimal commas and fractions included", () => {
    expect(readFraction("7.2")).toEqual(fraction(36, 5));
    expect(readFraction("7,2")).toEqual(fraction(36, 5));
    expect(readFraction("36/5")).toEqual(fraction(36, 5));
    expect(readFraction("−3")).toEqual(fraction(-3));
    expect(readFraction("7.2.1")).toBeNull();
  });

  it("knows the apprentice's favourite slip: undoing in the wrong order", () => {
    const chain = [
      { op: "+" as const, by: 3 },
      { op: "×" as const, by: 2 },
    ];
    // 5 → 8 → 16; undone in the wrong order: 16 − 3 = 13, ÷ 2 = 6.5.
    expect(show(undoInWrongOrder(fraction(16), chain))).toBe("6.5");
  });
});

describe("the 1978 Undo program, golden", () => {
  const play = (replies: string[]) => {
    const machine = new UndoMachine1978();
    const said = machine.take();
    for (const reply of replies) {
      machine.submit(reply);
      said.push(...machine.take());
    }
    return { machine, kinds: said.map((h) => h.kind), said };
  };

  it("runs the trick whatever the opening reply", () => {
    expect(play(["no thanks"]).kinds).toEqual(["title", "ready", "shrugged", "instructions", "ask-result"]);
  });

  it("guesses with the chain undone in single precision, printed to six figures", () => {
    const { said } = play(["YES", "7.2"]);
    const guess = said.find((h) => h.kind === "guess");
    expect(guess?.kind === "guess" && basicPrint(guess.value)).toBe("7");
  });

  it("stops at the missing line 500 when told YES", () => {
    const { machine, said } = play(["YES", "12", "YES"]);
    expect(said).toContainEqual({ kind: "missing-line", from: 130, to: 500 });
    expect(machine.phase).toBe("stopped");
  });

  it("never checks the start it is given, and strikes with lightning on a second no", () => {
    const { machine, kinds } = play(["YES", "12", "NO", "50", "no"]);
    expect(kinds.slice(-5)).toEqual(["working", "believe", "lightning", "parting", "stopped"]);
    expect(machine.strikes).toBe(1);
  });
});

describe("21 Cards", () => {
  it("puts any card of 21 in the middle after three deals", () => {
    for (let start = 0; start < 21; start++) {
      let pile = Array.from({ length: 21 }, (_, card) => card);
      for (let d = 0; d < 3; d++) pile = gather(deal(pile), columnOf(pile, start), MIDDLE_SLOT);
      expect(pile.indexOf(start)).toBe(middlePlace(21));
    }
  });

  it("levels one balanced base-three digit per deal", () => {
    // Place 0 of 21 is 10 above the middle: above, level, above.
    expect(balancedDigits(-10)).toEqual([-1, 0, -1]);
    expect(balancedDigits(placeAfter(0, [MIDDLE_SLOT], 21) - 10)).toEqual([0, -1, 0]);
  });

  it("sends a card of 27 to any place by Gergonne's slots", () => {
    // The 20th card is place 19 = 201 in base three: middle, top, bottom.
    expect(slotsFor(19)).toEqual([1, 0, 2]);
    for (let start = 0; start < 27; start++) expect(placeAfter(start, slotsFor(19), 27)).toBe(19);
  });

  it("judges an apprentice by where the card really lands", () => {
    const given = { size: 21, pile: Array.from({ length: 21 }, (_, c) => c), secret: 4, target: null };
    expect(twentyOneEngine.judge(given, { slots: [1, 1, 1], place: 10 }, { slots: [1, 1, 1], place: 10 }).correct).toBe(true);
    expect(twentyOneEngine.judge(given, { slots: [1, 1, 1], place: 10 }, { slots: [1, 1, 1], place: 11 }).correct).toBe(false);
  });
});
