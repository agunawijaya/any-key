import type { RecorteMove } from "./rig/recortes";
import type { PlayStyleId } from "./playStyles";
import { CREW_ROLES, crewById, crewsFor, reputationFor, SEASON, TIER_REPUTATION, type CrewRole, type Goal, type SeasonEvent, type SeasonTier } from "./season";
import type { TraditionId } from "./traditions";
import type { Tier } from "./verdict";

/*
 * Where a player stands in the season, and what an event's result does to
 * it. Pure: the screens call these inside `updateProgress`.
 *
 * Reputation is the sum of the best each event has earned, so playing an
 * event again can raise it but never farms it. Records are kept per play
 * style (an event met in Classic and in the Arena counts once towards
 * reputation, and shows in each style's records).
 */

/** What an afternoon of any tradition comes to, for the goals and the records. */
export type Outcome = {
  tradition: TraditionId;
  tier: Tier;
  /** The crowd's mood when it decided. */
  total: number;
  /** Gored (the corrida) or caught (the other two) at least once. */
  hurt: boolean;
  /** The tradition's measure on a table: the crowd's mood, the prize points, the jury's total. */
  measure: number;
  attributes?: number;
  honoured?: boolean;
  /** The Recortes: the moves shown cleanly. */
  clean?: RecorteMove[];
  /** The Course Camarguaise: the bull went over the barrier. */
  bullLeapt?: boolean;
};

export type EventRecord = { met: boolean; best: number; tier: Tier; tradition: TraditionId; attempts: number };

/** The moments a poster can show. */
export type PosterMoment = "veronica" | "shoulders" | "cocarde" | "raset" | "bull-leap" | "quiebro" | "leap" | "vault";

export type Poster = { eventId: string; tradition: TraditionId; moment: PosterMoment; tier: Tier; bull: string; date: string };

export type CareerState = {
  /** Reputation earned at each event: the best so far there. */
  earned: Record<string, number>;
  records: Partial<Record<PlayStyleId, Record<string, EventRecord>>>;
  crew: Record<CrewRole, string>;
  /** The best moment at each event, for the wall. */
  posters: Record<string, Poster>;
  /** Events played in each tradition. */
  played: Record<TraditionId, number>;
  champion: boolean;
};

export const newCareer = (): CareerState => ({
  earned: {},
  records: {},
  crew: { picadores: "pic-pueblo", banderilleros: "ban-muchachos", tourneur: "tou-titou" },
  posters: {},
  played: { corrida: 0, "course-camarguaise": 0, recortes: 0 },
  champion: false,
});

export const reputationOf = (c: CareerState) => Object.values(c.earned).reduce((sum, r) => sum + r, 0);

/** The highest tier the reputation has opened. */
export function openTier(c: CareerState): SeasonTier {
  const rep = reputationOf(c);
  return ([4, 3, 2, 1] as SeasonTier[]).find((t) => rep >= TIER_REPUTATION[t]) ?? 1;
}

export const canEnter = (c: CareerState, event: SeasonEvent) => event.tier <= openTier(c);

/** An event's goal met in any play style. */
export const goalMetAt = (c: CareerState, eventId: string) => Object.values(c.records).some((r) => r?.[eventId]?.met);

export function goalMet(goal: Goal, outcome: Outcome, rivals: { result: number }[]): boolean {
  switch (goal.kind) {
    case "tier":
      return outcome.tier >= goal.tier && !(goal.unhurt && outcome.hurt);
    case "attributes":
      return (outcome.attributes ?? 0) >= goal.count;
    case "crown":
      return (outcome.attributes ?? 0) >= 5 || (!!outcome.honoured && outcome.tier >= 2);
    case "score":
      return outcome.measure >= goal.points && (!goal.needs || !!outcome.clean?.includes(goal.needs));
    case "rivals":
      return rivals.every((r) => outcome.measure > r.result);
  }
}

/** The tradition a player has played most, if one stands out (three events or more, and more than any other). */
export function favourite(c: CareerState): TraditionId | null {
  const [best, second] = (Object.entries(c.played) as [TraditionId, number][]).sort((a, b) => b[1] - a[1]);
  return best[1] >= 3 && best[1] > second[1] ? best[0] : null;
}

/** A little reputation for keeping to your tradition when an event offers a choice. */
const LOYALTY = 3;

