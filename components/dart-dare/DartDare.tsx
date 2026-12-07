"use client";

import { useCallback, useState } from "react";
import { GameShell } from "@/components/kit/GameShell";
import type { DocTab } from "@/components/kit/Story";
import { dailyFor, rivalSeat } from "@/lib/dart-dare/daily";
import { dartDareManifest } from "@/lib/dart-dare/manifest";
import type { MatchState, RivalId, Seat } from "@/lib/dart-dare/match";
import { afterGame, getProgress, updateProgress, useProgress } from "@/lib/dart-dare/progress";
import { dailyShare } from "@/lib/dart-dare/share";
import { medalFor, SPRINT_PARS } from "@/lib/dart-dare/sprint";
import { roundFont, signFont } from "./fonts";
import { PARTY_COLOURS } from "./looks";
import { Menu, type MenuChoice } from "./Menu";
import { Game } from "./play/Game";
import type { Session } from "./play/director";
import { Records } from "./Records";
import { Setup, type SetupKind } from "./Setup";
import { Terminal1978 } from "./Terminal1978";
import styles from "./DartDare.module.css";

/*
 * Dart Dare: the game menu and the screens it leads to. A game is a session
 * (a party, rivals, a Sprint step or the Daily Dare); when it ends, the
 * session decides what goes into the player's progress.
 */

type Screen =
  | { kind: "menu" }
  | { kind: "setup"; setup: SetupKind }
  | { kind: "records" }
  | { kind: "terminal" }
  | { kind: "game"; session: Session; key: number };

const SHORTCUTS = [
  { keys: "1  2  3", does: "Fast, Controlled or Underarm" },
  { keys: "Space  Enter", does: "Stop the needle (twice with the Pro meter); skip the flight" },
  { keys: "Any key", does: "Take the dart on the pass-the-dart card" },
  { keys: "Ctrl+C", does: "Break out of an endless 1978 game" },
];

/** A fresh table for every game. */
const freshSeed = () => `dart-dare/${Date.now().toString(36)}/${Math.floor(Math.random() * 2 ** 31).toString(36)}`;

function dailySession(): Session {
  const today = dailyFor();
  const you: Seat = { kind: "human", name: getProgress().party[0]?.name || "You", colour: PARTY_COLOURS[0] };
  return {
    kind: "daily",
    seats: [you, ...today.rivals.map(rivalSeat)],
    seed: today.seed,
    daily: { number: today.number, key: today.key, practice: !!getProgress().daily[today.key] },
  };
}

/** The same table again: a new seed, or the Daily again as practice. */
function again(session: Session): Session {
  if (session.kind === "daily" && session.daily) return { ...session, daily: { ...session.daily, practice: true } };
  return { ...session, seed: freshSeed() };
}

export function DartDare({ docs }: { docs: DocTab[] }) {
  const progress = useProgress();
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });

  const toMenu = useCallback(() => setScreen({ kind: "menu" }), []);
  const play = useCallback((session: Session) => setScreen({ kind: "game", session, key: Date.now() }), []);

  const choose = (choice: MenuChoice) => {
    if (choice === "party" || choice === "cpu" || choice === "sprint") setScreen({ kind: "setup", setup: choice });
    else if (choice === "daily") play(dailySession());
    else setScreen({ kind: choice });
  };

  const startFromSetup = (setup: SetupKind) => (start: { seats: Seat[]; step?: number }) => {
    if (setup === "party") updateProgress((p) => ({ ...p, party: start.seats.map((s) => ({ name: s.name, colour: s.colour })) }));
    if (setup === "cpu") {
      const lineup = start.seats.flatMap((s) => (s.kind === "cpu" ? [s.rival as RivalId] : []));
      updateProgress((p) => ({ ...p, lineup }));
    }
    play({ kind: setup === "cpu" ? "vs-cpu" : setup, seats: start.seats, seed: freshSeed(), step: start.step });
  };

  const finish = (session: Session) => (match: MatchState) =>
    updateProgress((p) =>
      afterGame(p, {
        state: match,
        kind: session.kind,
        used: { meter: p.settings.meter, steady: p.settings.steady },
        step: session.step,
        daily: session.daily && !session.daily.practice ? { key: session.daily.key, share: dailyShare(match, session.daily.number) } : undefined,
      }),
    );

  /** After a Sprint that made par, the next step up, if there is one. */
  const nextStep = (session: Session) => (match: MatchState) => {
    if (session.kind !== "sprint" || session.step === undefined) return undefined;
    const next = session.step + 1;
    if (next >= SPRINT_PARS.length || !medalFor(SPRINT_PARS[session.step], match.log.length)) return undefined;
    return () => play({ ...session, step: next, seed: freshSeed() });
  };

  return (
    <GameShell game={dartDareManifest} docs={docs} className={`${styles.app} ${signFont.variable} ${roundFont.variable}`} shortcuts={SHORTCUTS}>
      <main className={styles.main}>
        {screen.kind === "game" ? (
          <Game
            key={screen.key}
            session={screen.session}
            settings={progress.settings}
            onExit={toMenu}
            onAgain={() => play(again(screen.session))}
            onFinish={finish(screen.session)}
            onNextStep={nextStep(screen.session)}
          />
        ) : screen.kind === "setup" ? (
          <Setup kind={screen.setup} progress={progress} onStart={startFromSetup(screen.setup)} onBack={toMenu} />
        ) : screen.kind === "records" ? (
          <Records progress={progress} onBack={toMenu} />
        ) : screen.kind === "terminal" ? (
          <Terminal1978 onExit={toMenu} />
        ) : (
          <Menu progress={progress} howTo={docs.find((d) => d.id === "howtoplay")} onChoose={choose} />
        )}
      </main>
    </GameShell>
  );
}
