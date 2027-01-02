"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { Results } from "@/components/kit/Results";
import { recordHunt, recordUse } from "@/lib/mugwump-co/awards";
import { maxRadius } from "@/lib/mugwump-co/creatures/snark";
import { applyTool, createHunt, creatureOf, foundCount, triesLeft, type Hunt } from "@/lib/mugwump-co/hunt";
import { mugwumpCoManifest } from "@/lib/mugwump-co/manifest";
import { huntKey, recordOf, updateProgress, useProgress, type Settings } from "@/lib/mugwump-co/progress";
import type { Cell } from "@/lib/mugwump-co/grid";
import { medalFor } from "@/lib/mugwump-co/safari";
import { CreatureSketch } from "./CreatureSketch";
import { MedalNote } from "./MedalNote";
import { huntFacts } from "./scene";
import { toolSound, chirpOf, type HuntSound } from "./sound";
import { useFieldPlay } from "./useFieldPlay";
import { useMapInput, type SquareOnScreen } from "./useMapInput";
import type { Painter } from "./useWorldCanvas";
import { worldById } from "./worlds";
import type { WorldView } from "./worlds/world";
import styles from "./HuntScreen.module.css";

/*
 * One hunt on the map. The hunt itself is pure data from the engine; this
 * screen turns clicks, drags, arrows and typed digits into uses of the tool
 * (see useMapInput), keeps the clock and the journal pages (useFieldPlay),
 * and ends with the shared results card. Every clue reaches the margin and
 * the screen reader the moment the tool is used; a second press skips the
 * animation. The snark has no limit on tries, only a par and its medals.
 */

export type HuntSetup = { creature: string; size: number; shy: boolean };

type Props = {
  setup: HuntSetup;
  settings: Settings;
  reduced: boolean;
  setPainter: (painter: Painter | null) => void;
  cellAt: (x: number, y: number) => Cell | null;
  centreOf: (cell: Cell) => SquareOnScreen | null;
  view: () => WorldView | null;
  sound: HuntSound;
  /** The journal is open over the hunt: the clock stops and keys are the journal's. */
  covered: boolean;
  onJournal: () => void;
  /** Opens the game settings over the map: the world can be changed mid-hunt. */
  onSettings: () => void;
  onMenu: () => void;
  onAgain: () => void;
};

const TOOL_NAMES: Record<string, string> = { pebble: "pebble", vane: "weathervane", lantern: "lantern", thermometer: "thermometer", steps: "footsteps" };

