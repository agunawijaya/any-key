import type { Outcome } from "@/lib/sol-y-sombra/career";
import type { PlayContext } from "@/lib/sol-y-sombra/awards";
import type { PlayStyleId } from "@/lib/sol-y-sombra/playStyles";
import type { BeatRequest } from "@/lib/sol-y-sombra/rig/ring";
import type { Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import type { StageHandle } from "../scene/useCorridaStage";
import { sound } from "../sound";
import type { Toast } from "./Hud";

/*
 * What the Course Camarguaise's and the Recortes' afternoons share: playing
 * a beat on the stage and waiting for it (a newer start cancels an older
 * one), the lettering, the crowd's sound, and the Arena's presses, judged on
 * the ring's own clock against the moment each one is for.
 */

export type SequenceOptions = {
  playStyle: PlayStyleId;
  reduced: boolean;
  arenaSlow?: boolean;
  arenaAssist?: boolean;
  context: PlayContext;
};

/** One Arena press being waited for: the ring time it is for, the good window's half-width, where on the sand the assist ring shows. */
export type PressWait = { time: number; window: number; at: Vec3 };

export abstract class Sequence<V extends { kind: string }> {
  toast: Toast | null = null;
  unlocked: string[] = [];
  /** What the afternoon came to, once the crowd has spoken. */
  outcome: Outcome | null = null;
  /** Counts the times the afternoon has been started: a sequence from an earlier start stops at its next step. */
  protected run = 0;
  /** The Arena: when the player pressed, on the ring's clock, since the press being waited for was asked. */
  private pressed: number | null = null;
  private waiting = false;

  protected constructor(
    public view: V,
    protected readonly handle: StageHandle,
    protected options: SequenceOptions,
    private readonly changed: () => void,
  ) {}

  configure(options: SequenceOptions) {
    this.options = options;
  }

  get playStyle() {
    return this.options.playStyle;
  }

  protected get stage() {
    return this.handle.stage;
  }

  protected show(view: V, toast: Toast | null | undefined = undefined) {
    this.view = view;
    if (toast !== undefined) this.toast = toast;
    this.changed();
  }

  /** Plays a beat and waits for it; with reduced motion the long walks are cut short. True if the afternoon is still the one that asked. */
  protected async play(beat: BeatRequest, cinematic = false) {
    const run = this.run;
    const s = this.stage;
    if (!s) return false;
    const done = s.play(beat);
    if (cinematic && this.options.reduced) s.cut();
    await done;
    return run === this.run;
  }

  protected letter(subtitle: string, ribbon: string | null) {
    this.stage?.letter(subtitle, ribbon);
  }

  protected cheer(level: number) {
    sound.cheer(level);
    sound.murmur(Math.min(1, 0.3 + level * 0.6));
  }

  /** Waits, frame by frame, until a condition holds or the afternoon has moved on. */
  protected until(done: () => boolean, run = this.run) {
    return new Promise<void>((resolve) => {
      const check = () => {
        if (run !== this.run || done()) resolve();
        else requestAnimationFrame(check);
      };
      check();
    });
  }

  /** The Arena's pace: the ring slowed for the slower setting, the assist ring if wanted. */
  protected enterArena() {
    const s = this.stage;
    if (s) s.arena = { assist: this.options.arenaAssist ?? true, timeScale: this.options.arenaSlow ? 0.78 : 1 };
  }

  protected leaveArena() {
    const s = this.stage;
    if (!s) return;
    s.arena = null;
    s.pressCue = null;
  }

  /** The good window's half-width at the player's pace. */
  protected widen(window: number) {
    return window * (this.options.arenaSlow ? 1.3 : 1);
  }

  /**
   * Waits for the player's press for a moment, or until it can no longer
   * count (`deadline`, ring time). Returns how early (−) or late (+) it was
   * in seconds of ring time, or null if no press came.
   */
  protected async awaitPress(wait: PressWait, deadline: number): Promise<number | null> {
    const s = this.stage;
    if (!s) return null;
    const run = this.run;
    this.pressed = null;
    this.waiting = true;
    s.pressCue = wait;
    await this.until(() => this.pressed !== null || s.ring.time >= deadline, run);
    this.waiting = false;
    s.pressCue = null;
    return this.pressed === null ? null : this.pressed - wait.time;
  }

  /** The Arena: Space, a click or a tap on the ring. */
  press() {
    const ring = this.stage?.ring;
    if (this.waiting && ring && this.pressed === null) this.pressed = ring.time;
  }

  get waitingForPress() {
    return this.waiting;
  }

  stop() {
    this.run++;
    this.waiting = false;
    this.leaveArena();
    this.stage?.release();
  }

  /** Space: on to the end of whatever is playing, if it is a scene rather than the player's moment. */
  skip() {
    if (this.skippable) this.stage?.cut();
  }

  protected abstract get skippable(): boolean;

  /** Once the needle has landed: the records and what the crowd gives, played out. */
  abstract crowdHasSpoken(): Promise<void>;
}

export const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** A small stable number from the seed, for the bull's number on the bill. */
export function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return h;
}
