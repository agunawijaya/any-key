import { mix, withAlpha } from "@/lib/kit/color";
import type { Hit, Lane } from "@/lib/music/perform/cues";
import { clamp, ease, ellipse } from "../paint";
import type { Theme } from "../stage";

/*
 * The little dancer on the robot laptop's screen: a quaver with eyes and
 * two stubby feet. It hops from kick to kick (landing on each one, with a
 * squash), flicks its flag and stretches on the snare, and glides left and
 * right after the bass line. How much it does follows the band's energy:
 * a sway when the music is quiet, a bounce when it gets going, a spin on
 * every other snare at the loudest. When the music stops it rests.
 *
 * Drawn in its own 100 × 62 space (the screen's shape), floor at y 54.
 */

export const DANCE_W = 100;
export const DANCE_H = 62;
const FLOOR = 56;
/** The character is drawn at this size: as large as the screen allows with room for a hop. */
const SIZE = 1.25;
/** Where the dancer stands: right of centre, clear of the robot's forearms over the screen's left side. */
const HOME = 60;

/** Each remix genre's colour for the dancer: the screen takes the genre's mood. */
const GENRE_COLORS: Record<string, string> = {
  Phonk: "#a35cff",
  "Stadium EDM": "#25d6ff",
  "Liquid Drum & Bass": "#2fd6b0",
  Reggaeton: "#ff8a2a",
  "Bossa Nova": "#b8d84a",
  Cumbia: "#ff5a3c",
  Chiptune: "#4cdc5c",
  "Country Hoedown": "#e0a040",
  "Future Bass": "#ff6fc8",
  "Space Waltz": "#a9a2ff",
  Trance: "#4a8bff",
  "Surf Rock": "#2ec8d8",
  "Sixties Soul": "#f2b632",
  "Celtic Reel": "#3cbf6a",
};

export const genreColor = (genre: string | undefined, fallback: string) => (genre && GENRE_COLORS[genre]) || fallback;

/** What the dancer reads from the music: lanes for its cues and how busy the band is. */
export type DanceCues = {
  /** Hops land on these: the kick, or the bass when a remix has no drum kit. */
  kick?: Lane;
  snare?: Lane;
  bass?: { lane: Lane; lo: number; hi: number };
};

export type DanceMoment = {
  t: number;
  beat: number;
  /** Seconds of wall time, for breathing and blinking when nothing plays. */
  wall: number;
  /** 0..1, how busy the band is this bar. */
  energy: number;
  playing: boolean;
  reduced: boolean;
  theme: Theme;
  color: string;
};

type Pose = { x: number; hop: number; lean: number; spin: number; squash: number; flick: number; look: number; rest: number };

const QUIET = 0.35;
const LOUD = 0.72;

/** Paints the screen and its dancer into a context already moved and scaled to the 100 × 62 space. */
export function paintDancer(ctx: CanvasRenderingContext2D, cues: DanceCues, m: DanceMoment) {
  stage(ctx, m);
  const pose = m.playing ? (m.reduced ? swayGently(m) : dance(cues, m)) : resting(m);
  shadow(ctx, pose, m);
  dancer(ctx, pose, m);
}

// ---------- Moves ----------

function dance(cues: DanceCues, m: DanceMoment): Pose {
  const x = glideWithBass(cues, m.t);
  if (m.energy < QUIET) {
    // Quiet: a side-to-side step on the beat, no jumping.
    const swing = Math.sin(m.beat * Math.PI);
    return { x: x + swing * 4, hop: Math.abs(swing) * 1.5, lean: swing * 0.16, spin: 0, squash: 0, flick: 0, look: swing, rest: 0 };
  }
  const { hop, squash } = hopBetweenKicks(cues.kick, m.t, 3 + 5 * m.energy);
  const snare = snareMoment(cues.snare, m.t);
  const spin = m.energy >= LOUD && snare.index % 2 === 0 ? ease(snare.since / 0.32) * Math.PI * 2 : 0;
  const lean = Math.sin(m.beat * Math.PI) * 0.12;
  return { x, hop, lean, spin: spin % (Math.PI * 2), squash, flick: snare.kick, look: Math.sign(lean), rest: 0 };
}

