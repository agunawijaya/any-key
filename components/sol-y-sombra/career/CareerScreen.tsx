"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useHydrated } from "@/components/kit/hooks";
import { habitLine, habitName, shownHabits } from "@/lib/sol-y-sombra/bulls";
import { canEnter, chooseCrew, favourite, goalMetAt, openTier, reputationOf, type CareerState } from "@/lib/sol-y-sombra/career";
import { PLAY_STYLES } from "@/lib/sol-y-sombra/playStyles";
import { updateProgress, type Progress } from "@/lib/sol-y-sombra/progress";
import { QUALITIES, WORK } from "@/lib/sol-y-sombra/rules";
import { CREW_ROLES, crewById, crewsFor, goalLine, SEASON, TIER_NAMES, TIER_REPUTATION, type CrewRole, type SeasonEvent, type SeasonTier } from "@/lib/sol-y-sombra/season";
import { TRADITIONS, type TraditionId } from "@/lib/sol-y-sombra/traditions";
import panel from "../panel.module.css";
import styles from "./Career.module.css";

/*
 * The Career: the season's fifteen events in their four tiers, what each
 * asks and what you have done there, your reputation and the crews it has
 * brought you. Pick an event to see its bull and its goal, choose the
 * tradition where it offers a choice, and go in.
 */

const ROLE_NAMES: Record<CrewRole, string> = { picadores: "Picadores", banderilleros: "Banderilleros", tourneur: "Tourneur" };
const ROLE_LINES: Record<CrewRole, string> = {
  picadores: "Corrida: with the banderilleros, every pass is safer the better they are.",
  banderilleros: "Corrida: with the picadores, every pass is safer the better they are.",
  tourneur: "Course Camarguaise: places the bull for your rasets and draws it off you at the boards.",
};

type Props = { progress: Progress; onEnter: (event: SeasonEvent, tradition: TraditionId) => void; onPosters: () => void; onBack: () => void };

