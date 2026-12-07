"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@/components/kit/Dialog";
import { Results } from "@/components/kit/Results";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { recordCircuit, recordLight, recordWiring, saveCircuitNotes, usedKnownEcho } from "@/lib/flipwire/awards";
import { type CampaignBoard, CHAPTERS, hiddenWires, wireKey } from "@/lib/flipwire/campaign";
import { type Circuit, isSolved } from "@/lib/flipwire/circuit";
import type { DailyWiring } from "@/lib/flipwire/daily";
import type { LightBoard } from "@/lib/flipwire/lightBoards";
import { canUndo, type Machine, press, reset, startMachine, undo } from "@/lib/flipwire/machine";
import { getProgress, medalFor, type Settings, updateProgress } from "@/lib/flipwire/progress";
import { dailyShare } from "@/lib/flipwire/share";
import { solve } from "@/lib/flipwire/solver";
import { CLASSIC_STANDARD } from "@/lib/flipwire/wiring";
import { shareText } from "@/lib/kit/share";
import { MedalIcon } from "./icons";
import { Notebook } from "./Notebook";
import { ghostsCaught, judgePencil, provenWires, sceneOf } from "./play/scene";
import { nextInDirection, useBoardKeys } from "./play/useBoardKeys";
import { useClock } from "./play/useClock";
import type { SwitchboardSound } from "./sound";
import { STYLES, styleEntry } from "./styles";
import styles from "./BoardScreen.module.css";

/*
 * One board being played, in any mode: the panel drawn by the chosen style,
 * the notebook beside it, a strip of controls under it, and the results when
 * every lamp is lit. The modes differ only in their rules for reset, undo and
 * what counts as a good score (`rulesFor`).
 */

export type BoardGame =
  | { kind: "classic"; circuit: Circuit & { par: number }; number: number }
  | { kind: "daily"; daily: DailyWiring }
  | { kind: "light"; board: LightBoard; last: boolean }
  | { kind: "circuit"; board: CampaignBoard; last: boolean };

type Rules = {
  circuit: Circuit;
  par: number;
  target: number;
  targetLabel: string;
  subtitle: string;
  /** Classic and the Daily keep the count across a reset, as the 1970s did. */
  keepCountOnReset: boolean;
  undoAllowed: boolean;
  /** Hidden wiring: undo puts the lamps back but the press still counts. */
  undoRefunds: boolean;
  hints: boolean;
  roundName: string;
};

function rulesFor(game: BoardGame, settings: Settings): Rules {
  if (game.kind === "light") {
    const b = game.board;
    return { circuit: b, par: b.par, target: b.par, targetLabel: "PAR", subtitle: `LIGHT BOARDS  ·  ${b.name.toUpperCase()}`, keepCountOnReset: false, undoAllowed: settings.undo, undoRefunds: true, hints: true, roundName: "this board" };
  }
  if (game.kind === "circuit") {
    const b = game.board;
    const chapter = CHAPTERS.find((c) => c.id === b.chapter)!;
    return { circuit: b, par: b.par, target: b.par, targetLabel: "PAR", subtitle: `HIDDEN CIRCUITS  ·  ${chapter.number}. ${chapter.title.toUpperCase()}  ·  ${b.name.toUpperCase()}`, keepCountOnReset: false, undoAllowed: settings.undo, undoRefunds: false, hints: false, roundName: "this board" };
  }
  if (game.kind === "daily") {
    const d = game.daily;
    return { circuit: d.circuit, par: d.circuit.par, target: d.circuit.par, targetLabel: "PAR", subtitle: `DAILY WIRING  ·  No. ${d.number}`, keepCountOnReset: true, undoAllowed: false, undoRefunds: false, hints: false, roundName: "today's board" };
  }
  return {
    circuit: game.circuit,
    par: game.circuit.par,
    target: CLASSIC_STANDARD,
    targetLabel: "STANDARD",
    subtitle: `CLASSIC WIRING  ·  BOARD No. ${game.number}`,
    keepCountOnReset: true,
    undoAllowed: settings.undo,
    undoRefunds: false,
    hints: false,
    roundName: "this board",
  };
}

