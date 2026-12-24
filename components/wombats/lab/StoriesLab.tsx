"use client";

import { plainText } from "@/lib/wombats/author";
import { frameWorldsOf, makeProblem } from "@/lib/wombats/generate";
import { GENERATORS } from "@/lib/wombats/registry";
import { DEFAULT_WORDS } from "@/lib/wombats/words";
import { Diagram } from "../book/Diagram";
import { FONT_CLASSES } from "../fonts";
import theme from "../theme.module.css";
import styles from "./lab.module.css";

/*
 * Each generator's diagram beside its own story, one problem per frame, so a
 * picture that shows a different object from the one the story describes (a
 * plate welded at a corner for a strip welded across its end) is caught by eye.
 * `?sheet=stories&only=university.heat` narrows it to the generators whose id
 * starts with that.
 */

export function StoriesLab({ only, seed = "lab" }: { only?: string; seed?: string }) {
  const prefixes = only?.split(",").map((s) => s.trim()).filter(Boolean) ?? ["high.", "university."];
  const generators = GENERATORS.filter((g) => prefixes.some((p) => g.id.startsWith(p)));
  const problems = generators.flatMap((g) =>
    g.frames.map((frame) => {
      const worlds = frameWorldsOf(g, frame);
      return makeProblem({ seed, generator: g.id, frame, world: worlds[frame.length % worlds.length], words: DEFAULT_WORDS });
    }),
  );
  return (
    <div className={`${FONT_CLASSES} ${styles.lab}`}>
      <p className={styles.count}>{problems.length} problems</p>
      <section className={`${theme.forceLight} ${styles.sheet}`}>
        <div className={styles.storyGrid}>
          {problems.map((p) => (
            <figure key={`${p.generator}-${p.frame}`} className={styles.storyCell}>
              <div className={styles.storyArt}>{p.diagram ? <Diagram diagram={p.diagram} label={p.title} /> : <p>no diagram</p>}</div>
              <figcaption>
                <strong>
                  {p.generator} · {p.frame}
                </strong>
                <span>{p.story.map(plainText).join(" ")}</span>
                <em>{plainText(p.question)}</em>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
