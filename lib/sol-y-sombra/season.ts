import { createRng } from "@/lib/kit/rng";
import type { BullBill } from "./bulls";
import type { RecorteMove } from "./rig/recortes";
import type { Work } from "./rules";
import type { TraditionId } from "./traditions";
import type { Tier } from "./verdict";

/*
 * The Career's season: fifteen events in four tiers, from a village square
 * fenced with carts to the great plazas. Each event has its ring, its bull
 * (named, with its quality and habits), its tradition or a choice of them,
 * and a goal. Meeting goals earns reputation; reputation opens the next
 * tier and brings better crews to work with you. A crew's quality is on
 * its card and acts straight on the odds: a fine bull is simply harder,
 * whoever works with you (the 1970s program drew the crews from the bull).
 */

export type SeasonTier = 1 | 2 | 3 | 4;

export type Goal =
  /** The crowd's award at least this high; `unhurt`: and never gored or caught. */
  | { kind: "tier"; tier: Tier; unhurt?: boolean }
  /** At least this many attributes off the horns. */
  | { kind: "attributes"; count: number }
  /** Every attribute, or the bull honoured and the band playing for you. */
  | { kind: "crown" }
  /** The jury's total at least this; `needs`: with this move among the clean ones. */
  | { kind: "score"; points: number; needs?: RecorteMove }
  /** Ahead of both rivals on the table. */
  | { kind: "rivals" };

export type SeasonEvent = {
  id: string;
  number: number;
  tier: SeasonTier;
  name: string;
  /** The ring, in a line. */
  place: string;
  traditions: TraditionId[];
  bull: BullBill;
  goals: Partial<Record<TraditionId, Goal>>;
  /** Charges in a Recortes turn here. */
  moves?: number;
  /** For a table: the other two on it, and how good they are (0–1). */
  rivals?: { names: [string, string]; strength: number };
};

export const TIER_NAMES: Record<SeasonTier, { name: string; line: string }> = {
  1: { name: "Village rings", line: "A square fenced with carts, a portable ring, the whole village on the benches." },
  2: { name: "Town ferias", line: "Wooden stands, a band, a week of fair." },
  3: { name: "Provincial plazas", line: "Stone stands and a demanding crowd. Your crew matters here." },
  4: { name: "The great plazas", line: "The season's finest bulls, and the rings that make names." },
};

/** Reputation that opens each tier. */
export const TIER_REPUTATION: Record<SeasonTier, number> = { 1: 0, 2: 25, 3: 70, 4: 130 };

/** Reputation for meeting an event's goal, by tier; the crowd's award adds a little either way. */
const GOAL_REPUTATION: Record<SeasonTier, number> = { 1: 10, 2: 15, 3: 20, 4: 30 };

export function reputationFor(event: SeasonEvent, met: boolean, tier: Tier) {
  return met ? GOAL_REPUTATION[event.tier] + tier * 2 : tier;
}

const event = (e: SeasonEvent) => e;

