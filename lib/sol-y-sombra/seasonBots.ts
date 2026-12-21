import { createRng } from "@/lib/kit/rng";
import { newPass, paceFor, stepPass } from "./arena";
import { ArenaBot, botTruth, HUMAN } from "./arenaBot";
import { escapeFactor, recorteTiming, sweepFactor, WINDOWS } from "./arenaTimings";
import { BOTS } from "./bots";
import type { BullBill } from "./bulls";
import type { Outcome } from "./career";
import { Contest, CONTEST_MOVE_LIST } from "./contest";
import { Corrida, type Phase } from "./corrida";
import { Course, RASET_LIST, type RasetId } from "./course";
import type { PlayStyleId } from "./playStyles";
import type { RecorteMove } from "./rig/recortes";
import type { Goal } from "./season";
import type { TraditionId } from "./traditions";
import type { Work } from "./rules";

/*
 * Players made of rules for the Course Camarguaise and the Recortes, and a
 * runner that plays any afternoon of the season with them, in Classic or in
 * the Arena (where each press lands a person's error away from the right
 * moment). The check script plays every Career event and the Daily with
 * them to prove each one can be won. They see only what the cards show.
 */

/** A good raseteur: the line whose snatch is worth most against the risk of a catch, careful once shaken. */
export function chooseRaset(c: Course): RasetId {
  const fear = c.catches > 0 ? 60 : 25;
  const value = (id: RasetId) => {
    const odds = c.rasetOdds(id);
    return odds.snatch * c.prize - odds.caught * fear;
  };
  return RASET_LIST.reduce((a, b) => (value(b) > value(a) ? b : a));
}

/** A good recortador: the move worth most to the jury against the risk, the goal's move shown once, the leap as the usual salto. */
export function chooseRecorte(c: Contest, needs?: RecorteMove): RecorteMove {
  const shown = (m: RecorteMove) => c.history.some((r) => r.move === m && r.outcome !== "caught");
  if (needs && !shown(needs) && (c.movesLeft <= 2 || needs !== "vault")) return needs;
  const fear = c.catches > 0 ? 14 : 8;
  const value = (m: RecorteMove) => {
    const odds = c.moveOdds(m);
    const score = c.moveScore(m);
    return (1 - odds.caught) * (score.clean + odds.close * (score.close - score.clean)) - odds.caught * fear;
  };
  return CONTEST_MOVE_LIST.reduce((a, b) => (value(b) > value(a) ? b : a));
}

/** A person's press: a little early or late, as judged against the moment. */
function pressError(rand: () => number, judgement = 0.06) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand()) * judgement;
}

export type AfternoonSetup = { tradition: TraditionId; bull: BullBill; crew: { picadores: Work; banderilleros: Work; tourneur: Work }; moves?: number; goal?: Goal };

export function playCourse(seed: string, setup: AfternoonSetup, style: PlayStyleId, rand: () => number): Outcome {
  const c = new Course(seed, { bull: setup.bull, tourneur: setup.crew.tourneur });
  while (c.phase === "raset") {
    const line = chooseRaset(c);
    if (style === "arena") c.raset(line, sweepFactor(pressError(rand), WINDOWS.sweep), escapeFactor(pressError(rand), WINDOWS.vault));
    else c.raset(line);
  }
  const v = c.decide();
  return { tradition: "course-camarguaise", tier: v.tier, total: v.total, hurt: c.catches > 0, measure: c.points, attributes: c.taken, honoured: c.honoured, bullLeapt: c.leapt };
}

export function playContest(seed: string, setup: AfternoonSetup, style: PlayStyleId, rand: () => number): Outcome {
  const c = new Contest(seed, { bull: setup.bull, moves: setup.moves });
  const needs = setup.goal?.kind === "score" ? setup.goal.needs : undefined;
  while (c.phase === "move") {
    const move = chooseRecorte(c, needs);
    if (style === "arena") {
      const timing = recorteTiming(pressError(rand), WINDOWS.recorte[move]);
      c.makeMove(move, timing.risk, timing.flair);
    } else c.makeMove(move);
  }
  const v = c.decide();
  const clean = c.history.filter((r) => r.outcome !== "caught").map((r) => r.move);
  return { tradition: "recortes", tier: v.tier, total: v.total, hurt: c.catches > 0, measure: c.score, clean };
}

const reader = BOTS.find((b) => b.name === "reader") ?? BOTS[0];

/** The phase read afresh: each call on the corrida may have moved it on. */
const phaseOf = (c: Corrida): Phase => c.phase;

export function playCorrida(seed: string, setup: AfternoonSetup, style: PlayStyleId, rand: () => number): Outcome {
  const c = new Corrida(seed, { quality: setup.bull.quality, tells: setup.bull.tells, picadores: setup.crew.picadores, banderilleros: setup.crew.banderilleros });
  const unhurt = setup.goal?.kind === "tier" && setup.goal.unhurt;
  const hook = setup.bull.tells.includes("hooks-left") ? "left" : setup.bull.tells.includes("hooks-right") ? "right" : null;
  while (phaseOf(c) === "pass" || phaseOf(c) === "down") {
    if (phaseOf(c) === "down") {
      if (reader.carryOn(c)) c.carryOn();
      else c.retire();
      continue;
    }
    // Asked to stay unhurt, it goes to the finish as soon as the crowd has seen enough, not when the odds are best.
    if (reader.finishNow(c) || (unhurt && c.passes >= 6)) {
      c.beginTruth();
      break;
    }
    // The bill says which way he hooks: on that side, the cape held out at arm's length.
    const move = hook && c.nextSide === hook ? "outside" : reader.move(c);
    if (style === "arena") {
      const pass = newPass(move, paceFor(c.passes + 1), rand);
      const bot = new ArenaBot(HUMAN, rand);
      for (let t = 0; t < 30 * 120 && pass.phase !== "done"; t++) stepPass(pass, bot.act(pass));
      const report = pass.report!;
      c.makePass(move, report.timing, report.nerve);
    } else c.makePass(move);
  }
  while (phaseOf(c) === "truth" || phaseOf(c) === "down") {
    if (phaseOf(c) === "down") {
      if (reader.carryOn(c)) c.carryOn();
      else c.retire();
      continue;
    }
    c.tryFinish(unhurt ? "over-the-horns" : reader.finish(c), style === "arena" ? (botTruth(HUMAN, rand).timing ?? 1) : 1);
  }
  const v = c.decide();
  return { tradition: "corrida", tier: v.tier, total: v.total, hurt: c.gorings > 0, measure: Math.round(v.total * 10) / 10 };
}

export function playAfternoon(seed: string, setup: AfternoonSetup, style: PlayStyleId): Outcome {
  const rand = createRng(`${seed}/bot`).float;
  if (setup.tradition === "course-camarguaise") return playCourse(seed, setup, style, rand);
  if (setup.tradition === "recortes") return playContest(seed, setup, style, rand);
  return playCorrida(seed, setup, style, rand);
}
