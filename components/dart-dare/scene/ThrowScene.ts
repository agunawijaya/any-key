import type { Spot } from "@/lib/dart-dare/landing";
import { calibrate, PRO_POWER_MARK, type MeterCalibration, type MeterType, type Release } from "@/lib/dart-dare/meter";
import { oneClickNeedle, proAccuracy, proNeedle, proPower, type ProStage } from "@/lib/dart-dare/needle";
import type { ThrowStyle } from "@/lib/dart-dare/odds";
import { modelledRelease, needleStart, resolveThrow, type NeedleStart, type ThrowResult } from "@/lib/dart-dare/throw";
import { createRng, type Rng } from "@/lib/kit/rng";
import { GROUND_MOTION, type Moments, type Venue, type VenueFrame, type VenueMotion } from "../venues/venue";
import { boardPoint, paintBoard, withAlpha } from "./board";
import { add, Camera, mix, normalize, scale, sub, vec, type Vec3 } from "./camera";
import { DART_LENGTH, paintDart, type DartLook } from "./dart";
import { Effects } from "./effects";
import { paintArm, type HandLook } from "./hand";
import { BOARD_CENTRE, BOARD_RADIUS, EYE, FOV, LOOK, OPENING, RELEASE_POINT } from "./layout";
import { arcAngle, arcGeometry, arcPoint, paintMeter } from "./meterArc";

/*
 * One throw at a time, from the aim to the dart quivering in the board: the
 * needle, the swing, the flight with its follow camera, the landing and the
 * venue's reaction. The engine decides the points; this only shows them.
 *
 * Two clocks run here. `time` is real time and drives the needle, so the
 * meter can never be slowed by an effect. `worldTime` drives everything the
 * venue animates and slows down during the follow shot.
 */

export type ThrowOutcome = ThrowResult;

export type AimOptions = {
  /** Where the needle starts; seeded from the scene's own stream when left out. */
  start?: NeedleStart;
  /** Pins the needle's starting place on the sweep (hero stills). */
  startAt?: number;
  /**
   * Steady hands and rivals: the needle stops by itself, here, after `after`
   * seconds. `true` models an average release from the scene's stream.
   */
  auto?: { release: Release | true; after?: number };
  /** Turns a release into the throw. The game hands the engine's in; the lab and the stills use the scene's stream. */
  resolve?: (calibration: MeterCalibration, release: Release) => ThrowResult;
  /** A brisk throw: a short flight from the oche, no follow camera (turbo rivals). */
  quick?: boolean;
};

type Aim = {
  calibration: MeterCalibration;
  startedAt: number;
  phase: number;
  startAt: number;
  pro: ProStage | null;
  /** Steady hands or a rival: the release, played out when the needle gets there. */
  auto: { release: Release; at: number } | null;
  resolve: AimOptions["resolve"];
  quick: boolean;
};

type InFlight = {
  outcome: ThrowOutcome;
  from: Vec3;
  to: Vec3;
  /** Real seconds since release. */
  age: number;
  follow: boolean;
  quick: boolean;
  trail: Vec3[];
  look: DartLook;
};

type Dart = {
  tip: Vec3;
  back: Vec3;
  age: number;
  look: DartLook;
  /** Off the board and moving: falling, or drifting away weightless, until `life` runs out. */
  fall: { v: Vec3; spin: number; turn: number; gravity: number; life: number } | null;
  /** A miss stuck in the wall: it doesn't rock with the board. */
  inWall?: boolean;
};

export type SceneOptions = {
  seed: string;
  /** Follow the dart with the camera (the setting "flight camera"). */
  follow: boolean;
  reducedMotion: boolean;
};

const FOLLOW_FLIGHT = { burst: 0.13, slow: 0.66, finish: 0.1 };
const FIXED_FLIGHT = 0.42;
const QUICK_FLIGHT = 0.26;
const SLOW_MOTION = 0.28;

export const DEFAULT_DART: DartLook = { barrel: "#c99a3c", flight: "#e2483d", flightEdge: "#7a1c16" };

export class ThrowScene {
  readonly camera = new Camera();
  readonly effects = new Effects();
  venue: Venue;
  dark = false;
  options: SceneOptions;
  dartLook: DartLook = DEFAULT_DART;
  hand: HandLook | null = null;

