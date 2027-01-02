"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { Results } from "@/components/kit/Results";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { ShareButton } from "@/components/kit/ShareButton";
import { holdAnnouncements } from "@/lib/kit/achievements";
import { standings, throwsBy, type MatchState } from "@/lib/dart-dare/match";
import { STYLE_NAMES, THROW_STYLES, type ThrowStyle } from "@/lib/dart-dare/odds";
import type { DartSettings } from "@/lib/dart-dare/progress";
import { RIVALS } from "@/lib/dart-dare/rivals";
import { MEDAL_NAMES, medalFor, SPRINT_PARS } from "@/lib/dart-dare/sprint";
import { dailyShare } from "@/lib/dart-dare/share";
import { useAutofocus } from "../hooks";
import { MedalIcon } from "../icons";
import { RivalFace, type Mood } from "../RivalFace";
import { SceneView } from "../SceneView";
import { VenuePicker } from "../VenuePicker";
import { MEDAL_COLOURS } from "../Setup";
import { useGameSound } from "../sound";
import { GameDirector, type DirectorEvent, type Phase, type Session } from "./director";
import { Rail } from "./Rail";
import { FEEL, ThrowCards } from "./ThrowCards";
import styles from "./Game.module.css";

/*
 * The throw screen: the venue and the board, the rail of standings, the
 * three throw cards, and whatever the moment needs on top: the pass-the-dart
 * card, a rival's line, the points, the end of a round, the results.
 */

type Props = {
  session: Session;
  settings: DartSettings;
  onExit: () => void;
  onAgain: () => void;
  /** Records the game; returns the keycaps it unlocked. */
  onFinish: (match: MatchState) => string[];
  /** The next Sprint step, when this run opened it. */
  onNextStep?: (match: MatchState) => (() => void) | undefined;
};

const MODE_NAMES = { party: "Party", "vs-cpu": "Vs CPU", sprint: "Solo Sprint", daily: "Daily Dare" } as const;

const POINT_WORDS: Record<number, string> = { 40: "Bullseye!", 30: "30", 20: "20", 10: "10", 0: "Miss" };

const typing = (target: EventTarget | null) => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;

