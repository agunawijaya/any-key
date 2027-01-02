"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { Results } from "@/components/kit/Results";
import { shareText } from "@/lib/kit/share";
import { recordDaily, recordSafari, recordUse } from "@/lib/mugwump-co/awards";
import type { ToolId } from "@/lib/mugwump-co/creature";
import { creatureById } from "@/lib/mugwump-co/creatures";
import { maxRadius } from "@/lib/mugwump-co/creatures/snark";
import { dailyShare, type DailyHunt } from "@/lib/mugwump-co/daily";
import type { Cell } from "@/lib/mugwump-co/grid";
import { mugwumpCoManifest } from "@/lib/mugwump-co/manifest";
import { safariRecord, updateProgress, useProgress, type Settings } from "@/lib/mugwump-co/progress";
import { actionsLeft, applyAction, createSafari, foundInSafari, medalFor, memberOf, safariLevel, SAFARI_SIZE, type Safari, type SafariLevelId } from "@/lib/mugwump-co/safari";
import { CreatureSketch } from "./CreatureSketch";
import { MedalNote } from "./MedalNote";
import { safariFacts, toolCreature } from "./scene";
import { chirpOf, toolSound, type HuntSound } from "./sound";
import { ToolIcon } from "./ToolIcon";
import { useFieldPlay } from "./useFieldPlay";
import { useMapInput, type SquareOnScreen } from "./useMapInput";
import type { Painter } from "./useWorldCanvas";
import { worldById } from "./worlds";
import type { WorldView } from "./worlds/world";
import hunt from "./HuntScreen.module.css";
import styles from "./SafariScreen.module.css";

/*
 * A Mixed Safari, or the day's Daily Hunt: several kinds of creature on one
 * map and one knapsack. The tool tray (or Tab) picks the tool; each action
 * spends one of the shared budget. A tool speaks only for its own creature,
 * though any tool set down right on a creature finds it. The Daily Hunt is
 * the same screen with the day's layout, its first result kept and shared.
 */

export type SafariSetup = { level: SafariLevelId } | { daily: DailyHunt };

type Props = {
  setup: SafariSetup;
  settings: Settings;
  reduced: boolean;
  setPainter: (painter: Painter | null) => void;
  cellAt: (x: number, y: number) => Cell | null;
  centreOf: (cell: Cell) => SquareOnScreen | null;
  view: () => WorldView | null;
  sound: HuntSound;
  covered: boolean;
  onJournal: () => void;
  /** Opens the game settings over the map: the world can be changed mid-hunt. */
  onSettings: () => void;
  onMenu: () => void;
  onAgain: () => void;
};

const TOOL_NAMES: Record<string, string> = { pebble: "Pebble", vane: "Weathervane", lantern: "Lantern", thermometer: "Thermometer", steps: "Footsteps" };