export const SEASON: SeasonEvent[] = [
  event({
    id: "fiesta-square",
    number: 1,
    tier: 1,
    name: "The square at fiesta",
    place: "The village square, fenced with carts and hay bales",
    traditions: ["recortes"],
    bull: { name: "Jaranero", quality: 4, tells: ["tires-early", "fixes-on-cape"], extra: "straight-charger" },
    goals: { recortes: { kind: "score", points: 18 } },
    moves: 3,
  }),
  event({
    id: "harvest-course",
    number: 2,
    tier: 1,
    name: "The harvest course",
    place: "A small ring of planks by the rice fields",
    traditions: ["course-camarguaise"],
    bull: { name: "Fanal", quality: 4, tells: ["tires-early", "hooks-right"], extra: "quick-to-turn" },
    goals: { "course-camarguaise": { kind: "attributes", count: 1 } },
  }),
  event({
    id: "sunday-novillada",
    number: 3,
    tier: 1,
    name: "Sunday novillada",
    place: "The portable ring on the threshing floor",
    traditions: ["corrida"],
    bull: { name: "Lucero", quality: 3, tells: ["fixes-on-cape", "tires-early"] },
    goals: { corrida: { kind: "tier", tier: 1 } },
  }),
  event({
    id: "village-feria",
    number: 4,
    tier: 1,
    name: "The village feria",
    place: "The old ring behind the church, swept for the fair",
    traditions: ["corrida", "course-camarguaise", "recortes"],
    bull: { name: "Barquero", quality: 3, tells: ["tires-early", "hooks-left"], extra: "straight-charger" },
    goals: { corrida: { kind: "tier", tier: 1 }, "course-camarguaise": { kind: "attributes", count: 2 }, recortes: { kind: "score", points: 24 } },
    moves: 4,
  }),
  event({
    id: "patron-course",
    number: 5,
    tier: 2,
    name: "The patron saint's course",
    place: "The town arena, its stands painted for the saint's day",
    traditions: ["course-camarguaise"],
    bull: { name: "Mistral", quality: 2, tells: ["keeps-strength", "fixes-on-cape"], extra: "barrier-hunter" },
    goals: { "course-camarguaise": { kind: "attributes", count: 3 } },
  }),
  event({
    id: "bullring-recortes",
    number: 6,
    tier: 2,
    name: "Recortes in the bullring",
    place: "The town bullring, the band in the top row",
    traditions: ["recortes"],
    bull: { name: "Vendaval", quality: 2, tells: ["hooks-right", "tires-early"], extra: "straight-charger" },
    goals: { recortes: { kind: "score", points: 28, needs: "leap" } },
    moves: 4,
  }),
  event({
    id: "feria-corrida",
    number: 7,
    tier: 2,
    name: "The feria corrida",
    place: "The town bullring on the fair's big Sunday",
    traditions: ["corrida"],
    bull: { name: "Centella", quality: 2, tells: ["charges-late", "fixes-on-cape"] },
    goals: { corrida: { kind: "tier", tier: 2 } },
  }),
  event({
    id: "fair-last-day",
    number: 8,
    tier: 2,
    name: "The fair's last day",
    place: "The town bullring, the lanterns already strung",
    traditions: ["corrida", "course-camarguaise"],
    bull: { name: "Sansouire", quality: 3, tells: ["hooks-right", "tires-early"], extra: "guards-head" },
    goals: { corrida: { kind: "tier", tier: 2 }, "course-camarguaise": { kind: "attributes", count: 3 } },
  }),
  event({
    id: "provincial-course",
    number: 9,
    tier: 3,
    name: "The provincial course",
    place: "The stone arena of the provincial capital",
    traditions: ["course-camarguaise"],
    bull: { name: "Brasier", quality: 2, tells: ["charges-late", "tires-early"], extra: "barrier-hunter" },
    goals: { "course-camarguaise": { kind: "attributes", count: 4 } },
  }),
  event({
    id: "recortes-contest",
    number: 10,
    tier: 3,
    name: "The recortes contest",
    place: "The provincial plaza, a jury of three at the barrier",
    traditions: ["recortes"],
    bull: { name: "Relámpago", quality: 1, tells: ["hooks-left", "tires-early"], extra: "straight-charger" },
    goals: { recortes: { kind: "rivals" } },
    moves: 4,
    rivals: { names: ["Iñaki Sola", "Rubén Cabral"], strength: 0.35 },
  }),
  event({
    id: "provincial-corrida",
    number: 11,
    tier: 3,
    name: "The great corrida of the province",
    place: "The provincial plaza, full to the gallery",
    traditions: ["corrida"],
    bull: { name: "Tormenta", quality: 1, tells: ["hooks-left", "fixes-on-cape"] },
    goals: { corrida: { kind: "tier", tier: 2, unhurt: true } },
  }),
  event({
    id: "the-cup",
    number: 12,
    tier: 3,
    name: "The cup",
    place: "The provincial plaza: three hopefuls, one cup",
    traditions: ["corrida", "course-camarguaise", "recortes"],
    bull: { name: "Brujo", quality: 2, tells: ["tires-early", "fixes-on-cape"], extra: "stops-short" },
    goals: { corrida: { kind: "rivals" }, "course-camarguaise": { kind: "rivals" }, recortes: { kind: "rivals" } },
    moves: 4,
    rivals: { names: ["Lucas Ferrer", "Paul Rouvière"], strength: 0.3 },
  }),
  event({
    id: "golden-rosette",
    number: 13,
    tier: 4,
    name: "The Golden Rosette",
    place: "The great Roman arena, its stones warm at dusk",
    traditions: ["course-camarguaise"],
    bull: { name: "Marinier", quality: 1, tells: ["tires-early", "fixes-on-cape"], extra: "barrier-hunter" },
    goals: { "course-camarguaise": { kind: "crown" } },
  }),
  event({
    id: "recortes-final",
    number: 14,
    tier: 4,
    name: "The recortes final",
    place: "The great plaza, the final's jury and a full house",
    traditions: ["recortes"],
    bull: { name: "Vendaval", quality: 1, tells: ["hooks-right", "tires-early"], extra: "straight-charger" },
    goals: { recortes: { kind: "score", points: 35, needs: "vault" } },
    moves: 5,
  }),
  event({
    id: "great-afternoon",
    number: 15,
    tier: 4,
    name: "The season's great afternoon",
    place: "The greatest plaza of all, on the season's last Sunday",
    traditions: ["corrida", "course-camarguaise", "recortes"],
    bull: { name: "Gran Señor", quality: 1, tells: ["fixes-on-cape", "tires-early"], extra: "straight-charger" },
    goals: { corrida: { kind: "tier", tier: 3 }, "course-camarguaise": { kind: "attributes", count: 5 }, recortes: { kind: "rivals" } },
    moves: 5,
    rivals: { names: ["Iñaki Sola", "Rubén Cabral"], strength: 0.55 },
  }),
];

