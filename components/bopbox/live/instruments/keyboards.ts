import { Lane, type TrackCues } from "@/lib/music/perform/cues";
import { handAt, planHand, type HandNow, type HandPlan } from "@/lib/music/perform/fingering";
import { splitKeys } from "@/lib/music/perform/hands";
import { mix } from "@/lib/kit/color";
import { Figure, type Look, STANDING_FLOOR, type Pose } from "../figure";
import { drew, held, HOLDS } from "../inspect";
import { add, blob, clamp, ellipse, lerp, poly, pt, roundRect, type Painter, type Pt } from "../paint";
import { blinking, type Box, type Player, type Seat } from "../players";
import type { FrameInfo } from "../stage";
import { seatedLegs, SEATED_FLOOR } from "./strings";

/*
 * Keyboard players in a band. A pianist at a grand is seen from the
 * audience's left, turned towards the keys: the keyboard runs away from us
 * on a slant, treble nearest, and each hand slides along it to the notes it
 * plays (planned by `planHand`, so a hand stays put while the notes fit
 * under it). A keyboardist at a stage keyboard faces the audience across
 * it, so the low notes are on the player's left, our right.
 *
 * One player can carry two tracks: the Original Score writes some piano
 * parts as a right-hand and a left-hand track. The same player sits at a
 * harpsichord for the Notebook pieces, each hand on its own voice.
 */

const KEY_STEP = 0.62;
const LACQUER = "#121016";
const LACQUER_LIT = "#5a5466";

type Hands = { left: HandPlan; right: HandPlan };

/** Shares one or two tracks between the hands: a "left hand" track goes left, the rest are split by register. */
function handsFor(tracks: TrackCues[], keyU: (pitch: number) => number): Hands {
  const left: Lane["hits"] = [];
  const right: Lane["hits"] = [];
  for (const cues of tracks) {
    if (/left hand/i.test(cues.track.name)) left.push(...cues.lane.hits);
    else if (/right hand/i.test(cues.track.name) || tracks.length > 1) right.push(...cues.lane.hits);
    else {
      const split = splitKeys(cues.lane, { melodyOnly: cues.track.role === "melody" });
      left.push(...split.left.hits);
      right.push(...split.right.hits);
    }
  }
  return { left: planHand(new Lane(left), keyU, KEY_STEP, keyU(48)), right: planHand(new Lane(right), keyU, KEY_STEP, keyU(67)) };
}

const playingNow = (hand: HandNow, t: number) => hand.down.length > 0 || (!!hand.next && hand.next.t - t < 2.5);

/** What the seated keyboard player sits at. */
export type GrandModel = "grand" | "harpsichord";

const WALNUT = "#6e4126";
const WALNUT_LIT = "#a2683e";
const GILT = "#d8b45a";
const EBONY = "#1a1410";
const BONE = "#efe4c8";

/** A pianist at a grand piano, lid up, seen from the audience's left; or a harpsichordist, sitting up straighter. */
export class GrandPianist implements Player {
  readonly ids: string[];
  readonly label: string;
  readonly seat: Seat;
  readonly box: Box = { x0: -24, y0: -86, x1: 78, y1: SEATED_FLOOR };
  readonly floor = SEATED_FLOOR;
  private fig?: Figure;
  private hands: Hands;

  constructor(
    tracks: TrackCues[],
    private look: Look,
    seat: Seat,
    private model: GrandModel = "grand",
  ) {
    this.ids = tracks.map((c) => c.track.id);
    this.label = tracks.length > 1 ? (model === "harpsichord" ? "Harpsichord" : "Piano") : tracks[0].track.name;
    this.seat = seat;
    this.hands = handsFor(tracks, (p) => (p - 21) * KEY_STEP);
  }

  /** A key on the slanted keyboard: bass far up the slant, treble near the player's right. */
  private key(u: number): Pt {
    const k = clamp(u / ((108 - 21) * KEY_STEP));
    return lerp(pt(26, -22), pt(8, -9), k);
  }

