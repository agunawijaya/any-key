"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ShareButton } from "@/components/kit/ShareButton";
import { ShareText } from "@/components/kit/ShareText";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { StarIcon } from "@/components/kit/icons";
import type { ComputerId } from "@/lib/outta/campaign";
import { dailyTag, dailyTitle, shareText, type Daily } from "@/lib/outta/daily";
import { Game, LETTERS, type Dir } from "@/lib/outta/engine";
import type { Settings } from "@/lib/outta/levels";
import { earnedMidRun } from "@/lib/outta/keycaps";
import { getProgress, updateProgress, useProgress, withAchievement } from "@/lib/outta/progress";
import { hasModifier, isTypingTarget } from "@/lib/kit/keys";
import { prefersReducedMotion } from "@/lib/kit/appearance";
import { DARK, drawRoute, LIGHT, paint, WORLDS, type Boom, type Palette } from "./render";
import { CAUSES, fmt, KEY_DIRS, keyOf, playSound } from "./shared";
import { ArrowIcon } from "@/components/kit/icons";
import { Hearts } from "./Hearts";
import { RestartConfirm, type RestartAsk } from "./RestartConfirm";
import styles from "./Play.module.css";

export type Session = {
  kind: "run" | "screen" | "daily";
  title: string;
  settings: Settings;
  seed: number;
  world?: ComputerId;
  screenId?: string;
  daily?: Daily;
  /** A Daily you have already finished today: this one is practice and isn't recorded. */
  practice?: boolean;
};

export type Finish = { chainBest: number; popped: boolean };

type Props = {
  session: Session;
  sound: boolean;
  /** Back to the game menu. */
  onExit: () => void;
  /** Campaign screens only: back to the map of screens. */
  onScreens?: () => void;
  onNewScreen?: () => void;
  onNext?: () => void;
  /** `countsForDaily` is true for the one run that is today's Daily try (the first one started). */
  onFinish: (g: Game, finish: Finish, countsForDaily: boolean) => void;
  /** Daily only: called at the first move and again if the counting run is left or restarted unfinished. */
  onDailyRun?: (g: Game) => void;
};

type Restart = "again" | "new";

const askFor = (which: Restart, seconds: number, session: Session): RestartAsk => {
  const elapsed = `${fmt(seconds)} s`;
  const tail = session.kind === "daily" ? " Today's first try is already on the board; this one would be left as it stands." : "";
  return which === "again"
    ? { title: "Restart this run?", body: `You are ${elapsed} into this escape. Starting over drops it.${tail}`, confirmLabel: "Restart" }
    : { title: "Start a new run?", body: `You are ${elapsed} into this escape. A new screen drops it.${tail}`, confirmLabel: "New run" };
};

type Hud = {
  t: number;
  hearts: number;
  bombs: number;
  mega: number;
  chain: number;
  rush: number;
  letters: string[];
  hesitation: number;
  state: Game["state"];
  stuck: boolean;
  waiting: boolean;
  cause: string;
};

const hudOf = (g: Game, waiting: boolean, cause: string): Hud => ({
  t: g.t,
  hearts: g.hearts,
  bombs: g.bombsLeft(),
  mega: g.megas,
  chain: g.chainCharges,
  rush: g.rushLeft(),
  letters: [...g.collected],
  hesitation: g.hesitation(),
  state: g.state,
  stuck: g.state === "playing" && g.t - g.lastStepAt > 8,
  waiting,
  cause,
});

const paletteFor = (world?: ComputerId): Palette | null => (world ? WORLDS[world] : null);

