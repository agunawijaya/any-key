"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { ResultsExtra } from "@/components/kit/Results";
import { usePlayScreen, useShell, type PauseItem } from "@/components/kit/shell-context";
import type { Rival } from "@/lib/pane-and-simple/rival";
import type { News, Round } from "@/lib/pane-and-simple/round";
import type { Stage } from "../stage";

/*
 * What every play screen does with its round: put it on the table, pause it
 * with the shell, and when it is over let the table play its tune before the
 * results come up.
 */

export type Ending = { title: string; tone: "win" | "loss" | "neutral"; kicker: string; unlocked: string[]; extras?: ResultsExtra[] };

type Options<R extends Round> = {
  stage: Stage;
  round: R;
  rivals?: Rival[];
  roundName: string;
  /** Leaving now would lose something worth asking about; by default, once a pane is stood or a flower lit. */
  losesProgress?: boolean;
  pauseItems?: PauseItem[];
  onNews?: (news: News) => void;
  onFrame?: () => void;
  /** Keeps the record; called once, at the end. */
  onOver: () => Ending;
  onMenu: () => void;
};

const NO_RIVALS: Rival[] = [];

export function useRound<R extends Round>({ stage, round, rivals = NO_RIVALS, roundName, losesProgress, pauseItems = [], onNews, onFrame, onOver, onMenu }: Options<R>) {
  const shell = useShell();
  const [paused, setPaused] = useState(false);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [showing, setShowing] = useState(false);
  // The marble rolls from the first frame, so time alone isn't progress; the player's (or a rival's) first pane is.
  const [underway, setUnderway] = useState(false);

  const hear = useEffectEvent((news: News) => {
    onNews?.(news);
    if (news.what === "pane" || news.what === "lit") setUnderway(true);
    if (news.what !== "over") return;
    setEnding(onOver());
    stage.playTune(() => setShowing(true));
  });
  const drawn = useEffectEvent(() => onFrame?.());

  useEffect(() => {
    stage.play({ round, rivals, onNews: hear, onFrame: drawn });
  }, [stage, round, rivals]);

  const still = paused || shell.tab !== "play";
  useEffect(() => stage.setPaused(still), [stage, still, round]);

  // Someone who has gone to another window is not playing.
  const away = useEffectEvent(() => !ending && setPaused(true));
  useEffect(() => {
    window.addEventListener("blur", away);
    return () => window.removeEventListener("blur", away);
  }, []);

  usePlayScreen({
    screen: showing ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: pauseItems,
    losesProgress: (losesProgress ?? underway) && !ending,
    roundName,
    onMenu,
  });

  return {
    /** Keys and clicks count only while this is true. */
    live: !still && !ending,
    ending: showing ? ending : null,
    hearAgain: () => {
      setShowing(false);
      stage.playTune(() => setShowing(true));
    },
  };
}
