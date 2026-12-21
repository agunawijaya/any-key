import type { Rng } from "@/lib/kit/rng";
import { TELL_LIST, TELLS, type Quality, type Tell } from "./rules";
import type { TraditionId } from "./traditions";

/*
 * The bulls on the bills: each has a quality (the corrida's five, from
 * magnificent to meek), two of the corrida's tells, and perhaps one habit
 * that only matters in the Course Camarguaise or the Recortes. Every habit
 * says, per tradition, what it does to the odds; the bill shows only the
 * ones that do something in the tradition being played.
 */

/** Habits the corrida never asks about: they show in the races and the dodges. */
export type Extra = "barrier-hunter" | "guards-head" | "quick-to-turn" | "stops-short" | "straight-charger";

export type Habit = Tell | Extra;

export type BullBill = {
  name: string;
  quality: Quality;
  tells: [Tell, Tell];
  extra?: Extra;
};

const EXTRAS: Record<Extra, string> = {
  "barrier-hunter": "Hunts to the boards",
  "guards-head": "Guards his head",
  "quick-to-turn": "Quick to turn",
  "stops-short": "Stops short",
  "straight-charger": "Charges straight",
};

/** What each habit does in the Course Camarguaise and in the Recortes (the corrida's own lines are in the rules). */
const EFFECTS: Record<Habit, Partial<Record<Exclude<TraditionId, "corrida">, string>>> = {
  "hooks-left": { "course-camarguaise": "Rasets past his left are likelier to be caught.", recortes: "Moves on his left are riskier." },
  "hooks-right": { "course-camarguaise": "Rasets past his right are likelier to be caught.", recortes: "Moves on his right are riskier." },
  "charges-late": { "course-camarguaise": "The first two rasets are likelier to be caught.", recortes: "The first two moves are riskier." },
  "tires-early": { "course-camarguaise": "After the third raset, every snatch comes easier.", recortes: "After the third move, every move is safer." },
  "fixes-on-cape": { "course-camarguaise": "He follows the tourneur's call: rasets on it snatch more often.", recortes: "He follows a feint: the quiebro is safer." },
  "keeps-strength": { "course-camarguaise": "He chases to the boards more often, and catches a little more.", recortes: "Every move is a little riskier." },
  "barrier-hunter": { "course-camarguaise": "He follows every raset into the boards: louder knocks, more honour, more catches." },
  "guards-head": { "course-camarguaise": "Snatches are harder: he keeps his forehead moving.", recortes: "The leap is riskier: he tosses his head." },
  "quick-to-turn": { "course-camarguaise": "Rasets are likelier to be caught.", recortes: "The quiebro and the spin are riskier." },
  "stops-short": { "course-camarguaise": "Snatches are harder: he pulls up short of the line.", recortes: "The quiebro and the spin are much riskier." },
  "straight-charger": { "course-camarguaise": "Snatches come a little easier: he runs true.", recortes: "The leap and the full vault are safer." },
};

export function habitName(habit: Habit) {
  return habit in EXTRAS ? EXTRAS[habit as Extra] : TELLS[habit as Tell].name;
}

/** The habit's effect in a tradition, or null if it has none there. */
export function habitLine(habit: Habit, tradition: TraditionId): string | null {
  if (tradition === "corrida") return habit in TELLS ? TELLS[habit as Tell].line : null;
  return EFFECTS[habit][tradition] ?? null;
}

export const habitsOf = (bull: BullBill): Habit[] => (bull.extra ? [...bull.tells, bull.extra] : [...bull.tells]);

/** The habits that do something in a tradition, as the bill shows them. */
export const shownHabits = (bull: BullBill, tradition: TraditionId) => habitsOf(bull).filter((h) => habitLine(h, tradition) !== null);

const EXTRA_LIST = Object.keys(EXTRAS) as Extra[];

/** Names for the bulls of a free afternoon and the Daily (the season's bulls are named in the season). */
const NAMES = [
  "Aceituno",
  "Bravío",
  "Campero",
  "Duende",
  "Estribo",
  "Farolero",
  "Galán",
  "Hortelano",
  "Jilguero",
  "Lagunero",
  "Malvarrosa",
  "Navegante",
  "Olivo",
  "Peregrino",
  "Remolino",
  "Salinero",
  "Tamarisco",
  "Vidrioso",
  "Albaret",
  "Camarguen",
  "Estéu",
  "Fougau",
  "Mistralou",
  "Roubin",
];

/** A bull drawn at random: any quality, two tells (never hooking both ways), and a habit half the time. */
export function drawBull(rng: Rng): BullBill {
  const quality = rng.int(1, 5) as Quality;
  const first = rng.pick(TELL_LIST);
  const rest = TELL_LIST.filter((t) => t !== first && !(first.startsWith("hooks") && t.startsWith("hooks")));
  const tells: [Tell, Tell] = [first, rng.pick(rest)];
  const extra = rng.float() < 0.5 ? rng.pick(EXTRA_LIST) : undefined;
  return { name: rng.pick(NAMES), quality, tells, extra };
}

export const hasHabit = (bull: BullBill, habit: Habit) => bull.tells.includes(habit as Tell) || bull.extra === habit;