export const eventById = (id: string) => SEASON.find((e) => e.id === id) ?? null;

export function goalLine(goal: Goal, event: SeasonEvent): string {
  switch (goal.kind) {
    case "tier":
      return `${["", "Applause", "A lap of honour", "The shoulders"][goal.tier] || "Any award"} or better${goal.unhurt ? ", with no goring" : ""}`;
    case "attributes":
      return goal.count === 1
        ? "Take the rosette"
        : goal.count === 5
          ? "Take all five attributes"
          : `Take ${goal.count} attributes (${["", "the rosette", "the rosette and a tassel", "the rosette and both tassels", "every one but a string"][goal.count]})`;
    case "crown":
      return "All five attributes, or the bull goes home honoured with the band playing for you";
    case "score":
      return `A jury's ${goal.points} over ${event.moves ?? 5} moves${goal.needs ? `, with a clean ${goal.needs === "vault" ? "full vault" : goal.needs}` : ""}`;
    case "rivals":
      return `Finish ahead of ${event.rivals?.names.join(" and ") ?? "both rivals"}`;
  }
}

/* ---------- Crews ---------- */

export type CrewRole = "picadores" | "banderilleros" | "tourneur";

export type Crew = { id: string; role: CrewRole; name: string; work: Work; reputation: number };

/** Who will work with you: better crews come as your name grows. */
export const CREWS: Crew[] = [
  { id: "pic-pueblo", role: "picadores", name: "The village picadores", work: 4, reputation: 0 },
  { id: "pic-serrana", role: "picadores", name: "Cuadrilla Serrana", work: 3, reputation: 20 },
  { id: "pic-vela", role: "picadores", name: "The Vela brothers", work: 2, reputation: 60 },
  { id: "pic-vega", role: "picadores", name: "Cuadrilla de la Vega", work: 1, reputation: 120 },
  { id: "ban-muchachos", role: "banderilleros", name: "The village lads", work: 4, reputation: 0 },
  { id: "ban-rio", role: "banderilleros", name: "Cuadrilla del Río", work: 3, reputation: 20 },
  { id: "ban-alamo", role: "banderilleros", name: "The Álamo cousins", work: 2, reputation: 60 },
  { id: "ban-mayor", role: "banderilleros", name: "Cuadrilla Mayor", work: 1, reputation: 120 },
  { id: "tou-titou", role: "tourneur", name: "Titou", work: 4, reputation: 0 },
  { id: "tou-marius", role: "tourneur", name: "Marius", work: 3, reputation: 20 },
  { id: "tou-bastian", role: "tourneur", name: "Bastian", work: 2, reputation: 60 },
  { id: "tou-ancien", role: "tourneur", name: "Old Joan", work: 1, reputation: 120 },
];

export const CREW_ROLES: CrewRole[] = ["picadores", "banderilleros", "tourneur"];

export const crewById = (id: string) => CREWS.find((c) => c.id === id) ?? CREWS[0];

/** The crews a reputation brings, best first. */
export const crewsFor = (role: CrewRole, reputation: number) => CREWS.filter((c) => c.role === role && c.reputation <= reputation).sort((a, b) => a.work - b.work);

/* ---------- The table ---------- */

/**
 * The other two on an event's table, drawn from the attempt's seed: their
 * result in the tradition's own measure (the jury's total, the prize
 * points, the crowd's mood).
 */
export function rivalResults(event: SeasonEvent, tradition: TraditionId, seed: string): { name: string; result: number }[] {
  if (!event.rivals) return [];
  const rng = createRng(`${seed}/rivals`);
  const s = event.rivals.strength;
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rng.float()))) * Math.cos(2 * Math.PI * rng.float());
  return event.rivals.names.map((name) => {
    let result: number;
    if (tradition === "recortes") {
      result = 0;
      for (let m = 0; m < (event.moves ?? 5); m++) result += rng.float() < 0.07 ? 0 : Math.min(10, Math.max(3, 6 + 2 * s + gauss() * 0.9));
      result = Math.round(result * 10) / 10;
    } else if (tradition === "course-camarguaise") {
      // Attributes taken, then their prizes, as the course pays them.
      const taken = Math.max(0, Math.min(5, Math.round(1.2 + 2.6 * s + gauss() * 1.1)));
      result = [0, 12, 28, 46, 67, 90][taken];
    } else {
      result = Math.round(Math.max(2, 10 + 9 * s + gauss() * 3) * 10) / 10;
    }
    return { name, result };
  });
}