export function Play({ session, sound, onExit, onScreens, onNewScreen, onNext, onFinish, onDailyRun }: Props) {
  const progress = useProgress();
  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<Hud | null>(null);
  const [over, setOver] = useState<Game | null>(null);
  const [asking, setAsking] = useState<Restart | null>(null);
  // Which run is today's Daily try: the first one started. A run restarted before its first move hands it on.
  const [countingRun, setCountingRun] = useState(session.kind === "daily" && !session.practice ? 0 : -1);
  const shell = useShell();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const heldRef = useRef<{ dir: Dir; since: number } | null>(null);
  const pausedRef = useRef(false);
  /** The clock waits for the first move, so you can study the screen first. */
  const startedRef = useRef(false);
  const soundRef = useRef(sound);
  const finishRef = useRef(onFinish);
  const dailyRunRef = useRef(onDailyRun);

  useEffect(() => {
    // The clock also waits while the restart question is open.
    pausedRef.current = paused || !!asking;
    soundRef.current = sound;
    finishRef.current = onFinish;
    dailyRunRef.current = onDailyRun;
  });

  // One game per session and restart; the loop draws it and runs its clock.
  useEffect(() => {
    const game = new Game(session.settings, session.seed);
    gameRef.current = game;
    startedRef.current = false;
    // Only the first Daily run started counts; restarting it makes the next ones practice.
    const countsForDaily = run === countingRun;
    const awarded = new Set<string>();
    let begun = false;
    let cause = "";
    let reported = false;
    const finish: Finish = { chainBest: 0, popped: false };
    const booms: Boom[] = [];
    const reduced = prefersReducedMotion();
    let last = performance.now();
    let lastHud = 0;
    let frame = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (startedRef.current && !begun) {
        begun = true;
        if (countsForDaily) dailyRunRef.current?.(game);
      }
      if (!pausedRef.current && startedRef.current) {
        const held = heldRef.current;
        if (held && now - held.since > 180) game.move(held.dir);
        game.update(dt);
        for (const e of game.drainEvents()) {
          if (e.kind === "boom") {
            booms.push({ x: e.x, y: e.y, at: now / 1000, cells: e.cells, chain: e.chain, mega: e.mega, blocks: e.blocks });
            if (e.chain && e.by === "you") finish.chainBest = Math.max(finish.chainBest, e.broken);
          }
          // Pop! is for your own bombs; a chaser caught in the Copycat's blast doesn't count.
          if (e.kind === "pop" && e.by === "you") finish.popped = true;
          if (e.kind === "hit") cause = CAUSES[e.by] ?? "";
          if (soundRef.current) playSound(e);
        }
        while (booms.length && now / 1000 - booms[0].at > 0.5) booms.shift();
        awardKeycaps(earnedMidRun(game, finish), awarded);
      }
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (canvas && wrap) {
        const pal = paletteFor(session.world) ?? (document.documentElement.dataset.theme === "dark" ? DARK : LIGHT);
        paint(canvas, wrap, game, pal, booms, now / 1000, reduced);
      }
      if (game.state !== "playing" && !reported) {
        reported = true;
        finishRef.current(game, finish, countsForDaily);
        setOver(game);
      }
      if (now - lastHud > 90) {
        lastHud = now;
        setHud(hudOf(game, !startedRef.current, cause));
      }
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      // Leaving or restarting a started Daily run books it as it stands.
      if (countsForDaily && begun && game.state === "playing") dailyRunRef.current?.(game);
    };
  }, [session, run, countingRun]);

  const restart = useCallback(() => {
    setPaused(false);
    setOver(null);
    if (!startedRef.current) setCountingRun((counting) => (counting === run ? run + 1 : counting));
    setRun(run + 1);
  }, [run]);
  const startOver = useCallback(
    (which: Restart) => {
      setAsking(null);
      if (which === "again") restart();
      else onNewScreen?.();
    },
    [onNewScreen, restart],
  );
  /** Restarts at once when nothing would be lost; otherwise pauses and asks. */
  const askToRestart = useCallback(
    (which: Restart) => {
      const game = gameRef.current;
      const inProgress = !!game && startedRef.current && game.state === "playing";
      if (!inProgress) return startOver(which);
      setAsking(which);
    },
    [startOver],
  );
  const keepGoing = useCallback(() => setAsking(null), []);
  const bomb = useCallback(() => {
    startedRef.current = true;
    gameRef.current?.bomb();
  }, []);
  const megaBomb = useCallback(() => {
    startedRef.current = true;
    gameRef.current?.megaBomb();
  }, []);
  const press = useCallback((dir: Dir) => {
    startedRef.current = true;
    gameRef.current?.move(dir);
    heldRef.current = { dir, since: performance.now() };
  }, []);
  const release = useCallback((dir?: Dir) => {
    if (!dir || heldRef.current?.dir === dir) heldRef.current = null;
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (hasModifier(e) || isTypingTarget(e.target)) return;
      // The restart question handles its own keys.
      if (asking) return;
      const key = keyOf(e);
      // While the pause menu is open only its shortcuts work: P resumes, R and N start over.
      if (pausedRef.current) {
        if (key === "p") setPaused(false);
        else if (key === "r") askToRestart("again");
        else if (key === "n" && onNewScreen) askToRestart("new");
        return;
      }
      const dir = KEY_DIRS[key];
      if (dir) {
        e.preventDefault();
        if (!e.repeat) press(dir);
        return;
      }
      if (key === " " || key === "b") {
        e.preventDefault();
        if (!e.repeat) bomb();
      } else if ((key === "m" || key === "e") && session.settings.megaBombs > 0) {
        e.preventDefault();
        if (!e.repeat) megaBomb();
      } else if (key === "r") {
        e.preventDefault();
        if (!e.repeat) askToRestart("again");
      } else if (key === "n" && onNewScreen) {
        e.preventDefault();
        if (!e.repeat) askToRestart("new");
      } else if (key === "Enter" && over && onNext && over.state === "won") onNext();
      else if (key === "h" && over) {
        e.preventDefault();
        shell.toHall();
      } else if (key === "p") setPaused(true);
    };
    const up = (e: KeyboardEvent) => {
      const dir = KEY_DIRS[keyOf(e)];
      if (dir) release(dir);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [askToRestart, asking, bomb, megaBomb, onNewScreen, onNext, over, press, release, session.settings.megaBombs, shell]);

  usePlayScreen({
    screen: over ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      { label: "Try again", shortcut: "R", onSelect: () => askToRestart("again") },
      ...(onNewScreen ? [{ label: "New screen", shortcut: "N", onSelect: () => askToRestart("new") }] : []),
      ...(onScreens ? [{ label: "Screens map", onSelect: onScreens }] : []),
    ],
    losesProgress: !!hud && !hud.waiting && !over,
    roundName: "this escape",
    onMenu: onExit,
  });

  const s = session.settings;
  const crash = s.exitMode === "crash";
  const stars = over?.stars() ?? [false, false, false];
  const today = session.daily ? progress.daily[session.daily.key] : undefined;
  // Only the first Daily run started counts; every later one, here or after a restart, is practice.
  const practice = !!session.daily && run !== countingRun;
  const title = session.daily ? dailyTitle(session.daily, practice) : session.title;
  const shareBody = !session.daily || !over ? undefined : practice ? shareText(session.daily, over, true) : today?.share;

  return (
    <div className={styles.play} data-world={session.world}>
      <div className={styles.bar}>
        <button type="button" className={styles.tool} onClick={shell.toMenu}>
          Game menu
        </button>
        <div className={styles.titles}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.blurb}>{s.blurb}</p>
        </div>
        <div className={styles.runTools}>
          <button type="button" className={styles.tool} onClick={() => askToRestart("again")}>
            Again <kbd>R</kbd>
          </button>
          {onNewScreen && (
            <button type="button" className={styles.tool} onClick={() => askToRestart("new")}>
              New screen <kbd>N</kbd>
            </button>
          )}
        </div>
      </div>

      <div className={styles.hud}>
        <span className={styles.stat}>
          <b>{fmt(hud?.t ?? 0)}</b> s <small>/ par {s.par}</small>
        </span>
        <span className={styles.stat} aria-label={`Hearts: ${Number.isFinite(hud?.hearts ?? s.hearts) ? (hud?.hearts ?? s.hearts) : "unlimited"}`}>
          <Hearts count={hud?.hearts ?? s.hearts} />
        </span>
        <span className={styles.stat}>
          Bomb <b>{hud?.bombs ?? s.bombsOnScreen}</b>
        </span>
        {s.megaBombs > 0 && (
          <span className={styles.stat} data-kind="mega" data-on={(hud?.mega ?? 0) > 0} aria-label={`Mega bombs carried: ${hud?.mega ?? 0}`}>
            Mega <b>{hud?.mega ?? 0}</b>
          </span>
        )}
        <span className={styles.stat} data-on={(hud?.chain ?? 0) > 0}>
          Chain <b>×{hud?.chain ?? 0}</b>
        </span>
        <span className={styles.stat} data-on={(hud?.rush ?? 0) > 0}>
          Rush <b>{Math.ceil(hud?.rush ?? 0)} s</b>
        </span>
        <span className={styles.letters} aria-label={`Letters: ${(hud?.letters ?? []).join("") || "none yet"}`}>
          {LETTERS.map((letter, i) => {
            const got = (hud?.letters ?? []).filter((l) => l === letter).length > LETTERS.slice(0, i).filter((l) => l === letter).length;
            return (
              <span key={i} data-got={got}>
                {letter}
              </span>
            );
          })}
        </span>
        <span className={styles.meter}>
          <span>Hesitation</span>
          <span className={styles.meterTrack} role="meter" aria-label="Hesitation" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((hud?.hesitation ?? 0) * 100)}>
            <span className={styles.meterFill} style={{ width: `${Math.round((hud?.hesitation ?? 0) * 100)}%` }} />
          </span>
        </span>
      </div>

      <div className={styles.stage} ref={wrapRef}>
        <canvas ref={canvasRef} className={styles.canvas} data-playing={!!hud && !hud.waiting && !over} aria-label={`The screen. ${crash ? "Get to the cracked corner, bottom left." : "Get to the + on the bottom row."}`} />
        {hud?.stuck && !over && <p className={styles.hint}>Boxed in? Press R to try again.</p>}
        {hud?.waiting && (
          <p className={styles.hint}>
            {crash ? (
              <>
                No exit here. Get to the <b>cracked corner</b>, bottom left: where the 1980 program crashed the computer.
              </>
            ) : (
              <>
                Find your way to the <b>+</b>.
              </>
            )}{" "}
            The clock, the rain and the chasers start with your first move.
          </p>
        )}
        {over && (
          <div className={styles.overlay}>
            <div className={styles.card} data-won={over.state === "won"}>
              <h2>{over.state === "won" ? (crash ? "Crashed it. Out!" : "Outta here!") : "Out of hearts"}</h2>
              {over.state === "lost" && hud?.cause && <p className={styles.cause}>{hud.cause}</p>}
              <div className={styles.stars}>
                {["Got out", `Under ${s.par} s`, "E-S-C-A-P-E"].map((label, i) => (
                  <span key={label} data-got={stars[i]} style={{ "--i": i } as React.CSSProperties}>
                    <StarIcon size={22} filled={stars[i]} className={styles.starIcon} />{" "}
                    {label}
                  </span>
                ))}
              </div>
              <p className={styles.result}>
                {fmt(over.t)} s · {over.steps} steps · {over.broken} glass broken{over.stoneBroken > 0 ? ` · ${over.stoneBroken} stone` : ""} · score {over.score()}
              </p>
              <Route game={over} world={session.world} />
              {session.daily && shareBody && (
                <div className={styles.share}>
                  <p className={styles.shareNote}>{practice ? `${dailyTag(session.daily, true)} run: it doesn't count, only today's first try does. How it went:` : "Today's result:"}</p>
                  <ShareText className={styles.shareText} text={shareBody} />
                  <ShareButton text={shareBody} label="Copy to share" className={styles.tool} />
                </div>
              )}
              {(onNext || onNewScreen || onScreens) && (
                <div className={styles.actions}>
                  {onNext && over.state === "won" && (
                    <button type="button" className={styles.primary} onClick={onNext}>
                      Next screen <kbd>Enter</kbd>
                    </button>
                  )}
                  {onNewScreen && (
                    <button type="button" className={styles.tool} onClick={onNewScreen}>
                      New screen <kbd>N</kbd>
                    </button>
                  )}
                  {onScreens && (
                    <button type="button" className={styles.tool} onClick={onScreens}>
                      Screens map
                    </button>
                  )}
                </div>
              )}
              <div className={styles.actions} data-standard>
                <button type="button" className={onNext && over.state === "won" ? styles.tool : styles.primary} onClick={restart}>
                  Play again <kbd>R</kbd>
                </button>
                <button type="button" className={styles.tool} onClick={onExit}>
                  Game menu <kbd>Esc</kbd>
                </button>
                <button type="button" className={styles.tool} onClick={shell.toHall}>
                  Back to the Hall <kbd>H</kbd>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={styles.touch} aria-label="Touch controls">
        <div className={styles.pad}>
          {(["up", "left", "right", "down"] as Dir[]).map((dir) => (
            <button
              key={dir}
              type="button"
              className={styles.padKey}
              data-dir={dir}
              aria-label={dir}
              onPointerDown={() => press(dir)}
              onPointerUp={() => release(dir)}
              onPointerLeave={() => release(dir)}
              onPointerCancel={() => release(dir)}
            >
              <ArrowIcon dir={dir} size={22} />
            </button>
          ))}
        </div>
        <div className={styles.bombKeys}>
          {s.megaBombs > 0 && (
            <button type="button" className={styles.megaKey} onPointerDown={megaBomb} disabled={(hud?.mega ?? 0) === 0}>
              Mega
            </button>
          )}
          <button type="button" className={styles.bombKey} onPointerDown={bomb}>
            Bomb
          </button>
        </div>
      </div>

      <Legend fuse={s.fuse} />

      {asking && (
        <RestartConfirm {...askFor(asking, hud?.t ?? 0, session)} repeatKey={asking === "again" ? "r" : "n"} onConfirm={() => startOver(asking)} onCancel={keepGoing} />
      )}
    </div>
  );
}