export function posterMoment(outcome: Outcome): PosterMoment {
  switch (outcome.tradition) {
    case "corrida":
      return outcome.tier === 3 ? "shoulders" : "veronica";
    case "course-camarguaise":
      return outcome.bullLeapt ? "bull-leap" : (outcome.attributes ?? 0) > 0 ? "cocarde" : "raset";
    case "recortes":
      return outcome.clean?.includes("vault") ? "vault" : outcome.clean?.includes("leap") ? "leap" : "quiebro";
  }
}

export type EventReport = { met: boolean; gained: number; reputation: number; opened: SeasonTier | null; newCrews: string[]; poster: Poster | null };

/** An event played out: the records, the reputation, the crews it brings, the poster. */
export function afterEvent(c: CareerState, event: SeasonEvent, outcome: Outcome, style: PlayStyleId, rivals: { result: number }[], date: string): { career: CareerState; report: EventReport } {
  const goal = event.goals[outcome.tradition];
  const met = !!goal && goalMet(goal, outcome, rivals);
  const loyal = event.traditions.length > 1 && favourite(c) === outcome.tradition;
  const earned = reputationFor(event, met, outcome.tier) + (loyal ? LOYALTY : 0);
  const beforeRep = reputationOf(c);
  const beforeTier = openTier(c);
  const styleRecords = { ...(c.records[style] ?? {}) };
  const old = styleRecords[event.id];
  styleRecords[event.id] = {
    met: met || !!old?.met,
    best: Math.max(old?.best ?? -Infinity, outcome.measure),
    tier: Math.max(old?.tier ?? 0, outcome.tier) as Tier,
    tradition: outcome.tradition,
    attempts: (old?.attempts ?? 0) + 1,
  };
  const shown = c.posters[event.id];
  const poster: Poster = { eventId: event.id, tradition: outcome.tradition, moment: posterMoment(outcome), tier: outcome.tier, bull: event.bull.name, date };
  const better = !shown || outcome.tier > shown.tier || (met && !goalMetAt(c, event.id));
  let next: CareerState = {
    ...c,
    earned: { ...c.earned, [event.id]: Math.max(c.earned[event.id] ?? 0, earned) },
    records: { ...c.records, [style]: styleRecords },
    posters: better ? { ...c.posters, [event.id]: poster } : c.posters,
    played: { ...c.played, [outcome.tradition]: c.played[outcome.tradition] + 1 },
    champion: c.champion || (met && event.id === SEASON[SEASON.length - 1].id),
  };
  // Better crews come as the name grows: each role takes the best that will now work with you.
  const newCrews: string[] = [];
  const crew = { ...next.crew };
  for (const role of CREW_ROLES) {
    const best = crewsFor(role, reputationOf(next))[0];
    const had = crewsFor(role, beforeRep)[0];
    if (best && best.id !== had?.id) {
      newCrews.push(best.name);
      if (best.work < crewById(crew[role]).work) crew[role] = best.id;
    }
  }
  next = { ...next, crew };
  const afterTier = openTier(next);
  return {
    career: next,
    report: { met, gained: reputationOf(next) - beforeRep, reputation: reputationOf(next), opened: afterTier > beforeTier ? afterTier : null, newCrews, poster: better ? poster : null },
  };
}

/** The crew a player has chosen, as the engines take it. */
export function crewWork(c: CareerState) {
  return {
    picadores: crewById(c.crew.picadores).work,
    banderilleros: crewById(c.crew.banderilleros).work,
    tourneur: crewById(c.crew.tourneur).work,
  };
}

/** Swaps a role's crew for another that will work with you. */
export function chooseCrew(c: CareerState, role: CrewRole, id: string): CareerState {
  const crew = crewById(id);
  if (crew.role !== role || !crewsFor(role, reputationOf(c)).some((k) => k.id === id)) return c;
  return { ...c, crew: { ...c.crew, [role]: id } };
}

/** Normalises a saved career (older saves, missing fields). */
export function normaliseCareer(saved: Partial<CareerState> | undefined): CareerState {
  const fresh = newCareer();
  return {
    ...fresh,
    ...saved,
    crew: { ...fresh.crew, ...saved?.crew },
    played: { ...fresh.played, ...saved?.played },
    earned: saved?.earned ?? {},
    records: saved?.records ?? {},
    posters: saved?.posters ?? {},
  };
}
