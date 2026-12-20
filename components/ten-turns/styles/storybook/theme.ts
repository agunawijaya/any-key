/*
 * A theme for the Storybook's way of drawing: the inked figures, the camera,
 * the beats and every effect stay the same, and a theme swaps what the world
 * is made of. The Spooky Storybook is the first theme; the Gladiator Arena
 * and the Sci-Fi Lab are others: their own pit, palette, props, costumes,
 * small life in the air, finish and last page.
 */

import type { PitCamera } from "../../scene/camera";
import type { ReleaseMoment, StyleId } from "../style";
import { critters, paperFinish } from "./fx";
import type { KidDress } from "./kid";
import { lookFor, type Look } from "./look";
import { paintPit, type PitLayers, type PitShape } from "./pit";
import { boulder, burrow, cairn, carrot, carrotPatch } from "./props";
import type { RabbitDress } from "./rabbit";
import { StorybookRelease } from "./release";

/** The last page of a survived pit, as a theme paints it. */
export type ReleasePainter = {
  resize(width: number, height: number, dpr: number): void;
  setNight(night: boolean): void;
  draw(moment: ReleaseMoment): void;
};

/** The things on the pit floor; each takes screen points, like the Storybook's props. */
export type ThemeProps = {
  boulder: typeof boulder;
  cairn: typeof cairn;
  burrow: typeof burrow;
  carrot: typeof carrot;
  carrotPatch: typeof carrotPatch;
};

export type Theme = {
  id: StyleId;
  look(night: boolean): Look;
  /** The backdrop (everything behind the figures) and the foreground (what hangs in front of them at the near rim). */
  paintPit(camera: PitCamera, look: Look, width: number, height: number, dpr: number, shape: PitShape): PitLayers;
  release(ctx: CanvasRenderingContext2D): ReleasePainter;
  props: ThemeProps;
  dress: { kid?: KidDress; rabbit?: RabbitDress };
  /** Small life over the picture: butterflies, fireflies, dust motes, sparks. */
  critters(ctx: CanvasRenderingContext2D, look: Look, width: number, height: number, time: number, count: number): void;
  /** Room kept above the far rim for what the theme builds there (the Lab's observation window), in the units of `PitShape.headroom`. */
  headroom?: number;
  /** The last pass over a frame: the page's grain, a vignette, a screen's glow. */
  finish(ctx: CanvasRenderingContext2D, look: Look, paper: CanvasPattern, width: number, height: number): void;
};

export const STORYBOOK_THEME: Theme = {
  id: "storybook",
  look: lookFor,
  paintPit: (camera, look, width, height, dpr, shape) => paintPit(camera, look, width, height, dpr, shape),
  release: (ctx) => new StorybookRelease(ctx),
  props: { boulder, cairn, burrow, carrot, carrotPatch },
  dress: {},
  critters,
  finish: paperFinish,
};