export function SafariScreen({ setup, settings, reduced, setPainter, cellAt, centreOf, view, sound, covered, onJournal, onSettings, onMenu, onAgain }: Props) {
  const shell = useShell();
  const progress = useProgress();
  const daily = "daily" in setup ? setup.daily : null;
  const [safari, setSafari] = useState<Safari>(() => (daily ? daily.safari : createSafari((setup as { level: SafariLevelId }).level, `${Date.now()}-${Math.random()}`)));
  const tools = safari.config.members.map((kind) => creatureById(kind).tool);
  const [tool, setTool] = useState<ToolId>(tools[0]);
  const [paused, setPaused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [shared, setShared] = useState("");
  const mapRef = useRef<HTMLDivElement>(null);
  const hidden = covered || shell.tab !== "play";
  const level = safariLevel(safari.config.level);
  const head = daily ? `Daily Hunt #${daily.number}` : `Mixed Safari  ·  ${level.name}`;
  const place = worldById(settings.world).place;
  const factsOf = useCallback((times: number[]) => safariFacts(safari, times, tool, head, place), [safari, tool, head, place]);
  const lantern = tool === "lantern";
  const already = daily ? progress.daily[daily.key] : undefined;

  const finish = useCallback(
    () => {
      const won = safari.status === "won";
      const used = safari.readings.length;
      const medal = medalFor(won, used, safari.config.par);
      if (daily) return updateProgress((p) => recordDaily(p, daily.key, { won, used, found: foundInSafari(safari), total: safari.hidden.length, medal, share: dailyShare(daily.number, safari) }));
      return updateProgress((p) => recordSafari(p, { level: safari.config.level, won, used, medal }));
    },
    [safari, daily],
  );

  const cycle = useCallback(
    (by: number) => {
      const i = tools.indexOf(tool);
      const next = tools[(i + by + tools.length) % tools.length];
      setTool(next);
      setAnnouncement(`${TOOL_NAMES[next]}, for the ${toolCreature(next, safari.config.members)}.`);
    },
    [tool, tools, safari.config.members],
  );

  // The input needs the play's skip and the play needs the input's cursor, so each reaches the other through refs, set after every render.
  const skipRef = useRef<() => boolean>(() => false);
  const actRef = useRef<(cell: Cell, reach?: number) => void>(() => {});
  const holdRef = useRef<(held: boolean) => void>(() => {});
  const pointRef = useRef<(cell: Cell | null) => void>(() => {});
  const input = useMapInput({
    size: SAFARI_SIZE,
    lantern,
    maxReach: maxRadius(SAFARI_SIZE),
    enabled: !hidden && !paused,
    act: (cell, reach) => actRef.current(cell, reach),
    skip: () => skipRef.current(),
    onJournal,
    assistOnRequest: settings.assist === "request",
    setHeld: (held) => holdRef.current(held),
    setHover: (cell) => pointRef.current(cell),
    cellAt,
    centreOf,
    // Tab picks the next tool while the map has focus; anywhere else it moves focus as usual.
    extraKey: (event) => {
      if (event.key !== "Tab" || document.activeElement !== mapRef.current) return false;
      event.preventDefault();
      cycle(event.shiftKey ? -1 : 1);
      return true;
    },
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
    on: safari.status === "on",
    lost: safari.status === "lost",
    cursor: input.cursor,
    entry: input.entry,
    plan: input.plan,
    tool,
    finish,
  });
  const facts = play.facts;
  const act = (cell: Cell, reach?: number) => {
    if (play.over || safari.status !== "on") return;
    const next = applyAction(safari, { tool, probe: { at: cell, reach: lantern ? reach : undefined } });
    const reading = next.readings[next.readings.length - 1];
    setSafari(next);
    sound.play(toolSound(tool));
    const speaksFor = safari.config.members.findIndex((kind) => creatureById(kind).tool === tool);
    const said = reading.seen[speaksFor];
    const first = safari.readings.length === 0;
    const unlocked = updateProgress((p) => recordUse(p, { creature: safari.config.members[speaksFor], found: reading.found.map((i) => safari.config.members[i]), first, clue: said?.kind === "clue" ? said.clue : undefined }));
    const finds = reading.found.map((i) => findPage(next, i, cell));
    if (finds.length) window.setTimeout(() => sound.play(chirpOf(safari.config.members[reading.found[0]])), 900);
    // Same event as setSafari, so the new action and its time arrive in one render.
    play.used(finds, unlocked);
    setAnnouncement(describeAction(next));
  };
  useLayoutEffect(() => {
    actRef.current = act;
    skipRef.current = play.skip;
    holdRef.current = play.hold;
    pointRef.current = play.point;
  });

  const started = safari.readings.length > 0;
  usePlayScreen({
    screen: play.over ? "results" : "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      { label: daily ? "Start today's hunt again" : "Start a new safari", onSelect: onAgain, startsOver: true },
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
    losesProgress: started && safari.status === "on",
    roundName: daily ? "today's hunt" : "this safari",
    onMenu,
  });

  useEffect(() => {
    if (!covered && !paused && !play.over) mapRef.current?.focus({ preventScroll: true });
  }, [covered, paused, play.over]);

  const left = actionsLeft(safari);
  const found = foundInSafari(safari);
  const total = safari.hidden.length;
  const medal = medalFor(safari.status === "won", safari.readings.length, safari.config.par);
  const record = safariRecord(progress, safari.config.level);
  const share = async () => {
    if (!daily) return;
    const outcome = await shareText(already?.share ?? dailyShare(daily.number, safari), { title: mugwumpCoManifest.title });
    setShared(outcome === "copied" ? "Copied to the clipboard." : outcome === "shared" ? "Shared." : outcome === "failed" ? "Couldn't share from here." : "");
  };

  return (
    <>
      <div
        className={hunt.map}
        role="application"
        tabIndex={0}
        aria-label={`${head}: ${total} creatures on a 10 by 10 grid. Tab picks a tool, arrow keys move, digits type a square, Enter uses the tool.`}
        aria-describedby="mc-status"
        {...input.handlers}
        ref={mapRef}
        data-phase={play.busy ? "sketch" : play.over ? "over" : "hunt"}
        data-tool={tool}
        data-ring={lantern ? input.ring : undefined}
      />
      <div className={`${hunt.tray} ${styles.tray}`}>
        <div className={styles.tools} role="radiogroup" aria-label="Tools">
          <span className={styles.hint} aria-hidden="true">
            <kbd>Tab</kbd>
          </span>
          {tools.map((t, i) => {
            const kind = safari.config.members[i];
            const done = safari.foundBy[i] !== null;
            const label = `${TOOL_NAMES[t]}, for the ${kind}${done ? " (found)" : ""}`;
            return (
              <button key={t} type="button" role="radio" aria-checked={t === tool} aria-label={label} title={label} className={styles.tool} data-done={done || undefined} onClick={() => setTool(t)}>
                <ToolIcon tool={t} size={30} />
              </button>
            );
          })}
        </div>
        <button type="button" className={hunt.trayButton} onClick={onJournal}>
          Journal <kbd>J</kbd>
        </button>
      </div>
      <p id="mc-status" className={hunt.srOnly} role="status" aria-live="polite">
        {announcement || `${left} ${left === 1 ? "action" : "actions"} left. ${found} of ${total} found. Tool: ${TOOL_NAMES[tool]}${lantern ? `, ring ${input.ring}` : ""}.`}
      </p>
      <ol className={hunt.srOnly} aria-label="Field log">
        {facts.probes.map((p) => (
          <li key={p.number}>{`Action ${p.number}, ${TOOL_NAMES[p.tool]} at ${p.at.x}, ${p.at.y}${p.reach !== undefined ? `, ring ${p.reach}` : ""}: ${p.marks.filter((m) => m.kind === "clue" || m.kind === "found").map((m) => `${safari.config.members[m.individual]} ${m.text}`).join("; ") || "nothing heard"}`}</li>
        ))}
      </ol>
      {play.over && !covered && (
        <Results
          title={safari.status === "won" ? `All ${total} found in ${safari.readings.length}!` : `${found} of ${total} found`}
          tone={safari.status === "won" ? "win" : "loss"}
          kicker={daily ? `Daily Hunt #${daily.number}` : `Mixed Safari · ${level.name}`}
          art={
            <span className={styles.party}>
              {safari.config.members.map((kind, i) => (
                <CreatureSketch key={kind} creature={kind} width={64} height={48} label={`The ${kind}${safari.foundBy[i] !== null ? ", found" : ", still hiding"}`} washes={safari.foundBy[i] !== null ? 1 : 0} />
              ))}
            </span>
          }
          playAgainLabel={daily ? "Hunt it again" : "Another safari"}
          onPlayAgain={onAgain}
          onMenu={onMenu}
          unlocked={{ gameId: mugwumpCoManifest.id, ids: play.over.unlocked }}
          extras={[...(daily ? [{ label: "Share", onSelect: share }] : []), { label: "Field Journal", onSelect: onJournal }]}
        >
          <dl className={hunt.stats}>
            <div>
              <dt>Found</dt>
              <dd>
                {found} of {total}
              </dd>
            </div>
            <div>
              <dt>Actions</dt>
              <dd>
                {safari.readings.length} of {safari.config.budget}
              </dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockText(play.over.seconds)}</dd>
            </div>
            <div>
              <dt>{daily ? "Counted today" : "Fewest actions"}</dt>
              <dd>{daily ? (already ? `${already.found} of ${already.total} in ${already.used}` : "this one") : (record.bestActions ?? "–")}</dd>
            </div>
          </dl>
          <MedalNote medal={medal} par={safari.config.par} used={safari.readings.length} />
          {daily && already && already.used !== safari.readings.length && <p className={hunt.tip}>Only your first Daily Hunt of the day counts; this one was for practice.</p>}
          {shared && (
            <p className={hunt.tip} role="status">
              {shared}
            </p>
          )}
          {safari.status === "lost" && <p className={hunt.tip}>Each tool hears only its own creature. Spend an action where it rules out the most, and remember any tool finds a creature it lands right on.</p>}
        </Results>
      )}
    </>
  );
}

