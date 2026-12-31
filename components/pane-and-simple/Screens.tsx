"use client";

import { ForgetButton } from "@/components/kit/ForgetButton";
import { useHydrated } from "@/components/kit/hooks";
import { Stars } from "@/components/kit/Stars";
import { dailyWindow, ordinal } from "@/lib/pane-and-simple/daily";
import { DUEL_GOAL } from "@/lib/pane-and-simple/duel";
import { paneAndSimpleManifest } from "@/lib/pane-and-simple/manifest";
import { resetProgress, updateSettings, type Opponent, type Progress } from "@/lib/pane-and-simple/progress";
import { CHAPTERS, PUZZLES } from "@/lib/pane-and-simple/puzzles";
import { RIVALS, type Skill } from "@/lib/pane-and-simple/rival";
import { LEVEL_IDS, LEVELS } from "@/lib/pane-and-simple/timed";
import ui from "./ui.module.css";

/* The game menu and the screens it opens, over a table that plays by itself. */

const solvedOf = (progress: Progress) => Object.values(progress.puzzles).filter((s) => !!s);
const starsOf = (progress: Progress) => solvedOf(progress).reduce((sum, s) => sum + s.stars, 0);

type MenuProps = { progress: Progress } & { [name in "onClassic" | "onEndless" | "onPuzzles" | "onDuel" | "onDaily" | "onRecords" | "onSettings"]: () => void };

