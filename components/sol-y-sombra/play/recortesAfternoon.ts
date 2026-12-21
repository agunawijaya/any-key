import { localDateKey } from "@/lib/kit/daily";
import { afterContest, afterOutcome } from "@/lib/sol-y-sombra/awards";
import { recorteTiming, WINDOWS } from "@/lib/sol-y-sombra/arenaTimings";
import type { EventReport, Outcome } from "@/lib/sol-y-sombra/career";
import { Contest, CONTEST_MOVES, type ContestSetup, type ContestVerdict, type RecorteResult } from "@/lib/sol-y-sombra/contest";
import { dailyLine } from "@/lib/sol-y-sombra/daily";
import { updateProgress } from "@/lib/sol-y-sombra/progress";
import type { RecorteMove } from "@/lib/sol-y-sombra/rig/recortes";
import { rivalResults } from "@/lib/sol-y-sombra/season";
import { TRADITIONS } from "@/lib/sol-y-sombra/traditions";
import type { StageHandle } from "../scene/useCorridaStage";
import { sound } from "../sound";
import type { Toast } from "./Hud";
import { hash, Sequence, wait, type SequenceOptions } from "./sequence";

/*
 * One recortador's turn in the Recortes, as a sequence: the salute, the
 * bull, then charge after charge met with the move the player picks (in
 * the Arena, pressed for at the move's own moment: the break of a quiebro,
 * the start of a spin, the push of a jump), each scored by the jury; the
 * crowd's one roll; the bull goes home.
 */

export type RecortesView =
  | { kind: "intro"; step: "salute" | "bull" }
  | { kind: "choose" }
  | { kind: "moving"; move: RecorteMove }
  /** The Arena: the bull is coming; press for the move's moment. */
  | { kind: "arena"; move: RecorteMove; step: "cite" | "press" | "done" }
  | { kind: "verdict"; verdict: ContestVerdict }
  | { kind: "after"; verdict: ContestVerdict }
  | { kind: "results"; verdict: ContestVerdict };

/** How far off the bull he cites for each move: the vault needs its run-up. */
const CITE: Record<RecorteMove, number> = { quiebro: 7.5, spin: 7.5, leap: 8, vault: 9.5 };

/** The engine names the bull's side; the rig names the recortador's: a bull going by on its right passes him on his right. */
const rigSide = (side: "left" | "right") => (side === "right" ? 1 : -1);

export class RecortesAfternoon extends Sequence<RecortesView> {
  readonly contest: Contest;
  readonly bullNumber: number;
  report: EventReport | null = null;
  rivals: { name: string; result: number }[] = [];

  constructor(
    readonly seed: string,
    handle: StageHandle,
    options: SequenceOptions,
    changed: () => void,
    setup: ContestSetup = {},
  ) {
    super({ kind: "intro", step: "salute" }, handle, options, changed);
    this.contest = new Contest(seed, setup);
    this.bullNumber = 10 + (Math.abs(hash(seed)) % 89);
  }

  protected get skippable() {
    const k = this.view.kind;
    return k === "intro" || k === "moving" || k === "after";
  }

  private bill(ribbon: string | null) {
    this.letter(`Recortes · ${this.contest.bull.name}, No. ${this.bullNumber}`, ribbon);
  }

  async start(density: number) {
    this.run++;
    const bull = this.contest.bull;
    this.stage?.toAfternoon(this.seed, density, bull.tells.includes("hooks-right") ? -1 : 1, "recortes");
    this.bill("THE SALUTE");
    sound.fanfare("paseo");
    if (!(await this.play({ kind: "paseo" }, true))) return;
    this.show({ kind: "intro", step: "bull" });
    this.bill(bull.name.toUpperCase());
    if (!(await this.play({ kind: "bull-enters" }, true))) return;
    this.bill(null);
    this.show({ kind: "choose" });
  }

  async move(move: RecorteMove) {
    if (this.view.kind !== "choose" || this.contest.phase !== "move") return;
    this.bill(CONTEST_MOVES[move].name.toUpperCase());
    const result = this.options.playStyle === "arena" ? await this.arenaMove(move) : await this.classicMove(move);
    if (!result) return;
    this.show(this.view, toastFor(result));
    if (result.outcome === "close") this.cheer(0.9);
    else if (result.outcome === "clean") this.cheer(result.move === "vault" || result.move === "leap" ? 0.8 : 0.55);
    this.stage?.warm(this.contest.total / 22);
    if (this.contest.ending) return this.end();
    this.bill(null);
    this.show({ kind: "choose" });
  }

  private async classicMove(move: RecorteMove) {
    const side = rigSide(this.contest.nextSide);
    const result = this.contest.makeMove(move);
    this.show({ kind: "moving", move }, null);
    if (!(await this.play({ kind: "site", distance: CITE[move] }))) return null;
    if (move === "vault") sound.sting();
    if (!(await this.play({ kind: "recorte", move, side, caught: result.outcome === "caught" }))) return null;
    return result;
  }