/** Reduced motion: no hops or spins, a slow lean from side to side. */
function swayGently(m: DanceMoment): Pose {
  const swing = Math.sin((m.beat * Math.PI) / 2);
  return { x: HOME + swing * 3, hop: 0, lean: swing * 0.1, spin: 0, squash: 0, flick: 0, look: swing, rest: 0 };
}

/** Sitting down when the music stops, breathing slowly. */
function resting(m: DanceMoment): Pose {
  const breath = m.reduced ? 0 : Math.sin(m.wall * 1.6) * 0.03;
  return { x: HOME, hop: 0, lean: 0, spin: 0, squash: 0.16 + breath, flick: 0, look: 0, rest: 1 };
}

/** An arc from one kick to the next, landing on each, with a squash as it lands. */
function hopBetweenKicks(kick: Lane | undefined, t: number, height: number) {
  if (!kick) return { hop: 0, squash: 0 };
  const { prev, next } = kick.around(t);
  if (!prev) return { hop: 0, squash: 0 };
  const since = t - prev.t;
  // Kicks far apart don't make a slow-motion leap: the hop lasts at most this long, then it waits on the floor.
  const flight = Math.min(next ? next.t - prev.t : 0.45, 0.45);
  const s = clamp(since / flight);
  return { hop: 4 * height * s * (1 - s), squash: Math.exp(-since / 0.07) * 0.28 };
}

function snareMoment(snare: Lane | undefined, t: number) {
  if (!snare) return { since: Infinity, index: -1, kick: 0 };
  const { prev, index } = snare.around(t);
  if (!prev) return { since: Infinity, index: -1, kick: 0 };
  const since = t - prev.t;
  return { since, index, kick: Math.exp(-since / 0.12) };
}

/** Where along the screen the bass puts the dancer: low notes to the left, high to the right, gliding between them. */
function glideWithBass(cues: DanceCues, t: number) {
  const bass = cues.bass;
  if (!bass) return HOME;
  const { prev, next } = bass.lane.around(t);
  const at = (hit: Hit | undefined) => (hit ? HOME + (clamp((hit.pitch - bass.lo) / Math.max(1, bass.hi - bass.lo)) - 0.5) * 26 : HOME);
  if (!prev || !next) return at(prev ?? next);
  const glide = ease((t - prev.t) / Math.max(0.05, Math.min(0.3, next.t - prev.t)));
  return at(prev) + (at(next) - at(prev)) * glide * 0.35;
}

// ---------- Drawing ----------

function stage(ctx: CanvasRenderingContext2D, m: DanceMoment) {
  const night = m.theme === "dark";
  const bg = ctx.createLinearGradient(0, 0, 0, DANCE_H);
  bg.addColorStop(0, night ? "#0c1230" : "#ffffff");
  bg.addColorStop(1, night ? "#1a1240" : "#e9f0fa");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, DANCE_W, DANCE_H);
  // A spotlight in the genre's colour, and a floor.
  const spot = ctx.createRadialGradient(HOME, FLOOR, 2, HOME, FLOOR, 46);
  spot.addColorStop(0, withAlpha(m.color, night ? 0.38 : 0.2));
  spot.addColorStop(1, withAlpha(m.color, 0));
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, DANCE_W, DANCE_H);
  ctx.fillStyle = night ? "rgba(255, 255, 255, 0.08)" : "rgba(20, 40, 80, 0.07)";
  ctx.fillRect(0, FLOOR, DANCE_W, DANCE_H - FLOOR);
}

