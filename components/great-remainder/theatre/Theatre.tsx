"use client";

import type { ReactNode } from "react";
import { inksFor, type Inks } from "../art/inks";
import { Magician } from "../art/magician/Magician";
import type { Pose } from "../art/magician/rig";
import type { MagicianVariant } from "../art/magician/variants";
import type { Point } from "../art/geometry";
import { Stage } from "../art/Stage";
import { breathe, usePoseTween, useStageClock } from "./motion";

/*
 * The live stage every screen plays on: the poster theatre, the magician
 * easing between poses and breathing while still, the sunburst turning
 * slowly. Screens say what is on stage; the theatre keeps it alive.
 */

export type Placement = { x: number; y: number; scale: number };

export const CENTRE_STAGE: Placement = { x: 960, y: 668, scale: 0.84 };
export const STAGE_RIGHT: Placement = { x: 1330, y: 680, scale: 0.76 };

type Props = {
  dark: boolean;
  variant: MagicianVariant;
  pose: Pose;
  at?: Placement;
  /** How far the main curtain is open: 0 shut, 1 gone. */
  curtain?: number;
  /** Where the evening spotlight points, and the sunburst's centre. */
  focus?: Point;
  spotRadius?: number;
  /** Which side the matinee's daylight comes in from (left unless the scene needs its left side in shade), or "shut" for none. */
  daylight?: "left" | "right" | "shut";
  ribbon: string;
  billing: string;
  /** Words in place of the arched title, drawn with the theatre's inks. */
  title?: (inks: Inks, time: number) => ReactNode;
  label: string;
  /** Things behind the curtain line: the gear machine. */
  upstage?: (inks: Inks, time: number) => ReactNode;
  /** Things on stage in front of the magician: dials, cards on the floor. */
  props?: (inks: Inks, time: number) => ReactNode;
  /** Over everything but the lettering: flights and dust. */
  air?: (inks: Inks, time: number) => ReactNode;
  inLeft?: (inks: Inks) => ReactNode;
  inRight?: (inks: Inks) => ReactNode;
  raisedLeft?: (inks: Inks) => ReactNode;
  /** Turns the magician to face the other way (a poster figure reads the same mirrored). */
  mirror?: boolean;
  /** False to leave the magician off stage. */
  magician?: boolean;
  /** False while the stage is hidden behind the Story or a sheet: no frames are drawn. */
  running?: boolean;
  className?: string;
};

export function Theatre(p: Props) {
  const time = useStageClock(p.running ?? true);
  const pose = usePoseTween(p.pose);
  const inks = inksFor(p.dark);
  const at = p.at ?? CENTRE_STAGE;
  const focus = p.focus ?? { x: at.x, y: at.y - 40 };
  return (
    <Stage
      inks={inks}
      dark={p.dark}
      className={p.className}
      label={p.label}
      burst={focus}
      burstTurn={time * 1.5}
      curtain={p.curtain ?? 1}
      lighting={p.dark ? { kind: "spot", at: focus, radius: p.spotRadius ?? 320 } : { kind: "daylight", window: p.daylight }}
      ribbon={p.ribbon}
      billing={p.billing}
      title={p.title?.(inks, time)}
      upstage={p.upstage?.(inks, time)}
      performer={
        <g>
          {(p.magician ?? true) && (
            <g transform={p.mirror ? `translate(${2 * at.x} 0) scale(-1 1)` : undefined}>
              <Magician
                variant={p.variant}
                pose={breathe(pose, time)}
                x={at.x}
                y={at.y}
                scale={at.scale}
                ink={inks.ink}
                inLeft={p.inLeft?.(inks)}
                inRight={p.inRight?.(inks)}
                raisedLeft={p.raisedLeft?.(inks)}
              />
            </g>
          )}
          {p.props?.(inks, time)}
        </g>
      }
      air={p.air?.(inks, time)}
    />
  );
}
