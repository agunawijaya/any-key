"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { Results } from "@/components/kit/Results";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import type { PlayContext } from "@/lib/sol-y-sombra/awards";
import type { BullBill } from "@/lib/sol-y-sombra/bulls";
import { CONTEST_MOVE_LIST } from "@/lib/sol-y-sombra/contest";
import { RASET_LIST } from "@/lib/sol-y-sombra/course";
import { dailyLine } from "@/lib/sol-y-sombra/daily";
import { PLAY_STYLES } from "@/lib/sol-y-sombra/playStyles";
import { updateProgress, useProgress } from "@/lib/sol-y-sombra/progress";
import type { Work } from "@/lib/sol-y-sombra/rules";
import { TRADITIONS } from "@/lib/sol-y-sombra/traditions";
import type { StageHandle } from "../scene/useCorridaStage";
import { ContextResults } from "./ContextResults";
import { CourseAfternoon } from "./courseAfternoon";
import { PassToast, SkipHint } from "./Hud";
import { RecortesAfternoon } from "./recortesAfternoon";
import type { SequenceOptions } from "./sequence";
import { BillCard, CrowdCard, HornsCard, JuryCard, PressHint, PressPad, RasetTray, RecorteTray } from "./TraditionHud";
import { useRingSound } from "./useRingSound";
import { VerdictDial } from "./Verdict";
import styles from "./play.module.css";

/*
 * A Course Camarguaise or a turn in the Recortes on screen: the cards over
 * the ring, the keys, the Arena's press, and the shell's pause and results.
 * The sequences themselves are in ./courseAfternoon.ts and
 * ./recortesAfternoon.ts.
 */

export type TraditionSetup = { bull?: BullBill; tourneur?: Work; moves?: number };

type Props = {
  tradition: "course-camarguaise" | "recortes";
  seed: string;
  handle: StageHandle;
  density: number;
  context: PlayContext;
  setup: TraditionSetup;
  onMenu: () => void;
  onAgain: () => void;
  /** The results' main button: "Another course", "Back to the season". */
  againLabel: string;
};

