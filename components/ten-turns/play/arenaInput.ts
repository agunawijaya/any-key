/*
 * Arena's controls, read fresh every animation frame so a key pressed now
 * moves the kid in this frame's ticks. Three ways to run, whichever was used
 * last: the keys (W A S D by their place on the keyboard, the arrows or the
 * number pad, two together for a diagonal), the pointer (the kid runs
 * towards it, slower as it gets close), or a gamepad's stick. The dash is
 * Space or Shift, a click, or the pad's bottom button or a bumper; a carrot
 * is tossed with E, a right click, or the pad's left or right face button.
 */

import type { ArenaInput, Vec } from "@/lib/ten-turns/arena";

const KEY_DIRECTIONS: Record<string, Vec> = {
  KeyW: { x: 0, y: 1 },
  KeyS: { x: 0, y: -1 },
  KeyA: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: -1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  Numpad8: { x: 0, y: 1 },
  Numpad2: { x: 0, y: -1 },
  Numpad4: { x: -1, y: 0 },
  Numpad6: { x: 1, y: 0 },
  Numpad7: { x: -1, y: 1 },
  Numpad9: { x: 1, y: 1 },
  Numpad1: { x: -1, y: -1 },
  Numpad3: { x: 1, y: -1 },
};

const DASH_KEYS = new Set(["Space", "ShiftLeft", "ShiftRight", "Numpad0"]);
const TOSS_KEYS = new Set(["KeyE", "NumpadDecimal"]);

/** Within this many pit units of the pointer the kid slows, and stops in the last few. */
const POINTER_EASE = 1.4;
const POINTER_REST = 0.25;
const STICK_DEAD = 0.18;

export type ArenaControls = {
  /** This frame's input; a dash or a toss asked for since the last read is handed over once. */
  read(kid: Vec, pointerFloor: (x: number, y: number) => Vec | null): ArenaInput;
  onKeyDown(event: KeyboardEvent): boolean;
  onKeyUp(event: KeyboardEvent): void;
  onPointerMove(x: number, y: number): void;
  onPointerDown(x: number, y: number, button: number): void;
  /** A dash or a toss from an on-screen button. */
  ask(what: "dash" | "toss"): void;
  /** Lets go of every held key, as when the window loses focus or the game pauses. */
  release(): void;
};

export function createArenaControls(): ArenaControls {
  const held = new Set<string>();
  let pointer: { x: number; y: number } | null = null;
  let source: "keys" | "pointer" | "pad" = "keys";
  let dashAsked = false;
  let tossAsked = false;
  let padDashWas = false;
  let padTossWas = false;

  const fromKeys = (): Vec => {
    let x = 0;
    let y = 0;
    for (const code of held) {
      x += KEY_DIRECTIONS[code]?.x ?? 0;
      y += KEY_DIRECTIONS[code]?.y ?? 0;
    }
    const length = Math.hypot(x, y);
    return length > 0 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
  };

  const fromPad = (): { move: Vec; dash: boolean; toss: boolean } | null => {
    const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const x = pad.axes[0] ?? 0;
      const y = -(pad.axes[1] ?? 0);
      const length = Math.hypot(x, y);
      const dash = Boolean(pad.buttons[0]?.pressed || pad.buttons[4]?.pressed || pad.buttons[5]?.pressed);
      const toss = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed);
      if (length < STICK_DEAD && !dash && !toss) continue;
      const k = length < STICK_DEAD ? 0 : Math.min(1, (length - STICK_DEAD) / (1 - STICK_DEAD)) / length;
      return { move: { x: x * k, y: y * k }, dash, toss };
    }
    return null;
  };

  return {
    read(kid, pointerFloor) {
      const pad = fromPad();
      if (pad) {
        source = "pad";
        if (pad.dash && !padDashWas) dashAsked = true;
        if (pad.toss && !padTossWas) tossAsked = true;
      }
      padDashWas = pad?.dash ?? false;
      padTossWas = pad?.toss ?? false;
      let move: Vec = { x: 0, y: 0 };
      if (source === "keys") move = fromKeys();
      else if (source === "pad") move = pad?.move ?? { x: 0, y: 0 };
      else if (pointer) {
        const floor = pointerFloor(pointer.x, pointer.y);
        if (floor) {
          const dx = floor.x - kid.x;
          const dy = floor.y - kid.y;
          const d = Math.hypot(dx, dy);
          const k = d < POINTER_REST ? 0 : Math.min(1, (d - POINTER_REST) / POINTER_EASE);
          move = d > 0 ? { x: (dx / d) * k, y: (dy / d) * k } : move;
        }
      }
      const input = { move, dash: dashAsked, toss: tossAsked };
      dashAsked = false;
      tossAsked = false;
      return input;
    },
    onKeyDown(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return false;
      if (DASH_KEYS.has(event.code)) {
        if (!event.repeat) dashAsked = true;
        return true;
      }
      if (TOSS_KEYS.has(event.code)) {
        if (!event.repeat) tossAsked = true;
        return true;
      }
      if (KEY_DIRECTIONS[event.code]) {
        held.add(event.code);
        source = "keys";
        return true;
      }
      return false;
    },
    onKeyUp(event) {
      held.delete(event.code);
    },
    onPointerMove(x, y) {
      // A small jiggle of the mouse while running on the keys shouldn't take over.
      if (pointer && source === "keys" && held.size > 0 && Math.hypot(x - pointer.x, y - pointer.y) < 6) return;
      pointer = { x, y };
      if (held.size === 0) source = "pointer";
    },
    onPointerDown(x, y, button) {
      pointer = { x, y };
      source = "pointer";
      if (button === 2) tossAsked = true;
      else dashAsked = true;
    },
    ask(what) {
      if (what === "dash") dashAsked = true;
      else tossAsked = true;
    },
    release() {
      held.clear();
      dashAsked = false;
      tossAsked = false;
    },
  };
}
