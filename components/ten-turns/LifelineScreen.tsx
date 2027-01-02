"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { Results, type ResultsExtra } from "@/components/kit/Results";
import { usePlayScreen } from "@/components/kit/shell-context";
import type { LifelineSummary } from "@/lib/ten-turns/awards";
import { type Cell, DIRECTIONS, type Direction, inCircle, kingDistance, same, step } from "@/lib/ten-turns/geometry";
import {
  canMoveTo,
  isDanger,
  type LifelineMedals,
  type LifelineOutcome,
  type LifelinePit,
  type LifelineState,
  lifelineMedals,
  playLifelineTurn,
  type RabbitKind,
  ropeCell,
  startLifeline,
} from "@/lib/ten-turns/lifeline";
import type { Settings } from "@/lib/ten-turns/progress";
import { FootprintIcon, HatIcon, RopeIcon, StayIcon, StepArrow, TileSwatch } from "./icons";
import type { Cue, SoundName } from "./play/choreography";
import { Director } from "./play/director";
import { type LifelineChoreo, lifelineFreshScene, settleScene, turnBeats } from "./play/lifelineBeats";
import { ARROWS, directionForKey, directionFromArrows, keyRows } from "./play/keys";
import { type MarksView, noMarks } from "./scene/view";
import type { PitStyle } from "./styles/style";
import { settingsItem } from "./hooks";
import type { PitCanvasApi } from "./usePitCanvas";
import { Medal } from "./PitScreen";
import styles from "./PitScreen.module.css";
import own from "./LifelineScreen.module.css";

type Props = {
  pit: LifelinePit;
  /** The campaign's last pit: no "Next pit" after it. */
  last: boolean;
  canvas: PitCanvasApi;
  canvasSize: { width: number; height: number };
  settings: Settings;
  onRecord: (summary: LifelineSummary) => string[];
  onSound: (name: SoundName) => void;
  onMenu: () => void;
  /** Game settings are open over the pit: the game holds still and ignores keys and clicks until they close. */
  held?: boolean;
  /** Opens the game settings over the pit, from the pause menu. */
  onSettings?: () => void;
  onAgain: () => void;
  onNext?: () => void;
};

type Phase = "player" | "busy" | "over";
type Ending = { outcome: LifelineOutcome; medals: LifelineMedals; turn: number; unlocked: string[] };

const TEMPO: Record<Settings["speed"], number> = { relaxed: 1.35, normal: 1, brisk: 0.62 };

/** What each kind of rabbit is called on screen, and how it jumps, in a few words. */
export const KIND_WORDS: Record<RabbitKind, { name: string; jump: string }> = {
  hopper: { name: "Hopper", jump: "lands exactly two away" },
  knight: { name: "Knight", jump: "lands in an L" },
  "long-ear": { name: "Long-ear", jump: "lands three away in a line" },
};

/** Why a step can't be taken, in a line the kid could say. */
function refusalFor(state: LifelineState, cell: Cell): string {
  if (kingDistance(state.player, cell) > 1) return "One step at a time: pick a cell next to you.";
  if (!inCircle(cell, state.board.pit.radius)) return "That's the pit wall.";
  if (state.board.pit.rocks.some((r) => same(r, cell))) return "A rock is in the way.";
  if (state.rabbits.some((r) => same(r.at, cell))) return "That's a rabbit! Anywhere else.";
  return "Can't go there.";
}