  draw(p: Painter, frame: FrameInfo, muted: boolean) {
    const fig = (this.fig ??= new Figure(p, this.look));
    const { t, wall } = frame;
    const shape = { rebound: 0.08, prep: 0.1, fullGap: 0.5, rest: 0.5 };
    const right = handAt(this.hands.right, t, shape);
    const left = handAt(this.hands.left, t, shape);
    const reach = (hand: HandNow, rest: Pt) => (!muted && playingNow(hand, t) ? add(this.key(hand.centre), pt(0, -hand.lift * 4)) : rest);
    const r = reach(right, pt(4, -8));
    const l = reach(left, pt(6, -10));
    // A harpsichordist sits tall: the touch is in the fingers, not the weight of the arms.
    const lean = this.model === "harpsichord" ? 0.07 : 0.14;
    fig.set({
      lean: lean + (muted ? 0 : Math.sin(wall * 0.8 + this.seat.phase) * 0.02),
      face: 0.62,
      head: { tilt: 0.05, nod: 0.35, eyes: blinking(wall, this.seat.phase) ? "closed" : "half", mouth: 0 },
      arms: { left: { hand: l, reachWith: "tips", elbow: "down", grip: "relaxed" }, right: { hand: r, reachWith: "tips", elbow: "down", grip: "relaxed" } },
      legs: seatedLegs(0.62),
      breath: (Math.sin(wall * 1.3) + 1) / 2,
    });
    held(fig, HOLDS.piano);
    if (!muted) {
      if (playingNow(left, t) && left.lift < 0.05) fig.touch("left", "key", this.key(left.centre), { out: 6 });
      if (playingNow(right, t) && right.lift < 0.05) fig.touch("right", "key", this.key(right.centre), { out: 6 });
    }
    // Bench, the far arm, the body, then the piano, then both hands on its keys, the near arm last.
    p.part(roundRect(-14, 1, 28, 4, 1.4), LACQUER);
    fig.arm("left", { hand: false });
    fig.legs();
    fig.torso();
    fig.head();
    const pressed = muted ? [] : [...right.down, ...left.down].map((d) => d.x);
    drew(fig, "instrument");
    if (this.model === "harpsichord") this.harpsichord(p, pressed);
    else this.piano(p, pressed);
    fig.hand("left");
    fig.arm("right");
  }

  /**
   * A French-style harpsichord: a walnut case with a gilt band, its lid propped
   * open to show a painted landscape, two keyboards with black naturals and
   * bone sharps, on a stand of turned legs.
   */
  private harpsichord(p: Painter, pressed: number[]) {
    // The lid, open: its underside is painted with a sky and hills, as the old makers did.
    const lid = poly([pt(26, -26), pt(80, -36), pt(82, -48), pt(30, -62)]);
    p.part(lid, WALNUT, { shade: false });
    p.flat(poly([pt(28, -28), pt(78, -37), pt(79.5, -46), pt(31, -59)]), "#a9c9d6", 0.95);
    p.flat(blob([pt(30, -34), pt(44, -40), pt(58, -38), pt(78, -42), pt(78, -37), pt(28, -28)], 0.5), "#7f9a5e", 0.95);
    p.flat(ellipse(64, -50, 4, 1.4), "#f4efe4", 0.7);
    p.line(poly([pt(30, -61), pt(81, -47)]), GILT, 0.6, 0.9);
    p.line(poly([pt(56, -31), pt(58, -51)]), EBONY, 0.7);
    // The case: straight spine, gently curving bentside, a gilt band round its rim.
    p.part(blob([pt(6, -12), pt(26, -26), pt(62, -32), pt(84, -30), pt(86, -22), pt(66, -12), pt(20, -2)], 0.5), WALNUT);
    p.line(poly([pt(8, -11), pt(64, -12.4), pt(84.5, -22)]), GILT, 0.7, 0.85);
    p.line(poly([pt(20, -2.6), pt(64, -10.6)]), WALNUT_LIT, 0.5, 0.5);
    // A stand of turned legs, each with a bulge halfway down.
    for (const x of [12, 34, 56, 78]) {
      p.part(roundRect(x - 1.1, -8, 2.2, SEATED_FLOOR + 8, 0.8), WALNUT, { rim: false });
      p.part(ellipse(x, SEATED_FLOOR * 0.45, 2, 3), WALNUT_LIT, { rim: false, inkScale: 0.6 });
    }
    p.line(poly([pt(11, SEATED_FLOOR * 0.8), pt(79, SEATED_FLOOR * 0.8)]), WALNUT, 1);
    // Music desk with a page.
    p.part(poly([pt(16, -30), pt(30, -36), pt(30, -27), pt(16, -21)]), WALNUT, { inkScale: 0.6 });
    p.part(poly([pt(18, -28.5), pt(27, -32.5), pt(27, -27.5), pt(18, -23.5)]), "#f4eee2", { rim: false, inkScale: 0.4 });
    // Two keyboards on the slant, the upper one set back: black naturals, bone sharps, pressed keys lit.
    for (const lift of [1.8, 0]) {
      const off = pt(-0.5, -lift);
      p.part(poly([add(pt(7, -8), off), add(pt(26, -21), off), add(pt(28, -20), off), add(pt(9, -6.6), off)]), EBONY, { inkScale: 0.6 });
      for (let i = 0; i < 26; i++) {
        if ([2, 6, 9, 13, 16, 20, 23].includes(i)) continue;
        const a = add(lerp(pt(7.6, -7.6), pt(26, -20.6), i / 26), off);
        p.part(poly([a, add(a, pt(0.5, -0.3)), add(a, pt(1.4, 0.6)), add(a, pt(0.9, 0.9))]), BONE, { shade: false, rim: false, ink: false });
      }
    }
    // The key blocks at either end.
    p.part(roundRect(5.4, -9.4, 2.4, 4, 0.6), WALNUT_LIT, { rim: false, inkScale: 0.5 });
    p.part(poly([pt(26.4, -23.6), pt(28.6, -22.4), pt(28.6, -19.4), pt(26.4, -20.6)]), WALNUT_LIT, { rim: false, inkScale: 0.5 });
    for (const x of pressed) {
      const k = this.key(x);
      p.flat(ellipse(k.x + 1, k.y + 0.6, 1.2, 0.5), GILT, 0.9);
    }
  }

