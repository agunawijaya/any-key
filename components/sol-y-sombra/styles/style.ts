import type { Crowd, Thrown } from "@/lib/sol-y-sombra/crowd";
import type { SunPatch } from "@/lib/sol-y-sombra/plaza";
import type { QualityId, StyleId } from "@/lib/sol-y-sombra/progress";
import type { BullPose } from "@/lib/sol-y-sombra/rig/bull";
import type { Cloth } from "@/lib/sol-y-sombra/rig/cloth";
import type { Dust } from "@/lib/sol-y-sombra/rig/dust";
import type { Skeleton } from "@/lib/sol-y-sombra/rig/human";
import type { Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import type { Camera } from "../render/camera";
import type { Holds, MatadorColours } from "../render/matadorFigure";
import { PosterPainter } from "./poster/PosterPainter";

/*
 * The style layer. The stage composes a frame from the rig (who stands
 * where, the bull's pose, the capes' cloth, the dust, the crowd, the light,
 * the lettering) without knowing how it will look; a style draws it. The
 * Vintage Poster draws it as a lithograph on a 2D canvas; the Stylized 3D
 * style draws the same frame with WebGL. Rules never depend on the style,
 * and neither does the rig.
 *
 * To add a style: make a folder beside `poster/`, implement `RingStyle`, add
 * its id to `StyleId` in lib/sol-y-sombra/progress.ts and a case below.
 */

/** Someone on the sand, as a style needs them: the bones, the tassels and fringes, how the hands hold the cape, the costume, and the raseteur's hook in one hand. */
export type Figure = { skeleton: Skeleton; strands: Vec3[][]; holds: Holds; dress?: Partial<MatadorColours>; hat?: boolean; hook?: "L" | "R" | null };

/** The poster's words: the title, the line under it, the ribbon naming the moment, and a name stamped across at the climax. */
export type Lettering = {
  title: string;
  subtitle: string;
  ribbon: string | null;
  /** A headline that stamps in, with how far into its stamping it is (seconds). */
  stamp: { text: string; t: number } | null;
};

export type RingFrame = {
  /** A sky other than the style's own, for a dusk. */
  sky?: { top: string; low: string };
  figures: Figure[];
  bull: BullPose | null;
  capes: Cloth[];
  dust: Dust | null;
  crowd: Crowd;
  thrown: Thrown[];
  /** The direction sunlight travels, and where it reaches the sand. */
  sun: Vec3;
  patch: SunPatch;
  text: Lettering;
  /** A big moment: the nearest figures may break out of the picture's frame. */
  breakout: boolean;
  /** 0–1: the great gate open onto bright evening light. */
  gateGlow: number;
  /** How far the bulls' door stands open: 0 shut, 1 swung right back into the passage. */
  toril?: number;
  /** The Camargue bull's rosette: on its forehead, or held up on a raseteur's hook; null where there is none. */
  rosette?: Vec3 | null;
  /** Which tassels and strings are still on the horns (all, if not given). */
  attributes?: { glands: [boolean, boolean]; ficelles: [boolean, boolean] } | null;
  /** A tassel or a string just taken, held up on the end of a hook. */
  trophy?: { kind: "gland" | "ficelle"; at: Vec3 } | null;
  /**
   * The boards where the bull has just knocked them: the point on the
   * barrier, how hard (0–1), seconds since, and whether the horns hooked.
   */
  boards?: { at: Vec3; shake: number; age: number; hook: boolean } | null;
  /**
   * The Arena's optional assist ring on the sand: where the horns will
   * cross, `closing` from 0 to 1 as the moment comes, `sweep` once it is
   * time to sweep the cape.
   */
  assist?: { x: number; z: number; closing: number; sweep: boolean } | null;
  time: number;
};

export interface RingStyle {
  readonly id: StyleId;
  /** Sizes the drawing surface to the canvas's box, in CSS pixels, at the device's pixel ratio. */
  resize(width: number, height: number, dpr: number): void;
  /** Draws one frame. `camera` is aimed by the director; the style may fit it to the part of the canvas it draws the ring in. */
  paint(frame: RingFrame, camera: Camera, dark: boolean): void;
  /** Lets go of the GPU or anything else it holds, when it is swapped out. */
  dispose?(): void;
}

/** Whether this browser can draw WebGL 2, tried on a canvas of its own so the real one stays free for either context. */
function canDraw3D() {
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
}

/**
 * The style for an id, drawing on `canvas`, ready to paint (the 3D style
 * loads three.js and sculpts its people first); null where the browser can
 * draw neither. Where WebGL is missing the Stylized 3D style falls back to
 * the poster.
 */
export async function createStyle(id: StyleId, canvas: HTMLCanvasElement, quality: QualityId = "medium"): Promise<RingStyle | null> {
  if (id === "stylized-3d" && canDraw3D()) {
    const { Stylized3DStyle } = await import("./stylized3d/Stylized3DStyle");
    const style = new Stylized3DStyle(canvas, quality);
    await style.ready;
    return style;
  }
  const ctx = canvas.getContext("2d");
  return ctx ? new PosterPainter(ctx) : null;
}
