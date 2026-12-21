import { mix, type Rgb } from "@/components/over-short/scene/color";
import { clamp, smoothstep } from "@/components/over-short/scene/noise";
import type { Ctx } from "@/components/over-short/scene/paint";
import { campFor, FIGURE, GUN_DEPTH, type Camp } from "./camp";
import { drawMan, type Uniform } from "./figure";
import { groundY, type GroundField } from "./ground";
import { drawGun } from "./gun";
import type { Palette } from "./palette";
import { drawCrates, drawFire, drawFlag, drawTent, drawWindsock } from "./props";
import type { HillView } from "./view";

/*
 * A gun company on the hill's top: the field gun and its crew just behind
 * the cut, the camp behind and beside it. Everything is drawn from the back
 * of the hill forward, so the men stand in front of the tents and the gun
 * in front of the men behind it. Men struck down by a near miss go over
 * where they stood; after every shot a man with his pack walks out of the
 * back of the camp and away over the hill.
 */

export type Side = 0 | 1;

export type CompanyState = {
  side: Side;
  base: number;
  /** The company's flat ground, from its first column to its last. */
  shelf: readonly [number, number];
  /** Which of the camp's men are still here, slot by slot. */
  present: readonly boolean[];
  /** Men struck down, by slot, and when (scene clock). */
  fallen: readonly { slot: number; at: number }[];
  /** Men walking out, by slot, and when they set off. */
  deserters: readonly { slot: number; start: number }[];
  /** The angle on the gun's dial, degrees above the horizontal. */
  aim: number;
  /** Seconds (scene clock) when the gun last fired, for the recoil. */
  firedAt: number | null;
  destroyed: boolean;
  wind: number;
};

/** A deserter's walk: forward out of the ranks to the clear lane in front of the camp, then along it and off his own side of the field. */
const WALK = { forward: 2.2, along: 1.3, lane: GUN_DEPTH - 0.4 };
/** How long a man takes to go over, and how long he lies there before he is carried off. */
const FALL_SECONDS = 0.45;
const LIES = { seconds: 12, fading: 3 };

type Drawable = { depth: number; draw: () => void };

export function drawCompany(ctx: Ctx, view: HillView, palette: Palette, field: GroundField, state: CompanyState, time: number, reduced: boolean) {
  const camp = campFor(state.side, state.base, state.shelf);
  const toward = state.side === 0 ? 1 : -1;
  const f = view.sx * FIGURE;
  const unit = f * 0.75;
  const at = (column: number, depth: number) => groundY(view, field, column, depth);
  const perspective = (depth: number) => 1 - depth * 0.012;
  const uniform = uniformOf(palette, state.side);
  const items: Drawable[] = [];

  for (const [i, tent] of camp.tents.entries()) items.push({ depth: tent.depth, draw: () => drawTent(ctx, view.x(tent.column), at(tent.column, tent.depth), unit * tent.size * perspective(tent.depth), palette, -toward, i) });
  items.push({ depth: camp.flag.depth, draw: () => drawFlag(ctx, view.x(camp.flag.column), at(camp.flag.column, camp.flag.depth), unit * perspective(camp.flag.depth), palette, state.side, state.wind, time, reduced) });
  items.push({ depth: camp.fire.depth, draw: () => drawFire(ctx, view.x(camp.fire.column), at(camp.fire.column, camp.fire.depth), unit, palette, time, state.wind, reduced) });
  items.push({ depth: camp.crates.depth, draw: () => drawCrates(ctx, view.x(camp.crates.column), at(camp.crates.column, camp.crates.depth), unit * 0.9, palette) });
  items.push({ depth: camp.windsock.depth, draw: () => drawWindsock(ctx, view.x(camp.windsock.column), at(camp.windsock.column, camp.windsock.depth), unit, palette, state.wind, time, reduced) });
  items.push({
    depth: GUN_DEPTH,
    draw: () => drawGun(ctx, view.x(state.base), at(state.base, GUN_DEPTH), f, toward, palette, { aim: state.aim, since: state.firedAt === null ? 99 : time - state.firedAt, destroyed: state.destroyed }),
  });

  camp.slots.forEach((slot, index) => {
    if (!state.present[index] || (slot.crew && state.destroyed)) return;
    items.push({ depth: slot.depth, draw: () => drawMan(ctx, view.x(slot.column), at(slot.column, slot.depth), f * perspective(slot.depth), uniform, palette, { pose: slot.pose, facing: slot.facing, seed: slot.seed, time, reduced }) });
  });
  for (const body of state.fallen) {
    const slot = camp.slots[body.slot];
    const since = time - body.at;
    if (!slot || since > LIES.seconds + LIES.fading) continue;
    const fall = clamp(since / FALL_SECONDS);
    const fade = 1 - smoothstep(LIES.seconds, LIES.seconds + LIES.fading, since);
    items.push({
      depth: slot.depth,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = fade;
        drawMan(ctx, view.x(slot.column), at(slot.column, slot.depth), f * perspective(slot.depth), uniform, palette, { pose: "fallen", facing: slot.facing, seed: slot.seed, time, reduced, fall });
        ctx.restore();
      },
    });
  }
  for (const deserter of state.deserters) items.push(...walkingAway(ctx, view, camp, deserter, time, reduced, at, f, uniform, palette));

  items.sort((a, b) => b.depth - a.depth);
  for (const item of items) item.draw();
}

/** The colours a side wears: coat and cap in the company's colour, trousers darker; all of it dimmed at night. */
function uniformOf(palette: Palette, side: Side): Uniform {
  const coat = palette.sides[side].coat;
  const trousers: Rgb = side === 0 ? [96, 108, 128] : [58, 52, 56];
  return { coat, cap: mix(coat, [20, 20, 24], 0.25), trousers: mix(trousers, palette.shadow, palette.night * 0.55) };
}

/**
 * A deserter on his way: forward out of his place through the ranks to the
 * open lane in front of the camp, then along it with his pack on his back,
 * head down, off his own side of the field. Out in front, nobody hides him.
 */
function walkingAway(ctx: Ctx, view: HillView, camp: Camp, deserter: { slot: number; start: number }, time: number, reduced: boolean, at: (c: number, d: number) => number, f: number, uniform: Uniform, palette: Palette): Drawable[] {
  const slot = camp.slots[deserter.slot];
  const seconds = time - deserter.start;
  if (!slot || seconds < 0) return [];
  const away = camp.side === 0 ? -1 : 1;
  const toLane = Math.max(0, (slot.depth - WALK.lane) / WALK.forward);
  const depth = Math.max(WALK.lane, slot.depth - seconds * WALK.forward);
  const column = slot.column + away * (seconds * 0.4 + Math.max(0, seconds - toLane) * WALK.along);
  const edge = away < 0 ? 0 : 320;
  const left = (edge - column) * away;
  if (left < -4) return [];
  return [
    {
      depth,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = smoothstep(-4, 1, left);
        drawMan(ctx, view.x(column), at(column, depth), f * (1 - depth * 0.012), uniform, palette, { pose: "walk", facing: away, seed: slot.seed, time, reduced });
        ctx.restore();
      },
    },
  ];
}
