"use client";

import { useEffect } from "react";
import type { StageHandle } from "../scene/useCorridaStage";
import { sound } from "../sound";

/** The ring's own sounds for an afternoon: what the stage hears, played, until the screen closes. */
export function useRingSound(handle: StageHandle, enabled: boolean) {
  useEffect(() => {
    const stage = handle.stage;
    sound.setEnabled(enabled);
    stage?.listenWith((event) => {
      switch (event.kind) {
        case "hoof":
          return sound.hoof(event.level);
        case "snort":
          return sound.snort();
        case "ole":
          return sound.ole(event.level);
        case "swish":
          return sound.swish(event.speed);
        case "boards":
          return sound.boards(event.impact);
        case "gasp":
          return sound.gasp();
        case "door":
          return sound.door(event.open);
        case "plank":
          return sound.plank(event.level);
        case "thud":
          return sound.thud();
      }
    });
    sound.murmur(0.3);
    return () => {
      stage?.listenWith(null);
      sound.stop();
    };
  }, [handle, enabled]);
}