  /** The Arena's move: planned clean, rolled at the press (or the last moment it could come), a catch played from there. */
  private async arenaMove(move: RecorteMove) {
    const s = this.stage;
    if (!s) return null;
    const run = this.run;
    const side = rigSide(this.contest.nextSide);
    this.show({ kind: "arena", move, step: "cite" }, null);
    if (!(await this.play({ kind: "site", distance: CITE[move] }))) return null;
    this.enterArena();
    if (move === "vault") sound.sting();
    const playing = s.play({ kind: "recorte", move, side });
    const act = s.ring.recorting;
    if (!act) return null;
    this.show({ kind: "arena", move, step: "press" });
    const window = this.widen(WINDOWS.recorte[move]);
    // A catch can only be played if it is decided before the horns arrive.
    const deadline = Math.min(act.pressTime + window + 0.05, act.closestTime - 0.02);
    const error = await this.awaitPress({ time: act.pressTime, window, at: s.ring.matador.feet.centre() }, deadline);
    if (run !== this.run) return null;
    const timing = recorteTiming(error, window);
    const result = this.contest.makeMove(move, timing.risk, timing.flair);
    if (result.outcome === "caught") s.ring.amendRecorte();
    this.show({ kind: "arena", move, step: "done" }, { ...toastFor(result), detail: `${timingLine(timing.judgement)} ${toastFor(result).detail}` });
    await playing;
    this.leaveArena();
    if (run !== this.run) return null;
    return result;
  }

  private end() {
    const verdict = this.contest.decide();
    this.stage?.frame("crowd");
    this.letter("The crowd decides", "THE CROWD DECIDES");
    this.show({ kind: "verdict", verdict });
  }

  async crowdHasSpoken() {
    if (this.view.kind !== "verdict") return;
    const verdict = this.view.verdict;
    const contest = this.contest;
    const context = this.options.context;
    const clean = contest.history.filter((r) => r.outcome !== "caught").map((r) => r.move);
    const outcome: Outcome = { tradition: "recortes", tier: verdict.tier, total: verdict.total, hurt: contest.catches > 0, measure: contest.score, clean };
    this.outcome = outcome;
    this.rivals = context.mode === "career" ? rivalResults(context.event, "recortes", this.seed) : [];
    const style = this.options.playStyle;
    this.unlocked = updateProgress((p) => {
      const done = afterOutcome(afterContest(p, contest, style), outcome, context, style, {
        seed: this.seed,
        date: localDateKey(),
        rivals: this.rivals,
        dailyLine: dailyLine(outcome, { vaults: clean.filter((m) => m === "vault").length, leaps: clean.filter((m) => m === "leap").length }),
      });
      this.report = done.report;
      return done.progress;
    });
    this.show({ kind: "after", verdict }, null);
    const s = this.stage;
    s?.frame("ring");
    this.letter(`Recortes · ${contest.bull.name}`, TRADITIONS.recortes.tiers[verdict.tier].name.toUpperCase());
    if (verdict.tier >= 2) {
      this.cheer(1);
      sound.fanfare("honour");
    } else if (verdict.tier === 1) this.cheer(0.5);
    const run = this.run;
    if (!(await this.play({ kind: "bull-leaves" }, true))) return;
    if (verdict.tier >= 1 && !(await this.play({ kind: "bow", facing: s?.saluteFacing() ?? 0 }))) return;
    if (verdict.tier >= 2) {
      // A standing ovation, or more: round the ring under the flowers.
      s?.shower(true);
      const lapped = await this.play({ kind: "lap" }, true);
      s?.shower(false);
      if (!lapped) return;
    }
    if (verdict.tier >= 3) await wait(this.options.reduced ? 600 : 1800);
    if (run !== this.run) return;
    this.show({ kind: "results", verdict });
  }
}

function timingLine(judgement: ReturnType<typeof recorteTiming>["judgement"]) {
  return judgement === "good" ? "Timed to the instant." : judgement === "early" ? "Too soon." : judgement === "late" ? "A shade late." : "You never moved.";
}

function toastFor(r: RecorteResult): Toast {
  const name = CONTEST_MOVES[r.move].name;
  if (r.outcome === "caught") return { title: "Caught", detail: `The horns caught you in the ${name.toLowerCase()}: rolled on the sand, shaken, unhurt. The jury gives nothing.`, tone: "hurt" };
  if (r.outcome === "close") return { title: `${name}: ${r.score.toFixed(1)}`, detail: "So close the horns brushed your shirt. The jury loves it.", tone: "brave" };
  return { title: `${name}: ${r.score.toFixed(1)}`, detail: "Clean, and the jury writes it down.", tone: "good" };
}
