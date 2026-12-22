import type { Paragraph, Run } from "@/lib/wombats/types";
import styles from "./Book.module.css";

/*
 * Story text with its marks set the way a careful picture book would: the
 * player's own words in a handwritten blue, as if filled into blanks; the
 * numbers the story gives in a firmer weight; key words lit with a
 * highlighter when the walk points at them; the thing asked underlined.
 */

type Props = { paragraph: Paragraph; lit?: Set<string>; keysLit?: boolean; as?: "p" | "span" };

export function StoryText({ paragraph, lit, keysLit = false, as: Tag = "p" }: Props) {
  return <Tag>{paragraph.map((run, i) => renderRun(run, i, lit, keysLit))}</Tag>;
}

function renderRun(run: Run, i: number, lit: Set<string> | undefined, keysLit: boolean) {
  if (typeof run === "string") return run;
  switch (run.mark) {
    case "player":
      return (
        <span key={i} className={styles.mine}>
          {run.text}
        </span>
      );
    case "given":
      return (
        <span key={i} className={styles.given} data-lit={run.ref ? lit?.has(run.ref) : false}>
          {run.text}
        </span>
      );
    case "key":
      return (
        <span key={i} className={styles.key} data-lit={keysLit}>
          {run.text}
        </span>
      );
    case "asked":
      return (
        <span key={i} className={styles.asked}>
          {run.text}
        </span>
      );
  }
}
