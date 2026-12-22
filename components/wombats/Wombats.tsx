"use client";

import { useCallback, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import type { DocTab } from "@/components/kit/Story";
import { unlock } from "@/lib/kit/achievements";
import { wombatsManifest } from "@/lib/wombats/manifest";
import { updateProgress, useProgress } from "@/lib/wombats/progress";
import { DAILY_LENGTH, dailyStory, dailyWords } from "@/lib/wombats/daily";
import { startAdaptive, startPlacement, startPractice, startStoryTime, type StoryTime } from "@/lib/wombats/session";
import type { Level } from "@/lib/wombats/types";
import type { Event1981 } from "@/lib/wombats/terminal1981";
import { Book } from "./book/Book";
import type { SpreadStaging } from "./book/ProblemSpread";
import { Album } from "./Album";
import { CastPage } from "./CastPage";
import { DailyPage } from "./DailyPage";
import { PracticePage } from "./PracticePage";
import { SettingsPage } from "./SettingsPage";
import { FONT_CLASSES } from "./fonts";
import { Menu } from "./Menu";
import { StoryTimeScreen } from "./StoryTimeScreen";
import { Terminal1981 } from "./Terminal1981";
import theme from "./theme.module.css";
import styles from "./Wombats.module.css";

/*
 * Wombats & Other Problems: the book and the screens it opens to. The game
 * menu is the book's title spread; the words page is its bookplate; Story
 * Time is ten spreads and an inventory; the 1981 mode leaves the book for the
 * IBM PC screen the program first ran on.
 */

export type Screen =
  | { kind: "menu" }
  | { kind: "words" }
  | { kind: "practice-setup" }
  | { kind: "daily-briefing" }
  | { kind: "album" }
  | { kind: "settings" }
  | { kind: "story"; story: StoryTime; key: number }
  | { kind: "1981"; key: number };

/** Screens that are pages of the open book, between rounds. */
const BOOK_PAGES = new Set<Screen["kind"]>(["menu", "words", "practice-setup", "daily-briefing", "album", "settings"]);

const SHORTCUTS = [
  { keys: "Enter", does: "Check the answer, or turn the page" },
  { keys: "F", does: "Finish practice (in the pause menu)" },
  { keys: "H", does: "A hint (one at a time)" },
  { keys: "W", does: "Walk me through it" },
  { keys: "A–D", does: "Pick a choice in the walk" },
  { keys: "← →", does: "Move through the worked solution" },
];

const PAGE_LABEL: Partial<Record<Screen["kind"], string>> = {
  menu: "Wombats & Other Problems: contents",
  words: "The words the book will use",
  "practice-setup": "Practice: choose your topics",
  "daily-briefing": "Today's Daily Story",
  album: "The Sticker Album",
  settings: "The book's settings",
};

const freshSeed = () => Math.random().toString(36).slice(2, 10);

type Props = { docs: DocTab[]; staged?: { screen: Screen; spread?: SpreadStaging; still?: boolean } };

export function Wombats({ docs, staged }: Props) {
  const progress = useProgress();
  const [screen, setScreen] = useState<Screen>(staged?.screen ?? { kind: "menu" });
  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const go = (next: Screen) => () => setScreen(next);

  const run = useCallback((story: StoryTime) => setScreen({ kind: "story", story, key: Date.now() }), []);

  // Story Time at the chosen level; "let the book decide" takes the placement first, then plays on the ladder.
  const startStory = useCallback(() => {
    const { settings, words, recent } = progress;
    if (settings.level !== "adaptive") return run(startStoryTime(settings.level, freshSeed(), words, settings, recent));
    if (!progress.placed) return run(startPlacement(freshSeed(), words, settings));
    run(startAdaptive(progress.rung, freshSeed(), words, settings, recent));
  }, [progress, run]);

  const startDaily = useCallback(
    (level: Level) => {
      const today = dailyStory(level);
      const story = startStoryTime(level, today.seed, dailyWords(progress.words), progress.settings, [], today.plan);
      run({ ...story, mode: "daily", length: DAILY_LENGTH, daily: { key: today.key, number: today.number } });
    },
    [progress, run],
  );

  const startPracticeRun = useCallback(
    (level: Level, topics: string[]) => {
      updateProgress((p) => ({ ...p, settings: { ...p.settings, topics } }));
      run(startPractice(level, topics, freshSeed(), progress.words, progress.settings, progress.recent));
    },
    [progress, run],
  );

  // "Play again" from a run's inventory: the same kind of run, fresh.
  const again = useCallback(
    (story: StoryTime) => () => {
      if (story.mode === "daily") toMenu();
      else if (story.mode === "practice") startPracticeRun(story.level, story.topics ?? []);
      else startStory();
    },
    [toMenu, startPracticeRun, startStory],
  );

  // The 1981 program's verdicts that earn keycaps: a name it turns down, and its own "WELL DONE".
  const on1981Event = useCallback((event: Event1981) => {
    const nameRefused = (event.kind === "capital" && !event.ok) || (event.kind === "word" && event.verdict !== "ok" && (event.purpose === "player" || event.purpose === "person"));
    if (nameRefused) unlock(wombatsManifest.id, ["nonsense"]);
    if (event.kind === "score") {
      if (event.percent >= 90) unlock(wombatsManifest.id, ["well-done-1981"]);
      updateProgress((p) => ({ ...p, original: { played: p.original.played + 1, best: Math.max(p.original.best, event.percent) } }));
    }
  }, []);

  return (
    <GameShell game={wombatsManifest} docs={docs} className={`${styles.app} ${theme.book} ${FONT_CLASSES}`} shortcuts={SHORTCUTS}>
      <main className={styles.main}>
        {screen.kind === "story" && (
          <StoryTimeScreen key={screen.key} story={screen.story} progress={progress} onAgain={again(screen.story)} onMenu={toMenu} still={staged?.still} staging={staged?.spread} />
        )}
        {screen.kind === "1981" && <Terminal1981 key={screen.key} onMenu={toMenu} onEvent={on1981Event} />}
        {BOOK_PAGES.has(screen.kind) && (
          <Book turnKey={screen.kind} label={PAGE_LABEL[screen.kind] ?? "Wombats & Other Problems"}>
            {screen.kind === "menu" && (
              <Menu
                progress={progress}
                onStoryTime={startStory}
                onPractice={go({ kind: "practice-setup" })}
                onDaily={go({ kind: "daily-briefing" })}
                onAlbum={go({ kind: "album" })}
                onSettings={go({ kind: "settings" })}
                onWords={go({ kind: "words" })}
                on1981={() => setScreen({ kind: "1981", key: Date.now() })}
                still={staged?.still}
              />
            )}
            {screen.kind === "words" && <CastPage progress={progress} onDone={toMenu} />}
            {screen.kind === "practice-setup" && <PracticePage progress={progress} onStart={startPracticeRun} onBack={toMenu} />}
            {screen.kind === "daily-briefing" && <DailyPage progress={progress} onStart={startDaily} onBack={toMenu} />}
            {screen.kind === "album" && <Album progress={progress} onBack={toMenu} />}
            {screen.kind === "settings" && <SettingsPage progress={progress} onBack={toMenu} />}
          </Book>
        )}
      </main>
    </GameShell>
  );
}