export function HuntScreen({ setup, settings, reduced, setPainter, cellAt, centreOf, view, sound, covered, onJournal, onSettings, onMenu, onAgain }: Props) {
  const shell = useShell();
  const progress = useProgress();
  const [hunt, setHunt] = useState<Hunt>(() => createHunt({ ...setup, seed: `${Date.now()}-${Math.random()}` }));
  const [paused, setPaused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const mapRef = useRef<HTMLDivElement>(null);
  const creature = creatureOf(hunt);
  const lantern = creature.tool === "lantern";
  const hidden = covered || shell.tab !== "play";
  const place = worldById(settings.world).place;
  const factsOf = useCallback((times: number[]) => huntFacts(hunt, times, place), [hunt, place]);

  const finish = useCallback(
    (seconds: number) => updateProgress((p) => recordHunt(p, { creature: hunt.config.creature, size: hunt.config.size, shy: hunt.config.shy, won: hunt.status === "won", used: hunt.readings.length, seconds })),
    [hunt],
  );

  // The input needs the play's skip and the play needs the input's cursor, so each reaches the other through refs, set after every render.
  const skipRef = useRef<() => boolean>(() => false);
  const actRef = useRef<(cell: Cell, reach?: number) => void>(() => {});
  const holdRef = useRef<(held: boolean) => void>(() => {});
  const pointRef = useRef<(cell: Cell | null) => void>(() => {});
  const input = useMapInput({
    size: setup.size,
    lantern,
    maxReach: maxRadius(setup.size),
    enabled: !hidden && !paused,
    act: (cell, reach) => actRef.current(cell, reach),
    skip: () => skipRef.current(),
    onJournal,
    assistOnRequest: settings.assist === "request",
    setHeld: (held) => holdRef.current(held),
    setHover: (cell) => pointRef.current(cell),
    cellAt,
    centreOf,
  });

  const play = useFieldPlay({
    factsOf,
    settings,
    reduced,
    setPainter,
    view,
    sound,
    covered: hidden,
    paused,
    on: hunt.status === "on",
    lost: hunt.status === "lost",
    cursor: input.cursor,
    entry: input.entry,
    plan: input.plan,
    tool: creature.tool,
    finish,
  });
  const facts = play.facts;
  const act = (cell: Cell, reach?: number) => {
    if (play.over || hunt.status !== "on") return;
    const next = applyTool(hunt, { at: cell, reach });
    const reading = next.readings[next.readings.length - 1];
    setHunt(next);
    sound.play(toolSound(creature.tool));
    if (reading.rustle) window.setTimeout(() => sound.play("rustle"), 1600);
    const first = hunt.readings.length === 0;
    const clue = reading.seen[0]?.kind === "clue" ? reading.seen[0].clue : undefined;
    const unlocked = updateProgress((p) => recordUse(p, { creature: creature.id, found: reading.found.map(() => creature.id), first, clue }));
    const finds = reading.found.length ? [findPage(next, reading.found, cell)] : [];
    if (finds.length) window.setTimeout(() => sound.play(chirpOf(creature.id)), 900);
    // Same event as setHunt, so the new reading and its time arrive in one render.
    play.used(finds, unlocked);
    setAnnouncement(describeReading(next, creature.name));
  };
  useLayoutEffect(() => {
    actRef.current = act;
    skipRef.current = play.skip;
    holdRef.current = play.hold;
    pointRef.current = play.point;
  });

  /* ---------- The shell ---------- */

  const started = hunt.readings.length > 0;
  usePlayScreen({
    screen: play.over ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      { label: "Start a new hunt", onSelect: onAgain, startsOver: true },
      { label: "Field Journal", onSelect: onJournal, shortcut: "J" },
      {
        label: "Game settings",
        onSelect: () => {
          // Straight to the settings: the map waits under them, and Back returns to it running.
          setPaused(false);
          onSettings();
        },
      },
    ],
    losesProgress: started && hunt.status === "on",
    roundName: "this hunt",
    onMenu,
  });

  // Keyboard play starts on the map; it gets focus back when the journal or the pause menu closes.
  useEffect(() => {
    if (!covered && !paused && !play.over) mapRef.current?.focus({ preventScroll: true });
  }, [covered, paused, play.over]);

  const record = recordOf(progress, huntKey(setup.creature, setup.size, setup.shy));
  const left = triesLeft(hunt);
  const par = creature.par?.(setup.size);
  const medal = par !== undefined ? medalFor(hunt.status === "won", hunt.readings.length, par) : null;

  return (
    <>
      <div
        className={styles.map}
        role="application"
        tabIndex={0}
        aria-label={`${creature.name} hunt on a ${setup.size} by ${setup.size} grid. Arrow keys move, digits type a square, Enter uses the ${TOOL_NAMES[creature.tool]}.${lantern ? " [ and ] size the lantern's ring." : ""}`}
        aria-describedby="mc-status"
        {...input.handlers}
        ref={mapRef}
        data-phase={play.busy ? "sketch" : play.over ? "over" : "hunt"}
        data-ring={lantern ? input.ring : undefined}
      />
      <div className={styles.tray}>
        <button type="button" className={styles.trayButton} onClick={onJournal}>
          Field Journal <kbd>J</kbd>
        </button>
        {settings.assist === "request" && (
          <button
            type="button"
            className={styles.trayButton}
            onPointerDown={() => play.hold(true)}
            onPointerUp={() => play.hold(false)}
            onPointerLeave={() => play.hold(false)}
          >
            Fireflies <kbd>hold F</kbd>
          </button>
        )}
      </div>
      <p id="mc-status" className={styles.srOnly} role="status" aria-live="polite">
        {announcement || statusLine(hunt, left, par, lantern ? input.ring : null)}
      </p>
      <ol className={styles.srOnly} aria-label="Field log">
        {facts.probes.map((p) => (
          <li key={p.number}>
            {`Try ${p.number}, square ${p.at.x}, ${p.at.y}${p.reach !== undefined ? `, ring ${p.reach}` : ""}: ${p.marks.filter((m) => m.kind !== "gone").map((m) => (hunt.hidden.length > 1 ? `${creature.name} ${m.individual + 1} ${m.text}` : m.text)).join("; ")}`}
          </li>
        ))}
      </ol>
      {play.over && !covered && (
        <Results
          title={hunt.status === "won" ? winTitle(hunt) : lossTitle(hunt)}
          tone={hunt.status === "won" ? "win" : "loss"}
          kicker={`${creature.name} Hunt · ${setup.size} by ${setup.size}${setup.shy ? " · shy" : ""}`}
          art={<CreatureSketch creature={creature.id} width={120} height={90} label={`A sketch of the ${creature.name.toLowerCase()}`} washes={hunt.status === "won" ? 1 : 0} />}
          playAgainLabel="Hunt again"
          onPlayAgain={onAgain}
          onMenu={onMenu}
          unlocked={{ gameId: mugwumpCoManifest.id, ids: play.over.unlocked }}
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
              <dd>{Number.isFinite(hunt.tries) ? `${hunt.readings.length} of ${hunt.tries}` : `${hunt.readings.length} (par ${par})`}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockText(play.over.seconds)}</dd>
            </div>
            <div>
              <dt>Fewest tries</dt>
              <dd>{record.bestTries ?? "–"}</dd>
            </div>
          </dl>
          {par !== undefined && <MedalNote medal={medal} par={par} used={hunt.readings.length} />}
          {hunt.status === "lost" && <p className={styles.tip}>{lossTip(hunt, place)}</p>}
        </Results>
      )}
    </>
  );
}