export function CareerScreen({ progress, onEnter, onPosters, onBack }: Props) {
  const hydrated = useHydrated();
  const career = progress.career;
  const [chosen, setChosen] = useState<SeasonEvent | null>(null);
  const rep = reputationOf(career);
  const open = openTier(career);
  const next = ([2, 3, 4] as SeasonTier[]).find((t) => t > open);
  const posters = Object.keys(career.posters).length;

  // Esc steps back: from an event to the season, from the season to the menu (claimed, so the shell doesn't leave for the Hall).
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    if (chosen) setChosen(null);
    else onBack();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onEscape(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  if (chosen) return <EventCard event={chosen} career={career} progress={progress} onEnter={onEnter} onBack={() => setChosen(null)} />;

  return (
    <section className={`${panel.panel} ${styles.career}`} aria-labelledby="sys-career">
      <div className={styles.head}>
        <div>
          <p className={panel.kicker}>Career · {PLAY_STYLES[progress.settings.playStyle].name}</p>
          <h2 id="sys-career" className={panel.heading}>
            The season
          </h2>
        </div>
        <div className={styles.reputation} aria-label={`Reputation ${rep}`}>
          <strong>{hydrated ? rep : "—"}</strong>
          <span>reputation{next && hydrated ? ` · ${TIER_REPUTATION[next] - rep} more for ${TIER_NAMES[next].name.toLowerCase()}` : ""}</span>
        </div>
      </div>
      {career.champion && <p className={styles.champion}>Season champion. Every ring is yours; play any event again to better it.</p>}

      <div className={styles.tiers}>
        {([1, 2, 3, 4] as SeasonTier[]).map((tier) => {
          const locked = hydrated && tier > open;
          return (
            <section key={tier} className={styles.tier} data-locked={locked || undefined} aria-label={TIER_NAMES[tier].name}>
              <h3>
                {TIER_NAMES[tier].name}
                {locked && <small> · opens at {TIER_REPUTATION[tier]} reputation</small>}
              </h3>
              <ol>
                {SEASON.filter((e) => e.tier === tier).map((event) => {
                  const met = hydrated && goalMetAt(career, event.id);
                  return (
                    <li key={event.id}>
                      <button type="button" className={styles.event} onClick={() => setChosen(event)} data-met={met || undefined} aria-describedby={`sys-ev-${event.id}`}>
                        <span className={styles.number}>{event.number}</span>
                        <span className={styles.eventName}>{event.name}</span>
                        <span id={`sys-ev-${event.id}`} className={styles.eventLine}>
                          {event.traditions.map((t) => TRADITIONS[t].name).join(" · ")} · {event.bull.name}
                          {met ? " · goal met" : ""}
                        </span>
                        {met && (
                          <svg viewBox="0 0 16 16" className={styles.tick} aria-hidden="true">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>

      <CrewPanel career={career} />

      <div className={panel.row}>
        <button type="button" className={panel.secondary} onClick={onPosters}>
          <span className={panel.label}>
            The poster wall
            <small>{hydrated ? `${posters} of ${SEASON.length} posters` : "Your best moments"}</small>
          </span>
        </button>
        <button type="button" className={panel.quiet} onClick={onBack}>
          Back to the menu <kbd className={panel.key}>Esc</kbd>
        </button>
      </div>
    </section>
  );
}

function CrewPanel({ career }: { career: CareerState }) {
  const rep = reputationOf(career);
  return (
    <section className={styles.crew} aria-labelledby="sys-crew">
      <h3 id="sys-crew">Your crew</h3>
      <p className={styles.crewNote}>Better crews come to you as your name grows. Their work is on the odds, whatever the bull.</p>
      <div className={styles.crewRoles}>
        {CREW_ROLES.map((role) => {
          const current = crewById(career.crew[role]);
          const offers = crewsFor(role, rep);
          return (
            <label key={role} className={styles.crewRole}>
              <span className={styles.crewRoleName}>{ROLE_NAMES[role]}</span>
              <select
                value={current.id}
                onChange={(e) => updateProgress((p) => ({ ...p, career: chooseCrew(p.career, role, e.target.value) }))}
                aria-describedby={`sys-crew-${role}`}
              >
                {offers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {WORK[c.work].name.toLowerCase()}
                  </option>
                ))}
              </select>
              <span id={`sys-crew-${role}`} className={styles.crewLine}>
                {ROLE_LINES[role]}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

function EventCard({ event, career, progress, onEnter, onBack }: { event: SeasonEvent; career: CareerState; progress: Progress; onEnter: Props["onEnter"]; onBack: () => void }) {
  const fav = favourite(career);
  const [tradition, setTradition] = useState<TraditionId>(fav && event.traditions.includes(fav) ? fav : event.traditions[0]);
  const style = progress.settings.playStyle;
  const record = progress.career.records[style]?.[event.id];
  const q = QUALITIES[event.bull.quality];
  const goal = event.goals[tradition];
  const open = canEnter(career, event);
  return (
    <section className={`${panel.panel} ${styles.career}`} aria-labelledby="sys-event">
      <p className={panel.kicker}>
        Event {event.number} · {TIER_NAMES[event.tier].name}
      </p>
      <h2 id="sys-event" className={panel.heading}>
        {event.name}
      </h2>
      <p className={panel.lede}>{event.place}.</p>

      {event.traditions.length > 1 && (
        <fieldset className={styles.choice}>
          <legend>Your choice of tradition{fav && event.traditions.includes(fav) ? " (keeping to your own earns a little more reputation)" : ""}</legend>
          {event.traditions.map((t) => (
            <label key={t} data-checked={t === tradition || undefined}>
              <input type="radio" name="sys-tradition" value={t} checked={t === tradition} onChange={() => setTradition(t)} />
              {TRADITIONS[t].name}
            </label>
          ))}
        </fieldset>
      )}

      <div className={styles.bill}>
        <div>
          <p className={panel.kicker}>The bull</p>
          <h3>
            {event.bull.name} <small>· {q.name}</small>
          </h3>
          <p className={styles.billLine}>{q.line}</p>
          <ul className={styles.habits}>
            {shownHabits(event.bull, tradition).map((h) => (
              <li key={h}>
                <strong>{habitName(h)}.</strong> {habitLine(h, tradition)}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={panel.kicker}>The goal</p>
          <p className={styles.goal}>{goal ? goalLine(goal, event) : "—"}</p>
          {event.rivals && <p className={styles.billLine}>On the table with you: {event.rivals.names.join(" and ")}.</p>}
          <p className={styles.billLine}>
            {record
              ? `${PLAY_STYLES[style].name}: ${record.attempts} ${record.attempts === 1 ? "try" : "tries"}${record.met ? ", goal met" : ""}, best ${TRADITIONS[record.tradition].tiers[record.tier].name.toLowerCase()}.`
              : `Not yet tried in ${PLAY_STYLES[style].name}.`}
          </p>
        </div>
      </div>

      <div className={panel.row}>
        <button type="button" className={panel.primary} onClick={() => onEnter(event, tradition)} disabled={!open} data-autofocus>
          <span className={panel.label}>
            {open ? "Enter the ring" : "Not open yet"}
            <small>{open ? `${TRADITIONS[tradition].name} · ${PLAY_STYLES[style].name}` : `${TIER_REPUTATION[event.tier] - reputationOf(career)} more reputation opens ${TIER_NAMES[event.tier].name.toLowerCase()}`}</small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className={panel.quiet} onClick={onBack}>
          Back to the season <kbd className={panel.key}>Esc</kbd>
        </button>
      </div>
    </section>
  );
}
