/*
 * The Sci-Fi Lab as a theme of the Storybook's drawing: the same inked
 * figures and moments in a test chamber. Specks drift in the clean light;
 * on emergency power a slow red pulse washes over the room (slow on
 * purpose: nothing here flashes), and sparks of the specimen's glow drift up.
 */

import { paperFinish } from "../storybook/fx";
import type { Look } from "../storybook/look";
import { alpha, noise2 } from "../storybook/paint";
import type { Theme } from "../storybook/theme";
import { paintChamber } from "./chamber";
import { SCIENTIST, SPECIMEN } from "./dress";
import { chamberFor, labLook } from "./look";
import { capsule, crate, dispenser, pylon, vent } from "./props";
import { LabRelease } from "./release";

function air(ctx: CanvasRenderingContext2D, look: Look, width: number, height: number, time: number, count: number) {
  ctx.save();
  // Time stands at 0 under reduced motion, which leaves the pulse at rest.
  if (look.night) {
    // The emergency pulse: once every four seconds, a gentle swell of red and back.
    const pulse = (1 - Math.cos((time * Math.PI * 2) / 4)) / 2;
    ctx.fillStyle = alpha(chamberFor(look).beacon, 0.08 * pulse);
    ctx.fillRect(0, 0, width, height);
  }
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < count * 3; i++) {
    const x = width * noise2(i, time * 0.015 + i, 31);
    const y = height * noise2(i + 5, time * 0.012 + i * 2, 37);
    const color = look.critters[i % look.critters.length];
    const r = 1 + noise2(i, 3, 41) * 1.6;
    ctx.fillStyle = alpha(color, look.night ? 0.5 : 0.35);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export const LAB_THEME: Theme = {
  id: "lab",
  look: labLook,
  paintPit: paintChamber,
  release: (ctx) => new LabRelease(ctx),
  props: { boulder: crate, cairn: pylon, burrow: vent, carrot: capsule, carrotPatch: dispenser },
  dress: { kid: SCIENTIST, rabbit: SPECIMEN },
  critters: air,
  finish: paperFinish,
  headroom: 2.6,
};