function shadow(ctx: CanvasRenderingContext2D, pose: Pose, m: DanceMoment) {
  const lift = clamp(pose.hop / 8);
  ctx.fillStyle = m.theme === "dark" ? "rgba(0, 0, 0, 0.45)" : "rgba(30, 40, 70, 0.18)";
  ctx.fill(ellipse(pose.x, FLOOR + 1, 13 * (1 - lift * 0.45), 2.4 * (1 - lift * 0.45)));
}

/** The quaver: a round head with a face, a stem rising from its right, a flag, two feet. */
function dancer(ctx: CanvasRenderingContext2D, pose: Pose, m: DanceMoment) {
  const body = m.color;
  const ink = mix(m.color, m.theme === "dark" ? "#05060c" : "#141a2c", 0.6);
  const sx = 1 + pose.squash * 0.9;
  const sy = 1 - pose.squash;
  ctx.save();
  ctx.translate(pose.x, FLOOR - 3 - pose.hop);
  ctx.scale(SIZE, SIZE);
  ctx.rotate(pose.lean);
  ctx.scale(sx, sy);
  // Feet first: they peek out under the head and dangle while it hops.
  const dangle = clamp(pose.hop / 6) * 2;
  ctx.fillStyle = ink;
  for (const side of [-1, 1]) ctx.fill(ellipse(side * 5 - pose.look * 0.6, 0.5 + dangle, 3.2, 1.8));
  // The spin turns the body about its own middle, like a figure skater: drawn as a squeeze across.
  const turn = Math.cos(pose.spin);
  ctx.translate(0, -9);
  ctx.scale(Math.max(0.12, Math.abs(turn)), 1);
  const facing = turn < 0 ? -1 : 1;
  // Stem and flag.
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6;
  const stemX = 8.5 * facing;
  const stemTop = -25 - pose.squash * 6;
  ctx.beginPath();
  ctx.moveTo(stemX, -2);
  ctx.lineTo(stemX, stemTop);
  ctx.stroke();
  const flick = pose.flick * 6;
  ctx.fillStyle = body;
  ctx.lineWidth = 1.2;
  const flag = new Path2D();
  flag.moveTo(stemX, stemTop);
  flag.bezierCurveTo(stemX + facing * (9 + flick), stemTop + 4 - flick, stemX + facing * (11 + flick), stemTop + 11, stemX + facing * (5 + flick * 0.6), stemTop + 16);
  flag.bezierCurveTo(stemX + facing * 7, stemTop + 10, stemX + facing * 3, stemTop + 7, stemX, stemTop + 6);
  flag.closePath();
  ctx.fill(flag);
  ctx.stroke(flag);
  // The head, tilted like a printed note head.
  const head = ellipse(0, 0, 10.5, 8, -0.32);
  ctx.fill(head);
  ctx.lineWidth = 1.3;
  ctx.stroke(head);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fill(ellipse(-4, -4, 3.6, 1.8, -0.5));
  if (turn > -0.2) face(ctx, pose, m, ink);
  ctx.restore();
}

function face(ctx: CanvasRenderingContext2D, pose: Pose, m: DanceMoment, ink: string) {
  const blink = !m.reduced && (m.wall % 3.7 < 0.12 || pose.rest > 0.5);
  for (const side of [-1, 1]) {
    const ex = side * 3.6 + pose.look * 1.2;
    if (blink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ex - 1.8, -0.8);
      ctx.lineTo(ex + 1.8, -0.8);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = "#ffffff";
    ctx.fill(ellipse(ex, -1, 2.3, 2.8));
    ctx.fillStyle = "#0a0c16";
    ctx.fill(ellipse(ex + pose.look * 0.7, -0.6, 1.2, 1.5));
  }
  // A smile that opens wider the higher it hops.
  const open = clamp(pose.hop / 7);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-2.4 + pose.look, 3);
  ctx.quadraticCurveTo(pose.look, 4.6 + open * 1.6, 2.4 + pose.look, 3);
  ctx.stroke();
}