type Props = {
  game: BoardGame;
  settings: Settings;
  dark: boolean;
  reducedMotion: boolean;
  sound: SwitchboardSound;
  onMenu: () => void;
  onAgain: () => void;
  /** Classic: a new board; Light Boards: the next one. */
  onNext?: () => void;
};

/** How long the solve plays before the results card comes up. */
const CELEBRATION_MS = 2300;

export function BoardScreen({ game, settings, dark, reducedMotion, sound, onMenu, onAgain, onNext }: Props) {
  const shell = useShell();
  const rules = useMemo(() => rulesFor(game, settings), [game, settings]);
  const entry = styleEntry(settings.style);
  const [machine, setMachine] = useState<Machine>(() => startMachine(rules.circuit));
  const [times, setTimes] = useState<number[]>([]);
  // Hidden Circuits keeps its notebook between visits: proven wires stay drawn, hunches stay pencilled.
  const [saved] = useState(() => (game.kind === "circuit" ? getProgress().campaign[game.board.id] : undefined));
  const known = useMemo(() => (saved?.proven ?? []).map(parseWireKey), [saved]);
  const [pencil, setPencil] = useState<{ from: number; to: number }[]>(() => saved?.pencil ?? []);
  const [cursor, setCursor] = useState<number | null>(null);
  const [marking, setMarking] = useState<{ from: number | null } | null>(null);
  const [notebookOpen, setNotebookOpen] = useState(true);
  const [paused, setPaused] = useState(false);
  const [solvedAt, setSolvedAt] = useState<number | undefined>();
  const [showResults, setShowResults] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [hint, setHint] = useState<number | undefined>();
  const [hintsUsed, setHintsUsed] = useState(0);
  const [confirmFresh, setConfirmFresh] = useState(false);
  const [pickingStyle, setPickingStyle] = useState(false);
  const [said, setSaid] = useState("");
  const recorded = useRef(false);
  const solved = isSolved(rules.circuit, machine.lamps);
  const active = shell.tab === "play" && !paused && !showResults && !confirmFresh && !pickingStyle;

  const scene = useMemo(
    () =>
      sceneOf(machine, times, {
        title: "FLIPWIRE",
        subtitle: rules.subtitle,
        target: rules.target,
        targetLabel: rules.targetLabel,
        pencil,
        autoMark: settings.autoMark,
        cursor: cursor ?? undefined,
        solvedAt,
        hint,
        known,
        drafting: marking && marking.from !== null ? { from: marking.from, to: cursor !== null && cursor !== marking.from ? cursor : null } : undefined,
      }),
    [machine, times, rules, pencil, settings.autoMark, cursor, solvedAt, hint, marking, known],
  );

  const circuitId = game.kind === "circuit" ? game.board.id : null;
  useEffect(() => {
    if (!circuitId) return;
    const proven = provenWires(machine, times).map(wireKey);
    updateProgress((p) => saveCircuitNotes(p, circuitId, proven, pencil));
  }, [circuitId, machine, times, pencil]);

  const animating = entry.animating;
  const running = useCallback((now: number) => !!animating?.(scene, now, dark, reducedMotion), [animating, scene, dark, reducedMotion]);
  const now = useClock(running, scene);

  // The filament hum follows the lit lamps while the board is on screen.
  useEffect(() => {
    const lit = machine.lamps.filter(Boolean).length / machine.lamps.length;
    sound.hum(shell.tab === "play" && !paused ? lit : null);
  }, [machine.lamps, paused, shell.tab, sound]);
  useEffect(() => () => sound.hum(null), [sound]);

  /* ---------- Finishing ---------- */

  const finish = useCallback(
    (m: Machine, at: number, hintsTaken: number) => {
      if (recorded.current) return;
      recorded.current = true;
      setSolvedAt(at);
      sound.solve();
      const ghost = ghostsCaught(m.circuit, m, [at]).size > 0;
      let ids: string[];
      if (game.kind === "circuit") {
        const proven = [...new Set([...known.map(wireKey), ...provenWires(m, [at]).map(wireKey)])];
        ids = updateProgress((p) => recordCircuit(p, { boardId: game.board.id, presses: m.presses, par: game.board.par, proven }));
      } else if (game.kind === "light") {
        // A hint costs the gold: the best a hinted solve can earn is silver.
        const presses = hintsTaken ? Math.max(m.presses, game.board.par + 1) : m.presses;
        ids = updateProgress((p) => recordLight(p, { boardId: game.board.id, presses, par: game.board.par }));
      } else {
        const daily = game.kind === "daily" ? { key: game.daily.key, number: game.daily.number, share: dailyShare(game.daily.number, m.presses, rules.par, ghost) } : undefined;
        ids = updateProgress((p) => recordWiring(p, { mode: game.kind === "daily" ? "daily" : "classic", presses: m.presses, par: rules.par, solved: true, ghostCaught: ghost, knowingEcho: usedKnownEcho(m), daily }));
      }
      setUnlocked(ids);
      window.setTimeout(() => setShowResults(true), reducedMotion ? 700 : CELEBRATION_MS);
    },
    [game, known, reducedMotion, rules.par, sound],
  );

  /* ---------- Actions ---------- */

  const pressSwitch = useCallback(
    (index: number) => {
      if (solved || paused || rules.circuit.switches[index]?.ghost) return;
      const at = performance.now();
      const next = press(machine, index);
      const entryLog = next.log.at(-1);
      const nextTimes = [...times];
      nextTimes[next.log.length - 1] = at;
      const before = provenWires(machine, times).length;
      const after = provenWires(next, nextTimes).length;
      const ghostsBefore = ghostsCaught(rules.circuit, machine, times).size;
      const ghostsAfter = ghostsCaught(rules.circuit, next, nextTimes).size;
      setMachine(next);
      setTimes(nextTimes);
      setHint(undefined);
      sound.lever();
      if (entryLog?.kind === "press") {
        sound.relay(entryLog.flipped.length - 1, entryLog.layer === "echo");
        setSaid(describePress(rules.circuit, entryLog.switch, entryLog.flipped, entryLog.layer === "echo", next.lamps));
      }
      if (after > before && settings.autoMark !== "off") sound.reveal();
      if (ghostsAfter > ghostsBefore) sound.ghost();
      if (isSolved(rules.circuit, next.lamps)) finish(next, at, hintsUsed);
    },
    [finish, hintsUsed, machine, paused, rules.circuit, settings.autoMark, solved, sound, times],
  );

  const resetLamps = useCallback(() => {
    if (solved) return;
    const at = performance.now();
    const next = reset(machine, { keepCount: rules.keepCountOnReset });
    const nextTimes = [...times];
    nextTimes[next.log.length - 1] = at;
    setMachine(next);
    setTimes(nextTimes);
    setSaid(rules.keepCountOnReset ? "All lamps back to the start. Your presses still count." : "All lamps back to the start.");
  }, [machine, rules.keepCountOnReset, solved, times]);

  const undoPress = useCallback(() => {
    if (solved || !rules.undoAllowed || !canUndo(machine)) return;
    setMachine(undo(machine, { refundPress: rules.undoRefunds }));
    setSaid(rules.undoRefunds ? "Press taken back." : "Lamps put back. The press still counts: you saw what it did.");
  }, [machine, rules.undoAllowed, rules.undoRefunds, solved]);

  const showHint = useCallback(() => {
    if (!rules.hints || solved) return;
    const plan = solve(rules.circuit, machine.lamps, machine.last);
    if (!plan?.presses.length) return;
    setHint(plan.presses[0]);
    setHintsUsed((n) => n + 1);
    setSaid(`Try switch ${rules.circuit.switches[plan.presses[0]].label}.`);
  }, [machine, rules, solved]);

  const askFresh = useCallback(() => {
    if (!onNext || game.kind !== "classic") return;
    if (machine.presses === 0 || solved) onNext();
    else setConfirmFresh(true);
  }, [game.kind, machine.presses, onNext, solved]);

  const addMark = useCallback(
    (from: number, to: number) => {
      setPencil((marks) => (marks.some((m) => m.from === from && m.to === to) ? marks : [...marks, { from, to }]));
      setSaid(`Pencilled: ${rules.circuit.switches[from].label} lights ${rules.circuit.switches[to].label}?`);
    },
    [rules.circuit],
  );

  const pencilPick = useCallback(
    (index: number) => {
      if (!marking) return;
      if (marking.from === null) {
        if (rules.circuit.switches[index].ghost) return;
        setMarking({ from: index });
        setCursor(index);
        setSaid(`Pencil from switch ${rules.circuit.switches[index].label}: now pick where it goes.`);
      } else if (index !== marking.from) {
        addMark(marking.from, index);
        setMarking(null);
      }
    },
    [addMark, marking, rules.circuit],
  );

  useBoardKeys(rules.circuit, active, !!marking, {
    press: pressSwitch,
    moveCursor: (dx, dy) => setCursor((c) => (c === null ? firstPanelSwitch(rules.circuit) : nextInDirection(rules.circuit, c, dx, dy))),
    pressCursor: () => (cursor === null ? setCursor(firstPanelSwitch(rules.circuit)) : pressSwitch(cursor)),
    pencilKey: () => {
      if (!marking) {
        setMarking({ from: null });
        setSaid("Pencil: pick the switch the wire leaves from (a number, or the arrows and Enter).");
      } else if (cursor !== null) pencilPick(cursor);
    },
    pencilPick,
    undo: rules.undoAllowed ? undoPress : undefined,
    reset: resetLamps,
    fresh: game.kind === "classic" ? askFresh : undefined,
    hint: rules.hints ? showHint : undefined,
    toggleNotebook: () => setNotebookOpen((open) => !open),
    cancel: () => {
      if (!marking) return false;
      setMarking(null);
      setSaid("Pencil put down.");
      return true;
    },
  });

  // A pointer user doesn't need the keyboard cursor; it comes back with the first arrow key.
  useEffect(() => {
    const hide = () => setCursor(null);
    window.addEventListener("pointerdown", hide);
    return () => window.removeEventListener("pointerdown", hide);
  }, []);

  usePlayScreen({
    screen: showResults ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      ...(rules.undoAllowed ? [{ label: "Undo the last press", onSelect: () => (undoPress(), setPaused(false)), shortcut: "Z" }] : []),
      { label: "Reset the lamps", onSelect: () => (resetLamps(), setPaused(false)), shortcut: "R" },
      ...(game.kind === "classic" && onNext ? [{ label: "New board", onSelect: () => (setPaused(false), onNext()), shortcut: "N" }] : []),
      ...(rules.hints ? [{ label: "Show a hint", onSelect: () => (showHint(), setPaused(false)), shortcut: "I" }] : []),
      { label: "Board style", onSelect: () => (setPaused(false), setPickingStyle(true)) },
    ],
    losesProgress: machine.presses > 0 && !solved,
    roundName: rules.roundName,
    onMenu,
  });

  const Board = entry.Board;
  const lit = machine.lamps.filter(Boolean).length / machine.lamps.length;
  const judged = judgePencil(machine, pencil);

  return (
    <div className={styles.stage} data-notebook={notebookOpen}>
      <entry.Backdrop warmth={lit} />
      <div className={styles.boardArea}>
        <div className={styles.board}>
          <Board scene={scene} time={now} dark={dark} reducedMotion={reducedMotion} onPress={pressSwitch} onMark={addMark} />
        </div>
        <Controls
          rules={rules}
          canUndoNow={canUndo(machine) && !solved}
          marking={!!marking}
          notebookOpen={notebookOpen}
          onUndo={undoPress}
          onReset={resetLamps}
          onFresh={game.kind === "classic" ? askFresh : undefined}
          onHint={rules.hints ? showHint : undefined}
          onPencil={() => (marking ? setMarking(null) : setMarking({ from: null }))}
          onNotebook={() => setNotebookOpen((open) => !open)}
        />
      </div>
      {notebookOpen && (
        <div className={styles.notebook}>
          <Notebook machine={machine} pencil={judged} onErase={(mark) => setPencil((marks) => marks.filter((m) => !(m.from === mark.from && m.to === mark.to)))} />
        </div>
      )}
      <p className={styles.said} role="status" aria-live="polite">
        {said}
      </p>
      {confirmFresh && (
        <Dialog title="Start a new board?" size="confirm" role="alertdialog" onClose={() => setConfirmFresh(false)}>
          <p className={styles.confirmText}>This board isn&rsquo;t lit yet. A new one comes with new wiring.</p>
          <div className={styles.confirmActions}>
            <button type="button" className={styles.keep} onClick={() => setConfirmFresh(false)} data-autofocus>
              Keep this board
            </button>
            <button type="button" className={styles.fresh} onClick={() => (setConfirmFresh(false), onNext?.())}>
              New board
            </button>
          </div>
        </Dialog>
      )}
      {pickingStyle && <StylePicker current={settings.style} onClose={() => setPickingStyle(false)} />}
      {showResults && <BoardResults game={game} rules={rules} machine={machine} hintsUsed={hintsUsed} unlocked={unlocked} onAgain={onAgain} onMenu={onMenu} onNext={onNext} />}
    </div>
  );
}

