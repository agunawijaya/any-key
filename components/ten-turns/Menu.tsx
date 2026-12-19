"use client";

import { useHydrated } from "@/components/kit/hooks";
import { dailyDate } from "@/lib/kit/daily";
import { LIFELINE_PITS } from "@/lib/ten-turns/lifelinePits";
import { tenTurnsManifest } from "@/lib/ten-turns/manifest";
import { type PlayStyle, type Progress, updateProgress } from "@/lib/ten-turns/progress";
import panel from "./panel.module.css";
import styles from "./Menu.module.css";

/*
 * The game menu, over the pit playing itself: how to play (the play style),
 * then the ways in.
 */

type Props = {
  progress: Progress;
  onPlay: () => void;
  /** Arena's other ways in: Endless and the Daily Arena (Survival is the main Play). */
  onEndless: () => void;
  onDaily: () => void;
  onTerminal: () => void;
  onRecords: () => void;
  onSettings: () => void;
};

const STYLES: { id: PlayStyle; name: string; blurb: string; ready: boolean }[] = [
  { id: "classic", name: "Classic", blurb: "The 1970s game, put right: drop in blind, then last ten turns.", ready: true },
  { id: "tactics", name: "Tactics", blurb: "See its next pounce, use burrows, carrots and stones: twenty pits in five chapters.", ready: true },
  { id: "lifeline", name: "Lifeline", blurb: "A friend on the rim, a rope, and a rabbit in between. Get to the rope before your friend loses their nerve.", ready: true },
  { id: "arena", name: "Arena", blurb: "Real time: run, dash and dodge the pounces for ten rounds.", ready: true },
];

const PLAY_LABEL: Record<PlayStyle, string> = { classic: "Play Classic", tactics: "Play Tactics", lifeline: "Play Lifeline", arena: "Arena Survival" };

export function Menu({ progress, onPlay, onEndless, onDaily, onTerminal, onRecords, onSettings }: Props) {
  const hydrated = useHydrated();
  const style = progress.settings.playStyle;
  const today = hydrated ? dailyDate(new Date(), tenTurnsManifest.daily?.epoch) : null;
  const arena = style === "arena";
  const daily = today ? (arena ? progress.arenaDaily[today.key] : progress.daily[today.key]) : undefined;
  const choose = (playStyle: PlayStyle) => updateProgress((p) => ({ ...p, settings: { ...p.settings, playStyle } }));
  const survived = Object.values(progress.pits).filter((r) => r.best.survived).length;
  const escaped = LIFELINE_PITS.filter((p) => progress.ropes[p.id]?.best.out).length;
  const subline: Record<PlayStyle, string> = {
    classic: hydrated && progress.classic.played ? `Out alive ${progress.classic.released + progress.classic.squished} of ${progress.classic.played}` : "Ten turns, one rabbit, no help",
    tactics: hydrated ? `${survived} of 20 pits survived` : "Twenty pits in five chapters",
    lifeline: hydrated ? `${escaped} of ${LIFELINE_PITS.length} pits escaped` : "Fifteen pits in four chapters",
    arena: hydrated && progress.arena.played ? `Survived ${progress.arena.survived} of ${progress.arena.played} · furthest round ${progress.arena.bestRound}` : "Ten rounds of pounces, in real time",
  };

  return (
    <section className={`${panel.panel} ${styles.menu}`} aria-labelledby="tt-title">
      <p className={panel.kicker}>A pit, ten turns, one hungry rabbit</p>
      <h1 id="tt-title" className={panel.title}>
        Ten Turns <em className={styles.amp}>in the</em> Pit
      </h1>
      <p className={panel.lede}>{tenTurnsManifest.tagline} Last ten turns and a ladder comes down.</p>

      <fieldset className={styles.styles}>
        <legend className={styles.legend}>Play style</legend>
        {STYLES.map((s) => (
          <label key={s.id} className={styles.style} data-checked={s.id === style} data-ready={s.ready}>
            <input type="radio" name="play-style" value={s.id} checked={s.id === style} disabled={!s.ready} onChange={() => s.ready && choose(s.id as PlayStyle)} />
            <span className={styles.styleName}>{s.name}</span>
            <span className={styles.styleBlurb}>{s.blurb}</span>
          </label>
        ))}
      </fieldset>

      <div className={panel.actions}>
        <button type="button" className={panel.primary} onClick={onPlay} data-autofocus>
          <span className={panel.label}>
            {PLAY_LABEL[style]}
            <small>{subline[style]}</small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
        {arena && (
          <button type="button" className={panel.secondary} onClick={onEndless}>
            <span className={panel.label}>
              Endless Arena
              <small>{hydrated && progress.arena.endlessBest ? `Best: round ${progress.arena.endlessBest}` : "How many rounds can you last?"}</small>
            </span>
          </button>
        )}
        <button type="button" className={panel.secondary} onClick={onDaily}>
          <span className={panel.label}>
            {arena ? "Daily Arena" : "Daily Pit"}
            {today ? ` #${today.number}` : ""}
            <small>
              {daily
                ? daily.survived
                  ? "Survived today · play it again for fun"
                  : "Caught today · try again for fun"
                : arena
                  ? "Ten rounds, the same rabbits for everyone"
                  : "One Tactics pit, the same for everyone"}
            </small>
          </span>
        </button>
        <button type="button" className={panel.secondary} onClick={onTerminal}>
          <span className={panel.label}>
            1970s mode
            <small>The original on a terminal, every quirk intact</small>
          </span>
        </button>
      </div>

      <div className={panel.row}>
        <button type="button" className={panel.quiet} onClick={onRecords}>
          Records
        </button>
        <button type="button" className={panel.quiet} onClick={onSettings}>
          Game settings
        </button>
      </div>
    </section>
  );
}
