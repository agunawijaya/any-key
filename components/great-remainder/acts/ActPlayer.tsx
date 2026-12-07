"use client";

import { useEffect, useState } from "react";
import { afterPerformance, apprenticeOpen, type ActId } from "@/lib/great-remainder/acts";
import { boomerangEngine } from "@/lib/great-remainder/boomerang";
import { liarEngine } from "@/lib/great-remainder/liar";
import { actById } from "@/lib/great-remainder/acts";
import { updateAct, updateProgress, useProgress, withAchievement } from "@/lib/great-remainder/progress";
import { usePlayScreen } from "@/components/kit/shell-context";
import { useDark, useMagician, useStageVisible } from "../hooks";
import { LockIcon } from "../icons";
import { sfx, startMurmur } from "../sound";
import ui from "../ui/ui.module.css";
import { ACT_SCREENS } from "./registry";
import type { ActContext, ActPart } from "./types";

/*
 * One act of the book: its Show, Reveal and Apprentice track behind three
 * tabs. The Apprentice tab opens once the Show has been seen. Progress and
 * keycaps are recorded here, so the act's screens only report what happened.
 */

const ENGINES = { boomerang: boomerangEngine, "liars-gear": liarEngine } as const;
const PART_NAMES: Record<ActPart, string> = { show: "The Show", reveal: "The Reveal", apprentice: "Apprentice" };

type Props = { id: ActId; start?: ActPart; onBook: () => void; onMenu: () => void };

export function ActPlayer({ id, start = "show", onBook, onMenu }: Props) {
  const progress = useProgress();
  const dark = useDark();
  const magician = useMagician();
  const running = useStageVisible();
  const [part, setPart] = useState<ActPart>(start);
  const [paused, setPaused] = useState(false);
  const [shared, share] = useState<ActContext["shared"]>({});
  const act = actById(id);
  const actProgress = progress.acts[id];
  const screens = ACT_SCREENS[id];
  const engine = ENGINES[id as keyof typeof ENGINES];

  // The house murmurs quietly while an act is on.
  useEffect(() => (running && !paused ? startMurmur(0.03) : undefined), [running, paused]);

  const go = (to: ActPart) => {
    setPaused(false);
    setPart(to);
    sfx.page();
  };

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      { label: "The book of tricks", onSelect: onBook },
      ...(["show", "reveal", "apprentice"] as ActPart[])
        .filter((p) => p !== part && (p !== "apprentice" || apprenticeOpen(actProgress)))
        .map((p) => ({ label: `${act.title}: ${PART_NAMES[p]}`, onSelect: () => go(p) })),
    ],
    onMenu,
  });

  if (!screens || !engine) return null;

  const tabs = (
    <div className={ui.tabs} role="tablist" aria-label={`${act.title}: parts of the act`}>
      {(["show", "reveal", "apprentice"] as ActPart[]).map((p) => {
        const locked = p === "apprentice" && !apprenticeOpen(actProgress);
        return (
          <button key={p} type="button" role="tab" className={ui.tab} aria-selected={part === p} disabled={locked} onClick={() => go(p)} title={locked ? "Opens after the Show" : undefined}>
            {PART_NAMES[p]}
            {locked && <LockIcon size={14} className={ui.lock} />}
          </button>
        );
      })}
    </div>
  );

  const ctx: ActContext = {
    act,
    progress: actProgress,
    settings: progress.settings,
    dark,
    magician,
    running: running && !paused,
    header: tabs,
    go,
    shared,
    share: (memo) => share((s) => ({ ...s, ...memo })),
    showSeen: () =>
      updateProgress((p) =>
        withAchievement(
          updateAct(p, id, (a) => ({ ...a, showSeen: true })),
          "mind-read",
        ),
      ),
    revealSeen: () =>
      updateProgress((p) =>
        withAchievement(
          updateAct(p, id, (a) => ({ ...a, revealSeen: true })),
          "behind-the-curtain",
        ),
      ),
    lessonPassed: (lesson) => updateProgress((p) => updateAct(p, id, (a) => (a.lessonsPassed.includes(lesson) ? a : { ...a, lessonsPassed: [...a.lessonsPassed, lesson] }))),
    performed: (outcome) => {
      const before = progress.acts[id].mastered;
      let mastered = false;
      updateProgress((p) => {
        const next = updateAct(p, id, (a) => afterPerformance(a, engine, outcome));
        mastered = !before && next.acts[id].mastered;
        return mastered && act.masteryKeycap ? withAchievement(next, act.masteryKeycap) : next;
      });
      return mastered;
    },
    award: (keycap) => updateProgress((p) => withAchievement(p, keycap)),
  };

  const Part = screens[part];
  return <Part key={part} ctx={ctx} />;
}
