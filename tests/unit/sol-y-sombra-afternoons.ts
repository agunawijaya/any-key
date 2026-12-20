import { timingFor, ARENA_MOVES, CAPE_REACH, paceFor, type SweepJudgement } from "@/lib/sol-y-sombra/arena";
import { Corrida } from "@/lib/sol-y-sombra/corrida";
import { createRng } from "@/lib/kit/rng";
import type { FinishId, MoveId } from "@/lib/sol-y-sombra/rules";
import { TICK } from "@/lib/sol-y-sombra/rig/choreography";
import { Ring, type BeatRequest } from "@/lib/sol-y-sombra/rig/ring";
import { headingOf } from "@/lib/sol-y-sombra/rig/vec";

/*
 * Whole afternoons played straight on the rig, without a screen: the same
 * beats in the same order as `components/sol-y-sombra/play/afternoon.ts`
 * asks for them, Classic or the Arena, with a seeded player choosing the
 * moves (and, in the Arena, sweeping with a person's error). A probe sees
 * the ring after every tick. The barrier tests and the closest-approach
 * numbers in NOTES.md come from here.
 */

export type PlayStyle = "classic" | "arena";

/** Called after every tick of the ring. */
export type Probe = (ring: Ring) => void;

const MOVES: MoveId[] = ["veronica", "outside", "swirl"];
const FINISHES: FinishId[] = ["over-the-horns", "waiting"];
/** The Arena judges the sweep this long before the horns pass closest (as the afternoon does). */
const ARENA_LEAD = 0.35;

const rigSide = (side: "left" | "right") => (side === "right" ? 1 : -1);

function gaussian(rand: () => number) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
}

export function playAfternoon(seed: string, style: PlayStyle, probe: Probe, cloth = true) {
  const corrida = new Corrida(seed);
  const lean = corrida.tells.includes("hooks-right") ? -1 : 1;
  const ring = new Ring({ seed: `${seed}/ring`, crew: true, opening: "paseo", program: [], loop: false, lean, cloth });
  const player = createRng(`${seed}/player`);

  /** Runs the ring until the beat on now is over (or for `seconds`, for a beat held until something else is asked). */
  const run = (seconds = 120) => {
    const beat = ring.beatNumber;
    for (let t = 0; t < seconds / TICK && ring.beatNumber === beat && !ring.beatOver; t++) {
      ring.step();
      probe(ring);
    }
  };
  const play = (beat: BeatRequest, seconds?: number) => {
    ring.request(beat);
    run(seconds);
  };

  /** Down after a goring: the crew draw the bull off while the player decides; then up again, or helped off. */
  const down = (serious: boolean) => {
    if (serious) {
      play({ kind: "down", seconds: 2.5 });
      play({ kind: "helped-off", serious: true });
      return false;
    }
    play({ kind: "down" }, 2 + player.float() * 4);
    if (player.float() < 0.15) {
      corrida.retire();
      play({ kind: "helped-off", serious: false });
      return false;
    }
    corrida.carryOn();
    play({ kind: "rise" });
    return true;
  };

  const arenaPass = (move: MoveId) => {
    play({ kind: "site" });
    const number = corrida.passes + 1;
    ring.request({ kind: "pass", pass: move, side: rigSide(corrida.nextSide), paw: number === 1, outcome: "clean" });
    const act = ring.passing!;
    const ideal = act.closestTick * TICK - ARENA_LEAD;
    const deadline = (act.startTick + act.pass.contactTick) * TICK - 0.03;
    const swept = ideal + gaussian(player.float) * 0.09;
    while (ring.time < Math.min(swept, deadline)) {
      ring.step();
      probe(ring);
    }
    const window = paceFor(number).window * ARENA_MOVES[move].window;
    const error = swept <= deadline ? swept - ideal : Infinity;
    const judgement: SweepJudgement = !Number.isFinite(error) ? "none" : error < -window ? "early" : error > window ? "late" : "good";
    const result = corrida.makePass(move, timingFor(judgement, error, window, CAPE_REACH, 0.8), 0);
    if (result.outcome === "gored") ring.amendPass("gored");
    run();
    return result;
  };

  play({ kind: "paseo" });
  play({ kind: "bull-enters" });
  play({ kind: "crew-work" });

  let standing = true;
  const passes = 3 + Math.floor(player.float() * 4);
  while (standing && corrida.phase === "pass" && corrida.passes < passes) {
    const move = MOVES[Math.floor(player.float() * MOVES.length)];
    let result;
    if (style === "arena") result = arenaPass(move);
    else {
      result = corrida.makePass(move);
      play({ kind: "site" });
      play({ kind: "pass", pass: move, side: rigSide(result.side), paw: corrida.passes === 1, outcome: result.outcome });
    }
    if (result.outcome === "gored") standing = down(result.serious);
  }

  if (standing && corrida.phase === "pass") corrida.beginTruth();
  while (standing && corrida.phase === "truth") {
    const finish = FINISHES[Math.floor(player.float() * FINISHES.length)];
    const result = corrida.tryFinish(finish, style === "arena" ? 0.6 + player.float() * 0.7 : 1);
    play({ kind: "site", distance: 7.5 });
    play({ kind: "pass", pass: finish, side: -1, outcome: result.outcome === "rests" ? "rests" : result.outcome === "gored" ? "gored" : "clean" });
    if (result.outcome === "rests") {
      play({ kind: "salute", seconds: 3.6, facing: headingOf(ring.matador.feet.finalCentre()) + Math.PI });
    } else if (result.outcome === "gored") standing = down(result.serious);
    else if (corrida.ending === "returned") play({ kind: "bull-leaves" });
  }

  const verdict = corrida.decide();
  if (corrida.ending === "rested") play({ kind: "bull-leaves" });
  if (corrida.ending === "rested" || corrida.ending === "returned") {
    if (verdict.tier === 0) play({ kind: "leave" });
    else play({ kind: "bow", facing: headingOf(ring.matador.feet.finalCentre()) + Math.PI });
    if (verdict.tier === 2) play({ kind: "lap" });
  }
  return { ring, corrida };
}
