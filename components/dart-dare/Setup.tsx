"use client";

import { useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import type { RivalId, Seat } from "@/lib/dart-dare/match";
import type { PartyPlayer, Progress } from "@/lib/dart-dare/progress";
import { RIVAL_ORDER, RIVALS } from "@/lib/dart-dare/rivals";
import { MEDAL_NAMES, SPRINT_PARS } from "@/lib/dart-dare/sprint";
import { useAutofocus } from "./hooks";
import { MedalIcon } from "./icons";
import { PARTY_COLOUR_NAMES, PARTY_COLOURS, STARTER_NAMES } from "./looks";
import { RivalFace } from "./RivalFace";
import { DemoView } from "./SceneView";
import panel from "./panel.module.css";
import styles from "./Setup.module.css";

/*
 * Before a game: who is throwing. A party lists its players in throwing
 * order, each with a name and a colour; Vs CPU picks up to three rivals;
 * the Sprint shows the ladder and the step to try.
 */

export type SetupKind = "party" | "cpu" | "sprint";

type Props = {
  kind: SetupKind;
  progress: Progress;
  onStart: (start: { seats: Seat[]; step?: number }) => void;
  onBack: () => void;
};

export const MEDAL_COLOURS = { gold: "#f2b632", silver: "#c3c9d2", bronze: "#c27b45" };

const MAX_PARTY = 8;
const NAME_LENGTH = 14;

function freshParty(saved: PartyPlayer[]): PartyPlayer[] {
  if (saved.length >= 2) return saved.slice(0, MAX_PARTY);
  return STARTER_NAMES.slice(0, 2).map((name, i) => ({ name, colour: PARTY_COLOURS[i] }));
}

/** The first colour nobody in the party wears yet. */
const freeColour = (players: PartyPlayer[]) => PARTY_COLOURS.find((c) => !players.some((p) => p.colour === c)) ?? PARTY_COLOURS[0];

const humanSeat = (p: PartyPlayer): Seat => ({ kind: "human", name: p.name.trim() || "Player", colour: p.colour });

export function Setup({ kind, progress, onStart, onBack }: Props) {
  const reducedMotion = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  useAutofocus(section, kind);
  return (
    <div className={panel.screen}>
      <DemoView seed={`setup/${kind}`} venue={progress.settings.venue} reducedMotion={reducedMotion} className={panel.canvas} label="The booth, with rivals warming up." />
      <section ref={section} className={`${panel.panel} ${panel.wide}`} aria-labelledby="setup-title">
        <button type="button" className={panel.back} onClick={onBack}>
          ← Game menu
        </button>
        {kind === "party" ? <PartySetup progress={progress} onStart={onStart} /> : kind === "cpu" ? <RivalSetup progress={progress} onStart={onStart} /> : <SprintSetup progress={progress} onStart={onStart} />}
      </section>
    </div>
  );
}

function SettingsLine({ progress }: { progress: Progress }) {
  const s = progress.settings;
  return (
    <p className={styles.settingsLine}>
      {s.meter === "pro" ? "Pro two-click meter" : "One-click meter"} · Steady hands {s.steady ? "on" : "off"} · change these in Records and settings
    </p>
  );
}

function PartySetup({ progress, onStart }: { progress: Progress; onStart: Props["onStart"] }) {
  const [players, setPlayers] = useState(() => freshParty(progress.party));
  const update = (i: number, change: Partial<PartyPlayer>) => setPlayers((all) => all.map((p, k) => (k === i ? { ...p, ...change } : p)));
  const add = () =>
    setPlayers((all) => (all.length >= MAX_PARTY ? all : [...all, { name: STARTER_NAMES.find((n) => !all.some((p) => p.name === n)) ?? `Player ${all.length + 1}`, colour: freeColour(all) }]));
  const remove = (i: number) => setPlayers((all) => (all.length <= 2 ? all : all.filter((_, k) => k !== i)));
  const nextColour = (i: number) => {
    const taken = players.filter((_, k) => k !== i).map((p) => p.colour);
    const start = PARTY_COLOURS.indexOf(players[i].colour as (typeof PARTY_COLOURS)[number]);
    for (let step = 1; step <= PARTY_COLOURS.length; step++) {
      const colour = PARTY_COLOURS[(start + step) % PARTY_COLOURS.length];
      if (!taken.includes(colour)) return update(i, { colour });
    }
  };

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        onStart({ seats: players.map(humanSeat) });
      }}
    >
      <p className={panel.kicker}>Party · one screen, one dart each per round</p>
      <h2 id="setup-title" className={panel.title}>
        Who&rsquo;s throwing?
      </h2>
      <p className={panel.lead}>In throwing order. Everyone gets a dart every round, so the last thrower always has a chance to answer.</p>
      <ol className={styles.players}>
        {players.map((p, i) => (
          <li key={i} className={styles.player}>
            <span className={styles.order}>{i + 1}</span>
            <button type="button" className={styles.swatch} style={{ background: p.colour }} onClick={() => nextColour(i)} aria-label={`Colour for player ${i + 1}: ${PARTY_COLOUR_NAMES[p.colour as (typeof PARTY_COLOURS)[number]] ?? "custom"}. Change colour`} />
            <input
              className={styles.name}
              value={p.name}
              maxLength={NAME_LENGTH}
              onChange={(event) => update(i, { name: event.target.value })}
              aria-label={`Name of player ${i + 1}`}
              spellCheck={false}
              autoComplete="off"
            />
            <button type="button" className={styles.remove} onClick={() => remove(i)} disabled={players.length <= 2} aria-label={`Remove ${p.name || `player ${i + 1}`}`}>
              ×
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className={panel.secondary} onClick={add} disabled={players.length >= MAX_PARTY}>
        + Add a player {players.length >= MAX_PARTY && "(eight is a full house)"}
      </button>
      <SettingsLine progress={progress} />
      <div className={panel.actions}>
        <button type="submit" className={panel.primary} data-autofocus>
          Start the party <kbd className={panel.key}>Enter</kbd>
        </button>
      </div>
    </form>
  );
}

function RivalSetup({ progress, onStart }: { progress: Progress; onStart: Props["onStart"] }) {
  const [lineup, setLineup] = useState<RivalId[]>(progress.lineup.length ? progress.lineup : ["clutch"]);
  const [name, setName] = useState(progress.party[0]?.name ?? "You");
  const toggle = (id: RivalId) =>
    setLineup((all) => (all.includes(id) ? (all.length > 1 ? all.filter((r) => r !== id) : all) : all.length >= 3 ? all : [...all, id]));
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        const ordered = RIVAL_ORDER.filter((id) => lineup.includes(id));
        onStart({
          seats: [
            { kind: "human", name: name.trim() || "You", colour: PARTY_COLOURS[0] },
            ...ordered.map((id): Seat => ({ kind: "cpu", rival: id, name: RIVALS[id].name, colour: RIVALS[id].colour })),
          ],
        });
      }}
    >
      <p className={panel.kicker}>Vs CPU · you throw first</p>
      <h2 id="setup-title" className={panel.title}>
        Pick your rivals
      </h2>
      <p className={panel.lead}>Up to three. None of them is better at darts than you: they all stop the needle like an average player. They only differ in nerve.</p>
      <label className={styles.you}>
        <span>Your name</span>
        <input className={styles.name} value={name} maxLength={NAME_LENGTH} onChange={(event) => setName(event.target.value)} spellCheck={false} autoComplete="off" />
      </label>
      <div className={styles.rivals} role="group" aria-label="Rivals">
        {RIVAL_ORDER.map((id) => {
          const rival = RIVALS[id];
          const on = lineup.includes(id);
          const record = progress.rivals[id];
          return (
            <button key={id} type="button" className={styles.rival} aria-pressed={on} onClick={() => toggle(id)} style={{ "--rival": rival.colour } as React.CSSProperties}>
              <RivalFace id={id} size={58} mood={on ? "happy" : "calm"} />
              <span className={styles.rivalText}>
                <strong>{rival.name}</strong>
                <span>{rival.creed}</span>
                {record && (
                  <small>
                    Beaten {record.beaten} of {record.played}
                  </small>
                )}
              </span>
              <span className={styles.check} aria-hidden>
                {on ? "✓" : ""}
              </span>
            </button>
          );
        })}
      </div>
      <SettingsLine progress={progress} />
      <div className={panel.actions}>
        <button type="submit" className={panel.primary} data-autofocus>
          Throw against {lineup.length === 1 ? RIVALS[lineup[0]].name : `${lineup.length} rivals`} <kbd className={panel.key}>Enter</kbd>
        </button>
      </div>
    </form>
  );
}

