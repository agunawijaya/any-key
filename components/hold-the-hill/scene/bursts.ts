import { createRng } from "@/lib/kit/rng";
import { burning, earthFountain, explosion, muzzleSmoke, smokePall } from "@/components/over-short/scene/effects";
import { Particles, type Projector } from "@/components/over-short/scene/particles";
import type { Rgb } from "@/components/over-short/scene/color";
import type { HillView } from "./view";

/*
 * The smoke and fire of the battle, made with Over / Short's particle
 * effects. Those effects think in metres around a burst on level ground;
 * here each burst keeps its own particles, set on the hill's surface where
 * it happened and drawn at a fraction of life size, so a fountain of earth
 * suits a hill a hundred and forty units high.
 */

/** Over / Short's effects think in metres; a column of this hill is drawn as this many of them. */
const SCALE = 0.85;

/** Gun smoke is pale powder smoke, the rest is earth and fire: at night the powder smoke is darkened more, or it glows like a ghost. */
type Burst = { fx: Particles; column: number; ground: number; night: number };

export type ScreenLight = { x: number; y: number; radius: number; color: Rgb; intensity: number };

export class Bursts {
  private bursts: Burst[] = [];
  private random: () => number;
  /** Wind along the field, in the program's miles an hour (positive blows to the right). */
  wind = 0;

  constructor(seed: string) {
    this.random = createRng(`${seed}/bursts`).float;
  }

  private open(column: number, ground: number, night = 0.55) {
    const fx = new Particles(this.random);
    fx.magnify = SCALE;
    fx.wind = { x: this.wind * 0.12, z: 0 };
    const burst = { fx, column, ground, night };
    this.bursts.push(burst);
    return fx;
  }

  /** The gun's flash and its cloud of smoke, blown out along the barrel. */
  muzzle(column: number, height: number, ground: number, angle: number) {
    const fx = this.open(column, ground, 0.95);
    muzzleSmoke(fx, { x: column, z: 0, y: (height - ground) / SCALE }, angle, 0.5);
  }

  /** A shell into the hillside: the fountain of earth, then smoke that hangs over the crater for a while. */
  crater(column: number, ground: number) {
    const fx = this.open(column, ground);
    earthFountain(fx, { x: column, z: 0 }, 0.7);
    smokePall(fx, { x: column, z: 0 }, 5, 0.8);
  }

  /** A direct hit: the battery goes up, and burns. */
  hit(column: number, ground: number) {
    const fx = this.open(column, ground);
    explosion(fx, { x: column, z: 0 }, 1.1);
    burning(fx, { x: column, z: 0 }, 30, 0.45);
  }

  advance(seconds: number) {
    for (const burst of this.bursts) {
      burst.fx.wind = { x: this.wind * 0.12, z: 0 };
      burst.fx.advance(seconds);
    }
    this.bursts = this.bursts.filter((b) => b.fx.busy);
  }

  get busy() {
    return this.bursts.length > 0;
  }

  draw(ctx: CanvasRenderingContext2D, view: HillView, night: number) {
    // Earth and fire smoke is kept a little lighter than Over / Short's at night, so the moonlit hill does not fill with black blots.
    for (const burst of this.bursts) burst.fx.draw(ctx, projectorFor(view, burst), { night: night * burst.night });
  }

  /** Every light the bursts are throwing just now, on screen. */
  lights(view: HillView): ScreenLight[] {
    const out: ScreenLight[] = [];
    for (const burst of this.bursts) {
      const project = projectorFor(view, burst);
      for (const light of burst.fx.lights) {
        const at = project(light.x, light.y, light.z);
        if (at && light.intensity > 0.02) out.push({ x: at.x, y: at.y, radius: light.radius * view.sx * 0.2, color: light.color, intensity: light.intensity });
      }
    }
    return out;
  }
}

/** Metres around a burst to the screen: along the field in columns, up from the ground where it burst. */
function projectorFor(view: HillView, burst: Burst): Projector {
  return (x, y, z) => ({ x: view.x(x), y: view.y(burst.ground + y) + z * view.sy * 0.15, scale: view.sx });
}