  private piano(p: Painter, pressed: number[]) {
    // The case: a long black body with its curved tail, on three legs; the lid propped open above it.
    p.part(poly([pt(26, -26), pt(78, -34), pt(80, -46), pt(30, -60)]), LACQUER, { shade: false });
    p.line(poly([pt(30, -59), pt(78, -45)]), LACQUER_LIT, 0.6, 0.6);
    p.line(poly([pt(58, -30), pt(60, -50)]), LACQUER, 0.8);
    p.part(blob([pt(6, -12), pt(26, -26), pt(60, -32), pt(82, -28), pt(84, -18), pt(64, -10), pt(20, -2)], 0.6), LACQUER);
    for (const x of [14, 46, 74]) p.part(roundRect(x - 1.6, -8, 3.2, SEATED_FLOOR + 8, 1), LACQUER, { rim: false });
    p.line(poly([pt(20, -2.6), pt(64, -10.6)]), LACQUER_LIT, 0.5, 0.5);
    // Music desk with a page.
    p.part(poly([pt(16, -30), pt(30, -36), pt(30, -27), pt(16, -21)]), LACQUER, { inkScale: 0.6 });
    p.part(poly([pt(18, -28.5), pt(27, -32.5), pt(27, -27.5), pt(18, -23.5)]), "#f4eee2", { rim: false, inkScale: 0.4 });
    // The keyboard on its slant: a white band with black keys over it, pressed keys darker.
    p.part(poly([pt(7, -8), pt(26, -21), pt(28, -20), pt(9, -6.6)]), "#f4efe4", { inkScale: 0.6 });
    for (let i = 0; i < 26; i++) {
      if ([2, 6, 9, 13, 16, 20, 23].includes(i)) continue;
      const a = lerp(pt(7.6, -7.6), pt(26, -20.6), i / 26);
      p.part(poly([a, add(a, pt(0.5, -0.3)), add(a, pt(1.4, 0.6)), add(a, pt(0.9, 0.9))]), LACQUER, { shade: false, rim: false, ink: false });
    }
    for (const x of pressed) {
      const k = this.key(x);
      p.flat(ellipse(k.x + 1, k.y + 0.6, 1.2, 0.5), "#c9b9a0", 0.9);
    }
  }
}

/** A keyboardist standing at a stage keyboard on an X stand, facing the audience. */
export class Keyboardist implements Player {
  readonly ids: string[];
  readonly label: string;
  readonly seat: Seat;
  readonly box: Box = { x0: -36, y0: -84, x1: 36, y1: STANDING_FLOOR };
  readonly floor = STANDING_FLOOR;
  private fig?: Figure;
  private hands: Hands;
  private lo: number;
  private hi: number;

  constructor(
    tracks: TrackCues[],
    private look: Look,
    seat: Seat,
    private model: "stage" | "synth" | "organ" = "stage",
  ) {
    this.ids = tracks.map((c) => c.track.id);
    this.label = tracks.map((c) => c.track.name).join(" and ");
    this.seat = seat;
    this.lo = Math.min(...tracks.map((c) => c.lo));
    this.hi = Math.max(...tracks.map((c) => c.hi));
    this.hands = handsFor(tracks, (p) => p * KEY_STEP);
  }

  /** Seen from the audience, the low end is on the player's left: our right. */
  private keyX(u: number) {
    const lo = Math.min(this.lo, 48) * KEY_STEP;
    const hi = Math.max(this.hi, 84) * KEY_STEP;
    return 26 - ((u - lo) / (hi - lo)) * 52;
  }