/** Awards each keycap the moment its condition is met, once per run and only if it isn't already in the Keyring. */
function awardKeycaps(ids: string[], awarded: Set<string>) {
  for (const id of ids) {
    if (awarded.has(id)) continue;
    awarded.add(id);
    if (!getProgress().achievements.includes(id)) updateProgress((p) => withAchievement(p, id));
  }
}

/** The result card's little map of the way you went. */
function Route({ game, world }: { game: Game; world?: ComputerId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const width = canvas.clientWidth;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round((width / game.cols) * game.rows * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRoute(ctx, game, width, paletteFor(world) ?? (document.documentElement.dataset.theme === "dark" ? DARK : LIGHT));
  }, [game, world]);
  return (
    <figure className={styles.route}>
      <canvas ref={ref} aria-label="A map of the way you went" />
      <figcaption>Your route</figcaption>
    </figure>
  );
}

function Legend({ fuse }: { fuse: number }) {
  return (
    <section className={styles.legend} aria-label="How it works">
      <div>
        <h3>Blocks</h3>
        <p>
          <i data-b="wood" /> <b>Wood</b> slides one cell when you walk into it.
        </p>
        <p>
          <i data-b="glass" /> <b>Glass</b> breaks when a bomb goes off next to it.
        </p>
        <p>
          <i data-b="stone" /> <b>Stone</b> stays put. Go round.
        </p>
        <p>Dashed squares are about to land. Stand still too long and they land right next to you.</p>
      </div>
      <div>
        <h3>Bombs and bonuses</h3>
        <p>
          <kbd>Space</kbd> drops a bomb where you stand. It goes off after {fuse} s and breaks the glass all round it. Get clear: it hurts you too.
        </p>
        <p>
          <i data-b="chain" /> <b>Chain ×3</b>: your next three bombs break every glass block touching the ones they break.
        </p>
        <p>
          <i data-b="rush" /> <b>Chain Rush</b>: every bomb chains for 30 s. Bonuses fade 8 s after they land.
        </p>
        <p>
          <i data-b="mega" /> <b>Mega bomb</b> (Normal and Hard) waits on a dashed ring. Walk over it to carry it, one at a time, and press <kbd>M</kbd>:
          it breaks every block round it, stone too. Another turns up somewhere else.
        </p>
      </div>
      <div>
        <h3>Chasers</h3>
        <p>
          <i data-e="bouncer" /> <b>Bouncer</b> patrols its own lane. Time your crossing.
        </p>
        <p>
          <i data-e="eraser" /> <b>Eraser</b> follows your trail and wipes it. Keep moving.
        </p>
        <p>
          <i data-e="glitch" /> <b>Glitch</b> hunts you by the shortest way.
        </p>
        <p>
          <i data-e="copycat" /> <b>Copycat</b> (Hard) starts where you did and comes after you, pushing wood and bombing glass like you. A bomb over
          its head means its own is coming.
        </p>
        <p>A bomb pops a chaser for a few seconds.</p>
      </div>
      <div>
        <h3>Tricks from 1980</h3>
        <p>Walk off the left or right edge: you come back in on the row above or below.</p>
        <p>Walk off the top row: you hide under the keyboard, where nothing can reach you. Walk along it and drop back in.</p>
        <p>
          Grab the letters <b>E S C A P E</b> for the third star, or just get out.
        </p>
        <p>
          Move: arrows, <kbd>WASD</kbd> or <kbd>,</kbd> <kbd>.</kbd> · Pause <kbd>P</kbd>
        </p>
      </div>
    </section>
  );
}