function SprintSetup({ progress, onStart }: { progress: Progress; onStart: Props["onStart"] }) {
  const open = progress.sprint.step;
  const [step, setStep] = useState(open);
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        onStart({ seats: [{ kind: "human", name: progress.party[0]?.name ?? "You", colour: PARTY_COLOURS[0] }], step });
      }}
    >
      <p className={panel.kicker}>Solo Sprint · nobody else at the booth</p>
      <h2 id="setup-title" className={panel.title}>
        200, as fast as you dare
      </h2>
      <p className={panel.lead}>Make par to open the next step. One under par is silver, two under is gold. The low pars need the gold ring, and the gold ring needs nerve.</p>
      <ol className={styles.ladder} role="radiogroup" aria-label="Ladder step">
        {SPRINT_PARS.map((par, i) => {
          const medal = progress.sprint.medals[i];
          const locked = i > open;
          return (
            <li key={par}>
              <button type="button" role="radio" aria-checked={step === i} className={styles.rung} disabled={locked} onClick={() => setStep(i)}>
                <span className={styles.rungStep}>Step {i + 1}</span>
                <span className={styles.rungPar}>par {par}</span>
                <span className={styles.rungMedal}>
                  {medal ? (
                    <>
                      <MedalIcon size={22} colour={MEDAL_COLOURS[medal]} /> {MEDAL_NAMES[medal]} · best {progress.sprint.best[i]}
                    </>
                  ) : locked ? (
                    "Make the step below first"
                  ) : (
                    "Not made yet"
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <SettingsLine progress={progress} />
      <div className={panel.actions}>
        <button type="submit" className={panel.primary} data-autofocus>
          Sprint for par {SPRINT_PARS[step]} <kbd className={panel.key}>Enter</kbd>
        </button>
      </div>
    </form>
  );
}