  draw(p: Painter, frame: FrameInfo, muted: boolean) {
    const fig = (this.fig ??= new Figure(p, this.look));
    const { t, wall, beat } = frame;
    const shape = { rebound: 0.07, prep: 0.09, fullGap: 0.4, rest: 0.5 };
    const right = handAt(this.hands.right, t, shape);
    const left = handAt(this.hands.left, t, shape);
    const reach = (hand: HandNow, rest: Pt) => (!muted && playingNow(hand, t) ? pt(this.keyX(hand.centre), -5 - hand.lift * 4) : rest);
    const fingertips = (hand: HandNow) => (!muted && playingNow(hand, t) ? "tips" : "wrist");
    const groove = muted ? 0 : Math.abs(Math.sin(beat * Math.PI));
    // The player steps along the keyboard after the hands, as a keyboardist does for the far ends of it.
    const leftAt = reach(left, pt(-14, -3));
    const rightAt = reach(right, pt(14, -3));
    const follow = clamp((leftAt.x + rightAt.x) * 0.3, -10, 10);
    const pose = (step: number): Pose => ({
        lean: 0.06 + Math.sin(beat * Math.PI * 0.5) * (muted ? 0 : 0.03),
        // Bent a little over the keys, which sit at hip height on the stand.
        spine: 0.86,
        face: this.seat.face * 0.5,
        pelvis: pt(follow + step, -groove),
        head: { tilt: Math.sin(beat * Math.PI * 0.5) * 0.05, nod: 0.3 + groove * 0.3, eyes: blinking(wall, this.seat.phase) ? "closed" : "open", mouth: 0 },
        arms: {
          left: { hand: leftAt, reachWith: fingertips(left), elbow: "out", grip: "flat", depth: 0.4 },
          right: { hand: rightAt, reachWith: fingertips(right), elbow: "out", grip: "flat", depth: 0.4 },
        },
        legs: { left: { foot: pt(9 + step, 37) }, right: { foot: pt(-9 + step, 37) } },
        breath: (Math.sin(wall * 1.4) + 1) / 2,
      });
    const pressing = (["left", "right"] as const).filter((side) => {
      const hand = side === "left" ? left : right;
      return !muted && playingNow(hand, t) && hand.lift < 0.05;
    });
    const spots = pressing.map((side) => ({ side, at: pt(this.keyX((side === "left" ? left : right).centre), -5), out: 6 }));
    // A step further along the keyboard when a hand can't reach its key from where the player stands.
    const towards = Math.sign(leftAt.x + rightAt.x) || 1;
    fig.setReaching([0, 3, 6, 9, -3, -6].map((step) => pose(step * towards)), spots, frame.reduced);
    held(fig, HOLDS.keyboard);
    if (!muted) {
      if (playingNow(left, t) && left.lift < 0.05) fig.touch("left", "key", pt(this.keyX(left.centre), -5), { out: 6 });
      if (playingNow(right, t) && right.lift < 0.05) fig.touch("right", "key", pt(this.keyX(right.centre), -5), { out: 6 });
    }
    fig.legs();
    fig.torso();
    fig.head();
    fig.arm("left", { hand: false });
    fig.arm("right", { hand: false });
    fig.hand("left");
    fig.hand("right");
    drew(fig, "instrument");
    this.keyboard(p, frame, muted);
  }

  private keyboard(p: Painter, frame: FrameInfo, muted: boolean) {
    const body = this.model === "organ" ? "#6a2a1e" : this.model === "synth" ? "#22222c" : "#2a2a30";
    // X stand.
    p.line(poly([pt(-18, 0), pt(16, 37)]), "#3a3a44", 1.2);
    p.line(poly([pt(18, 0), pt(-16, 37)]), "#3a3a44", 1.2);
    // The back of the keyboard faces us; its keys show over the top edge.
    p.part(roundRect(-30, -6, 60, 3, 1), "#f2ede2", { inkScale: 0.6 });
    p.part(roundRect(-31, -3.6, 62, 6, 1.6), body);
    if (this.model === "synth") {
      // A little screen and a row of lights that follow the music.
      p.part(roundRect(-6, -2, 12, 3, 0.6), "#1a3a4a", { rim: false, inkScale: 0.4 });
      for (let i = 0; i < 8; i++) {
        const on = !muted && (Math.floor(frame.beat * 2) % 8 === i);
        p.part(ellipse(-24 + i * 2.4, -0.6, 0.6, 0.6), on ? "#5cf2ff" : "#2a3a44", { rim: false, ink: false });
      }
    }
    p.line(poly([pt(-29, 2.2), pt(29, 2.2)]), mix(body, "#ffffff", 0.2), 0.4, 0.6);
  }
}
