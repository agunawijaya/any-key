"use client";

import { COSTUMES, PersonFigure, type Costume, type Pose } from "../art/people";
import type { Person } from "@/lib/wombats/types";
import { FONT_CLASSES } from "../fonts";
import theme from "../theme.module.css";
import styles from "./PeopleLab.module.css";

/*
 * The book's people on two sheets of paper, by day and by lamp, for judging
 * the drawings: two dozen everyday looks at story-page size, everyone in each
 * costume, then a few people large, waving and pointing, to check the hands.
 */

const EVERYDAY_LOOKS = Array.from({ length: 24 }, (_, i) => (i * 137 + 11) % 1000);

const someone = (look: number): Person => ({ name: `Look ${look}`, pronoun: "they", look });

const LARGE: readonly { look: number; costume: Costume; pose: Pose; facing: "left" | "right" }[] = [
  { look: 342, costume: "none", pose: "wave", facing: "right" },
  { look: 58, costume: "conductor", pose: "point", facing: "right" },
  { look: 913, costume: "mechanic", pose: "hold", facing: "left" },
  { look: 477, costume: "ringmaster", pose: "wave", facing: "left" },
];

function Figure({ person, costume, pose = "stand", still }: { person: Person; costume?: Costume; pose?: Pose; still?: boolean }) {
  return (
    <svg viewBox="-40 -128 80 133" className={styles.figure}>
      <PersonFigure person={person} x={0} y={0} height={100} costume={costume} pose={pose} still={still} />
    </svg>
  );
}

export function PeopleLab({ still }: { still?: boolean }) {
  return (
    <div className={`${FONT_CLASSES} ${styles.lab}`}>
      {[theme.forceLight, theme.forceDark].map((room) => (
        <section key={room} className={`${room} ${styles.sheet}`}>
          <h2>Everyday</h2>
          <div className={styles.grid}>
            {EVERYDAY_LOOKS.map((look) => (
              <figure key={look} className={styles.cell}>
                <Figure person={someone(look)} still={still} />
                <figcaption>{look}</figcaption>
              </figure>
            ))}
          </div>
          <h2>At work</h2>
          <div className={styles.grid}>
            {COSTUMES.filter((c) => c !== "none").map((costume, i) => (
              <figure key={costume} className={styles.cell}>
                <Figure person={someone((i * 211 + 5) % 1000)} costume={costume} still={still} />
                <figcaption>{costume}</figcaption>
              </figure>
            ))}
          </div>
          <h2>Up close</h2>
          <svg viewBox="0 -124 390 129" className={styles.big}>
            {LARGE.map((p, i) => (
              <PersonFigure key={p.look} person={someone(p.look)} x={50 + i * 96} y={0} height={100} costume={p.costume} pose={p.pose} facing={p.facing} still={still} />
            ))}
          </svg>
        </section>
      ))}
    </div>
  );
}
