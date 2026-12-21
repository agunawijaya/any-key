import type { Tier } from "./verdict";

/*
 * Traditions decide what the afternoon is for: what the player chooses on
 * each run of the bull, how it ends, and what the crowd judges. The rig,
 * the ring, the play styles and the crowd's one roll stay the same across
 * all three.
 *
 * The Corrida: cape passes, the moment of truth, the crowd's verdict. The
 * Course Camarguaise: the raseteur takes the attributes off the horns with
 * his hook and goes over the barrier; the bull is the star, and goes home.
 * The Recortes: no cape, no harm; dodges and leaps scored by a jury.
 */

export type TraditionId = "corrida" | "course-camarguaise" | "recortes";

export type Tradition = {
  id: TraditionId;
  name: string;
  /** One line for the picker. */
  line: string;
  /** About how long an afternoon takes. */
  length: string;
  /** What the crowd's four awards are called here, and in a word or two for the meter and the dial. */
  tiers: Record<Tier, { name: string; line: string }>;
  short: [string, string, string, string];
};

export const TRADITIONS: Record<TraditionId, Tradition> = {
  corrida: {
    id: "corrida",
    name: "Corrida",
    line: "Cape passes, the crowd's judgement, and a finish shown without wounds.",
    length: "one bull, about five minutes",
    short: ["Silence", "Applause", "Lap", "Shoulders"],
    tiers: {
      0: { name: "Polite silence", line: "The ring is quiet. A few hands, then the band." },
      1: { name: "Applause", line: "Warm applause from both sides of the ring." },
      2: { name: "A lap of honour", line: "They call you round the ring; flowers come down as you pass." },
      3: { name: "Carried out on shoulders", line: "Out through the great gate, high on the crowd's shoulders." },
    },
  },
  "course-camarguaise": {
    id: "course-camarguaise",
    name: "Course Camarguaise",
    line: "Take the rosette and the strings from the horns with your hook, and go over the barrier. The bull is the star, and goes home.",
    length: "one bull, eight rasets",
    short: ["Quiet", "Applause", "The band", "On its feet"],
    tiers: {
      0: { name: "A quiet course", line: "The bull trots back to the pens; a few hands for the raseteurs." },
      1: { name: "Applause", line: "The stands applaud the raseteurs and the bull alike." },
      2: { name: "The band plays for you", line: "The president signals the band, and the arena sings along." },
      3: { name: "The arena on its feet", line: "Every seat empty, every hand in the air: a course they will talk about." },
    },
  },
  recortes: {
    id: "recortes",
    name: "Recortes",
    line: "No cape, no harm: dodge, spin and leap over the charge, scored by a jury.",
    length: "one bull, five charges",
    short: ["Quiet", "Applause", "Ovation", "Shoulders"],
    tiers: {
      0: { name: "A quiet ring", line: "Polite hands from the stands; the jury writes its notes." },
      1: { name: "Applause", line: "Applause from both sides of the ring." },
      2: { name: "A standing ovation", line: "The stands rise as you walk back to the barrier." },
      3: { name: "Carried out on shoulders", line: "The young men vault the barrier and carry you out of the ring." },
    },
  },
};

export const TRADITION_LIST: TraditionId[] = ["corrida", "course-camarguaise", "recortes"];
