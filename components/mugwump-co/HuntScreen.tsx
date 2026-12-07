"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { Results } from "@/components/kit/Results";
import { recordHunt, recordUse } from "@/lib/mugwump-co/awards";
import { applyTool, createHunt, creatureOf, foundCount, triesLeft, type Hunt } from "@/lib/mugwump-co/hunt";
import { mugwumpCoManifest } from "@/lib/mugwump-co/manifest";
import { huntKey, recordOf, updateProgress, useProgress, type Settings } from "@/lib/mugwump-co/progress";
import type { Cell } from "@/lib/mugwump-co/grid";
import { CreatureSketch } from "./CreatureSketch";
import { huntFacts, sceneOf } from "./scene";
import type { HuntSound } from "./sound";
import { backspace, EMPTY_ENTRY, enteredCell, entryText, isTyping, nextNumber, typeDigit, type Entry } from "./typing";
import type { Painter } from "./useWorldCanvas";
import type { Scene, WorldView } from "./worlds/world";
import styles from "./HuntScreen.module.css";

/*
 * One hunt on the map. The hunt itself is pure data from the engine; this
 * screen keeps the scene clock (it runs at the chosen animation speed and
 * stops while paused), turns clicks, arrows and typed digits into uses of
 * the tool, opens the journal over the map for every find, and ends with the
 * shared results card. Every clue reaches the margin and the screen reader
 * the moment the tool is used; a second press skips the animation.
 */

export type HuntSetup = { creature: string; size: number; shy: boolean };

type Props = {
  setup: HuntSetup;
  settings: Settings;
  reduced: boolean;
  setPainter: (painter: Painter | null) => void;
  cellAt: (x: number, y: number) => Cell | null;
  view: () => WorldView | null;
  sound: HuntSound;
  /** The journal is open over the hunt: the clock stops and keys are the journal's. */
  covered: boolean;
  onJournal: () => void;
  onMenu: () => void;
  onAgain: () => void;
};

const SPEED: Record<Settings["speed"], number> = { relaxed: 0.75, normal: 1, brisk: 1.6 };

type Sketch = NonNullable<Scene["sketch"]>;

