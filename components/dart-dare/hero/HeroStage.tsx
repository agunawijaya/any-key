"use client";

import { useState } from "react";
import { roundFont, signFont } from "../fonts";
import type { ThrowScene } from "../scene/ThrowScene";
import { useSceneCanvas } from "../scene/useSceneCanvas";
import { venueById } from "../venues";
import { SHOTS, type Shot } from "./shots";
import styles from "./HeroStage.module.css";

/*
 * One hero shot, full screen, played live by the real scene. With a frozen
 * moment (`?t=still` or seconds) the timeline runs up to it at once and stops,
 * so a screenshot catches exactly that frame.
 */

function stage(shot: Shot, venueId: string, frozen: string | null, reducedMotion: boolean) {
  const { scene, script } = shot.create(venueById(venueId));
  // Set before the timeline runs: a celebration started with full motion would keep its fireworks.
  scene.configure({ reducedMotion });
  // The pre-roll has to know the appearance: day and night celebrate differently.
  scene.setDark(document.documentElement.dataset.theme === "dark");
  const stillAt = frozen === null ? null : frozen === "still" ? shot.still : Number(frozen);
  if (stillAt !== null) {
    // Step the whole timeline at sixty frames a second, the way it would have played.
    for (let clock = 0; clock < stillAt - 1e-9; clock += 1 / 60) {
      script(scene, clock);
      scene.advance(Math.min(1 / 60, stillAt - clock));
    }
  }
  return { scene, stillAt, onFrame: (s: ThrowScene) => (stillAt === null ? script(s, s.time) : undefined) };
}

export function HeroStage({ shot: name, venue, frozen, reducedMotion }: { shot: string; venue: string; frozen: string | null; reducedMotion: boolean }) {
  const [run] = useState(() => stage(SHOTS[name] ?? SHOTS.flight, venue, frozen, reducedMotion));
  const canvasRef = useSceneCanvas(run.scene, { frozen: run.stillAt !== null, onFrame: run.onFrame });
  return (
    <div className={`${styles.stage} ${signFont.variable} ${roundFont.variable}`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={`Dart Dare: ${venueById(venue).name}`} />
    </div>
  );
}
