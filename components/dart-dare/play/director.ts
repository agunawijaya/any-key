import type { GameKind } from "@/lib/dart-dare/awards";
import { isOver, recordThrow, startMatch, throwStream, type MatchState, type Seat } from "@/lib/dart-dare/match";
import { calibrate, type MeterType } from "@/lib/dart-dare/meter";
import type { ThrowStyle } from "@/lib/dart-dare/odds";
import { lineKindFor, rivalChoice, rivalLine } from "@/lib/dart-dare/rivals";
import { modelledRelease, needleStart, resolveThrow, type ThrowResult } from "@/lib/dart-dare/throw";
import type { DartSettings } from "@/lib/dart-dare/progress";
import { dartFor, handFor } from "../looks";
import { ThrowScene } from "../scene/ThrowScene";
import { venueById } from "../venues";

/*
 * Runs a game on a ThrowScene: whose dart it is, the handover card, the
 * rivals' turns, the landing, the end of each round and the win. React
 * reads its snapshot and sends it the player's presses; everything timed
 * here runs on the scene's clock, so pausing the scene pauses the game.
 *
 * Every dart's randomness comes from the match (round and seat): the needle's
 * start, a steady hand, a rival's choice and timing, the flight and the spot.
 */

export type Session = {
  kind: GameKind;
  seats: Seat[];
  seed: string;
  /** The Sprint step being tried. */
  step?: number;
  daily?: { number: number; key: string; practice: boolean };
};

export type Phase =
  | { kind: "handover" }
  | { kind: "choose" }
  | { kind: "aim"; style: ThrowStyle; steady: boolean }
  | { kind: "rival"; style: ThrowStyle }
  | { kind: "landed"; result: ThrowResult; seat: number; roundEnded: boolean; line: string | null }
  | { kind: "won" }
  | { kind: "results" };

export type Snapshot = {
  match: MatchState;
  phase: Phase;
  /** Bumps on every change, for keys and announcements. */
  version: number;
};

export type DirectorEvent =
  | { kind: "release"; style: ThrowStyle }
  | { kind: "landed"; result: ThrowResult; seat: number }
  | { kind: "round"; round: number }
  | { kind: "won"; winners: number[] }
  | { kind: "results" }
  | { kind: "turn"; seat: number };

type Timer = { at: number; run: () => void };

/** How long things hold, in seconds, normal and turbo. */
const HOLD = {
  rivalThink: [1.0, 0.35],
  landed: [1.25, 0.55],
  landedRoundEnd: [1.9, 1.1],
  winToResults: [3.2, 3.2],
};

export class GameDirector {
  readonly scene: ThrowScene;
  private snap: Snapshot;
  private timers: Timer[] = [];
  private readonly listeners = new Set<() => void>();
  private readonly events = new Set<(event: DirectorEvent) => void>();
  private settings: DartSettings;
  private lastHuman: number | null = null;
  private flying = false;
  private started = false;

  constructor(
    readonly session: Session,
    settings: DartSettings,
    reducedMotion: boolean,
  ) {
    this.settings = settings;
    this.scene = new ThrowScene(venueById(settings.venue), { seed: session.seed, follow: settings.follow, reducedMotion });
    this.snap = { match: startMatch({ seats: session.seats, seed: session.seed }), phase: { kind: "choose" }, version: 0 };
  }

  /* ---------- For React ---------- */

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  snapshot = () => this.snap;

  onEvent(listener: (event: DirectorEvent) => void) {
    this.events.add(listener);
    return () => {
      this.events.delete(listener);
    };
  }