export function HuntScreen({ setup, settings, reduced, setPainter, cellAt, view, sound, covered, onJournal, onMenu, onAgain }: Props) {
  const shell = useShell();
  const progress = useProgress();
  const [hunt, setHunt] = useState<Hunt>(() => createHunt({ ...setup, seed: `${Date.now()}-${Math.random()}` }));
  const [times, setTimes] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);
  const [entry, setEntry] = useState<Entry>(EMPTY_ENTRY);
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [sketch, setSketch] = useState<Sketch | null>(null);
  /** Finds waiting for their journal page; the map takes no new tries until they have been shown. */
  const [pending, setPending] = useState(0);
  const [over, setOver] = useState<{ unlocked: string[]; seconds: number } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const mapRef = useRef<HTMLDivElement>(null);
  const creature = creatureOf(hunt);
  const facts = useMemo(() => huntFacts(hunt, times), [hunt, times]);

  // What the painter reads every frame, kept in a ref so the loop never waits for React.
  const live = useRef({ clock: 0, hover: null as Cell | null, held: false, seconds: 0, unlocked: [] as string[], queue: [] as Sketch[] });
  const stopped = paused || covered || shell.tab !== "play";
  const frame = useRef({ facts, settings, reduced, cursor, entry, sketch, stopped, over: !!over, lost: hunt.status === "lost" });
  useLayoutEffect(() => {
    frame.current = { facts, settings, reduced, cursor, entry, sketch, stopped, over: !!over, lost: hunt.status === "lost" };
  });

  // With less motion the effects are quick fades, so a second press has little to skip.
  const settle = useCallback(() => (reduced ? 0.6 : (view()?.settleTime(creature.tool) ?? 3)), [view, creature.tool, reduced]);

  /* ---------- The frame ---------- */

  useEffect(() => {
    setPainter((dt) => {
      const f = frame.current;
      const state = live.current;
      if (!f.stopped) {
        state.clock += dt * SPEED[f.settings.speed];
        if (f.facts.probes.length && !f.over) state.seconds += dt;
      }
      const assist = f.settings.assist === "on" || (f.settings.assist === "request" && state.held);
      return sceneOf(f.facts, {
        now: state.clock,
        reduced: f.reduced,
        coordinates: f.settings.coordinates,
        assist,
        cursor: enteredCell(f.entry) ?? f.cursor,
        hover: state.hover,
        typed: entryText(f.entry),
        sketch: f.sketch,
        dimmed: f.over,
        reveal: f.lost,
      });
    });
    return () => setPainter(null);
  }, [setPainter]);

  /* ---------- Finds, sketches and the end ---------- */

  const finish = useCallback(
    (final: Hunt) => {
      const seconds = live.current.seconds;
      const unlocked = updateProgress((p) => recordHunt(p, { creature: final.config.creature, size: final.config.size, shy: final.config.shy, won: final.status === "won", used: final.readings.length, seconds }));
      setOver({ unlocked: [...live.current.unlocked, ...unlocked], seconds });
    },
    [],
  );

  // Sketches play one after another; when the last is done and the hunt is over, the results come up.
  useEffect(() => {
    if (sketch || over || stopped) return;
    const next = live.current.queue[0];
    const wait = (next ? next.time : 0) - live.current.clock;
    if (next) {
      const id = window.setTimeout(() => {
        live.current.queue.shift();
        setPending(live.current.queue.length);
        setSketch({ ...next, time: live.current.clock });
        sound.play("scratch");
      }, Math.max(0, (wait * 1000) / SPEED[settings.speed]));
      return () => window.clearTimeout(id);
    }
    if (hunt.status === "on") return;
    const id = window.setTimeout(() => finish(hunt), hunt.status === "lost" ? 1800 : 400);
    return () => window.clearTimeout(id);
  }, [sketch, over, stopped, hunt, times, finish, sound, settings.speed]);

  // A sketch closes itself when it has been drawn and admired.
  useEffect(() => {
    if (!sketch || stopped) return;
    const sketchTime = view()?.sketchTime ?? 5;
    const left = sketchTime - (live.current.clock - sketch.time);
    const id = window.setTimeout(() => setSketch(null), Math.max(0, (left * 1000) / SPEED[settings.speed]));
    return () => window.clearTimeout(id);
  }, [sketch, stopped, view, settings.speed]);

  /* ---------- Using the tool ---------- */

  const skip = useCallback(() => {
    if (sketch) {
      setSketch(null);
      return true;
    }
    const last = times.length - 1;
    if (last >= 0 && (pending > 0 || live.current.clock - times[last] < settle())) {
      const shift = Math.max(settle() - (live.current.clock - times[last]), ...live.current.queue.map((q) => q.time - live.current.clock), 0);
      setTimes(times.map((t, i) => (i === last ? t - shift : t)));
      live.current.queue = live.current.queue.map((s) => ({ ...s, time: s.time - shift }));
      return true;
    }
    return false;
  }, [sketch, times, settle, pending]);

  const probeAt = useCallback(
    (cell: Cell) => {
      if (over || hunt.status !== "on") return;
      if (skip()) return;
      const next = applyTool(hunt, { at: cell });
      const reading = next.readings[next.readings.length - 1];
      const now = live.current.clock;
      setHunt(next);
      setTimes([...times, now]);
      setEntry(EMPTY_ENTRY);
      sound.play(creature.tool === "vane" ? "creak" : "plop");
      if (reading.rustle) window.setTimeout(() => sound.play("rustle"), 1600);
      const first = hunt.readings.length === 0;
      live.current.unlocked.push(...updateProgress((p) => recordUse(p, { creature: creature.id, foundNow: reading.found.length, first })));
      if (reading.found.length) {
        window.setTimeout(() => sound.play(creature.id === "hurkle" ? "chirp-hurkle" : "chirp-mugwump"), 900);
        const where = `(${cell.x}, ${cell.y})`;
        const solo = creature.count(next.config.size) === 1;
        const caption = solo ? `As first seen, at square ${where}, with try ${next.readings.length}.` : `No. ${reading.found.map((i) => i + 1).join(" and ")}, as first seen at square ${where}.`;
        const word = creature.tool === "pebble" ? "pebble" : "try";
        const note = reading.found.length > 1 ? "Two in one hole! They didn't seem to mind sharing." : next.status === "won" ? `Found with ${word} ${next.readings.length}, and that's every one of them.` : `Found with ${word} ${next.readings.length}.`;
        live.current.queue.push({ individual: reading.found[0], at: cell, time: now + 1.7, caption, note });
        setPending(live.current.queue.length);
      }
      setAnnouncement(describeReading(next, creature.name));
    },
    [over, hunt, skip, times, sound, creature],
  );

  /* ---------- Keys ---------- */

  useEffect(() => {
    if (covered || over || paused) return;
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const size = hunt.config.size;
      const key = event.key;
      const claim = () => event.preventDefault();
      if (key.startsWith("Arrow")) {
        claim();
        setEntry(EMPTY_ENTRY);
        setCursor((c) => {
          const from = c ?? { x: Math.floor(size / 2), y: Math.floor(size / 2) };
          if (!c) return from;
          const dx = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
          const dy = key === "ArrowUp" ? 1 : key === "ArrowDown" ? -1 : 0;
          return { x: Math.max(0, Math.min(size - 1, from.x + dx)), y: Math.max(0, Math.min(size - 1, from.y + dy)) };
        });
      } else if (/^[0-9]$/.test(key)) {
        claim();
        setEntry((e) => typeDigit(e, key, size));
      } else if ((key === "," || key === " ") && isTyping(entry) && !entry.onY) {
        claim();
        setEntry(nextNumber);
      } else if (key === "Backspace" && isTyping(entry)) {
        claim();
        setEntry(backspace);
      } else if (key === "Enter") {
        if (event.repeat) return;
        claim();
        const typed = enteredCell(entry);
        if (typed) probeAt(typed);
        else if (cursor) probeAt(cursor);
        else setCursor({ x: Math.floor(size / 2), y: Math.floor(size / 2) });
      } else if (key === " ") {
        claim();
        skip();
      } else if (key === "j" || key === "J") {
        claim();
        onJournal();
      } else if ((key === "f" || key === "F") && settings.assist === "request") {
        claim();
        live.current.held = true;
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key === "f" || event.key === "F") live.current.held = false;
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [covered, over, paused, hunt.config.size, entry, cursor, probeAt, skip, onJournal, settings.assist]);

  /* ---------- The shell ---------- */

  const started = hunt.readings.length > 0;
  usePlayScreen({
    screen: over ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      { label: "Start a new hunt", onSelect: onAgain },
      { label: "Field Journal", onSelect: onJournal, shortcut: "J" },
    ],
    losesProgress: started && hunt.status === "on",
    roundName: "this hunt",
    onMenu,
  });

  // Keyboard play starts on the map; it gets focus back when the journal or the pause menu closes.
  useEffect(() => {
    if (!covered && !paused && !over) mapRef.current?.focus({ preventScroll: true });
  }, [covered, paused, over]);

  /* ---------- Pointer ---------- */

  const onPointerMove = (event: React.PointerEvent) => {
    live.current.hover = cellAt(event.clientX, event.clientY);
  };
  const onPointerLeave = () => {
    live.current.hover = null;
  };
  const onClick = (event: React.MouseEvent) => {
    const cell = cellAt(event.clientX, event.clientY);
    if (sketch) {
      setSketch(null);
      return;
    }
    if (cell) probeAt(cell);
    else skip();
  };

  const record = recordOf(progress, huntKey(setup.creature, setup.size, setup.shy));
  const left = triesLeft(hunt);

  return (
    <>
      <div
        className={styles.map}
        role="application"
        tabIndex={0}
        aria-label={`${creature.name} hunt on a ${setup.size} by ${setup.size} grid. Arrow keys move, digits type a square, Enter uses the ${creature.tool === "vane" ? "weathervane" : "pebble"}.`}
        aria-describedby="mc-status"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onClick={onClick}
        ref={mapRef}
        data-phase={sketch || pending ? "sketch" : over ? "over" : "hunt"}
      />
      <div className={styles.tray}>
        <button type="button" className={styles.trayButton} onClick={onJournal}>
          Field Journal <kbd>J</kbd>
        </button>
        {settings.assist === "request" && (
          <button
            type="button"
            className={styles.trayButton}
            onPointerDown={() => (live.current.held = true)}
            onPointerUp={() => (live.current.held = false)}
            onPointerLeave={() => (live.current.held = false)}
          >
            Fireflies <kbd>hold F</kbd>
          </button>
        )}
      </div>
      <p id="mc-status" className={styles.srOnly} role="status" aria-live="polite">
        {announcement || `${left} ${left === 1 ? "try" : "tries"} left. ${foundCount(hunt)} of ${hunt.hidden.length} found.`}
      </p>
      <ol className={styles.srOnly} aria-label="Field log">
        {facts.probes.map((p) => (
          <li key={p.number}>
            {`Try ${p.number}, square ${p.at.x}, ${p.at.y}: ${p.marks.filter((m) => m.kind !== "gone").map((m) => (hunt.hidden.length > 1 ? `${creature.name} ${m.individual + 1} ${m.text}` : m.text)).join("; ")}`}
          </li>
        ))}
      </ol>
      {over && !covered && (
        <Results
          title={hunt.status === "won" ? winTitle(hunt) : lossTitle(hunt)}
          tone={hunt.status === "won" ? "win" : "loss"}
          kicker={`${creature.name} Hunt · ${setup.size} by ${setup.size}${setup.shy ? " · shy" : ""}`}
          art={<CreatureSketch creature={creature.id} width={120} height={90} label={`A sketch of the ${creature.name.toLowerCase()}`} washes={hunt.status === "won" ? 1 : 0} />}
          playAgainLabel="Hunt again"
          onPlayAgain={onAgain}
          onMenu={onMenu}
          unlocked={{ gameId: mugwumpCoManifest.id, ids: over.unlocked }}
          extras={[{ label: "Field Journal", onSelect: onJournal }]}
        >
          <dl className={styles.stats}>
            <div>
              <dt>Found</dt>
              <dd>
                {foundCount(hunt)} of {hunt.hidden.length}
              </dd>
            </div>
            <div>
              <dt>Tries</dt>
              <dd>
                {hunt.readings.length} of {hunt.tries}
              </dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockText(over.seconds)}</dd>
            </div>
            <div>
              <dt>Fewest tries</dt>
              <dd>{record.bestTries ?? "–"}</dd>
            </div>
          </dl>
          {hunt.status === "lost" && <p className={styles.tip}>{lossTip(hunt)}</p>}
        </Results>
      )}
    </>
  );
}

