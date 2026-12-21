/*
 * A gamepad at the gun: the left stick or the D-pad raises and lowers the
 * barrel (up, down) and adds or takes away powder (right, left), repeating
 * while held like a key; A fires, and the shoulder buttons make the steps
 * five times bigger.
 */

export type PadAim = { angle: number; speed: number; fire: boolean };

const DEAD = 0.45;
/** First repeat after this long held, then every REPEAT seconds. */
const DELAY = 0.35;
const REPEAT = 0.07;

export function gamepadAim() {
  let held: { key: string; since: number; last: number } | null = null;
  let fireWas = false;

  return {
    /** What the pad asks for this frame; `now` in seconds. */
    read(now: number): PadAim | null {
      const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = Array.from(pads).find((p): p is Gamepad => !!p);
      if (!pad) return null;
      const pressed = (i: number) => !!pad.buttons[i]?.pressed;
      const x = pad.axes[0] ?? 0;
      const y = pad.axes[1] ?? 0;
      const up = pressed(12) || y < -DEAD;
      const down = pressed(13) || y > DEAD;
      const left = pressed(14) || x < -DEAD;
      const right = pressed(15) || x > DEAD;
      const step = pressed(4) || pressed(5) ? 5 : 1;
      const fire = pressed(0) && !fireWas;
      fireWas = pressed(0);
      const key = up ? "up" : down ? "down" : left ? "left" : right ? "right" : "";
      let move = false;
      if (!key) held = null;
      else if (!held || held.key !== key) {
        held = { key, since: now, last: now };
        move = true;
      } else if (now - held.since > DELAY && now - held.last > REPEAT) {
        held.last = now;
        move = true;
      }
      const angle = move && (up || down) ? (up ? step : -step) : 0;
      const speed = move && (left || right) ? (right ? step : -step) : 0;
      return angle || speed || fire ? { angle, speed, fire } : null;
    },
  };
}
