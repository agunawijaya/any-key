"use client";

import { useState } from "react";
import { Dialog } from "@/components/kit/Dialog";
import { useHydrated } from "@/components/kit/hooks";
import type { DocTab } from "@/components/kit/Story";
import { ACTS } from "@/lib/great-remainder/acts";
import { DUEL_RULES } from "@/lib/great-remainder/duel";
import { greatRemainderManifest } from "@/lib/great-remainder/manifest";
import type { Progress } from "@/lib/great-remainder/progress";
import { dailyRiddle } from "@/lib/great-remainder/riddle";
import { CardFan } from "./art/Props";
import { POSES } from "./art/magician/rig";
import styles from "./GreatRemainder.module.css";
import { useDark, useMagician, useStageVisible } from "./hooks";
import { BookIcon, DuelIcon, RiddleIcon, SpotlightIcon, StopwatchIcon, TerminalIcon } from "./icons";
import menu from "./menu.module.css";
import { Theatre } from "./theatre/Theatre";
import { Scene } from "./ui/Scene";

/*
 * The game menu: the theatre with tonight's magician welcoming the house,
 * and the playbill with the ways to spend the evening.
 */

type Props = {
  progress: Progress;
  howTo?: DocTab;
  onBook: () => void;
  onDuel: () => void;
  onDaily: () => void;
  onTerminal: () => void;
  onSpeed: () => void;
  onPerform: () => void;
  onRecords: () => void;
  onCast: () => void;
};

export function Menu({ progress, howTo, onBook, onDuel, onDaily, onTerminal, onSpeed, onPerform, onRecords, onCast }: Props) {
  const hydrated = useHydrated();
  const dark = useDark();
  const magician = useMagician();
  const running = useStageVisible();
  const [reading, setReading] = useState(false);
  const today = hydrated ? dailyRiddle() : null;
  const todayDone = today ? progress.daily[today.key] : undefined;
  const ready = ACTS.filter((a) => a.ready);
  const mastered = ready.filter((a) => progress.acts[a.id].mastered).length;
  const seen = ready.filter((a) => progress.acts[a.id].showSeen).length;
  const level = DUEL_RULES[progress.duel.level];

  const theatre = (
    <Theatre
      dark={dark}
      variant={magician}
      pose={POSES.welcome}
      running={running}
      label={`${magician.label} welcomes the house on a poster stage, under a sunburst and a gilded arch.`}
      ribbon="THINK OF A NUMBER · ANY NUMBER"
      billing="An evening of arithmetical marvels · Seven tricks · Nightly"
      inLeft={(inks) => <CardFan inks={inks} />}
    />
  );

  return (
    <Scene theatre={theatre} label="Game menu">
      <p className={styles.kicker}>A magic show · first performed in 1978</p>
      <h1 className={menu.wordmark}>The Great Remainder</h1>
      <p className={menu.tagline}>Think of a number. Any number.</p>
      <p className={menu.tonight}>
        <span>Tonight: {magician.label}</span>
        <button type="button" className={styles.link} onClick={onCast}>
          change magician
        </button>
      </p>

      <nav className={menu.modes} aria-label="Ways to play">
        <button type="button" className={menu.mode} data-primary onClick={onBook}>
          <span className={menu.modeIcon} aria-hidden>
            <BookIcon />
          </span>
          <span className={menu.modeName}>
            The Show <span className={menu.modeMeta}>{seen ? `${seen} of ${ready.length} seen · ${mastered} mastered` : "Start here"}</span>
          </span>
          <span className={menu.modeBlurb}>The book of tricks: watch each one, see how it works, then do it yourself.</span>
        </button>
        <button type="button" className={menu.mode} onClick={onDuel}>
          <span className={menu.modeIcon} aria-hidden>
            <DuelIcon />
          </span>
          <span className={menu.modeName}>
            Mind Duel <span className={menu.modeMeta}>{progress.duel.played ? `${progress.duel.won} won · ${level.title}` : "Up to 1,000"}</span>
          </span>
          <span className={menu.modeBlurb}>The magician hides a number. Ask for remainders and name it before your cards run out.</span>
        </button>
        <button type="button" className={menu.mode} onClick={onDaily} disabled={!today}>
          <span className={menu.modeIcon} aria-hidden>
            <RiddleIcon />
          </span>
          <span className={menu.modeName}>
            Daily Riddle <span className={menu.modeMeta}>{today ? (todayDone ? (todayDone.solved ? `Solved in ${todayDone.tries}` : "Tomorrow, then") : `#${today.number}`) : ""}</span>
          </span>
          <span className={menu.modeBlurb}>{todayDone ? "Done for today. Again for practice?" : "One remainder riddle a day, the same for everyone."}</span>
        </button>
        <button type="button" className={menu.mode} onClick={onSpeed}>
          <span className={menu.modeIcon} aria-hidden>
            <StopwatchIcon />
          </span>
          <span className={menu.modeName}>
            Speed Apprentice <span className={menu.modeMeta}>{mastered ? `Best ${Math.max(...Object.values(progress.speed.bests))}` : "Master a trick first"}</span>
          </span>
          <span className={menu.modeBlurb}>Every trick you&rsquo;ve mastered, against a ninety-second clock.</span>
        </button>
        <button type="button" className={menu.mode} onClick={onPerform}>
          <span className={menu.modeIcon} aria-hidden>
            <SpotlightIcon />
          </span>
          <span className={menu.modeName}>
            Perform <span className={menu.modeMeta}>{progress.perform.reveals ? `${progress.perform.reveals} shown` : "For a live audience"}</span>
          </span>
          <span className={menu.modeBlurb}>The apparatus full screen, for a crowd in the room, with a crib only you can see.</span>
        </button>
        <button type="button" className={menu.mode} onClick={onTerminal}>
          <span className={menu.modeIcon} aria-hidden>
            <TerminalIcon />
          </span>
          <span className={menu.modeName}>
            1978 mode <span className={menu.modeMeta}>{progress.original.rounds ? `${progress.original.rounds} rounds` : "Teletype, 1978"}</span>
          </span>
          <span className={menu.modeBlurb}>The original program, every quirk intact, on a teletype.</span>
        </button>
      </nav>

      <div className={menu.links}>
        <button type="button" className={styles.link} onClick={onRecords}>
          Records and settings
        </button>
        {howTo && (
          <button type="button" className={styles.link} onClick={() => setReading(true)}>
            How to play
          </button>
        )}
      </div>

      {today && (
        <aside className={menu.trivia} aria-label="From the programme notes">
          <p className={menu.triviaKicker}>From the programme notes</p>
          <p>{greatRemainderManifest.trivia[today.number % greatRemainderManifest.trivia.length]}</p>
        </aside>
      )}

      {reading && howTo && (
        <Dialog title="How to play" kicker="The Great Remainder" size="sheet" onClose={() => setReading(false)}>
          <div className={menu.doc} dangerouslySetInnerHTML={{ __html: howTo.html }} />
        </Dialog>
      )}
    </Scene>
  );
}