  time = 0;
  worldTime = 0;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private aim: Aim | null = null;
  private flight: InFlight | null = null;
  private darts: Dart[] = [];
  private ripples: number[] = [];
  private rock = { angle: 0, velocity: 0 };
  private shake = 0;
  private excitement = 0;
  private win: { colour: string; age: number } | null = null;
  private handAway = 1;
  private throws = 0;
  /** The venue clock's time at the last dart of each kind. */
  private moments: Moments = { release: null, thunk: null, bullseye: null, miss: null };
  private effectsRng: Rng;
  private readonly listeners = new Set<(outcome: ThrowOutcome) => void>();

  constructor(venue: Venue, options: SceneOptions) {
    this.venue = venue;
    this.options = options;
    this.effectsRng = createRng(`${options.seed}/effects`);
    this.camera.look(EYE, LOOK, FOV);
  }

  /** Hear about every landed throw; returns the way to stop listening. */
  listen(listener: (outcome: ThrowOutcome) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setVenue(venue: Venue) {
    this.venue = venue;
  }

  private get motion(): VenueMotion {
    return this.venue.motion ?? GROUND_MOTION;
  }

  configure(options: Partial<Omit<SceneOptions, "seed">>) {
    this.options = { ...this.options, ...options };
  }

  dress(hand: HandLook | null, dart: DartLook) {
    this.hand = hand;
    this.dartLook = dart;
  }

  setDark(dark: boolean) {
    this.dark = dark;
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.camera.resize(width, height);
  }

  /* ---------- Aiming ---------- */

  /**
   * Hand the player a dart. With `auto` the needle stops on its own; an
   * automatic stop always uses the one-click meter, whose chances are the
   * same as Pro's at average timing.
   */
  beginAim(style: ThrowStyle, type: MeterType, options: AimOptions = {}) {
    const meter = options.auto ? "one-click" : type;
    const calibration = calibrate(style, meter, this.options.reducedMotion);
    const rng = createRng(`${this.options.seed}/needle/${this.throws}`);
    const start = options.start ?? needleStart(rng);
    const aim: Aim = {
      calibration,
      startedAt: this.time,
      phase: start.phase,
      startAt: options.startAt ?? start.startAt,
      pro: meter === "pro" ? { stage: "power", startedAt: this.time } : null,
      auto: null,
      resolve: options.resolve,
      quick: options.quick ?? false,
    };
    if (options.auto) {
      const release = options.auto.release === true ? modelledRelease(calibration, rng) : options.auto.release;
      aim.auto = { release, at: this.time + (options.auto.after ?? 0.9) };
    }
    this.aim = aim;
  }

  /** Put the dart down without throwing it (a pause into the menu, a skipped turn). */
  cancelAim() {
    this.aim = null;
  }

  get aiming() {
    return this.aim !== null;
  }

  get inFlight() {
    return this.flight !== null;
  }

  /** Where the needle points now, in arc units. */
  needle(): number {
    const aim = this.aim;
    if (!aim) return 0;
    const t = this.time - aim.startedAt;
    if (aim.auto && this.time >= aim.auto.at - 0.35) {
      // Ease onto the modelled stop so the player sees where the steady hand let go.
      const target = aim.auto.release.type === "one-click" ? aim.auto.release.offset : 0;
      const k = Math.min(1, (this.time - (aim.auto.at - 0.35)) / 0.35);
      const free = oneClickNeedle(aim.calibration, t, aim.phase, aim.startAt);
      return free + (target - free) * (1 - (1 - k) ** 3);
    }
    if (aim.pro) return proNeedle(aim.calibration, aim.pro, this.time, aim.phase).at;
    return oneClickNeedle(aim.calibration, t, aim.phase, aim.startAt);
  }

  /** The player's click, Space or Enter: stop the needle, set power or accuracy, or skip the flight. */
  press() {
    if (this.flight) {
      if (this.flight.follow && !this.options.reducedMotion) this.flight.age = Math.max(this.flight.age, this.flightLength() - 0.02);
      return;
    }
    const aim = this.aim;
    if (!aim || aim.auto) return;
    if (!aim.pro) {
      this.release({ type: "one-click", offset: this.needle() });
      return;
    }
    if (aim.pro.stage === "power") {
      const at = this.needle();
      aim.pro = { stage: "accuracy", power: proPower(at), turnedAt: this.time };
    } else if (aim.pro.stage === "accuracy") {
      this.release({ type: "pro", power: aim.pro.power, accuracy: proAccuracy(this.needle()) });
    }
  }

  /** Throw: from a press, an automatic stop, or a release decided elsewhere (a demo, a hero frame). */
  release(release: Release, forced?: Partial<Pick<ThrowOutcome, "scored" | "spot">>) {
    const aim = this.aim;
    if (!aim) return;
    const resolved = aim.resolve ? aim.resolve(aim.calibration, release) : resolveThrow(aim.calibration, release, createRng(`${this.options.seed}/throw/${this.throws}`));
    const outcome: ThrowOutcome = { ...resolved, ...forced };
    const spot = outcome.spot;
    this.throws += 1;
    this.aim = null;
    this.handAway = 0.001;
    const to = boardPoint(BOARD_CENTRE, spot.x, spot.y);
    this.flight = {
      outcome,
      from: RELEASE_POINT,
      to: vec(to.x, to.y, to.z - (spot.missed ? 0 : 0.012)),
      age: 0,
      follow: this.options.follow && !this.options.reducedMotion && !aim.quick,
      quick: aim.quick,
      trail: [],
      look: this.dartLook,
    };
    this.moments.release = this.worldTime;
    this.venue.react({ kind: "release" }, this.effects, this.effectsRng, this.dark);
  }

  /** Celebrate a win in the winner's colour. */
  celebrate(colour: string) {
    this.win = { colour, age: 0 };
    this.excitement = 1;
    if (!this.options.reducedMotion) this.venue.react({ kind: "win", colour }, this.effects, this.effectsRng, this.dark);
  }

  clearBoard() {
    this.darts = [];
    this.flight = null;
    this.win = null;
    this.ripples = [];
    this.effects.clear();
  }

  /** Put a dart straight into the board, for frames that need darts already thrown. */
  plant(spot: Spot, look: DartLook, lean = 0) {
    const tip = boardPoint(BOARD_CENTRE, spot.x, spot.y);
    this.darts.push({ tip: vec(tip.x, tip.y, tip.z - 0.02), back: normalize(vec(0.3 + lean, 0.34, -1)), age: 5, look, fall: null });
  }

  /* ---------- Time ---------- */

  private flightLength() {
    if (!this.flight) return 0;
    if (!this.flight.follow) return this.flight.quick ? QUICK_FLIGHT : FIXED_FLIGHT;
    return FOLLOW_FLIGHT.burst + FOLLOW_FLIGHT.slow + FOLLOW_FLIGHT.finish;
  }

  /** Progress along the path (0 to 1) and how fast the world runs, at a flight's age. */
  private flightProgress(f: InFlight): { s: number; pace: number } {
    if (!f.follow) {
      const t = Math.min(1, f.age / (f.quick ? QUICK_FLIGHT : FIXED_FLIGHT));
      return { s: 1 - (1 - t) ** 1.6, pace: 1 };
    }
    const { burst, slow, finish } = FOLLOW_FLIGHT;
    if (f.age < burst) return { s: (f.age / burst) * 0.24, pace: 1 };
    if (f.age < burst + slow) return { s: 0.24 + ((f.age - burst) / slow) * 0.62, pace: SLOW_MOTION };
    return { s: Math.min(1, 0.86 + ((f.age - burst - slow) / finish) * 0.14), pace: 1 };
  }

  private pathAt(f: InFlight, s: number): Vec3 {
    const { float } = this.motion;
    const lift = 0.14 + Math.abs(f.to.x - f.from.x) * 0.05 + float;
    // A floaty venue bends the path into a lazy S; both ends stay where they are.
    const sway = float * 0.45 * Math.sin(2 * Math.PI * s);
    return add(mix(f.from, f.to, s), vec(sway, Math.sin(Math.PI * s) * lift, 0));
  }

  advance(dt: number) {
    this.time += dt;
    let pace = 1;

    const aim = this.aim;
    if (aim?.auto && this.time >= aim.auto.at) this.release(aim.auto.release);
    if (aim?.pro && aim.pro.stage !== "done") {
      const { overrun } = proNeedle(aim.calibration, aim.pro, this.time, aim.phase);
      // Ran out of arc without a click: the throw goes with whatever the needle reached.
      if (overrun) this.press();
    }

    if (this.flight) {
      const f = this.flight;
      f.age += dt;
      const { s, pace: p } = this.flightProgress(f);
      pace = p;
      f.trail.unshift(this.pathAt(f, s));
      if (f.trail.length > 26) f.trail.pop();
      if (s >= 1) this.land(f);
    }

    const worldDt = dt * pace;
    this.worldTime += worldDt;
    this.effects.step(worldDt, this.effectsRng);
    this.ripples = this.ripples.map((r) => r + worldDt).filter((r) => r < 1.6);
    if (this.win) this.win.age += worldDt;
    this.excitement = Math.max(this.win ? 0.6 : 0, this.excitement - worldDt * 0.35);
    // The board rocks on its hook like a damped spring.
    this.rock.velocity += (-260 * this.rock.angle - 9 * this.rock.velocity) * worldDt;
    this.rock.angle += this.rock.velocity * worldDt;
    this.shake = Math.max(0, this.shake - worldDt * 3);
    this.handAway = this.aim ? Math.max(0, this.handAway - dt * 3.2) : Math.min(1, this.handAway + dt * 2.4);
    for (const d of this.darts) this.stepDart(d, worldDt);
    this.darts = this.darts.filter((d) => !d.fall || d.age < d.fall.life);
  }

  private land(f: InFlight) {
    this.flight = null;
    const { outcome } = f;
    const travel = normalize(sub(f.to, f.from));
    const back = normalize(add(scale(travel, -1), vec(0.2, 0.3, 0)));
    if (outcome.spot.missed) {
      this.darts.push(this.missedDart(f, back));
      this.moments.miss = this.worldTime;
      this.venue.react({ kind: "miss", at: f.to }, this.effects, this.effectsRng, this.dark);
    } else {
      this.darts.push({ tip: f.to, back, age: 0, look: f.look, fall: null });
      this.rock.velocity += (outcome.spot.x > 0 ? -1 : 1) * (0.25 + outcome.scored.points / 160);
      if (!this.options.reducedMotion) this.shake = 0.35 + outcome.scored.points / 120;
      this.moments.thunk = this.worldTime;
      this.venue.react({ kind: "thunk", points: outcome.scored.points, at: f.to }, this.effects, this.effectsRng, this.dark);
      if (outcome.scored.points === 40) {
        this.ripples.push(0);
        this.excitement = 1;
        this.moments.bullseye = this.worldTime;
        if (!this.options.reducedMotion) this.venue.react({ kind: "bullseye", at: f.to }, this.effects, this.effectsRng, this.dark);
      }
    }
    for (const listener of this.listeners) listener(outcome);
  }

  /** A dart off the board, as the venue's motion has it: falling to the counter, stuck in the wall, or floating off. */
  private missedDart(f: InFlight, back: Vec3): Dart {
    const sideways = f.to.x - BOARD_CENTRE.x;
    switch (this.motion.miss) {
      case "stick":
        return { tip: vec(f.to.x, f.to.y, OPENING.back - 0.02), back, age: 0, look: f.look, fall: null, inWall: true };
      case "drift":
        // It pings off the wall and floats back towards the room, turning slowly, until it is out of sight.
        return { tip: f.to, back, age: 0, look: f.look, fall: { v: vec(sideways * 0.35, 0.16, -0.32), spin: 1.4, turn: 0, gravity: 0, life: 7 } };
      case "drop":
        return { tip: f.to, back, age: 0, look: f.look, fall: { v: vec(sideways * 2, 1.1, -1.4), spin: 9, turn: 0, gravity: 9.8, life: 2.2 } };
    }
  }

  private stepDart(d: Dart, dt: number) {
    d.age += dt;
    if (!d.fall) return;
    d.fall.v.y -= d.fall.gravity * dt;
    d.tip = add(d.tip, scale(d.fall.v, dt));
    d.fall.turn += d.fall.spin * dt;
    d.back = normalize(vec(Math.sin(d.fall.turn), Math.cos(d.fall.turn) * 0.6, -Math.cos(d.fall.turn)));
    if (d.fall.gravity > 0 && d.tip.y < OPENING.counter + 0.02) {
      // Clatter onto the counter: a short bounce, then still.
      d.tip = vec(d.tip.x, OPENING.counter + 0.02, d.tip.z);
      d.fall.v = vec(d.fall.v.x * 0.4, Math.abs(d.fall.v.y) * 0.25, d.fall.v.z * 0.4);
      d.fall.spin *= 0.4;
    }
  }

  /* ---------- Camera ---------- */

  private placeCamera() {
    let eye = EYE;
    let target = LOOK;
    let roll = 0;
    const f = this.flight;
    if (f && f.follow) {
      const { s } = this.flightProgress(f);
      const w = smoothstep(0.02, 0.2, s);
      const at = this.pathAt(f, s);
      const ahead = normalize(sub(this.pathAt(f, Math.min(1, s + 0.02)), at));
      // Ride just behind and to the right of the dart, so it is seen in profile with the booth ahead.
      const chase = add(at, add(scale(ahead, -0.6), vec(0.26, 0.13, 0)));
      eye = mix(EYE, chase, w);
      target = mix(LOOK, mix(f.to, at, 0.18), w);
      roll = -0.06 * w;
    }
    if (this.shake > 0) {
      const k = this.shake * 0.012;
      eye = add(eye, vec(Math.sin(this.time * 71) * k, Math.cos(this.time * 53) * k, 0));
    }
    this.camera.look(eye, target, FOV, roll);
  }

  /* ---------- Painting ---------- */

  paint(ctx: CanvasRenderingContext2D) {
    this.placeCamera();
    const frame: VenueFrame = {
      ctx,
      dpr: this.dpr,
      camera: this.camera,
      time: this.worldTime,
      dark: this.dark,
      reducedMotion: this.options.reducedMotion,
      excitement: this.excitement,
      winnerColour: this.win?.colour ?? null,
      winAge: this.win?.age ?? null,
      since: this.since(),
      paintSkyEffects: () => this.effects.paintSky(ctx, this.camera, this.worldTime),
    };
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.venue.paintBehind(frame);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const skin = this.venue.skin(this.dark);
    const flood = this.win ? { colour: this.win.colour, strength: Math.max(0, 1 - Math.abs(this.win.age - 0.6) / 1.6) } : null;
    paintBoard(ctx, this.camera, this.dpr, skin, this.venue.boardLight(frame), {
      centre: BOARD_CENTRE,
      rock: this.rock.angle,
      ripples: this.ripples,
      flood,
    });
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    for (const d of this.darts) if (!d.fall) this.paintStuck(ctx, d);

    this.venue.paintBooth(frame);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    for (const d of this.darts) if (d.fall) paintDart(ctx, this.camera, d.tip, d.back, d.fall.turn, d.look, this.dark);
    if (this.flight) this.paintFlight(ctx, this.flight);
    this.effects.paintNear(ctx, this.camera, this.dark);
    this.paintHand(ctx);

    this.venue.paintFront(frame);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.paintAimMeter(ctx);
  }

  private since(): Moments {
    const age = (at: number | null) => (at === null ? null : this.worldTime - at);
    const m = this.moments;
    return { release: age(m.release), thunk: age(m.thunk), bullseye: age(m.bullseye), miss: age(m.miss) };
  }

  private paintStuck(ctx: CanvasRenderingContext2D, d: Dart) {
    // A fresh dart quivers in the board for half a second.
    const quiver = d.age < 0.7 && !this.options.reducedMotion ? Math.sin(d.age * 70) * Math.exp(-d.age * 7) * 0.12 : 0;
    const back = normalize(add(d.back, vec(quiver, quiver * 0.5, 0)));
    if (d.inWall) {
      paintDart(ctx, this.camera, d.tip, back, 0.6, d.look, this.dark);
      return;
    }
    const rocked = boardPoint(BOARD_CENTRE, (d.tip.x - BOARD_CENTRE.x) / BOARD_RADIUS, (d.tip.y - BOARD_CENTRE.y) / BOARD_RADIUS, this.rock.angle);
    paintDart(ctx, this.camera, vec(rocked.x, rocked.y, d.tip.z), back, 0.6, d.look, this.dark);
  }

  private paintFlight(ctx: CanvasRenderingContext2D, f: InFlight) {
    const { s } = this.flightProgress(f);
    const at = this.pathAt(f, s);
    const ahead = normalize(sub(this.pathAt(f, Math.min(1, s + 0.01)), at));
    const tip = add(at, scale(ahead, DART_LENGTH * 0.5));
    if (!this.options.reducedMotion) this.paintTrail(ctx, f.trail, f.look.flight);
    // Weightless, the dart barely turns on its way.
    const turns = 16 / (1 + this.motion.float * 6);
    paintDart(ctx, this.camera, tip, scale(ahead, -1), s * turns, f.look, this.dark);
  }

  /** A ribbon of light behind the flights, widest at the dart and tapering to nothing. */
  private paintTrail(ctx: CanvasRenderingContext2D, trail: Vec3[], colour: string) {
    const points = trail.map((p) => this.camera.project(p)).filter((p) => p.depth > this.camera.near);
    if (points.length < 3) return;
    const left: { x: number; y: number }[] = [];
    const right: { x: number; y: number }[] = [];
    points.forEach((p, i) => {
      const next = points[Math.min(points.length - 1, i + 1)];
      const prev = points[Math.max(0, i - 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const half = Math.max(0.4, 0.022 * p.scale * (1 - i / points.length));
      left.push({ x: p.x - (dy / len) * half, y: p.y + (dx / len) * half });
      right.push({ x: p.x + (dy / len) * half, y: p.y - (dx / len) * half });
    });
    const head = points[0];
    const tail = points[points.length - 1];
    const fill = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
    if (this.dark) {
      fill.addColorStop(0, "rgba(255,236,190,0.85)");
      fill.addColorStop(0.4, "rgba(255,180,90,0.45)");
      fill.addColorStop(1, "rgba(255,140,60,0)");
    } else {
      fill.addColorStop(0, "rgba(255,255,255,0.8)");
      fill.addColorStop(0.5, withAlpha(colour, 0.25));
      fill.addColorStop(1, "rgba(255,255,255,0)");
    }
    ctx.save();
    if (this.dark) ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = fill;
    ctx.beginPath();
    left.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private paintHand(ctx: CanvasRenderingContext2D) {
    // While the camera rides with the dart, the thrower's arm is behind us.
    if (!this.hand || this.handAway >= 1 || this.flight?.follow) return;
    const g = arcGeometry(this.width, this.height);
    const u = this.aim ? this.needle() : 0;
    const size = this.height * 0.24;
    // The pinch sits on the arc, so the needle's bead glows at the fingertips.
    const wrist = arcPoint(g, u, size * 0.76);
    const drop = this.handAway ** 2 * this.height * 0.8;
    // The forearm runs back towards a shoulder a little right of the arc's centre, so the dart leans to the board.
    const angle = arcAngle(g, u) - 0.3;
    paintArm(
      ctx,
      {
        x: wrist.x,
        y: wrist.y + drop,
        shoulderX: wrist.x - Math.cos(angle) * this.height,
        shoulderY: wrist.y - Math.sin(angle) * this.height + drop,
        size,
        holding: this.aim !== null,
      },
      this.hand,
      this.dartLook,
    );
  }

  private paintAimMeter(ctx: CanvasRenderingContext2D) {
    const aim = this.aim;
    if (!aim) return;
    const g = arcGeometry(this.width, this.height);
    const pro = aim.pro;
    paintMeter(
      ctx,
      g,
      {
        calibration: aim.calibration,
        needle: this.needle(),
        powerStop: pro?.stage === "accuracy" ? pro.power + PRO_POWER_MARK : null,
        proStage: pro ? (pro.stage === "power" ? "power" : "accuracy") : null,
        opacity: Math.min(1, (this.time - aim.startedAt) * 5),
        dark: this.dark,
      },
      this.venue.skin(this.dark),
    );
  }
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