export function TraditionScreen({ tradition, seed, handle, density, context, setup, onMenu, onAgain, againLabel }: Props) {
  const shell = useShell();
  const settings = useProgress().settings;
  const reduced = useReducedMotion();
  const [, setVersion] = useState(0);
  const options: SequenceOptions = { playStyle: settings.playStyle, reduced, arenaSlow: settings.arenaSlow, arenaAssist: settings.arenaAssist, context };
  const [afternoon] = useState(() =>
    tradition === "course-camarguaise"
      ? new CourseAfternoon(seed, handle, options, () => setVersion((v) => v + 1), { bull: setup.bull, tourneur: setup.tourneur })
      : new RecortesAfternoon(seed, handle, options, () => setVersion((v) => v + 1), { bull: setup.bull, moves: setup.moves }),
  );
  const [paused, setPaused] = useState(false);
  const course = afternoon instanceof CourseAfternoon ? afternoon : null;
  const recortes = afternoon instanceof RecortesAfternoon ? afternoon : null;
  const view = afternoon.view;

  /* ---------- The stage and the sound follow the settings ---------- */

  useEffect(() => {
    afternoon.configure(options);
    handle.stage?.configure({ slowMotion: settings.slowMotion && !reduced, stillCrowd: reduced, steadyCamera: reduced });
  });

  useEffect(() => {
    handle.freeze(paused || shell.tab !== "play");
  }, [handle, paused, shell.tab]);

  useRingSound(handle, settings.sound);

  // The afternoon starts once, when the screen opens, and stops when it closes.
  useEffect(() => {
    if (course) void course.start(density);
    else void recortes?.start(density);
    return () => afternoon.stop();
    // The stands' fullness is read once: changing it mid-afternoon would empty the seats under people.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [afternoon]);

  /* ---------- Keys ---------- */

  const choose = (index: number) => {
    if (course) void course.raset(RASET_LIST[index]);
    else if (recortes) void recortes.move(CONTEST_MOVE_LIST[index]);
  };
  const choices = course ? RASET_LIST.length : CONTEST_MOVE_LIST.length;

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (paused || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === " " && view.kind === "arena") {
      event.preventDefault();
      afternoon.press();
      return;
    }
    if (event.key === " " && (view.kind === "intro" || view.kind === "running" || view.kind === "moving" || view.kind === "after")) {
      event.preventDefault();
      afternoon.skip();
      return;
    }
    const digit = Number(event.key);
    if (view.kind === "choose" && digit >= 1 && digit <= choices) {
      event.preventDefault();
      choose(digit - 1);
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  /* ---------- The shell ---------- */

  const over = view.kind === "results";
  const started = course ? course.course.rasets > 0 : (recortes?.contest.moves ?? 0) > 0;
  const name = TRADITIONS[tradition].name;
  usePlayScreen({
    screen: over ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      { label: againLabel, onSelect: onAgain, startsOver: true },
      {
        label: settings.style === "poster" ? "Switch to Stylized 3D" : "Switch to Vintage Poster",
        onSelect: () => updateProgress((p) => ({ ...p, settings: { ...p.settings, style: p.settings.style === "poster" ? "stylized-3d" : "poster" } })),
      },
    ],
    losesProgress: !over && started,
    roundName: tradition === "course-camarguaise" ? "this course" : "this turn",
    onMenu,
  });

  /* ---------- What is on screen ---------- */

  const bull = course ? course.course.bull : recortes!.contest.bull;
  const showBull = view.kind !== "intro" || view.step !== "salute";
  const cinematic = view.kind === "intro" || view.kind === "running" || view.kind === "moving" || view.kind === "after";
  // The horns and the jury show between runs: during one they would tell its outcome before it is seen.
  const meterShown = view.kind === "choose";
  const verdict = view.kind === "verdict" || view.kind === "results" ? view.verdict : null;
  const tiers = TRADITIONS[tradition].tiers;
  const outcome = afternoon.outcome;
  const line = outcome && context.mode === "daily" ? dailyLineFor(afternoon, outcome) : null;

  return (
    <div className={styles.hud} data-afternoon={view.kind} data-tradition={tradition}>
      {view.kind === "arena" && afternoon.waitingForPress && !paused && <PressPad onPress={() => afternoon.press()} />}
      <div className={styles.left}>
        {showBull && <BillCard bull={bull} number={afternoon.bullNumber} tradition={tradition} tourneur={course?.course.tourneur} />}
      </div>
      {meterShown && (
        <div className={styles.right}>
          {course && <HornsCard course={course.course} />}
          {recortes && <JuryCard contest={recortes.contest} />}
          {course && (
            <CrowdCard
              total={course.course.total}
              cap={course.course.cap}
              tradition={tradition}
              rows={[
                ["Prizes won", course.course.meter.prizes],
                ["Daring", course.course.meter.daring],
                ["The bull", course.course.meter.bull],
                ["Courage", course.course.meter.courage],
              ]}
              footer={`${course.course.rasetsLeft} rasets left in the quarter hour`}
            />
          )}
          {recortes && (
            <CrowdCard
              total={recortes.contest.total}
              cap={recortes.contest.cap}
              tradition={tradition}
              rows={[
                ["The jury", recortes.contest.meter.jury],
                ["Variety", recortes.contest.meter.variety],
                ["The bull", recortes.contest.meter.bull],
                ["Courage", recortes.contest.meter.courage],
              ]}
              footer={`${recortes.contest.movesLeft} charges left`}
            />
          )}
        </div>
      )}
      <div className={styles.toastSlot} aria-live="polite">
        {afternoon.toast && view.kind !== "results" && view.kind !== "verdict" && <PassToast toast={afternoon.toast} />}
      </div>
      <div className={styles.bottom}>
        {view.kind === "choose" && course && <RasetTray course={course.course} onRaset={(l) => void course.raset(l)} />}
        {view.kind === "choose" && recortes && <RecorteTray contest={recortes.contest} onMove={(m) => void recortes.move(m)} />}
        {view.kind === "arena" && (afternoon.waitingForPress || view.step === "jog" || view.step === "cite") && <PressHint line={arenaLine(view)} assist={settings.arenaAssist} />}
        {cinematic && <SkipHint onSkip={() => afternoon.skip()} />}
      </div>
      {view.kind === "verdict" && <VerdictDial verdict={view.verdict} cap={view.verdict.cap} reduced={reduced} tradition={tradition} onLanded={() => void afternoon.crowdHasSpoken()} />}
      {over && verdict && (
        <Results
          title={tiers[verdict.tier].name}
          tone={verdict.tier >= 2 ? "win" : verdict.tier === 1 ? "neutral" : "loss"}
          kicker={`${PLAY_STYLES[afternoon.playStyle].name} · ${name} · ${bull.name}`}
          playAgainLabel={againLabel}
          onPlayAgain={onAgain}
          onMenu={onMenu}
          unlocked={afternoon.unlocked.length ? { gameId: "sol-y-sombra", ids: afternoon.unlocked } : undefined}
        >
          <div className={styles.results}>
            {course && <CourseLines afternoon={course} />}
            {recortes && <RecortesLines afternoon={recortes} />}
            <p>
              The crowd&apos;s mood stood at <strong>{verdict.total.toFixed(1)}</strong>; the needle landed at <strong>{verdict.needle.toFixed(1)}</strong>.
            </p>
          </div>
          <ContextResults context={context} outcome={outcome} report={course?.report ?? recortes?.report ?? null} rivals={course?.rivals ?? recortes?.rivals ?? []} dailyLine={line} />
        </Results>
      )}
    </div>
  );
}

function arenaLine(view: { kind: "arena"; step: string }) {
  switch (view.step) {
    case "jog":
      return "He jogs out to the start of his run…";
    case "sweep":
      return "Sweep the hook as he crosses the bull's forehead.";
    case "vault":
      return "Now the boards: go over as he reaches them.";
    case "cite":
      return "He takes up his place…";
    case "press":
      return "Move as the bull reaches you.";
    default:
      return "…";
  }
}

function dailyLineFor(afternoon: CourseAfternoon | RecortesAfternoon, outcome: NonNullable<CourseAfternoon["outcome"]>) {
  if (afternoon instanceof RecortesAfternoon) {
    const clean = outcome.clean ?? [];
    return dailyLine(outcome, { vaults: clean.filter((m) => m === "vault").length, leaps: clean.filter((m) => m === "leap").length });
  }
  return dailyLine(outcome, {});
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function CourseLines({ afternoon }: { afternoon: CourseAfternoon }) {
  const c = afternoon.course;
  const ending = c.ending === "stripped" ? "the horns stripped bare" : c.ending === "retired" ? "helped out after a second catch, unhurt" : "the quarter hour up";
  return (
    <>
      <p>
        {plural(c.taken, "attribute")} taken for <strong>{c.points} points</strong> in {plural(c.rasets, "raset")}, {ending}.
      </p>
      <p>
        The bull went into the boards {plural(c.coups, "time")}
        {c.leapt ? ", and once over them" : ""}
        {c.honoured ? ". He kept his rosette, and went home to the band." : "."}
      </p>
    </>
  );
}

function RecortesLines({ afternoon }: { afternoon: RecortesAfternoon }) {
  const c = afternoon.contest;
  return (
    <p>
      The jury: <strong>{c.score.toFixed(1)}</strong> over {plural(c.moves, "charge")} ({c.history.map((r) => (r.outcome === "caught" ? "caught" : r.score.toFixed(1))).join(", ")})
      {c.ending === "retired" ? "; helped out after a second catch, unhurt." : "."}
    </p>
  );
}
