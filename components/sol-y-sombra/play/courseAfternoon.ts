import { afterCourse, afterOutcome } from "@/lib/sol-y-sombra/awards";
import { escapeFactor, judge, sweepFactor, WINDOWS } from "@/lib/sol-y-sombra/arenaTimings";
import type { EventReport, Outcome } from "@/lib/sol-y-sombra/career";
import { Course, RASETS, type CourseSetup, type CourseVerdict, type RasetId, type RasetResult } from "@/lib/sol-y-sombra/course";
import { dailyLine } from "@/lib/sol-y-sombra/daily";
import { localDateKey } from "@/lib/kit/daily";
import { updateProgress } from "@/lib/sol-y-sombra/progress";
import { rivalResults } from "@/lib/sol-y-sombra/season";
import { TRADITIONS } from "@/lib/sol-y-sombra/traditions";
import type { StageHandle } from "../scene/useCorridaStage";
import { sound } from "../sound";
import type { Toast } from "./Hud";
import { hash, Sequence, wait, type SequenceOptions } from "./sequence";

/*
 * One Course Camarguaise, as a sequence. The trumpet, the raseteurs' salute,
 * the bull; then raset after raset until the quarter hour is up or the
 * horns are bare; the crowd's one roll; the bull trotting home. Each raset
 * the player picks the line; in the Arena they also press as the hook
 * crosses the bull's forehead and again at the boards to go over, and the
 * engine rolls each moment as it comes (lib/sol-y-sombra/course.ts).
 */

export type CourseView =
  | { kind: "intro"; step: "salute" | "bull" }
  | { kind: "choose" }
  | { kind: "running"; line: RasetId }
  /** The Arena: the run is on; the press asked for is the sweep of the hook, then the vault. */
  | { kind: "arena"; line: RasetId; step: "jog" | "sweep" | "vault" | "over" }
  | { kind: "verdict"; verdict: CourseVerdict }
  | { kind: "after"; verdict: CourseVerdict }
  | { kind: "results"; verdict: CourseVerdict };

export class CourseAfternoon extends Sequence<CourseView> {
  readonly course: Course;
  readonly bullNumber: number;
  report: EventReport | null = null;
  rivals: { name: string; result: number }[] = [];

  constructor(
    readonly seed: string,
    handle: StageHandle,
    options: SequenceOptions,
    changed: () => void,
    setup: CourseSetup = {},
  ) {
    super({ kind: "intro", step: "salute" }, handle, options, changed);
    this.course = new Course(seed, setup);
    this.bullNumber = 10 + (Math.abs(hash(seed)) % 89);
  }

  protected get skippable() {
    const k = this.view.kind;
    return k === "intro" || k === "running" || k === "after";
  }

  private bill(ribbon: string | null) {
    this.letter(`Course Camarguaise · ${this.course.bull.name}, No. ${this.bullNumber}`, ribbon);
  }

  async start(density: number) {
    this.run++;
    const bull = this.course.bull;
    this.stage?.toAfternoon(this.seed, density, bull.tells.includes("hooks-right") ? -1 : 1, "course-camarguaise");
    this.bill("THE SALUTE");
    sound.fanfare("paseo");
    if (!(await this.play({ kind: "paseo" }, true))) return;
    this.show({ kind: "intro", step: "bull" });
    this.bill(bull.name.toUpperCase());
    sound.trumpet("bull");
    if (!(await this.play({ kind: "bull-enters" }, true))) return;
    sound.trumpet("raseteurs");
    this.bill(null);
    this.show({ kind: "choose" });
  }

  /** A raset on the chosen line: played out at once in Classic, pressed for in the Arena. */
  async raset(line: RasetId) {
    if (this.view.kind !== "choose" || this.course.phase !== "raset") return;
    this.bill(RASETS[line].name.toUpperCase());
    const result = this.options.playStyle === "arena" ? await this.arenaRaset(line) : await this.classicRaset(line);
    if (!result) return;
    await this.afterRaset(result);
  }

  private async classicRaset(line: RasetId) {
    const { coup, leap, target } = this.course.beginRaset(line);
    const snatched = this.course.sweepHook();
    const result = this.course.finishRaset();
    this.show({ kind: "running", line }, null);
    if (!(await this.play({ kind: "raset", target, takes: snatched, coup, caught: result.outcome === "caught", leap }))) return null;
    return result;
  }

  /**
   * The Arena's raset: the run is planned with the hook taking the
   * attribute; the press on the crossing rolls the snatch (and, if it
   * missed, the hook passes empty), the press at the boards rolls the
   * rest (a catch is played from the landing).
   */
  private async arenaRaset(line: RasetId) {
    const s = this.stage;
    if (!s) return null;
    const run = this.run;
    const { coup, leap, target } = this.course.beginRaset(line);
    this.show({ kind: "arena", line, step: "jog" }, null);
    this.enterArena();
    const playing = s.play({ kind: "raset", target, takes: true, coup, leap });
    await this.until(() => s.ring.rasetting !== null, run);
    const act = s.ring.rasetting;
    if (run !== this.run || !act) return null;
    this.show({ kind: "arena", line, step: "sweep" });
    const sweepWindow = this.widen(WINDOWS.sweep);
    const sweepError = await this.awaitPress({ time: act.snatchTime, window: sweepWindow, at: act.run.at(act.snatchTime) }, act.snatchTime + sweepWindow + 0.05);
    if (run !== this.run) return null;
    const snatched = this.course.sweepHook(sweepFactor(sweepError, sweepWindow));
    if (!snatched) s.ring.amendRaset({ takes: false });
    this.show({ kind: "arena", line, step: "vault" }, { title: sweepLine(judge(sweepError, sweepWindow), snatched), detail: snatched ? "Now the boards: press as you reach them." : "Get to the boards: press as you reach them.", tone: snatched ? "good" : "plain" });
    const vaultWindow = this.widen(WINDOWS.vault);
    const vaultError = await this.awaitPress({ time: act.vault.start, window: vaultWindow, at: act.barrierPoint }, act.vault.start + vaultWindow + 0.05);
    if (run !== this.run) return null;
    const result = this.course.finishRaset(escapeFactor(vaultError, vaultWindow));
    if (result.outcome === "caught") s.ring.amendRaset({ caught: true });
    this.show({ kind: "arena", line, step: "over" });
    await playing;
    this.leaveArena();
    if (run !== this.run) return null;
    return result;
  }