  private set(change: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...change, version: this.snap.version + 1 };
    for (const listener of this.listeners) listener();
  }

  private emit(event: DirectorEvent) {
    for (const listener of this.events) listener(event);
  }

  /** Live settings: the venue, the camera, turbo, the meter (from the next dart). */
  updateSettings(settings: DartSettings, reducedMotion: boolean) {
    if (settings.venue !== this.settings.venue) this.scene.setVenue(venueById(settings.venue));
    this.settings = settings;
    this.scene.configure({ follow: settings.follow, reducedMotion });
  }

  get meter(): MeterType {
    return this.settings.meter;
  }

  get steady() {
    return this.settings.steady;
  }

  /* ---------- The clock ---------- */

  /** Called every frame: runs what is due on the scene's clock. */
  tick = (scene: ThrowScene) => {
    // The moment a dart leaves the hand, whoever threw it and however.
    const flying = scene.inFlight;
    if (flying && !this.flying) {
      const { phase } = this.snap;
      if (phase.kind === "aim" || phase.kind === "rival") this.emit({ kind: "release", style: phase.style });
    }
    this.flying = flying;
    if (!this.timers.length) return;
    const due = this.timers.filter((t) => t.at <= scene.time);
    if (!due.length) return;
    this.timers = this.timers.filter((t) => t.at > scene.time);
    for (const timer of due) timer.run();
  };

  private after(seconds: number, run: () => void) {
    this.timers.push({ at: this.scene.time + seconds, run });
  }

  private hold(which: keyof typeof HOLD, rival: boolean) {
    return HOLD[which][rival && this.settings.turbo ? 1 : 0];
  }

  /* ---------- Turns ---------- */

  /** Hears the scene's landings and, the first time, hands out the first dart. Returns the way to stop hearing. */
  start() {
    const stop = this.scene.listen((outcome) => this.landed(outcome));
    if (!this.started) {
      this.started = true;
      this.beginTurn();
    }
    return stop;
  }

  private get seat() {
    return this.snap.match.config.seats[this.snap.match.turn];
  }

  private dress() {
    const { turn } = this.snap.match;
    const seat = this.seat;
    this.scene.dress(handFor(seat.colour, turn, this.scene.dark), dartFor(seat.colour));
  }

  private beginTurn() {
    const { match } = this.snap;
    const seat = this.seat;
    this.dress();
    this.emit({ kind: "turn", seat: match.turn });
    if (seat.kind === "cpu") {
      const style = rivalChoice(seat.rival, match, throwStream(match));
      this.set({ phase: { kind: "rival", style } });
      this.after(this.hold("rivalThink", true), () => this.aim(style, true));
      return;
    }
    const humans = match.config.seats.filter((s) => s.kind === "human").length;
    const handover = humans > 1 && this.lastHuman !== match.turn;
    this.set({ phase: handover ? { kind: "handover" } : { kind: "choose" } });
  }

  /** The player is ready (handover card) or wants to hurry on (a held result, the win). */
  proceed() {
    const { phase } = this.snap;
    if (phase.kind === "handover") this.set({ phase: { kind: "choose" } });
    else if (phase.kind === "landed" || phase.kind === "won") this.flushTimers();
  }

  /** Runs every waiting step now, in order. */
  private flushTimers() {
    const waiting = [...this.timers].sort((a, b) => a.at - b.at);
    this.timers = [];
    waiting[0]?.run();
  }

  pick(style: ThrowStyle) {
    const { phase } = this.snap;
    if (phase.kind !== "choose" && !(phase.kind === "aim" && !this.scene.inFlight && !phase.steady)) return;
    this.aim(style, false);
  }

  private aim(style: ThrowStyle, rival: boolean) {
    const { match } = this.snap;
    const rng = throwStream(match);
    const auto = rival || this.settings.steady;
    const steadyCalibration = calibrate(style, "one-click", this.scene.options.reducedMotion);
    this.scene.beginAim(style, this.settings.meter, {
      start: needleStart(rng),
      auto: auto ? { release: modelledRelease(steadyCalibration, rng), after: rival ? (this.settings.turbo ? 0.45 : 1.15) : 1.1 } : undefined,
      resolve: (calibration, release) => resolveThrow(calibration, release, rng),
      quick: rival && this.settings.turbo,
    });
    this.set({ phase: rival ? { kind: "rival", style } : { kind: "aim", style, steady: auto } });
  }

  /** Click, Space or Enter on the throw screen. */
  press() {
    const { phase } = this.snap;
    if (phase.kind === "handover") return this.proceed();
    if (phase.kind === "landed" || phase.kind === "won") return this.proceed();
    if (this.scene.inFlight) {
      this.scene.press();
      return;
    }
    if (phase.kind === "aim" && this.scene.aiming) this.scene.press();
  }

  private landed(result: ThrowResult) {
    const before = this.snap.match;
    const seatIndex = before.turn;
    const seat = before.config.seats[seatIndex];
    const match = recordThrow(before, result.style, result.scored.points);
    // A solo Sprint has a round per dart; only a table of several has rounds worth marking.
    const roundEnded = before.config.seats.length > 1 && (match.round !== before.round || isOver(match));
    const line = seat.kind === "cpu" ? rivalLine(seat.rival, lineKindFor(result.scored.points), throwStream(before)) : null;
    if (seat.kind === "human") this.lastHuman = seatIndex;
    this.emit({ kind: "landed", result, seat: seatIndex });
    this.set({ match, phase: { kind: "landed", result, seat: seatIndex, roundEnded, line } });

    const rival = seat.kind === "cpu";
    if (match.winners) {
      this.after(this.hold("landed", rival), () => this.win());
      return;
    }
    this.after(this.hold(roundEnded ? "landedRoundEnd" : "landed", rival), () => {
      if (roundEnded) {
        this.scene.clearBoard();
        this.emit({ kind: "round", round: match.round });
      } else if (match.config.seats.length === 1 && match.log.length % 3 === 0) {
        // A Sprint clears the board every three darts, so the next three have room.
        this.scene.clearBoard();
      }
      this.beginTurn();
    });
  }

  private win() {
    const { match } = this.snap;
    const winners = match.winners ?? [];
    const colour = match.config.seats[winners[0]]?.colour ?? "#e0533d";
    this.scene.celebrate(colour);
    this.emit({ kind: "won", winners });
    this.set({ phase: { kind: "won" } });
    this.after(HOLD.winToResults[0], () => {
      this.set({ phase: { kind: "results" } });
      this.emit({ kind: "results" });
    });
  }
}