function describeReading(hunt: Hunt, name: string): string {
  const reading = hunt.readings[hunt.readings.length - 1];
  const many = hunt.hidden.length > 1;
  const parts = reading.seen
    .map((seen, i) => {
      const who = many ? `${name} ${i + 1}` : `The ${name.toLowerCase()}`;
      if (seen.kind === "found") return `${who}: found!`;
      if (seen.kind === "clue") return `${who}: ${creatureOf(hunt).describe(seen.clue)}${typeof seen.clue === "number" ? " away" : ""}`;
      return null;
    })
    .filter(Boolean);
  const left = triesLeft(hunt);
  const tail = hunt.status === "won" ? "All found!" : hunt.status === "lost" ? "No tries left." : `${left} ${left === 1 ? "try" : "tries"} left.`;
  return `Square ${reading.probe.at.x}, ${reading.probe.at.y}. ${parts.join(". ")}. ${reading.rustle ? "Something rustled: shy ones may have moved. " : ""}${tail}`;
}

function winTitle(hunt: Hunt): string {
  const n = hunt.readings.length;
  return hunt.hidden.length > 1 ? `All ${hunt.hidden.length} found in ${n}!` : `Found in ${n} ${n === 1 ? "try" : "tries"}!`;
}

function lossTitle(hunt: Hunt): string {
  const found = foundCount(hunt);
  if (hunt.hidden.length === 1) return `The ${creatureOf(hunt).name.toLowerCase()} stayed hidden`;
  return found ? `${found} of ${hunt.hidden.length} found` : "They all stayed hidden";
}

function lossTip(hunt: Hunt): string {
  if (hunt.config.creature === "hurkle" && !hunt.config.shy)
    return "There is always a way in five: plant the vane in the middle of the ground that's left, every time, and each reading halves it both ways.";
  if (hunt.config.creature === "mugwump") return "Rings of one colour cross in at most two places. Toss your next pebble where it tells those two apart.";
  return "The circles on the map show where they were. Better luck in the next marsh.";
}

const clockText = (seconds: number) => {
  const s = Math.round(seconds);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};
