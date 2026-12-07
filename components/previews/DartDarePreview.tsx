"use client";

import { useReducedMotion } from "@/components/kit/hooks";
import { DemoView } from "@/components/dart-dare/SceneView";
import styles from "./DartDarePreview.module.css";

/** The four rivals taking turns at the Lantern Festival booth, by day or under the lanterns at night. */
export function DartDarePreview() {
  const reducedMotion = useReducedMotion();
  return (
    <div className={styles.preview}>
      <DemoView seed="hall" reducedMotion={reducedMotion} className={styles.canvas} label="Animated preview: rivals throw darts at a festival booth hung with paper lanterns" />
    </div>
  );
}