  private async afterRaset(result: RasetResult) {
    const toast = toastFor(result);
    this.show(this.view, toast);
    if (result.leap) {
      this.cheer(1);
      sound.gasp();
    } else if (result.outcome === "snatched") {
      this.cheer(result.coup ? 0.9 : 0.7);
      sound.whistles(result.coup ? 1 : 0.6);
    } else if (result.coup) sound.whistles(0.4);
    this.stage?.warm(this.course.total / 22);
    if (this.course.ending) return this.end();
    // Back over the barrier into the ring for the next run.
    this.show({ kind: "running", line: result.line });
    if (!(await this.play({ kind: "back-in" }))) return;
    this.bill(null);
    this.show({ kind: "choose" });
  }

  private end() {
    const verdict = this.course.decide();
    sound.trumpet("end");
    this.stage?.frame("crowd");
    this.letter("The crowd decides", "THE CROWD DECIDES");
    this.show({ kind: "verdict", verdict });
  }

  async crowdHasSpoken() {
    if (this.view.kind !== "verdict") return;
    const verdict = this.view.verdict;
    const course = this.course;
    const context = this.options.context;
    const outcome: Outcome = {
      tradition: "course-camarguaise",
      tier: verdict.tier,
      total: verdict.total,
      hurt: course.catches > 0,
      measure: course.points,
      attributes: course.taken,
      honoured: course.honoured,
      bullLeapt: course.leapt,
    };
    this.outcome = outcome;
    this.rivals = context.mode === "career" ? rivalResults(context.event, "course-camarguaise", this.seed) : [];
    const style = this.options.playStyle;
    this.unlocked = updateProgress((p) => {
      const done = afterOutcome(afterCourse(p, course, style), outcome, context, style, {
        seed: this.seed,
        date: localDateKey(),
        rivals: this.rivals,
        dailyLine: dailyLine(outcome, {}),
      });
      this.report = done.report;
      return done.progress;
    });
    this.show({ kind: "after", verdict }, null);
    const s = this.stage;
    s?.frame("ring");
    this.letter(`Course Camarguaise · ${course.bull.name}`, TRADITIONS["course-camarguaise"].tiers[verdict.tier].name.toUpperCase());
    if (verdict.tier >= 2 || course.honoured) {
      this.cheer(1);
      sound.band();
    } else if (verdict.tier === 1) this.cheer(0.5);
    const run = this.run;
    // The bull trots home to the pens, applauded; a bull that kept its rosette goes to the band.
    if (course.honoured) this.letter(`${course.bull.name} goes home to the band`, "THE BULL'S HONOUR");
    if (!(await this.play({ kind: "bull-leaves" }, true))) return;
    if (verdict.tier >= 1 && !(await this.play({ kind: "bow", facing: s?.saluteFacing() ?? 0 }))) return;
    if (verdict.tier >= 3) await wait(this.options.reduced ? 600 : 2200);
    if (run !== this.run) return;
    this.show({ kind: "results", verdict });
  }
}

function sweepLine(judgement: ReturnType<typeof judge>, snatched: boolean) {
  const timing = judgement === "good" ? "A clean sweep" : judgement === "early" ? "The hook went too soon" : judgement === "late" ? "The hook came late" : "The hook never moved";
  return snatched ? `${timing}, and it's yours!` : `${timing}: nothing on it.`;
}

const ATTRIBUTE = { cocarde: "rosette", gland: "tassel", ficelle: "string" } as const;

function toastFor(r: RasetResult): Toast {
  const what = ATTRIBUTE[r.target];
  if (r.leap) return { title: "Over the barrier!", detail: "The bull went over the boards after you. The whole arena is on its feet.", tone: "brave" };
  if (r.outcome === "caught") {
    return {
      title: "Caught at the boards",
      detail: `The horns caught you going over: down in the passage, shaken, unhurt.${r.prize ? ` The ${what} is yours all the same (+${r.prize}).` : ""}`,
      tone: "hurt",
    };
  }
  if (r.outcome === "snatched")
    return { title: `The ${what}!`, detail: `+${r.prize} points.${r.coup ? " And the bull drove right into the boards behind you." : ""}`, tone: r.coup ? "brave" : "good" };
  return { title: "Missed", detail: `The hook swept past the ${what}. The sponsors add to every prize still on the horns.${r.coup ? " The bull hit the boards behind you." : ""}`, tone: "plain" };
}