/** The look of the board, changed in the middle of a game: only the drawing changes, never the board. */
function StylePicker({ current, onClose }: { current: Settings["style"]; onClose: () => void }) {
  return (
    <Dialog title="Board style" onClose={onClose}>
      <fieldset className={styles.stylePicker}>
        <legend className={styles.said}>Board style</legend>
        {STYLES.map((s) => (
          <label key={s.id} className={styles.styleChoice} data-checked={s.id === current}>
            <input type="radio" name="board-style" checked={s.id === current} disabled={!s.Board} onChange={() => updateProgress((p) => ({ ...p, settings: { ...p.settings, style: s.id } }))} data-autofocus={s.id === current || undefined} />
            <span>
              <b>{s.name}</b>
              <small>{s.blurb}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <div className={styles.confirmActions}>
        <button type="button" className={styles.keep} onClick={onClose}>
          Back to the board
        </button>
      </div>
    </Dialog>
  );
}

/** "main:3>7" back into a wire. */
function parseWireKey(key: string) {
  const [layer, pair] = key.split(":");
  const [from, to] = pair.split(">").map(Number);
  return { layer: layer as "main" | "echo", from, to };
}

const firstPanelSwitch = (c: Circuit) => c.switches.findIndex((s) => !s.ghost);

function describePress(c: Circuit, pressed: number, flipped: number[], echo: boolean, lamps: readonly boolean[]) {
  const others = flipped.filter((l) => l !== pressed).map((l) => (c.switches[l].ghost ? "a hidden lamp" : c.switches[l].label));
  const lit = c.switches.filter((s, i) => !s.ghost && lamps[i]).length;
  const total = c.switches.filter((s) => !s.ghost).length;
  return `Switch ${c.switches[pressed].label}${echo ? " again" : ""}: ${others.length ? `also ${others.join(" and ")}` : "only itself"}. ${lit} of ${total} lit.`;
}

type ControlsProps = {
  rules: Rules;
  canUndoNow: boolean;
  marking: boolean;
  notebookOpen: boolean;
  onUndo: () => void;
  onReset: () => void;
  onFresh?: () => void;
  onHint?: () => void;
  onPencil: () => void;
  onNotebook: () => void;
};

function Controls({ rules, canUndoNow, marking, notebookOpen, onUndo, onReset, onFresh, onHint, onPencil, onNotebook }: ControlsProps) {
  const row = rules.circuit.switches.filter((s) => !s.ghost).length <= 10;
  return (
    <div className={styles.controls} role="toolbar" aria-label="Board controls">
      <span className={styles.keysHint}>{row ? "Press 1–9 and 0, or click a lever" : "Arrows and Enter, or click a lever"}</span>
      {rules.undoAllowed && (
        <button type="button" onClick={onUndo} disabled={!canUndoNow}>
          Undo <kbd>Z</kbd>
        </button>
      )}
      <button type="button" onClick={onReset}>
        Reset <kbd>R</kbd>
      </button>
      {onFresh && (
        <button type="button" onClick={onFresh}>
          New board <kbd>N</kbd>
        </button>
      )}
      {onHint && (
        <button type="button" onClick={onHint}>
          Hint <kbd>I</kbd>
        </button>
      )}
      <button type="button" onClick={onPencil} aria-pressed={marking}>
        Pencil <kbd>M</kbd>
      </button>
      <button type="button" onClick={onNotebook} aria-pressed={notebookOpen}>
        Notebook <kbd>J</kbd>
      </button>
    </div>
  );
}

/** Hidden wires proven on this board, this visit or before (the save is up to date by now). */
function tracedCount(board: CampaignBoard, machine: Machine) {
  const saved = new Set(getProgress().campaign[board.id]?.proven ?? []);
  for (const w of provenWires(machine, [])) saved.add(wireKey(w));
  const wires = hiddenWires(board);
  return { done: wires.filter((l) => saved.has(wireKey(l))).length, of: wires.length };
}

type ResultsProps = { game: BoardGame; rules: Rules; machine: Machine; hintsUsed: number; unlocked: string[]; onAgain: () => void; onMenu: () => void; onNext?: () => void };

function BoardResults({ game, rules, machine, hintsUsed, unlocked, onAgain, onMenu, onNext }: ResultsProps) {
  const [shared, setShared] = useState("");
  const presses = machine.presses;
  const ghost = ghostsCaught(machine.circuit, machine, []).size > 0;
  const plural = (n: number) => `${n} ${n === 1 ? "press" : "presses"}`;
  const extras = [];
  if ((game.kind === "light" || game.kind === "circuit") && onNext && !game.last) extras.push({ label: "Next board", onSelect: onNext, primary: true });
  if (game.kind === "classic" && onNext) extras.push({ label: "New board", onSelect: onNext, primary: true });
  if (game.kind === "daily") {
    extras.push({
      label: shared || "Share",
      primary: true,
      onSelect: async () => {
        const outcome = await shareText(dailyShare(game.daily.number, presses, rules.par, ghost), { title: "Flipwire" });
        setShared(outcome === "shared" ? "Shared" : outcome === "copied" ? "Copied" : "Couldn't share");
      },
    });
  }
  const medal = game.kind === "circuit" ? medalFor(presses, rules.par) : game.kind === "light" ? medalFor(hintsUsed ? Math.max(presses, rules.par + 1) : presses, rules.par) : null;
  const traced = game.kind === "circuit" ? tracedCount(game.board, machine) : null;
  const title = game.kind === "circuit" ? `${game.board.name}, lit` : game.kind === "classic" ? (presses <= CLASSIC_STANDARD ? "Wired, and well under the wire" : "Every lamp lit") : game.kind === "daily" ? "Today's circuit is lit" : `${game.board.name}, lit`;

  return (
    <Results
      title={title}
      tone="win"
      kicker={game.kind === "daily" ? `Daily Wiring #${game.daily.number}` : game.kind === "light" ? "Light Boards" : game.kind === "circuit" ? "Hidden Circuits" : "Classic Wiring"}
      art={medal ? <MedalIcon medal={medal} size={64} /> : undefined}
      playAgainLabel={game.kind === "classic" ? "Same board again" : "Play it again"}
      onPlayAgain={onAgain}
      onMenu={onMenu}
      unlocked={unlocked.length ? { gameId: "flipwire", ids: unlocked } : undefined}
      extras={extras}
    >
      <p className={styles.resultLine}>
        {plural(presses)}. {game.kind === "classic" ? `The 1970s standard was ${CLASSIC_STANDARD}; the fewest possible was ${rules.par}.` : `Par is ${rules.par}.`}
      </p>
      {traced && (
        <p className={styles.resultLine}>
          {traced.done === traced.of ? `Every hidden wire traced: all ${traced.of}.` : `${traced.done} of ${traced.of} hidden wires traced. Come back for the rest: your notebook keeps them.`}
        </p>
      )}
      {(game.kind === "classic" || game.kind === "daily") && <p className={styles.resultLine}>{ghost ? "You caught the ghost switch at the end of the panel." : "The ghost switch never showed itself this time."}</p>}
      {medal && (
        <p className={styles.resultLine}>
          {medal === "gold" ? "Gold: lit in par." : medal === "silver" ? "Silver: within two of par." : "Bronze: lit."}
          {hintsUsed ? " A hint was used, so gold had to wait." : ""}
        </p>
      )}
    </Results>
  );
}