export function Game({ session, settings, onExit, onAgain, onFinish, onNextStep }: Props) {
  const reducedMotion = useReducedMotion();
  const shell = useShell();
  const [director] = useState(() => new GameDirector(session, settings, reducedMotion));
  const view = useSyncExternalStore(director.subscribe, director.snapshot, director.snapshot);
  const [paused, setPaused] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const [pickingVenue, setPickingVenue] = useState(false);
  const { match, phase } = view;
  // The venue picker holds the game like the pause menu does: the scene stops and the keys go to the dialog.
  const hidden = paused || pickingVenue || shell.tab === "story";
  const handoverRef = useRef<HTMLButtonElement>(null);
  useAutofocus(handoverRef, phase.kind === "handover" && !hidden ? view.version : 0);

  useGameSound(director, hidden);

  useEffect(() => director.start(), [director]);

  useEffect(() => director.updateSettings(settings, reducedMotion), [director, settings, reducedMotion]);

  // The result is recorded the moment somebody wins; the keycaps wait for the results card.
  useEffect(() => {
    let release: (() => void) | null = null;
    const stop = director.onEvent((event: DirectorEvent) => {
      if (event.kind === "won") {
        release = holdAnnouncements();
        setUnlocked(onFinish(director.snapshot().match));
      }
      if (event.kind === "results") release?.();
      else setSaid(describe(event, director.snapshot().match));
    });
    return () => {
      stop();
      release?.();
    };
  }, [director, onFinish]);

  usePlayScreen({
    screen: phase.kind === "results" ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items:
      phase.kind === "results"
        ? []
        : [
            { label: "Start this game over", onSelect: onAgain, startsOver: true },
            { label: "Venue", onSelect: () => (setPaused(false), setPickingVenue(true)) },
          ],
    losesProgress: phase.kind !== "results" && match.log.length > 0,
    roundName: "this game",
    onMenu: onExit,
  });

  useEffect(() => {
    if (hidden || phase.kind === "results") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || typing(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      if (phase.kind === "handover") {
        if (event.key === "Escape" || event.key === "Tab" || event.key === "?" || event.key.length > 1 && !["Enter", " "].includes(event.key)) return;
        event.preventDefault();
        director.proceed();
        return;
      }
      const index = ["1", "2", "3"].indexOf(event.key);
      if (index >= 0 && (phase.kind === "choose" || phase.kind === "aim")) {
        event.preventDefault();
        director.pick(THROW_STYLES[index]);
        return;
      }
      if (event.key === " " || event.key === "Enter") {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        director.press();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [director, hidden, phase.kind]);

  const seat = match.config.seats[match.turn];
  const solo = match.config.seats.length === 1;

  return (
    <div className={styles.game}>
      <SceneView
        scene={director.scene}
        className={styles.canvas}
        label={sceneLabel(phase, match)}
        frozen={hidden}
        onFrame={director.tick}
        onPointerDown={() => {
          if (phase.kind !== "choose" && phase.kind !== "results") director.press();
        }}
      />

      <header className={styles.top}>
        <span className={styles.mode}>{MODE_NAMES[session.kind]}{session.daily ? ` #${session.daily.number}${session.daily.practice ? " · practice" : ""}` : ""}</span>
        {solo ? (
          <span className={styles.turn}>
            {match.winners ? `${match.scores[0]} in ${match.log.length} darts` : `Dart ${match.log.length + 1} · ${match.scores[0]} of 200`}
            {session.step !== undefined && <span className={styles.par}> · par {SPRINT_PARS[session.step]}</span>}
          </span>
        ) : (
          <span className={styles.turn} style={{ "--seat": seat.colour } as React.CSSProperties}>
            Round {match.round} · <strong>{match.winners ? "Game over" : dartOf(seat.name)}</strong>
          </span>
        )}
      </header>

      {!solo && <Rail match={match} compact={match.config.seats.length > 5} />}

      {phase.kind === "choose" && (
        <div className={styles.dock}>
          <p className={styles.dockTitle} style={{ "--seat": seat.colour } as React.CSSProperties}>
            {solo || seat.name === "You" ? "Pick your throw" : <>{seat.name}, pick a throw</>}
          </p>
          <ThrowCards onPick={(style) => director.pick(style)} />
        </div>
      )}

      {phase.kind === "aim" && (
        <div className={styles.hint} aria-live="polite">
          <span className={styles.hintStyle}>{STYLE_NAMES[phase.style]}</span>
          <span>{phase.steady ? "Steady hands is throwing for you…" : director.meter === "pro" ? "Stop once for power, again for aim" : "Click, Space or Enter to throw"}</span>
          {!phase.steady && <span className={styles.hintSub}>{FEEL[phase.style]} · 1 2 3 to change your mind</span>}
        </div>
      )}

      {phase.kind === "rival" && seat.kind === "cpu" && <RivalBubble id={seat.rival} mood="calm" line={`${STYLE_NAMES[phase.style]}, then.`} />}

      {phase.kind === "landed" && (
        <>
          <p key={view.version} className={styles.points} data-points={phase.result.scored.points}>
            {POINT_WORDS[phase.result.scored.points]}
          </p>
          {phase.line && match.config.seats[phase.seat].kind === "cpu" && (
            <RivalBubble id={(match.config.seats[phase.seat] as { rival: keyof typeof RIVALS }).rival} mood={moodFor(phase.result.scored.points)} line={phase.line} />
          )}
          {phase.roundEnded && !match.winners && <RoundBanner match={match} />}
        </>
      )}

      {phase.kind === "handover" && (
        <button ref={handoverRef} type="button" className={styles.handover} style={{ "--seat": seat.colour } as React.CSSProperties} onClick={() => director.proceed()} data-autofocus>
          <span className={styles.handoverKicker}>Round {match.round}</span>
          <span className={styles.handoverTitle}>Pass the dart to {seat.name}</span>
          <span className={styles.handoverScore}>
            {match.scores[match.turn]} points · {leaderLine(match, match.turn)}
          </span>
          <span className={styles.handoverGo}>Press any key or click when you have it</span>
        </button>
      )}

      {phase.kind === "won" && <WinBanner match={match} />}

      {phase.kind === "results" && (
        <GameResults match={match} session={session} unlocked={unlocked} onAgain={onAgain} onMenu={onExit} next={onNextStep?.(match)} />
      )}

      <p className={styles.srOnly} aria-live="polite">
        {said}
      </p>
      {pickingVenue && <VenuePicker setting="venue" current={settings.venue} onClose={() => setPickingVenue(false)} />}
    </div>
  );
}

/** "Rina's dart", "Bas' dart", and for the default name, "Your dart". */
const dartOf = (name: string) => (name === "You" ? "Your dart" : `${name}${name.endsWith("s") ? "'" : "'s"} dart`);

const moodFor = (points: number): Mood => (points >= 30 ? "happy" : points === 0 ? "glum" : "calm");

function RivalBubble({ id, mood, line }: { id: keyof typeof RIVALS; mood: Mood; line: string }) {
  return (
    <div className={styles.bubble} style={{ "--seat": RIVALS[id].colour } as React.CSSProperties}>
      <RivalFace id={id} mood={mood} size={64} />
      <p>
        <strong>{RIVALS[id].name}</strong>
        {line}
      </p>
    </div>
  );
}

function leaderLine(match: MatchState, seat: number): string {
  if (Math.max(...match.scores) === 0) return "nobody on the board yet";
  const ranked = standings(match);
  const leader = ranked[0];
  if (leader === seat) {
    const gap = match.scores[seat] - match.scores[ranked[1]];
    return gap > 0 ? `leading by ${gap}` : "level at the top";
  }
  const gap = match.scores[leader] - match.scores[seat];
  return gap ? `${gap} behind ${match.config.seats[leader].name}` : `level with ${match.config.seats[leader].name}`;
}

function RoundBanner({ match }: { match: MatchState }) {
  const leader = standings(match)[0];
  return (
    <p className={styles.roundBanner}>
      End of round {match.round - 1} · <strong style={{ color: match.config.seats[leader].colour }}>{match.config.seats[leader].name}</strong> leads on {match.scores[leader]}
    </p>
  );
}

function WinBanner({ match }: { match: MatchState }) {
  const winners = match.winners ?? [];
  const names = winners.map((w) => match.config.seats[w].name);
  return (
    <p className={styles.winBanner} style={{ "--seat": match.config.seats[winners[0]]?.colour } as React.CSSProperties}>
      {match.config.seats.length === 1 ? `200 in ${match.log.length}!` : winners.length > 1 ? `${names.join(" and ")} share it!` : `${names[0]} wins!`}
    </p>
  );
}

function GameResults({ match, session, unlocked, onAgain, onMenu, next }: { match: MatchState; session: Session; unlocked: string[]; onAgain: () => void; onMenu: () => void; next?: () => void }) {
  const winners = match.winners ?? [];
  const seats = match.config.seats;
  const humanWon = winners.some((w) => seats[w].kind === "human");
  const solo = seats.length === 1;
  const darts = match.log.length;
  const par = session.step !== undefined ? SPRINT_PARS[session.step] : null;
  const medal = par !== null ? medalFor(par, darts) : null;

  const title = solo
    ? medal
      ? `${MEDAL_NAMES[medal]}: 200 in ${darts}`
      : `200 in ${darts}, par was ${par}`
    : winners.length > 1
      ? `A shared win: ${winners.map((w) => seats[w].name).join(" and ")}`
      : `${seats[winners[0]].name} wins`;
  const tone = session.kind === "party" ? "win" : solo ? (medal ? "win" : "neutral") : humanWon ? "win" : "loss";
  const extras = [];
  if (next) extras.push({ label: "Next step on the ladder", onSelect: next, primary: true });
  if (session.kind === "daily" && session.daily && !session.daily.practice) extras.push({ label: "Share", node: <ShareButton text={dailyShare(match, session.daily.number)} label="Share today's dare" /> });

  return (
    <Results
      title={title}
      tone={tone}
      kicker={`${MODE_NAMES[session.kind]}${session.daily ? ` #${session.daily.number}` : ""} · ${solo ? `${darts} darts` : `${match.round} rounds`}`}
      art={solo && medal ? <MedalIcon size={64} colour={MEDAL_COLOURS[medal]} /> : seats[winners[0]]?.kind === "cpu" ? <RivalFace id={(seats[winners[0]] as { rival: keyof typeof RIVALS }).rival} mood="happy" size={72} /> : undefined}
      playAgainLabel={solo ? "Sprint again" : session.kind === "daily" ? "Practise again" : "Rematch"}
      onPlayAgain={onAgain}
      onMenu={onMenu}
      unlocked={{ gameId: "dart-dare", ids: unlocked }}
      extras={extras}
    >
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Player</th>
            <th scope="col">Score</th>
            {THROW_STYLES.map((s) => (
              <th key={s} scope="col">
                {STYLE_NAMES[s]}
              </th>
            ))}
            <th scope="col">Gold</th>
          </tr>
        </thead>
        <tbody>
          {standings(match).map((i) => {
            const mine = throwsBy(match, i);
            const count = (style: ThrowStyle) => mine.filter((d) => d.style === style).length;
            return (
              <tr key={i} data-winner={winners.includes(i) || undefined}>
                <th scope="row">
                  <span className={styles.tableDot} style={{ background: seats[i].colour }} />
                  {seats[i].name}
                </th>
                <td>{match.scores[i]}</td>
                {THROW_STYLES.map((s) => (
                  <td key={s}>{count(s)}</td>
                ))}
                <td>{mine.filter((d) => d.points === 40).length}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {solo && par !== null && <p className={styles.resultNote}>{medal ? `Par ${par}: bronze at ${par}, silver at ${par - 1}, gold at ${par - 2}.` : `Par for this step is ${par}. Fast throws are the way to the low pars.`}</p>}
    </Results>
  );
}

function describe(event: DirectorEvent, match: MatchState): string {
  const name = (seat: number) => match.config.seats[seat]?.name ?? "";
  switch (event.kind) {
    case "turn":
      return `${name(event.seat)} to throw.`;
    case "release":
      return `${STYLE_NAMES[event.style]} throw.`;
    case "landed":
      return `${name(event.seat)}: ${event.result.scored.points ? `${event.result.scored.points} points` : "a miss"}. ${match.scores[event.seat]} in all.`;
    case "round":
      return `Round ${event.round}.`;
    case "won":
      return `${event.winners.map(name).join(" and ")} ${event.winners.length > 1 ? "share the win" : "wins"}.`;
    case "results":
      return "";
  }
}

function sceneLabel(phase: Phase, match: MatchState): string {
  const seat = match.config.seats[match.turn];
  if (phase.kind === "aim") return `The throw meter for a ${STYLE_NAMES[phase.style]} throw. Click, Space or Enter to throw.`;
  if (phase.kind === "rival") return `${seat.name} is throwing.`;
  return "The booth and the board.";
}
