import type { Poster, PosterMoment } from "@/lib/sol-y-sombra/career";
import { eventById } from "@/lib/sol-y-sombra/season";
import { TRADITIONS } from "@/lib/sol-y-sombra/traditions";
import { SHOTS, type Shot, type ShotState } from "../hero/shots";
import { SHOTS_3D } from "../hero/shots3d";
import { Camera } from "../render/camera";
import { PosterPainter } from "../styles/poster/PosterPainter";

/*
 * The season's posters, always in the Vintage Poster look: each moment
 * (a veronica, the rosette taken, a full vault…) is played once by the real
 * rig up to its still, then printed under each event's own lettering, the
 * way the old printers kept one woodcut and changed the names and the date.
 * Playing a moment to its still takes a while, so it is done a slice at a
 * time between frames, and kept.
 */

const SHOT_FOR: Record<PosterMoment, () => Shot> = {
  veronica: () => SHOTS.veronica,
  shoulders: () => SHOTS.shoulders,
  cocarde: () => SHOTS_3D.cocarde,
  raset: () => SHOTS_3D.cocarde,
  "bull-leap": () => SHOTS_3D["bull-leap"],
  quiebro: () => SHOTS_3D.quiebro,
  leap: () => SHOTS_3D.leap,
  vault: () => SHOTS_3D.vault,
};

export const MOMENT_RIBBON: Record<PosterMoment, string> = {
  veronica: "VERONICA",
  shoulders: "ON THEIR SHOULDERS",
  cocarde: "THE COCARDE",
  raset: "THE RASET",
  "bull-leap": "OVER THE BARRIER",
  quiebro: "THE QUIEBRO",
  leap: "OVER THE HORNS",
  vault: "THE FULL VAULT",
};

/** The name the posters print across a great afternoon, as the ring's own poster does. */
const POSTER_NAME = "EL NOVATO";

/** Seconds of the moment played per animation frame while it is being prepared. */
const SLICE = 0.75;

const prepared = new Map<PosterMoment, Promise<{ shot: Shot; state: ShotState }>>();

/** The moment played up to its still, once; later posters of the same moment share it. */
function moment(kind: PosterMoment) {
  let ready = prepared.get(kind);
  if (!ready) {
    ready = new Promise((resolve) => {
      const shot = SHOT_FOR[kind]();
      const state = shot.create();
      const still = shot.still;
      let t = 0;
      const step = () => {
        const until = Math.min(still, t + SLICE);
        for (; t < until; t += 1 / 60) shot.advance(state, Math.min(1 / 60, still - t));
        if (t < still) requestAnimationFrame(step);
        else resolve({ shot, state });
      };
      requestAnimationFrame(step);
    });
    prepared.set(kind, ready);
  }
  return ready;
}

/** Prints a poster onto a canvas at its displayed size, light or dark. */
export async function printPoster(canvas: HTMLCanvasElement, poster: Poster, dark: boolean) {
  const { shot, state } = await moment(poster.moment);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const box = canvas.getBoundingClientRect();
  const painter = new PosterPainter(ctx);
  painter.resize(Math.max(1, box.width), Math.max(1, box.height), Math.min(2, window.devicePixelRatio || 1));
  const camera = new Camera();
  const frame = shot.compose(state, camera);
  const event = eventById(poster.eventId);
  painter.paint(
    {
      ...frame,
      text: {
        title: "SOL Y SOMBRA",
        subtitle: `${event?.name ?? TRADITIONS[poster.tradition].name} · ${poster.bull} · ${poster.date}`,
        ribbon: MOMENT_RIBBON[poster.moment],
        stamp: poster.tier >= 2 ? { text: POSTER_NAME, t: 10 } : null,
      },
    },
    camera,
    dark,
  );
}