/** The journal page for a find: what it says under the sketch. */
function findPage(hunt: Hunt, found: number[], cell: Cell) {
  const creature = creatureOf(hunt);
  const where = `(${cell.x}, ${cell.y})`;
  const tries = hunt.readings.length;
  const solo = creature.count(hunt.config.size) === 1;
  const caption = solo ? `As first seen, at square ${where}, with try ${tries}.` : `No. ${found.map((i) => i + 1).join(" and ")}, as first seen at square ${where}.`;
  const word = creature.tool === "pebble" ? "pebble" : "try";
  const note = found.length > 1 ? "Two in one hole! They didn't seem to mind sharing." : hunt.status === "won" ? `Found with ${word} ${tries}, and that's every one of them.` : `Found with ${word} ${tries}.`;
  return { individual: found[0], creature: creature.id, at: cell, caption, note };
}

function statusLine(hunt: Hunt, left: number, par: number | undefined, ring: number | null): string {
  const found = `${foundCount(hunt)} of ${hunt.hidden.length} found.`;
  const ringNote = ring === null ? "" : ` Lantern ring ${ring}.`;
  if (!Number.isFinite(left)) return `Try ${hunt.readings.length + 1}, par ${par}. ${found}${ringNote}`;
  return `${left} ${left === 1 ? "try" : "tries"} left. ${found}${ringNote}`;
}

function describeReading(hunt: Hunt, name: string): string {
  const reading = hunt.readings[hunt.readings.length - 1];
  const creature = creatureOf(hunt);
  const many = hunt.hidden.length > 1;
  const parts = reading.seen
    .map((seen, i) => {
      const who = many ? `${name} ${i + 1}` : `The ${name.toLowerCase()}`;
      if (seen.kind === "found") return `${who}: found!`;
      if (seen.kind === "clue") return `${who}: ${creature.describe(seen.clue)}${creature.tool === "pebble" ? " away" : ""}`;
      return null;
    })
    .filter(Boolean);
  const left = triesLeft(hunt);
  const tail = hunt.status === "won" ? "All found!" : hunt.status === "lost" ? "No tries left." : Number.isFinite(left) ? `${left} ${left === 1 ? "try" : "tries"} left.` : `Try ${hunt.readings.length + 1} next.`;
  const ring = reading.probe.reach !== undefined ? `, ring ${reading.probe.reach}` : "";
  return `Square ${reading.probe.at.x}, ${reading.probe.at.y}${ring}. ${parts.join(". ")}. ${reading.rustle ? "Something rustled: shy ones may have moved. " : ""}${tail}`;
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

function lossTip(hunt: Hunt, place: string): string {
  const { creature, shy } = hunt.config;
  if (creature === "hurkle" && !shy) return "There is always a way in five: plant the vane in the middle of the ground that's left, every time, and each reading halves it both ways.";
  if (creature === "mugwump") return "Rings of one colour cross in at most two places. Toss your next pebble where it tells those two apart.";
  if (creature === "muffle" && !shy) return "There is always a way within the tries: stand so the dashed line cuts the ground that's left in two, and every reading halves it.";
  if (creature === "rootle" && !shy) return "Two stamps in two corners always pin the rootle down: their diamonds cross in a single square.";
  return `The circles on the map show where they were. Better luck in the next ${place}.`;
}

const clockText = (seconds: number) => {
  const s = Math.round(seconds);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};
