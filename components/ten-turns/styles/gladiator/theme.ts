/*
 * The Gladiator Arena as a theme of the Storybook's drawing: the same inked
 * figures and moments in a stone arena, with gold dust hanging in the noon
 * air, or embers rising from the torches by night.
 */

import { paperFinish } from "../storybook/fx";
import { alpha, noise2 } from "../storybook/paint";
import { carrot } from "../storybook/props";
import type { Theme } from "../storybook/theme";
import { paintArena } from "./arena";
import { CHALLENGER, CHAMPION } from "./dress";
import { gladiatorLook } from "./look";
import { basket, columnStump, shieldStack, trapdoor } from "./props";
import { GladiatorRelease } from "./release";

/** Gold dust drifting in the noon light; by night, embers rising from the torches and winking out. */
function motes(ctx: CanvasRenderingContext2D, look: { night: boolean; critters: string[] }, width: number, height: number, time: number, count: number) {
  const n = count * 5;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < n; i++) {
    const color = look.critters[i % look.critters.length];
    let x: number;
    let y: number;
    let glow: number;
    if (look.night) {
      const life = (time * (0.08 + noise2(i, 1, 3) * 0.06) + noise2(i, 2, 5)) % 1;
      x = width * noise2(i, 3, 7) + Math.sin(time * 1.3 + i) * 14;
      y = height * (0.95 - life * 0.9);
      glow = Math.sin(Math.PI * life) * (0.6 + 0.4 * Math.sin(time * 9 + i));
    } else {
      x = width * noise2(i, time * 0.02 + i, 11);
      y = height * noise2(i + 7, time * 0.018 + i * 2, 13);
      glow = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2 + i * 1.7));
    }
    const r = 1.2 + noise2(i, 9, 17) * 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, alpha(color, 0.5 * glow));
    g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  }
  ctx.restore();
}

export const GLADIATOR_THEME: Theme = {
  id: "arena",
  look: gladiatorLook,
  paintPit: paintArena,
  release: (ctx) => new GladiatorRelease(ctx),
  props: { boulder: columnStump, cairn: shieldStack, burrow: trapdoor, carrot, carrotPatch: basket },
  dress: { kid: CHALLENGER, rabbit: CHAMPION },
  critters: motes,
  finish: paperFinish,
};
