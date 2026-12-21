import { dailyDate, shareString } from "@/lib/kit/daily";
import { createRng } from "@/lib/kit/rng";
import { drawBull, type BullBill } from "./bulls";
import type { Outcome } from "./career";
import { DAILY_EPOCH } from "./manifest";
import { playAfternoon } from "./seasonBots";
import type { Work } from "./rules";
import { TRADITIONS, type TraditionId } from "./traditions";

/*
 * The Daily: one afternoon a day, the same for everyone. The tradition
 * turns day by day (the Course Camarguaise, the Recortes, the Corrida) and
 * the bull is drawn from the date, so two players differ only in what they
 * choose and how they time it. Fair crews for all.
 *
 * The day's dice are fixed by its seed, whatever the player chooses, so a
 * seed can lose a day before the first card is played. The day takes the
 * first of a short list of seeds (fixed by the date) that a good way of
 * playing wins, and never a meek bull: every Daily can be won.
 */

const ORDER: TraditionId[] = ["course-camarguaise", "recortes", "corrida"];

export type DailyAfternoon = { number: number; key: string; seed: string; tradition: TraditionId; bull: BullBill; crew: { picadores: Work; banderilleros: Work; tourneur: Work } };

/** How many seeds a day tries before settling on its first. */
const SEED_TRIES = 12;

const days = new Map<string, DailyAfternoon>();

export function dailyFor(date = new Date()): DailyAfternoon {
  const { day, key, number } = dailyDate(date, DAILY_EPOCH);
  const known = days.get(key);
  if (known) return known;
  const tradition = ORDER[((day % ORDER.length) + ORDER.length) % ORDER.length];
  const base = `sol-y-sombra/daily/${key}`;
  const drawn = drawBull(createRng(`${base}/bull`));
  const bull = { ...drawn, quality: Math.min(drawn.quality, 4) as BullBill["quality"] };
  const crew = { picadores: 3, banderilleros: 3, tourneur: 3 } as const;
  const setup = { tradition, bull, crew };
  let seed = base;
  for (let k = 0; k < SEED_TRIES; k++) {
    const candidate = k === 0 ? base : `${base}/${k}`;
    if (playAfternoon(candidate, setup, "classic").tier >= 2) {
      seed = candidate;
      break;
    }
  }
  const daily = { number, key, seed, tradition, bull, crew };
  days.set(key, daily);
  return daily;
}

/** What the Daily keeps of a finished afternoon (the first one of the day counts). */
export type DailyRecord = { tradition: TraditionId; tier: number; crowd: number; line: string };

/** The crowd's mood out of a hundred: the shoulders begin at 88. */
export const crowdScore = (total: number) => Math.max(0, Math.min(100, Math.round(total * 4)));

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The day's result in a few words: what was done, the crowd, the award. */
export function dailyLine(outcome: Outcome, details: { passes?: number; vaults?: number; leaps?: number }): string {
  const what =
    outcome.tradition === "course-camarguaise"
      ? `${plural(outcome.attributes ?? 0, "attribute")} · ${outcome.measure} points`
      : outcome.tradition === "recortes"
        ? details.vaults
          ? plural(details.vaults, "vault")
          : plural(details.leaps ?? 0, "leap")
        : plural(details.passes ?? 0, "pass", "passes");
  return `${TRADITIONS[outcome.tradition].name} · ${what} · crowd ${crowdScore(outcome.total)} · ${TRADITIONS[outcome.tradition].tiers[outcome.tier].name.toLowerCase()}`;
}

export const dailyShare = (number: number, line: string) => shareString({ title: "Sol y Sombra", number, score: line });
