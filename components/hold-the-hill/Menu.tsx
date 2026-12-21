"use client";

import { useHydrated } from "@/components/kit/hooks";
import { dailyHill } from "@/lib/hold-the-hill/daily";
import type { Progress } from "@/lib/hold-the-hill/progress";
import ui from "./ui.module.css";

/*
 * The game menu, over the live hill: Classic first, because it is the 1982
 * duel; then the Long War (with Continue when one is under way), the day's
 * hill, and the 1982 screen itself.
 */

type Props = {
  progress: Progress;
  onClassic: () => void;
  onWar: () => void;
  onDaily: () => void;
  on1982: () => void;
  onRecords: () => void;
  onSettings: () => void;
};

export function Menu({ progress, onClassic, onWar, onDaily, on1982, onRecords, onSettings }: Props) {
  const hydrated = useHydrated();
  const today = hydrated ? dailyHill() : null;
  const played = today ? progress.daily[today.key] : undefined;
  const war = hydrated ? progress.war.current : null;
  const classic = hydrated ? progress.classic : null;

  return (
    <section className={ui.panel} aria-labelledby="hh-title">
      <p className={ui.kicker}>An artillery duel · first fired in 1982</p>
      <h1 id="hh-title" className={ui.wordmark}>
        Hold the Hill
      </h1>
      <p className={ui.lede}>Two guns, one hill, a hundred men a side, and before every shot a man walks out of each camp.</p>
      <div className={ui.modes}>
        <button type="button" className={ui.mode} data-primary="true" onClick={onClassic}>
          <strong>Classic</strong>
          <span>{classic && classic.battles ? `The 1982 duel · ${classic.won} won of ${classic.battles}` : "The 1982 duel, against a commander or a friend"}</span>
        </button>
        <button type="button" className={ui.mode} onClick={onWar}>
          <strong>{war ? "The Long War: continue" : "The Long War"}</strong>
          <span>{war ? "Your companies are waiting on the hill" : "Three seasons, nine battles, and the men you lose stay lost"}</span>
        </button>
        <button type="button" className={ui.mode} onClick={onDaily}>
          <strong>{today ? `Daily Hill #${today.number}` : "Daily Hill"}</strong>
          <span>{played ? (played.won ? `Held today in ${played.shots} ${played.shots === 1 ? "shot" : "shots"}` : "Played today · the hill was lost") : "One battle a day, the same hill for everyone"}</span>
        </button>
        <button type="button" className={ui.mode} onClick={on1982}>
          <strong>1982 mode</strong>
          <span>The program’s own screen, typed numbers, every quirk</span>
        </button>
      </div>
      <div className={ui.links}>
        <button type="button" className={ui.link} onClick={onRecords}>
          Records
        </button>
        <button type="button" className={ui.link} onClick={onSettings}>
          Settings
        </button>
      </div>
    </section>
  );
}
