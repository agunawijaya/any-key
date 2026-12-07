import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { sceneOf } from "@/components/flipwire/play/scene";
import { STYLES } from "@/components/flipwire/styles";
import { campaignBoardById } from "@/lib/flipwire/campaign";
import { press, startMachine } from "@/lib/flipwire/machine";
import { classicCircuit } from "@/lib/flipwire/wiring";

/*
 * Styles only draw. The same seeded board, played the same way, must show
 * the same lamps lit in every style; and drawing never touches the machine.
 */

function lampsIn(markup: string) {
  const seen = new Map<string, string>();
  for (const [, label, lit] of markup.matchAll(/data-switch="([^"]+)"[^>]*?data-lit="([01])"/g)) seen.set(label, lit);
  return [...seen.entries()].sort();
}

function playedScene(circuit: ReturnType<typeof classicCircuit>, presses: number[]) {
  let m = startMachine(circuit);
  const times: number[] = [];
  presses.forEach((s, k) => {
    m = press(m, s);
    times.push(k * 1000);
  });
  const frozen = JSON.stringify(m);
  const scene = sceneOf(m, times, { title: "FLIPWIRE", subtitle: "TEST", target: 12, targetLabel: "STANDARD", autoMark: "proven", pencil: [{ from: 0, to: 3 }] });
  return { m, frozen, scene };
}

describe("Flipwire styles", () => {
  const boards = [
    { name: "a Classic row with its ghost", circuit: classicCircuit("styles-test"), presses: [1, 4, 4, 7] },
    { name: "a Hidden Circuits web", circuit: campaignBoardById("webs-2")!, presses: [0, 4, 8] },
    { name: "a mixed board with visible wiring and an echo", circuit: campaignBoardById("mixed-5")!, presses: [0, 0, 3] },
  ];

  for (const board of boards) {
    it(`every style shows the same lamps on ${board.name}`, () => {
      const { m, frozen, scene } = playedScene(board.circuit as ReturnType<typeof classicCircuit>, board.presses);
      const expected = board.circuit.switches.map((s, i) => [s.label, m.lamps[i] ? "1" : "0"]).sort();
      const ready = STYLES.filter((s) => s.Board);
      expect(ready.map((s) => s.id)).toEqual(["brass", "neon", "lanterns", "glow-sea"]);
      for (const style of ready) {
        const Board = style.Board!;
        for (const dark of [false, true]) {
          const markup = renderToStaticMarkup(createElement(Board, { scene, time: 5000, dark, reducedMotion: false, inert: true }));
          expect(lampsIn(markup), `${style.id} ${dark ? "dark" : "light"}`).toEqual(expected);
        }
      }
      expect(JSON.stringify(m)).toBe(frozen);
    });
  }
});
