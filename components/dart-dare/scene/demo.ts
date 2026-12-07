import { RIVAL_ORDER, RIVALS } from "@/lib/dart-dare/rivals";
import type { ThrowStyle } from "@/lib/dart-dare/odds";
import { createRng, type Rng } from "@/lib/kit/rng";
import { dartFor, handFor } from "../looks";
import { venueById } from "../venues";
import { ThrowScene } from "./ThrowScene";

/*
 * The attract loop: the four rivals taking turns at the booth, each with its
 * favourite throw and average timing, for the game menu and the Hall's card.
 * Every dozen darts somebody "wins" and the venue celebrates, then the board
 * is cleared and they go again. Silent; the scene draws in whatever
 * appearance the page wears.
 */

const FAVOURITES: Record<string, ThrowStyle[]> = {
  daredevil: ["fast"],
  steady: ["controlled"],
  wildcard: ["underarm", "underarm", "fast"],
  clutch: ["controlled", "fast", "underarm"],
};

export type Demo = { scene: ThrowScene; tick: (scene: ThrowScene) => void };

export function demo(seed: string | number, options: { venue?: string; reducedMotion?: boolean; follow?: boolean } = {}): Demo {
  const scene = new ThrowScene(venueById(options.venue ?? "lantern-festival"), {
    seed: `demo/${seed}`,
    follow: options.follow ?? false,
    reducedMotion: options.reducedMotion ?? false,
  });
  const rng: Rng = createRng(`demo/${seed}/order`);
  let darts = 0;
  let idleSince = 0;
  let celebrating = -1;

  function next(s: ThrowScene) {
    const rival = RIVALS[RIVAL_ORDER[darts % RIVAL_ORDER.length]];
    const style = rng.pick(FAVOURITES[rival.id]);
    s.dress(handFor(rival.colour, darts, s.dark), dartFor(rival.colour));
    s.beginAim(style, "one-click", { auto: { release: true, after: 1.1 + rng.float() * 0.5 } });
    darts += 1;
  }

  function tick(s: ThrowScene) {
    if (s.aiming || s.inFlight) {
      idleSince = s.time;
      return;
    }
    if (celebrating >= 0) {
      if (s.time - celebrating > 5) {
        celebrating = -1;
        s.clearBoard();
      }
      return;
    }
    if (s.time - idleSince < 0.9) return;
    if (darts > 0 && darts % 12 === 0 && !s.options.reducedMotion) {
      celebrating = s.time;
      s.celebrate(RIVALS[rng.pick(RIVAL_ORDER)].colour);
      darts += 1;
      return;
    }
    if (darts % 4 === 0 && darts > 0) s.clearBoard();
    next(s);
  }

  return { scene, tick };
}
