"use client";

import { ObjectSprite, hasArt } from "../art/objects";
import { OBJECTS } from "@/lib/wombats/objects";
import { FONT_CLASSES } from "../fonts";
import theme from "../theme.module.css";
import styles from "./lab.module.css";

/*
 * The object library on two sheets of paper, by day and by lamp, for judging
 * the drawings: every object at full size with its name, then a row of
 * seven, the way a story page counts them out. `only` narrows it to ids
 * starting with a prefix or to a comma-separated list.
 */

export function ObjectsLab({ only, still }: { only?: string; still?: boolean }) {
  const wanted = only?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const list = [...OBJECTS.map((o) => ({ id: o.id, name: o.name })), { id: "gift", name: "kazoo (gift)" }].filter(
    (o) => !wanted.length || wanted.some((w) => o.id === w || o.id.startsWith(w)),
  );
  const drawn = list.filter((o) => hasArt(o.id) || o.id === "gift").length;
  return (
    <div className={`${FONT_CLASSES} ${styles.lab}`}>
      <p className={styles.count}>
        {drawn} of {list.length} drawn
      </p>
      {[theme.forceLight, theme.forceDark].map((room) => (
        <section key={room} className={`${room} ${styles.sheet}`}>
          <div className={styles.grid}>
            {list.map((o, i) => (
              <figure key={o.id} className={styles.cell} data-missing={!hasArt(o.id) && o.id !== "gift"}>
                <svg viewBox="0 0 100 100" className={styles.art}>
                  <ObjectSprite id={o.id} label={o.id === "gift" ? "kazoo" : undefined} x={0} y={0} size={100} phase={i} still={still} />
                </svg>
                <figcaption>{o.name}</figcaption>
              </figure>
            ))}
          </div>
          <svg viewBox="0 0 700 110" className={styles.row}>
            {Array.from({ length: 7 }, (_, i) => (
              <ObjectSprite key={i} id={list[0]?.id ?? "wombat"} x={i * 100} y={0} size={100} phase={i} still={still} />
            ))}
          </svg>
        </section>
      ))}
    </div>
  );
}