export function LifelineScreen({ pit, last, canvas, canvasSize, settings, onRecord, onSound, onMenu, onAgain, onNext, held, onSettings }: Props) {
  const reduced = useReducedMotion();
  const stateRef = useRef<LifelineState | null>(null);
  const [snapshot, setSnapshot] = useState<LifelineState>(() => startLifeline(pit));
  const [scene] = useState(() => {
    const fresh = lifelineFreshScene(startLifeline(pit));
    settleScene(fresh, startLifeline(pit));
    return fresh;
  });
  const [director] = useState(() => new Director());
  const [phase, setPhase] = useState<Phase>("player");
  const [pausedHere, setPaused] = useState(false);
  const paused = pausedHere || !!held;
  const [hover, setHover] = useState<Cell | null>(null);
  const [pending, setPending] = useState<Cell | null>(null);
  const [refusal, setRefusal] = useState<{ text: string; cell: Cell | null; at: number } | null>(null);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [announcement, setAnnouncement] = useState(() => describeTurn(startLifeline(pit)));
  const history = useRef<LifelineState[]>([]);

  const snapshotRef = useRef(snapshot);
  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);
  const current = useCallback(() => stateRef.current ?? snapshotRef.current, []);
  const commit = useCallback((next: LifelineState) => {
    stateRef.current = next;
    setSnapshot(next);
  }, []);

  // Kept in step before the browser paints, so a key pressed the moment the pads appear is never lost.
  const live = useRef({ phase, paused, hover, pending, refusal, settings, reduced });
  useLayoutEffect(() => {
    live.current = { phase, paused, hover, pending, refusal, settings, reduced };
  });

  useEffect(() => {
    if (!refusal) return;
    const timer = window.setTimeout(() => setRefusal(null), 2600);
    return () => window.clearTimeout(timer);
  }, [refusal]);

  const cue = useCallback((c: Cue) => c.kind === "sound" && onSound(c.name), [onSound]);
  const choreo = useMemo<LifelineChoreo>(() => ({ scene, reduced, cue }), [scene, reduced, cue]);

  /* ---------- The painter ---------- */

  useEffect(() => {
    canvas.setPainter((time, dt) => {
      const l = live.current;
      if (!l.paused) director.advance(dt / TEMPO[l.settings.speed]);
      for (const d of scene.effects.dust) d.age += dt / 0.9;
      scene.effects.dust = scene.effects.dust.filter((d) => d.age < 1);
      if (!l.paused) scene.lifeline.rescuer.age += dt;
      scene.lifeline.rescuer.still = l.reduced;
      if (l.reduced) for (const print of scene.lifeline.footprints) print.wobble = 0;
      return {
        kind: "pit",
        frame: { time, board: scene.board, kid: scene.kid, rabbits: scene.rabbits, marks: marksFor(current(), l), effects: scene.effects, zoom: scene.zoom, lifeline: scene.lifeline },
      };
    });
    return () => canvas.setPainter(null);
  }, [canvas, current, director, scene]);

  /* ---------- Turns ---------- */

  const finish = useCallback(
    (state: LifelineState) => {
      const medals = lifelineMedals(state);
      const rope = ropeCell(state);
      const guardFooled = state.outcome === "escaped" && state.rabbits.some((r) => r.temperament === "stalker" && r.at.x * rope.x + r.at.y * rope.y < 0);
      const unlocked = onRecord({ pitId: pit.id, outcome: state.outcome!, medals, turn: state.turn, turns: pit.turns, yanks: state.yanks, jumpy: pit.rescuer.jumpy, guardFooled });
      setEnding({ outcome: state.outcome!, medals, turn: state.turn, unlocked });
      setPhase("over");
    },
    [onRecord, pit],
  );

  const startTurn = useCallback(() => {
    setPhase("player");
    setAnnouncement(describeTurn(current()));
  }, [current]);

  const perform = useCallback(
    (to: Cell) => {
      const before = current();
      const { state: after, events } = playLifelineTurn(before, to);
      if (!events.length) return;
      history.current.push(before);
      commit(after);
      setPending(null);
      setHover(null);
      setRefusal(null);
      director.add(...turnBeats(choreo, before, after, events), { duration: 0.1, end: () => (after.outcome ? finish(after) : startTurn()) });
      setPhase("busy");
      setAnnouncement(describeEvents(after, events));
    },
    [choreo, commit, current, director, finish, startTurn],
  );

  /** A step chosen by key, click or pad: refused politely, held for Enter, or taken. */
  const tryCell = useCallback(
    (cell: Cell) => {
      const state = current();
      if (!canMoveTo(state, cell)) {
        setRefusal({ text: refusalFor(state, cell), cell, at: performance.now() });
        onSound("bonk");
        return;
      }
      if (live.current.settings.confirmMoves === "on" && !(live.current.pending && same(live.current.pending, cell))) {
        setPending(cell);
        return;
      }
      perform(cell);
    },
    [current, onSound, perform],
  );

  /** The tutorial lets a step be taken back, rabbits and rope and all, even while the turn is still playing out. */
  const undo = useCallback(() => {
    if (!pit.tutorial || live.current.phase === "over") return;
    const previous = history.current.pop();
    if (!previous) return;
    director.clear();
    commit(previous);
    settleScene(scene, previous, true);
    setPending(null);
    setPhase("player");
    setAnnouncement(`Step taken back. ${describeTurn(previous)}`);
  }, [commit, director, pit.tutorial, scene]);

  /* ---------- Keys ---------- */

  const arrows = useRef({ held: new Set<string>(), timer: 0 });
  useEffect(() => {
    const onDirection = (d: Direction) => {
      if (live.current.phase === "player") tryCell(step(current().player, d));
    };
    function onKey(event: KeyboardEvent) {
      const l = live.current;
      if (l.paused || l.phase === "over" || event.repeat) return;
      if ((event.key === "Backspace" || event.key.toLowerCase() === "u") && pit.tutorial) {
        event.preventDefault();
        undo();
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        if (director.busy) director.skip();
        else if (l.phase === "player") tryCell(current().player);
        return;
      }
      if (l.phase !== "player") return;
      if (event.key === "Enter" && l.pending) {
        event.preventDefault();
        perform(l.pending);
        return;
      }
      const direction = directionForKey(event, l.settings.keys);
      if (direction) {
        event.preventDefault();
        onDirection(direction);
        return;
      }
      if (ARROWS[event.key]) {
        event.preventDefault();
        const a = arrows.current;
        a.held.add(event.key);
        if (!a.timer) {
          a.timer = window.setTimeout(() => {
            a.timer = 0;
            const d = directionFromArrows(a.held);
            if (d) onDirection(d);
          }, 70);
        }
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      if (ARROWS[event.key]) arrows.current.held.delete(event.key);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [current, director, perform, pit.tutorial, tryCell, undo]);

  /* ---------- Pointer ---------- */

  const surface = useRef<HTMLDivElement>(null);
  const cellUnder = (event: React.PointerEvent) => {
    const box = surface.current!.getBoundingClientRect();
    return canvas.style()?.cellAt(event.clientX - box.left, event.clientY - box.top) ?? null;
  };
  const onPointerMove = (event: React.PointerEvent) => {
    if (phase === "player") setHover(cellUnder(event));
  };
  const onClick = (event: React.PointerEvent) => {
    if (phase !== "player") {
      if (director.busy) director.skip();
      return;
    }
    const cell = cellUnder(event);
    if (cell) tryCell(cell);
  };

  /* ---------- The shell ---------- */

  usePlayScreen({
    screen: phase === "over" ? "results" : "play",
    paused: pausedHere,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [{ label: "Start this pit again", onSelect: onAgain, startsOver: true }, ...settingsItem(onSettings, () => setPaused(false))],
    losesProgress: phase !== "over" && snapshot.turn > 1,
    roundName: "this pit",
    onMenu,
  });

  /* ---------- The page round the pit ---------- */

  const state = snapshot;
  const pitStyle = canvas.style();
  const pads = phase === "player" && pitStyle && canvasSize.width > 0 ? padsFor(state, pitStyle) : [];
  const hoverDanger = hover && phase === "player" && canMoveTo(state, hover) && isDanger(state, hover);
  const kinds = [...new Set(state.rabbits.map((r) => r.kind))];
  const crouched = state.rabbits.some((r) => r.crouched);

  return (
    <div className={styles.screen} inert={held}>
      <div
        ref={surface}
        className={styles.surface}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
        onPointerUp={onClick}
        data-phase={phase}
        aria-label="The pit. Step to the gold cell to grab the rope."
        role="application"
      >
        {pads.map((pad) => (
          <button
            key={pad.angle}
            type="button"
            className={`${styles.pad} ${own.pad}`}
            style={{ left: pad.x, top: pad.y }}
            aria-label={pad.label}
            data-kind={pad.kind}
            data-danger={pad.danger || undefined}
            data-pending={(pending && same(pending, pad.cell)) || undefined}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={() => tryCell(pad.cell)}
            onPointerEnter={() => setHover(pad.cell)}
            onPointerLeave={() => setHover(null)}
          >
            {pad.kind === "stay" ? <StayIcon /> : pad.kind === "rope" ? <RopeIcon size={20} /> : <StepArrow angle={pad.angle} />}
          </button>
        ))}
      </div>

      <div className={styles.page}>
        <span className={styles.pageLabel}>Turn</span>
        <span className={styles.turnNumber}>{Math.min(state.turn, pit.turns)}</span>
        <span className={styles.turnOf}>of {pit.turns}</span>
        <span className={styles.steps} aria-hidden="true">
          {Array.from({ length: pit.turns }, (_, i) => (
            <FootprintIcon key={i} filled={i < state.turn - 1} />
          ))}
        </span>
      </div>

      {phase !== "over" && (
        <div className={`${styles.tray} ${own.tray}`} aria-label="How things stand">
          <div className={own.standing}>
            <span className={styles.hat} title={state.hat ? "Your hat takes one landing for you" : "Your hat is gone: no more second chances"}>
              <HatIcon gone={!state.hat} />
              <small>{state.hat ? "Hat on" : "Hat gone"}</small>
            </span>
            <span className={own.rope} data-up={state.rescuer.ropeUp || undefined}>
              <RopeIcon />
              <small>{state.rescuer.ropeUp ? "Rope up: back next turn" : state.rescuer.whoa ? "Wobbling: turning back" : "Rope down"}</small>
            </span>
          </div>
          <ul className={own.legend} aria-label="Danger tiles">
            {kinds.map((kind) => (
              <li key={kind}>
                <TileSwatch kind={kind} />
                <span>
                  <strong>{KIND_WORDS[kind].name}</strong> {KIND_WORDS[kind].jump}
                </span>
              </li>
            ))}
            {crouched && (
              <li>
                <TileSwatch kind="hopper" dashed />
                <span>Crouched: can nip next to it</span>
              </li>
            )}
          </ul>
          {pit.tutorial && (
            <button type="button" className={styles.planButton} onClick={undo} disabled={snapshot.turn <= 1}>
              Take back a step <kbd>U</kbd>
            </button>
          )}
        </div>
      )}

      <p className={styles.status} role="status">
        {refusal ? (
          <span className={styles.refusal} key={refusal.at}>
            {refusal.text}
          </span>
        ) : phase === "busy" ? (
          <span>
            <kbd>Space</kbd> skip
          </span>
        ) : phase === "player" && pending ? (
          <span>
            Press <kbd>Enter</kbd>, or choose the same step again, to go there.
          </span>
        ) : phase === "player" && hoverDanger ? (
          <span className={own.warning}>{state.hat ? "A danger tile: a rabbit will land there. Your hat would take it, once." : "A danger tile: a rabbit will land there."}</span>
        ) : phase === "player" ? (
          <span>
            Step with <kbd>{keyRows(settings.keys)}</kbd>, the number pad or the arrows; <kbd>Space</kbd> stays put
          </span>
        ) : null}
      </p>
      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>

      {ending && (
        <div className={styles.ending}>
          <ResultsCard ending={ending} pit={pit} last={last} onAgain={onAgain} onMenu={onMenu} onNext={onNext} />
        </div>
      )}
    </div>
  );
}

/* ---------- Pieces ---------- */

type Pad = { cell: Cell; angle: number; x: number; y: number; label: string; kind: "step" | "stay" | "rope"; danger: boolean };

/**
 * A pad on each cell you can step to, and one on your own cell for staying
 * put: they sit on the grid, so a pad is the cell it takes you to. Each says
 * whether it is the rope, or a danger tile.
 */
function padsFor(state: LifelineState, style: PitStyle): Pad[] {
  const rope = ropeCell(state);
  const pads: Pad[] = [];
  const pad = (cell: Cell, angle: number, name: string | null): Pad => {
    const at = style.project(cell, 0);
    const danger = isDanger(state, cell);
    const onRope = same(cell, rope) && !state.rescuer.ropeUp;
    const what = name ? `Step ${name}${onRope ? ", onto the rope" : ""}` : `Stay put${onRope ? " and grab the rope" : ""}`;
    return { cell, angle, x: at.x, y: at.y, label: `${what}${danger ? ", onto a danger tile" : ""}`, kind: onRope ? "rope" : name ? "step" : "stay", danger };
  };
  for (const d of DIRECTIONS) {
    const cell = step(state.player, d);
    if (canMoveTo(state, cell)) pads.push(pad(cell, d.angle, d.name));
  }
  pads.push(pad(state.player, -1, null));
  return pads;
}

function marksFor(state: LifelineState, l: { phase: Phase; hover: Cell | null; pending: Cell | null; refusal: { cell: Cell | null; at: number } | null; reduced: boolean }): MarksView {
  const marks = noMarks();
  if (l.refusal?.cell) {
    const age = (performance.now() - l.refusal.at) / 1000;
    if (age < 0.8) marks.refused = { cell: l.refusal.cell, age, shake: !l.reduced };
  }
  if (l.phase !== "player") return marks;
  // Faint rings on the cells you can step to: a click on one takes you there.
  marks.reachable = DIRECTIONS.map((d) => step(state.player, d)).filter((c) => canMoveTo(state, c));
  const target = l.pending ?? l.hover;
  if (target && canMoveTo(state, target)) marks.hover = target;
  return marks;
}

/** The turn's state in words, for screen readers. */
function describeTurn(state: LifelineState): string {
  const rope = ropeCell(state);
  const far = kingDistance(state.player, rope);
  const ropeLine = state.rescuer.ropeUp ? "The rope is up, out of reach this turn" : far === 0 ? "You are standing on the rope cell: stay put to grab it" : `The rope hangs ${far} ${far === 1 ? "step" : "steps"} away`;
  const wobble = state.rescuer.whoa ? ". Your friend is wobbling and will walk back the other way" : "";
  const danger = isDanger(state, state.player) ? " You are on a danger tile: move!" : "";
  return `Turn ${state.turn} of ${state.board.pit.turns}. ${ropeLine}${wobble}.${danger}${state.hat ? "" : " Your hat is gone."}`;
}

function describeEvents(after: LifelineState, events: ReturnType<typeof playLifelineTurn>["events"]): string {
  const parts: string[] = [];
  for (const e of events) {
    if (e.kind === "hop" && e.result === "bonk") parts.push("Bonk! A rabbit hit your hat and bounced off. The hat is gone.");
    if (e.kind === "hop" && e.result === "caught") parts.push("Caught!");
    if (e.kind === "crouch") parts.push("A rabbit crouched: next turn it can nip the cells right round it.");
    if (e.kind === "yank") parts.push(e.dropped ? "Your friend got scared and yanked the rope away. You dropped back down." : "A rabbit landed by the rope: your friend yanked it up and backed off.");
    if (e.kind === "stumble") parts.push("Whoa! Your friend wobbled: next turn they walk back the way they came.");
    if (e.kind === "haul") parts.push("Hauled out! You're free.");
    if (e.kind === "dusk") parts.push("Dusk. Your friend has to go home.");
  }
  if (!after.outcome) parts.push(describeTurn(after));
  return parts.join(" ");
}

function ResultsCard({ ending, pit, last, onAgain, onMenu, onNext }: { ending: Ending; pit: LifelinePit; last: boolean; onAgain: () => void; onMenu: () => void; onNext?: () => void }) {
  const out = ending.outcome === "escaped";
  const title = out ? "Out!" : ending.outcome === "caught" ? "Caught." : "Dusk.";
  const line = out
    ? ending.turn === pit.turns
      ? "Hauled out on the very last turn."
      : `Hauled out on turn ${ending.turn} of ${pit.turns}.`
    : ending.outcome === "caught"
      ? `Caught on turn ${ending.turn} of ${pit.turns}.`
      : "Ten turns went by and the light went with them. Your friend had to go home.";
  const extras: ResultsExtra[] = [];
  if (out && onNext && !last) extras.push({ label: "Next pit", onSelect: onNext, primary: true });
  return (
    <Results
      title={title}
      tone={out ? "win" : "loss"}
      kicker={`Lifeline · ${pit.title}`}
      playAgainLabel="Try this pit again"
      onPlayAgain={onAgain}
      onMenu={onMenu}
      unlocked={ending.unlocked.length ? { gameId: "ten-turns", ids: ending.unlocked } : undefined}
      extras={extras}
    >
      <p className={styles.resultLine}>{line}</p>
      <ul className={styles.medals} aria-label="Medals">
        <Medal won={ending.medals.out} label="Out" />
        <Medal won={ending.medals.quick} label="Quick" />
        <Medal won={ending.medals.hatOn} label="Hat On" />
      </ul>
    </Results>
  );
}
