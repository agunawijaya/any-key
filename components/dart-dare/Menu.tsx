"use client";

import { useState } from "react";
import { Dialog } from "@/components/kit/Dialog";
import { useHydrated, useReducedMotion } from "@/components/kit/hooks";
import type { DocTab } from "@/components/kit/Story";
import { dailyFor } from "@/lib/dart-dare/daily";
import { dartDareManifest } from "@/lib/dart-dare/manifest";
import { STYLE_NAMES, THROW_STYLES } from "@/lib/dart-dare/odds";
import type { Progress } from "@/lib/dart-dare/progress";
import { RIVALS } from "@/lib/dart-dare/rivals";
import { SPRINT_PARS } from "@/lib/dart-dare/sprint";
import { DailyIcon, PartyIcon, RecordsIcon, RivalIcon, SprintIcon, TerminalIcon } from "./icons";
import { RingChart } from "./RingChart";
import { DemoView } from "./SceneView";
import { venueById } from "./venues";
import panel from "./panel.module.css";
import styles from "./Menu.module.css";

/*
 * The game menu: the rivals throwing at the venue behind, and on the left the
 * ways to play, with the game's one big idea shown up front: three throws,
 * three different shapes of luck, one average.
 */

export type MenuChoice = "party" | "cpu" | "sprint" | "daily" | "terminal" | "records";

type Props = {
  progress: Progress;
  howTo?: DocTab;
  onChoose: (choice: MenuChoice) => void;
};

export function Menu({ progress, howTo, onChoose }: Props) {
  const hydrated = useHydrated();
  const reducedMotion = useReducedMotion();
  const [reading, setReading] = useState(false);
  const today = hydrated ? dailyFor() : null;
  const todayDone = today ? progress.daily[today.key] : undefined;
  const venue = venueById(progress.settings.venue);
  const step = progress.sprint.step;

  const modes: { id: MenuChoice; name: string; blurb: string; meta: string; icon: React.ReactNode; primary?: boolean }[] = [
    {
      id: "party",
      name: "Party",
      blurb: "Two to eight of you on one screen. Pass the dart along.",
      meta: progress.party.length ? `${progress.party.length} players` : "2–8 players",
      icon: <PartyIcon size={26} />,
      primary: true,
    },
    {
      id: "cpu",
      name: "Vs CPU",
      blurb: "Up to three rivals, each with its own idea of risk.",
      meta: progress.lineup.map((id) => RIVALS[id].name).join(", "),
      icon: <RivalIcon size={26} />,
    },
    {
      id: "sprint",
      name: "Solo Sprint",
      blurb: "200 in as few darts as you dare. Climb the ladder of pars.",
      meta: `Step ${step + 1} · par ${SPRINT_PARS[step]}`,
      icon: <SprintIcon size={26} />,
    },
    {
      id: "daily",
      name: "Daily Dare",
      blurb: todayDone ? "Thrown today. Again, just for practice?" : "The same needles and rivals for everyone today.",
      meta: today ? (todayDone ? `${todayDone.score} in ${todayDone.darts}` : `#${today.number}`) : " ",
      icon: <DailyIcon size={26} />,
    },
    {
      id: "terminal",
      name: "1978 mode",
      blurb: "The original program on a terminal, up to twenty players, quirks and all.",
      meta: progress.original.games ? `${progress.original.games} played` : "1978",
      icon: <TerminalIcon size={26} />,
    },
  ];

  return (
    <div className={panel.screen}>
      <DemoView
        seed="menu"
        venue={venue.id}
        reducedMotion={reducedMotion}
        className={panel.canvas}
        label={`The ${venue.name}: four rivals take turns throwing darts at the booth.`}
      />

      <section className={panel.panel} aria-labelledby="dart-dare-title">
        <p className={panel.kicker}>Party darts · first thrown in 1978</p>
        <h1 id="dart-dare-title" className={styles.wordmark}>
          Dart Dare
        </h1>
        <p className={styles.tagline}>Same average. Different nerve.</p>

        <div className={styles.throws} aria-label="The three throws all average 18 points">
          {THROW_STYLES.map((style, i) => (
            <div key={style} className={styles.throw}>
              <RingChart style={style} size={54} />
              <span className={styles.throwName}>
                <kbd className={panel.key}>{i + 1}</kbd> {STYLE_NAMES[style]}
              </span>
              <span className={styles.throwAvg}>average 18</span>
            </div>
          ))}
        </div>

        <nav className={styles.modes} aria-label="Ways to play">
          {modes.map((mode) => (
            <button key={mode.id} type="button" className={styles.mode} data-primary={mode.primary || undefined} onClick={() => onChoose(mode.id)} disabled={mode.id === "daily" && !today}>
              <span className={styles.modeIcon} aria-hidden>
                {mode.icon}
              </span>
              <span className={styles.modeText}>
                <span className={styles.modeName}>{mode.name}</span>
                <span className={styles.modeBlurb}>{mode.blurb}</span>
              </span>
              <span className={styles.modeMeta}>{mode.meta}</span>
            </button>
          ))}
        </nav>

        <div className={styles.links}>
          <button type="button" className={styles.link} onClick={() => onChoose("records")}>
            <RecordsIcon size={18} /> Records and settings
          </button>
          {howTo && (
            <button type="button" className={styles.link} onClick={() => setReading(true)}>
              How to play
            </button>
          )}
        </div>

        {today && (
          <aside className={styles.trivia} aria-label="From the 1978 listing">
            <p className={styles.triviaKicker}>From the 1978 listing</p>
            <p>{dartDareManifest.trivia[today.number % dartDareManifest.trivia.length]}</p>
          </aside>
        )}
      </section>

      {reading && howTo && (
        <Dialog title="How to play" kicker="Dart Dare" size="sheet" onClose={() => setReading(false)}>
          <div className={styles.doc} dangerouslySetInnerHTML={{ __html: howTo.html }} />
        </Dialog>
      )}
    </div>
  );
}
