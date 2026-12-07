"use client";

import { useEffect, useState } from "react";
import { demo } from "./scene/demo";
import { venueById } from "./venues";
import type { ThrowScene } from "./scene/ThrowScene";
import { useSceneCanvas } from "./scene/useSceneCanvas";

type Props = {
  scene: ThrowScene;
  className?: string;
  label: string;
  frozen?: boolean;
  /** Neither advance nor paint (off-screen, or the page hidden). */
  asleep?: boolean;
  onFrame?: (scene: ThrowScene) => void;
  onPointerDown?: () => void;
};

/** A ThrowScene on a canvas that fills its box. */
export function SceneView({ scene, className, label, frozen, asleep, onFrame, onPointerDown }: Props) {
  const ref = useSceneCanvas(scene, { frozen, asleep, onFrame });
  return <canvas ref={ref} className={className} role="img" aria-label={label} onPointerDown={onPointerDown} />;
}

/**
 * The rivals throwing on their own at a venue: the game menu's backdrop and
 * the Hall's card. It stops drawing while the page is hidden or the canvas is
 * off-screen.
 */
export function DemoView({ seed, venue, className, label, reducedMotion }: { seed: string | number; venue?: string; className?: string; label: string; reducedMotion: boolean }) {
  const [show] = useState(() => demo(seed, { venue, reducedMotion }));
  useEffect(() => show.scene.setVenue(venueById(venue ?? "lantern-festival")), [show, venue]);
  useEffect(() => show.scene.configure({ reducedMotion }), [show, reducedMotion]);
  return <SceneView scene={show.scene} className={className} label={label} onFrame={show.tick} />;
}
