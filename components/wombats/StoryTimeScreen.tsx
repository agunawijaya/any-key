"use client";

import { useCallback, useMemo, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { dailyShare } from "@/lib/wombats/daily";
import { objectById } from "@/lib/wombats/objects";
import { updateProgress, type Progress } from "@/lib/wombats/progress";
import { currentProblem, finishProblem, isFinished, standing, tally, type StoryTime } from "@/lib/wombats/session";
import { Book } from "./book/Book";
import { ProblemSpread, type ProblemResult, type SpreadStaging } from "./book/ProblemSpread";
import { Inventory } from "./Inventory";
import { LevelMeter } from "./LevelMeter";
import { playPageTurn, playRight } from "./sound";

/*
 * A run of pages in the book: Story Time, the Daily Story, the placement or
 * Practice. The run's own state (which page, what happened on each) is kept
 * here; what lasts (stickers, topic tallies, the ladder, dailies, keycaps)
 * goes to the progress store as each page is finished. Practice has no last
 * page: the pause menu's "Finish practice" closes it on its inventory.
 */

type Props = {
  story: StoryTime;
  progress: Progress;
  onAgain: () => void;
  onMenu: () => void;
  still?: boolean;
  staging?: SpreadStaging;
};

const RUN_NAME = { story: "this story", daily: "today's story", placement: "the placement", practice: "this practice" } as const;

export function StoryTimeScreen({ story: initial, progress, onAgain, onMenu, still, staging }: Props) {
  const shell = useShell();
  const [story, setStory] = useState(initial);
  const [paused, setPaused] = useState(false);
  const [closed, setClosed] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const finished = isFinished(story) || closed;
  const problem = useMemo(() => (finished ? null : currentProblem(story)), [story, finished]);

  const pageDone = useCallback(
    (result: ProblemResult) => {
      if (!problem) return;
      const next = finishProblem(story, problem, result);
      const ids = updateProgress((p) => recordPage(p, next, problem.scene.groups.map((g) => g.object), problem.world, problem.topic, problem.generator, result));
      if (result.outcome !== "shown") playRight();
      playPageTurn();
      setUnlocked((u) => [...u, ...ids]);
      setStory(next);
    },
    [story, problem],
  );

  const finishPractice = useCallback(() => {
    setPaused(false);
    setClosed(true);
  }, []);

  usePlayScreen({
    screen: finished ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: story.mode === "practice" && story.records.length ? [{ label: "Finish practice", onSelect: finishPractice, shortcut: "F" }] : [],
    // A staged hero frame opens mid-story at hydration, before the address can say #play; it has nothing to lose.
    losesProgress: !staging && !still && !finished && story.mode !== "practice" && story.records.length > 0,
    roundName: RUN_NAME[story.mode],
    onMenu,
  });

  if (finished) return <Inventory story={story} onAgain={onAgain} onMenu={onMenu} unlocked={unlocked} />;
  if (!problem) return null;
  const pages = Number.isFinite(story.length) ? story.length : story.index + 1;
  const rung = story.placement ?? story.climb?.rung;
  return (
    <>
      <Book turnKey={story.index} label={`${RUN_NAME[story.mode]}, page ${story.index + 1}`}>
        <ProblemSpread
          key={problem.id}
          problem={problem}
          currency={story.preferences.currency}
          hints={progress.settings.hints}
          walk={story.mode === "practice" && progress.settings.walk === "off" ? "on-request" : progress.settings.walk}
          showTolerance={progress.settings.showTolerance}
          page={story.index + 1}
          pages={pages}
          endless={story.mode === "practice"}
          onDone={pageDone}
          onEscape={() => setPaused(true)}
          still={still}
          staging={staging}
          active={!paused && shell.tab === "play"}
        />
      </Book>
      {rung !== undefined && <LevelMeter rung={rung} placement={story.mode === "placement"} streak={story.climb?.streak ?? 0} />}
    </>
  );
}

/** The pipe problem the owner set: centre speed twice the mean, nothing moving at the wall. */
const PIPE_PROFILE = "university.fluids.pipe-profile";

/** A finished page's lasting marks: stickers, the topic's tally, the ladder, the Daily, keycaps when the run ends. */
function recordPage(p: Progress, story: StoryTime, objects: string[], world: string, topic: string, generator: string, result: ProblemResult): Progress {
  const known = objects.filter((id) => objectById(id));
  const stickers = {
    objects: Array.from(new Set([...p.stickers.objects, ...known])),
    worlds: Array.from(new Set([...p.stickers.worlds, world])),
  };
  const right = result.outcome !== "shown";
  const before = p.topics[topic] ?? { seen: 0, right: 0, hints: 0, walks: 0 };
  const topics = { ...p.topics, [topic]: { seen: before.seen + 1, right: before.right + (right ? 1 : 0), hints: before.hints + result.hints, walks: before.walks + (result.walked ? 1 : 0) } };
  const awards = new Set(p.achievements);
  if (result.walked && result.outcome === "with-walk") awards.add("walked");
  if (objects.includes("gift")) awards.add("gift-wrapped");
  if (result.diagnosis && right) awards.add("seen-it-coming");
  if (stickers.worlds.length >= 15) awards.add("every-world");
  if (right && generator === PIPE_PROFILE) awards.add("zero-at-the-wall");
  if (result.outcome === "first-try" && topic === "integration") awards.add("under-the-curve");
  let next: Progress = { ...p, stickers, topics, recent: story.recent };

  if (story.climb) {
    if (story.climb.highest > p.rung && story.climb.rung > p.rung) awards.add("climber");
    next = { ...next, rung: story.climb.rung };
  }
  if (story.mode === "practice") next = { ...next, practice: { pages: p.practice.pages + 1, right: p.practice.right + (right ? 1 : 0) } };

  if (isFinished(story)) {
    const t = tally(story.records);
    if (story.mode === "placement") next = { ...next, rung: story.placement ?? 1, placed: true, settings: { ...next.settings, level: "adaptive" } };
    if (story.mode === "story" || story.mode === "daily") next = { ...next, stories: { played: p.stories.played + 1, best: Math.max(p.stories.best, t.score), last: t.score } };
    if (story.mode === "story" && t.firstTry === story.length) awards.add("ten-for-ten");
    if (story.mode === "story" && t.hints === 0 && t.walks === 0) awards.add("no-help");
    if (standing(story).level === "middle" && story.mode === "story") awards.add("middle-school");
    if (standing(story).level === "university" && story.mode === "story") awards.add("graduate");
    // A Daily Story counts once: replaying it is for fun and leaves the day's result alone.
    if (story.mode === "daily" && story.daily && !p.daily[story.daily.key]?.[story.level]) {
      const level = story.level;
      const result = { right: t.right, pages: story.records.length, hints: t.hints + t.walks, share: dailyShare(story.daily.number, level, story.records) };
      next = { ...next, daily: { ...next.daily, [story.daily.key]: { ...next.daily[story.daily.key], [level]: result } } };
      if (Object.keys(next.daily).length >= 7) awards.add("daily-week");
    }
  }
  return { ...next, achievements: Array.from(awards) };
}