export function Menu({ progress, onClassic, onEndless, onPuzzles, onDuel, onDaily, onRecords, onSettings }: MenuProps) {
  const hydrated = useHydrated();
  const today = hydrated ? dailyWindow() : null;
  const played = today ? progress.daily[today.key] : undefined;
  const solved = hydrated ? solvedOf(progress).length : 0;
  const modes = [
    { name: "Classic", line: "Five flowers. The more glass you touch on the way, the more each one pays", onClick: onClassic },
    { name: "Endless", line: "Faster with every flower, and the glass breaks on its third knock", onClick: onEndless },
    { name: "Puzzles", line: solved ? `${solved} of ${PUZZLES} solved` : "Stand the glass first, then let the marble go", onClick: onPuzzles },
    { name: "Duel", line: "One marble, two flowers, and somebody else's hands on the keys", onClick: onDuel },
    { name: today ? `Daily Window #${today.number}` : "Daily Window", line: played ? `Solved today on ${ordinal(played.rolls)} roll` : "One puzzle, the same for everyone today", onClick: onDaily },
  ];
  return (
    <section className={ui.menu} aria-labelledby="ps-title">
      <div>
        <h1 id="ps-title" className={ui.wordmark}>
          Pane <br />
          &amp; Simple
        </h1>
        <p className={ui.lede}>The marble never stops. You have two keys and all the glass you like.</p>
        <div className={ui.links}>
          <button type="button" className={ui.link} onClick={onRecords}>
            Records
          </button>
          <button type="button" className={ui.link} onClick={onSettings}>
            Settings
          </button>
        </div>
      </div>
      <div className={ui.modes}>
        {modes.map((mode, i) => (
          <button key={i} type="button" className={ui.mode} data-primary={i === 0 || undefined} onClick={mode.onClick}>
            <strong>{mode.name}</strong>
            <span>{mode.line}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

type ScreenProps = { progress: Progress; onBack: () => void };

function Panel({ id, title, wide, children }: { id: string; title: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <section className={ui.panel} data-wide={wide || undefined} aria-labelledby={id}>
      <h2 id={id} className={ui.title}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({ legend, options, chosen, onChoose }: { legend: string; options: { id: string; name: string; line: string }[]; chosen: string; onChoose: (id: string) => void }) {
  return (
    <fieldset className={ui.group}>
      <legend>{legend}</legend>
      <div className={ui.chips}>
        {options.map((o) => (
          <button key={o.id} type="button" className={ui.chip} aria-pressed={chosen === o.id} onClick={() => onChoose(o.id)}>
            {o.name}
            <small>{o.line}</small>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Start({ label, onStart, onBack }: { label: string; onStart: () => void; onBack: () => void }) {
  return (
    <div className={ui.row}>
      <button type="button" className={ui.primary} onClick={onStart}>
        {label}
      </button>
      <button type="button" className={ui.button} onClick={onBack}>
        Back
      </button>
    </div>
  );
}

export function ClassicSetup({ progress, onStart, onBack }: ScreenProps & { onStart: () => void }) {
  return (
    <Panel id="ps-classic" title="Classic">
      <p className={ui.say}>Five flowers open one after another. Glance the marble into each before its ring of light burns away.</p>
      <Choice
        legend="Pace"
        chosen={progress.settings.level}
        onChoose={(id) => updateSettings({ level: id as (typeof LEVEL_IDS)[number] })}
        options={LEVEL_IDS.map((id) => ({ id, name: LEVELS[id].name, line: progress.classic[id] ? `${LEVELS[id].line}. Best ${progress.classic[id].score.toLocaleString("en")}` : LEVELS[id].line }))}
      />
      <Start label="Roll the marble" onStart={onStart} onBack={onBack} />
    </Panel>
  );
}

export const SKILLS = Object.keys(RIVALS) as Skill[];

export function DuelSetup({ progress, onStart, onBack }: ScreenProps & { onStart: () => void }) {
  return (
    <Panel id="ps-duel" title="Duel">
      <p className={ui.say}>
        The pink flowers are yours, the blue ones are theirs, and you share the marble. First to light {DUEL_GOAL} wins. Glass comes to hand one pane at a time, so spend it well.
      </p>
      <Choice
        legend="Against"
        chosen={progress.settings.opponent}
        onChoose={(id) => updateSettings({ opponent: id as Opponent })}
        options={[...SKILLS.map((id) => ({ id: id as string, name: RIVALS[id].name, line: RIVALS[id].line })), { id: "friend", name: "A friend", line: "Z and X against / and \\, at one keyboard" }]}
      />
      <Start label="Roll the marble" onStart={onStart} onBack={onBack} />
    </Panel>
  );
}

export function PuzzleMap({ progress, onPlay, onBack }: ScreenProps & { onPlay: (number: number) => void }) {
  const next = Array.from({ length: PUZZLES }, (_, i) => i + 1).find((n) => !progress.puzzles[n]);
  return (
    <Panel id="ps-puzzles" title="Puzzles" wide>
      <p className={ui.say}>Every one of them has an answer. Solve it on the first roll for three stars. {starsOf(progress)} of {PUZZLES * 3} so far.</p>
      <div className={ui.chapters}>
        {CHAPTERS.map((chapter, c) => (
          <section key={chapter.name} className={ui.chapter} data-chapter={c}>
            <h3>{chapter.name}</h3>
            <p>{chapter.line}</p>
            <div className={ui.numbers}>
              {Array.from({ length: chapter.size }, (_, i) => {
                const number = c * 10 + i + 1;
                const solved = progress.puzzles[number];
                return (
                  <button key={number} type="button" className={ui.number} data-next={number === next || undefined} data-solved={!!solved || undefined} onClick={() => onPlay(number)} aria-label={`Puzzle ${number}${solved ? `, solved, ${solved.stars} of 3 stars` : ""}`}>
                    {number}
                    {solved && <Stars value={solved.stars} size={10} />}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <div className={ui.row}>
        {next && (
          <button type="button" className={ui.primary} onClick={() => onPlay(next)}>
            {next === 1 ? "Start with the first" : `Go on with number ${next}`}
          </button>
        )}
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </Panel>
  );
}

export function Records({ progress, onBack }: ScreenProps) {
  const facts: [string, string][] = [
    ...LEVEL_IDS.map((id): [string, string] => [`Classic, ${LEVELS[id].name}`, progress.classic[id] ? `${progress.classic[id].score.toLocaleString("en")}` : "not yet"]),
    ["Endless", progress.endless.lit ? `${progress.endless.score.toLocaleString("en")}, ${progress.endless.lit} lit` : "not yet"],
    ["Puzzles", `${solvedOf(progress).length} of ${PUZZLES}`],
    ["Puzzle stars", `${starsOf(progress)} of ${PUZZLES * 3}`],
    ["Daily Windows", String(Object.keys(progress.daily).length || "none yet")],
    ...SKILLS.map((id): [string, string] => [`Duels, ${RIVALS[id].name}`, progress.duels[id] ? `${progress.duels[id].won} of ${progress.duels[id].played} won` : "not yet"]),
  ];
  return (
    <Panel id="ps-records" title="Records" wide>
      <p className={ui.say}>Kept in this browser only.</p>
      <dl className={ui.facts}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </Panel>
  );
}

export function Settings({ progress, onBack }: ScreenProps) {
  return (
    <Panel id="ps-settings" title="Settings">
      <Choice
        legend="Guides"
        chosen={progress.settings.guides ? "on" : "off"}
        onChoose={(id) => updateSettings({ guides: id === "on" })}
        options={[
          { id: "on", name: "On", line: "Beams show where each key would send the marble, gold when it would reach the flower" },
          { id: "off", name: "Off", line: "Read the table yourself" },
        ]}
      />
      <p className={ui.say}>Day and night follow the light and dark switch at the top of the page.</p>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
        <ForgetButton className={ui.button} gameTitle={paneAndSimpleManifest.title} onForget={resetProgress} />
      </div>
    </Panel>
  );
}