function findPage(safari: Safari, individual: number, cell: Cell) {
  const kind = safari.config.members[individual];
  const n = safari.readings.length;
  const tool = safari.readings[n - 1].action.tool;
  const own = creatureById(kind).tool === tool;
  const caption = `As first seen, at square (${cell.x}, ${cell.y}), with action ${n}.`;
  const note = own ? `Found with its own ${TOOL_NAMES[tool].toLowerCase()}.` : `Found by the ${TOOL_NAMES[tool].toLowerCase()}, set down right on top of it.`;
  return { individual, creature: kind, at: cell, caption, note };
}

function describeAction(safari: Safari): string {
  const reading = safari.readings[safari.readings.length - 1];
  const parts = reading.seen
    .map((seen, i) => {
      const kind = safari.config.members[i];
      if (seen.kind === "found") return `The ${kind}: found!`;
      if (seen.kind === "clue") return `The ${kind}: ${memberOf(safari, i).describe(seen.clue)}${kind === "mugwump" ? " away" : ""}`;
      return null;
    })
    .filter(Boolean);
  const left = actionsLeft(safari);
  const tail = safari.status === "won" ? "All found!" : safari.status === "lost" ? "No actions left." : `${left} ${left === 1 ? "action" : "actions"} left.`;
  const ring = reading.action.probe.reach !== undefined ? `, ring ${reading.action.probe.reach}` : "";
  return `${TOOL_NAMES[reading.action.tool]} at ${reading.action.probe.at.x}, ${reading.action.probe.at.y}${ring}. ${parts.join(". ") || "Nothing heard"}. ${tail}`;
}

const clockText = (seconds: number) => {
  const s = Math.round(seconds);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};
