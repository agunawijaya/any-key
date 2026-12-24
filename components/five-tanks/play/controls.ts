import type { KeyLayout } from "@/lib/five-tanks/progress";
import { IDLE, type Controls, type Side } from "@/lib/five-tanks/world";

/*
 * Turning keys, pads and touches into each side's controls. Keys are read
 * by `event.code`, the key's place on the keyboard, so the layouts hold on
 * any keyboard language.
 *
 * Two at one keyboard, the left player keeps the 1982 keys (W A X D, S to
 * fire) or, in the modern layout, W A S D with Space; the right player has
 * the arrow keys or the number pad (8 4 2 6), firing with Enter, 0 or 5.
 * Alone, the player may use either set. The first gamepad drives the left
 * tank and the second the right.
 */

export type Layout = KeyLayout;

type KeyMap = { up: string[]; down: string[]; left: string[]; right: string[]; fire: string[] };

const LEFT_1982: KeyMap = { up: ["KeyW"], down: ["KeyX"], left: ["KeyA"], right: ["KeyD"], fire: ["KeyS"] };
const LEFT_MODERN: KeyMap = { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"], fire: ["Space"] };
const RIGHT: KeyMap = {
  up: ["ArrowUp", "Numpad8"],
  down: ["ArrowDown", "Numpad2"],
  left: ["ArrowLeft", "Numpad4"],
  right: ["ArrowRight", "Numpad6"],
  fire: ["Enter", "NumpadEnter", "Numpad0", "Numpad5", "Slash"],
};
/** Alone, the arrows drive the one tank too, and Space fires as well as Enter. */
const RIGHT_ALONE: KeyMap = { ...RIGHT, fire: [...RIGHT.fire, "Space"] };

export const keyMapFor = (side: Side, layout: Layout, alone: boolean): KeyMap[] =>
  side === 0 ? (alone ? [layout === "modern" ? LEFT_MODERN : LEFT_1982, RIGHT_ALONE] : [layout === "modern" ? LEFT_MODERN : LEFT_1982]) : [RIGHT];

/** Every key either side might use, so the page doesn't scroll or act on them during a battle. */
export const BATTLE_KEYS = new Set([...Object.values(LEFT_1982), ...Object.values(LEFT_MODERN), ...Object.values(RIGHT_ALONE)].flat());

const DEAD = 0.4;

/** The controls one gamepad asks for: stick or D-pad to drive, A or the right trigger to fire. */
function readPad(pad: Gamepad): Controls {
  const pressed = (i: number) => !!pad.buttons[i]?.pressed;
  const x = pad.axes[0] ?? 0;
  const y = pad.axes[1] ?? 0;
  const dx = pressed(15) || x > DEAD ? 1 : pressed(14) || x < -DEAD ? -1 : 0;
  const dy = pressed(13) || y > DEAD ? 1 : pressed(12) || y < -DEAD ? -1 : 0;
  return { dx, dy, fire: pressed(0) || pressed(7) || pressed(5) };
}

export type TouchStick = { dx: number; dy: number; fire: boolean };

export class Input {
  private held = new Set<string>();
  private touch: TouchStick = { dx: 0, dy: 0, fire: false };

  /** The touch pad's direction, each -1, 0 or 1. */
  steerByTouch(dx: number, dy: number) {
    this.touch = { ...this.touch, dx, dy };
  }

  fireByTouch(fire: boolean) {
    this.touch = { ...this.touch, fire };
  }

  keyDown(code: string) {
    this.held.add(code);
  }

  keyUp(code: string) {
    this.held.delete(code);
  }

  /** Everything let go: the window lost focus, or the battle paused. */
  release() {
    this.held.clear();
    this.touch = { dx: 0, dy: 0, fire: false };
  }

  private fromKeys(maps: KeyMap[]): Controls {
    const any = (codes: string[]) => codes.some((code) => this.held.has(code));
    let dx = 0;
    let dy = 0;
    let fire = false;
    for (const map of maps) {
      dx += (any(map.right) ? 1 : 0) - (any(map.left) ? 1 : 0);
      dy += (any(map.down) ? 1 : 0) - (any(map.up) ? 1 : 0);
      fire ||= any(map.fire);
    }
    return { dx: Math.sign(dx), dy: Math.sign(dy), fire };
  }

  /** The controls for each side a person drives this tick; `alone` when only the left side is human. */
  read(humans: Side[], layout: Layout): [Controls, Controls] {
    const alone = humans.length === 1;
    const pads = typeof navigator !== "undefined" && navigator.getGamepads ? Array.from(navigator.getGamepads()).filter((p): p is Gamepad => !!p) : [];
    const out: [Controls, Controls] = [IDLE, IDLE];
    for (const side of humans) {
      const keys = this.fromKeys(keyMapFor(side, layout, alone));
      const pad = pads[alone ? 0 : side];
      const fromPad = pad ? readPad(pad) : IDLE;
      const fromTouch = side === 0 ? this.touch : IDLE;
      out[side] = {
        dx: Math.sign(keys.dx || fromPad.dx || fromTouch.dx),
        dy: Math.sign(keys.dy || fromPad.dy || fromTouch.dy),
        fire: keys.fire || fromPad.fire || fromTouch.fire,
      };
    }
    return out;
  }
}
