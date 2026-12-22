"use client";

import { PROP_KINDS } from "@/lib/wombats/types";
import { PropSprite, hasPropArt, PROP_H, PROP_W } from "../art/props";
import { FONT_CLASSES } from "../fonts";
import theme from "../theme.module.css";
import styles from "./lab.module.css";

/* The story props on a day sheet and a night sheet, each with a sample label, for judging the drawings. */
export function PropsLab({ only }: { only?: string }) {
  const wanted = only?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const kinds = PROP_KINDS.filter((k) => !wanted.length || wanted.some((w) => k === w || k.startsWith(w)));
  return (
    <div className={`${FONT_CLASSES} ${styles.lab}`}>
      <p className={styles.count}>
        {kinds.filter(hasPropArt).length} of {kinds.length} drawn
      </p>
      {[theme.forceLight, theme.forceDark].map((room) => (
        <section key={room} className={`${room} ${styles.sheet}`}>
          <div className={styles.propGrid}>
            {kinds.map((kind) => (
              <figure key={kind} className={styles.cell} data-missing={!hasPropArt(kind)}>
                <svg viewBox={`0 0 ${PROP_W} ${PROP_H}`} className={styles.propArt}>
                  <PropSprite prop={{ kind, label: "12 m" }} x={0} y={0} width={PROP_W} />
                </svg>
                <figcaption>{kind}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
