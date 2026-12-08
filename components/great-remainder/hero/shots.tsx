import { binaryDigits, cardsHolding, SHOW_CARDS } from "@/lib/great-remainder/mind-cards";
import { BinaryLock, BitStream, cardFoot, CardHalo, fanSpots, MindCard, tumblerAt } from "../art/MindCards";
import { Card, CardFan, Dial, Flight, type Arc } from "../art/Props";
import { UndoMachine } from "../art/UndoMachine";
import { ColumnBanner, MagicTable, Pile, PictureCard } from "../art/Deck";
import { glint, star, sunburst } from "../art/geometry";
import { CHAIN_1978, fraction, runChain, show } from "@/lib/great-remainder/undo";
import { GearMachine } from "../art/GearMachine";
import { inksFor } from "../art/inks";
import { Magician } from "../art/magician/Magician";
import { POSES, type Pose } from "../art/magician/rig";
import { VARIANTS, type MagicianVariant } from "../art/magician/variants";
import { FONT_STACKS } from "../fonts";
import { Stage } from "../art/Stage";
import { trickSteps, written } from "@/lib/great-remainder/always-1089";
import { dateWorking } from "@/lib/great-remainder/doomsday";
import { CardGlints, ChalkSlate, PaperFlecks, PredictionCard, RisingGlow, SealedEnvelope, TornStrip } from "../art/Envelope";
import { CalendarLeaf, CalendarMachine } from "../art/CalendarMachine";
import { FlaringTitle } from "../art/TitleFlare";
import { proofAt, proofTimes, STATELY } from "../acts/doomsday/rings";

/*
 * The hero frames, each a function of time so the lab can play it live or
 * freeze it at its still. They are drawn by the same parts the game will
 * use: the stage, the rig and the gear machine.
 */

export type ShotContext = { dark: boolean; time: number; variant: MagicianVariant };

export type Shot = {
  /** When the still is taken, in seconds. */
  still: number;
  /** Length of the live loop. */
  loop: number;
  draw(context: ShotContext): React.ReactElement;
};

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

/** A breath for an idle figure: the head and arms drift a little. */
function breathe(pose: Pose, time: number): Pose {
  const b = Math.sin(time * 2.1);
  return {
    ...pose,
    head: pose.head + b * 1.2,
    right: { ...pose.right, shoulder: pose.right.shoulder + b * 1.5 },
    left: { ...pose.left, shoulder: pose.left.shoulder - b * 1.5 },
  };
}

/* ---------- (a) One magician on the poster stage ---------- */

const MAGICIAN_SPOT = { x: 960, y: 640 };

export const magicianShot: Shot = {
  still: 1.2,
  loop: 6,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: 960, y: 520 }}
        burstTurn={time * 1.5}
        curtain={1}
        lighting={dark ? { kind: "spot", at: MAGICIAN_SPOT, radius: 300 } : { kind: "daylight" }}
        ribbon="THINK OF A NUMBER · ANY NUMBER"
        billing="An evening of arithmetical marvels · Seven tricks · Nightly"
        performer={<Magician variant={variant} pose={breathe(POSES.welcome, time)} x={960} y={668} scale={0.84} ink={inks.ink} />}
      />
    );
  },
};

/* ---------- The lineup: all three variants side by side ---------- */

export const lineupShot: Shot = {
  still: 1.2,
  loop: 6,
  draw({ dark, time }) {
    const inks = inksFor(dark);
    const places = [650, 960, 1270];
    const poses: Pose[] = [POSES.welcome, POSES.bow, POSES.concentrate];
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: 960, y: 520 }}
        burstTurn={time * 1.5}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: 960, y: 640 }, radius: 620 } : { kind: "daylight" }}
        ribbon="THREE MAGICIANS · CHOOSE ONE"
        billing="Madame Vesper · The Old Professor · Kit Marigold"
        performer={
          <g>
            {VARIANTS.map((v, i) => (
              <g key={v.id}>
                <Magician variant={v} pose={breathe(poses[i], time + i)} x={places[i]} y={690} scale={0.66} ink={inks.ink} inLeft={i === 1 ? <CardFan inks={inks} /> : undefined} />
              </g>
            ))}
          </g>
        }
        air={
          <g>
            {VARIANTS.map((v, i) => (
              <text key={v.id} x={places[i]} y={905} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={28} fill="#fbf0d4" stroke={inks.ink} strokeWidth={7} paintOrder="stroke">
                {v.label}
              </text>
            ))}
          </g>
        }
      />
    );
  },
};

/* ---------- (b) The boomerang reveal, mid-flight ---------- */

const CATCH = { x: 1180, y: 700 };
const BOOMERANG: Arc = { from: { x: 420, y: 1060 }, control: { x: 640, y: 180 }, to: { x: 1300, y: 400 } };

export const boomerangShot: Shot = {
  still: 1.2,
  loop: 4,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const t = ease(Math.min(1, time / 2.4)) * 0.98;
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: 1300, y: 420 }}
        burstTurn={time * 4}
        curtain={1}
        lighting={dark ? { kind: "spot", at: CATCH, radius: 300 } : { kind: "daylight" }}
        ribbon="YOUR NUMBER WAS…"
        billing="Act one · The Boomerang · remainders by three, five and seven"
        performer={
          <g>
            <g>
              <Dial inks={inks} x={660} y={790} divisor={3} value={1} />
              <Dial inks={inks} x={800} y={790} divisor={5} value={3} />
              <Dial inks={inks} x={940} y={790} divisor={7} value={3} />
            </g>
            <Magician
              variant={variant}
              pose={breathe(POSES.catchCard, time)}
              x={CATCH.x}
              y={CATCH.y}
              scale={0.78}
              ink={inks.ink}
              raisedLeft={
                <g transform="scale(1.35)">
                  <Card inks={inks} face tilt={8} />
                </g>
              }
            />
          </g>
        }
        air={<Flight inks={inks} arc={BOOMERANG} t={t} text="73" />}
      />
    );
  },
};

/* ---------- (c) The curtain opens on the gear machine ---------- */

export const curtainShot: Shot = {
  still: 3.2,
  loop: 8,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const open = 0.12 + ease(time / 3) * 0.5;
    const turns = 70 + ease((time - 1.2) / 2.2) * 3;
    const cutaway = ease((time - 0.6) / 1.6);
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: 880, y: 560 }}
        burstTurn={time * 2}
        curtain={open}
        lighting={dark ? { kind: "spot", at: { x: 880, y: 600 }, radius: 440 } : { kind: "daylight" }}
        ribbon="BEHIND THE CURTAIN"
        billing="How the trick is done · the gear machine of three, five and seven"
        upstage={<GearMachine inks={inks} x={900} y={560} scale={0.64} turns={turns} cutaway={cutaway} />}
        performer={<Magician variant={variant} pose={breathe(POSES.present, time)} x={1370} y={676} scale={0.74} ink={inks.ink} inLeft={<CardFan inks={inks} />} />}
      />
    );
  },
};

/* ---------- 05b (a) Mind Cards: the cards light up as binary and the lock springs ---------- */

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const MIND_NUMBER = 45;
const MIND = { centre: { x: 858, y: 444 }, cardScale: 0.84, lock: { x: 858, y: 806, scale: 0.68 } };

export const mindCardsShot: Shot = {
  still: 5.6,
  loop: 10,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const digits = binaryDigits(MIND_NUMBER);
    const holding = cardsHolding(MIND_NUMBER);
    const spread = ease((time - 0.2) / 1.3);
    const spots = fanSpots(SHOW_CARDS, MIND.centre, spread, { spacing: 120, sag: 30, tilt: 11 });
    const flare = (i: number) => ease((time - 1.7 - i * 0.22) / 0.5);
    const lift = (i: number) => (digits[i] ? flare(i) * 18 : 0);
    const pour = (i: number) => ease((time - 3.1 - i * 0.14) / 0.9);
    const open = ease((time - 4.4) / 0.45);
    const rise = ease((time - 4.55) / 0.7);
    const burst = clamp01((time - 4.4) / 0.9) * (1 - clamp01((time - 7.5) / 1.5));
    const streamFade = 1 - clamp01((time - 7) / 1.2);
    const tumblers = digits.map((d, i) => (flare(i) > 0.5 && (!d || pour(i) >= 1) ? (d as 0 | 1) : null));
    // Chosen cards come forward in the fan, so draw the passed ones first.
    const order = spots.map((_, i) => i).sort((a, b) => digits[a] - digits[b]);
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: MIND.centre.x, y: 600 }}
        burstTurn={time * 1.5}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: MIND.centre.x, y: 600 }, radius: 470 } : { kind: "daylight" }}
        ribbon={rise > 0.5 ? "THIRTY-TWO · EIGHT · FOUR · ONE" : "SIX CARDS · ONE NUMBER"}
        billing="Act two · Mind Cards · six cards that count in twos"
        performer={
          <g>
            {spots.map((s, i) => {
              const t = tumblerAt(i, SHOW_CARDS);
              const to = { x: MIND.lock.x + t.x * MIND.lock.scale, y: MIND.lock.y + (t.y - 30) * MIND.lock.scale };
              const foot = cardFoot(s, MIND.cardScale, lift(i));
              return digits[i] ? <BitStream key={i} inks={inks} from={foot} to={to} t={pour(i)} fade={streamFade} seed={i + 1} /> : null;
            })}
            {spots.map((s, i) =>
              digits[i] ? (
                <g key={i} transform={`translate(${s.x.toFixed(1)} ${(s.y - lift(i)).toFixed(1)}) rotate(${s.tilt.toFixed(2)}) scale(${MIND.cardScale})`}>
                  <CardHalo inks={inks} amount={flare(i)} />
                </g>
              ) : null,
            )}
            {order.map((i) => {
              const s = spots[i];
              const place = SHOW_CARDS - 1 - i;
              const on = holding.includes(place);
              return (
                <g key={place} transform={`translate(${s.x.toFixed(1)} ${(s.y - lift(i)).toFixed(1)}) rotate(${s.tilt.toFixed(2)}) scale(${MIND.cardScale})`}>
                  <MindCard inks={inks} place={place} look={flare(i) > 0 ? (on ? "chosen" : "passed") : "plain"} amount={flare(i)} />
                </g>
              );
            })}
            <BinaryLock inks={inks} {...MIND.lock} digits={tumblers} open={open} number={MIND_NUMBER} rise={rise} burst={burst} />
            <Magician variant={variant} pose={breathe(POSES.present, time)} x={1392} y={690} scale={0.72} ink={inks.ink} />
          </g>
        }
      />
    );
  },
};

/* ---------- 05b (b) The Undo Machine, running backwards ---------- */

const UNDO = { x: 880, y: 606, scale: 0.82 };
const UNDO_START = 22;

export const undoShot: Shot = {
  still: 7.85,
  loop: 12,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const values = runChain(fraction(UNDO_START), CHAIN_1978).map(show);
    // Forward first, quickly; then the lever, then the long climb back.
    const forward = time < 3.2;
    const at = forward ? ease(time / 3) * 6 : clamp01((time - 4) / 6.4) * 6;
    const lever = ease((time - 3.3) / 0.5);
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: UNDO.x, y: 560 }}
        burstTurn={time * 1.5}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: UNDO.x + 40, y: 600 }, radius: 500 } : { kind: "daylight" }}
        ribbon={forward ? "DOWNHILL THROUGH SIX SUMS" : "RUNNING IT BACKWARDS"}
        billing="Act three · The Undo Machine · every sum has an opposite"
        upstage={<UndoMachine inks={inks} {...UNDO} chain={CHAIN_1978} values={values} run={{ direction: forward ? "forward" : "backward", at }} lever={lever} time={time} />}
        performer={<Magician variant={variant} pose={breathe(POSES.present, time)} x={1386} y={690} scale={0.72} ink={inks.ink} />}
      />
    );
  },
};

/* ---------- 05b (c) 21 Cards: the middle card rises from the pile ---------- */

const TABLE = { x: 800, y: 740 };
const PILE_TOP = { x: TABLE.x, y: TABLE.y - 40 };
const CHOSEN = 8;
/** The last cards of the gather, still flying in from the three columns. */
const GATHER = [
  { card: 3, from: { x: 600, y: 360 }, control: { x: 500, y: 640 }, delay: 2.55 },
  { card: 14, from: { x: 600, y: 640 }, control: { x: 600, y: 760 }, delay: 2.85 },
  { card: 11, from: { x: 1000, y: 380 }, control: { x: 1090, y: 680 }, delay: 2.6 },
];

export const twentyOneShot: Shot = {
  still: 3.3,
  loop: 8,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const rise = ease((time - 2) / 1.6);
    const turn = ease((time - 2.4) / 0.8);
    const card = { x: PILE_TOP.x - 10, y: PILE_TOP.y - 40 - rise * 240, scale: 0.9 + rise * 0.85 };
    const slit = clamp01((time - 1.6) / 0.4) * (1 - clamp01((time - 4.5) / 1));
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: card.x, y: card.y }}
        burstTurn={time * 3}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: TABLE.x, y: 560 }, radius: 440 } : { kind: "daylight" }}
        ribbon={rise > 0.3 ? "THE MIDDLE CARD RISES" : "THREE DEALS · THREE COLUMNS"}
        billing="Act four · 21 Cards · three deals, three columns, one card"
        performer={
          <g>
            <Magician variant={variant} pose={breathe(POSES.conjure, time)} x={1290} y={690} scale={0.74} ink={inks.ink} />
            <g transform={`translate(${TABLE.x} ${TABLE.y})`}>
              <MagicTable inks={inks} />
            </g>
            <g transform={`translate(${PILE_TOP.x} ${PILE_TOP.y})`}>
              <g transform="scale(1.15)">
                <Pile inks={inks} count={20} gap={10} glow={slit} />
              </g>
            </g>
            {GATHER.map((g, i) => {
              const t = clamp01((time - g.delay) / 1.4);
              if (t <= 0 || t >= 1) return null;
              const to = { x: PILE_TOP.x, y: PILE_TOP.y - 20 };
              const at = (u: number) => ({
                x: (1 - u) * (1 - u) * g.from.x + 2 * (1 - u) * u * g.control.x + u * u * to.x,
                y: (1 - u) * (1 - u) * g.from.y + 2 * (1 - u) * u * g.control.y + u * u * to.y,
              });
              const p = at(t);
              const trail = Array.from({ length: 14 }, (_, k) => at(Math.max(0, t - k * 0.035)));
              return (
                <g key={i}>
                  <path d={`M${trail.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("L")}`} stroke={inks.goldLight} strokeWidth={22} strokeLinecap="round" fill="none" opacity={0.5} />
                  <path d={`M${trail.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("L")}`} stroke={inks.goldShade} strokeWidth={3.4} strokeLinecap="round" fill="none" strokeDasharray="2 12" />
                  <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((1 - t) * 120 * (i % 2 ? 1 : -1)).toFixed(1)}) scale(${(0.9 - t * 0.3).toFixed(3)})`}>
                    <PictureCard inks={inks} card={g.card} />
                  </g>
                </g>
              );
            })}
          </g>
        }
        air={
          rise > 0 ? (
            <g>
              <path d={`M${PILE_TOP.x - 60} ${PILE_TOP.y + 20}L${card.x - 70} ${card.y}L${card.x + 70} ${card.y}L${PILE_TOP.x + 60} ${PILE_TOP.y + 20}Z`} fill={inks.lamp} opacity={0.35 * slit * rise} />
              <path d={`M${PILE_TOP.x} ${PILE_TOP.y + 20}V${card.y + 100}`} stroke={inks.goldLight} strokeWidth={14} opacity={0.6 * slit} strokeLinecap="round" strokeDasharray="3 16" />
              <g transform={`translate(${card.x} ${card.y})`}>
                <path d={sunburst(0, 0, 210 + rise * 80, 28, time * 0.3)} fill={inks.goldLight} opacity={inks.haloRays * rise} />
                <circle r={170} fill={inks.lamp} opacity={0.35 * rise} />
                <path d={star(0, 0, 150 * rise, 122 * rise, 18, time * 0.2)} fill={inks.gold} stroke={inks.ink} strokeWidth={4} opacity={0.95} />
                <path d={star(0, 0, 126 * rise, 106 * rise, 18, time * 0.2 + Math.PI / 18)} fill={inks.goldLight} opacity={0.9} />
                <g transform={`rotate(${(-6 + rise * 4).toFixed(1)}) scale(${(card.scale * Math.max(0.04, Math.abs(Math.cos(turn * Math.PI)))).toFixed(3)} ${card.scale.toFixed(3)})`}>
                  <PictureCard inks={inks} card={CHOSEN} face={turn >= 0.5} />
                </g>
                {[
                  [-130, -90, 22],
                  [120, -120, 16],
                  [150, 40, 20],
                  [-140, 70, 14],
                ].map(([dx, dy, r], i) => (
                  <path key={i} d={glint(dx, dy, r * rise)} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.2} />
                ))}
              </g>
            </g>
          ) : null
        }
      />
    );
  },
};

/* ---------- 05b (c, first half) 21 Cards: the deal, cards flying into three columns ---------- */

const COLUMN_X = [618, 800, 982];
const ROW = { top: 392, step: 44 };
const DEAL_HAND = { x: 1142, y: 540 };
const dealtCard = (k: number) => (k * 8 + 5) % 21;

export const dealShot: Shot = {
  still: 4.05,
  loop: 7,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const perCard = 0.2;
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: COLUMN_X[1], y: 520 }}
        burstTurn={time * 1.5}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: 860, y: 560 }, radius: 480 } : { kind: "daylight" }}
        ribbon="PICK A CARD · ANY CARD"
        billing="Act four · 21 Cards · three deals, three columns, one card"
        performer={
          <g>
            <g transform={`translate(${TABLE.x} ${TABLE.y + 30})`}>
              <MagicTable inks={inks} width={440} />
            </g>
            {COLUMN_X.map((x, c) => (
              <ColumnBanner key={c} inks={inks} x={x} top={300} bottom={ROW.top + 6 * ROW.step + 74} numeral={["I", "II", "III"][c]} />
            ))}
            {Array.from({ length: 21 }, (_, k) => {
              const column = k % 3;
              const row = Math.floor(k / 3);
              const t = ease((time - 0.3 - k * perCard) / 0.55);
              if (t <= 0) return null;
              const slot = { x: COLUMN_X[column], y: ROW.top + row * ROW.step };
              const lift = Math.sin(t * Math.PI) * 120;
              const x = DEAL_HAND.x + (slot.x - DEAL_HAND.x) * t;
              const y = DEAL_HAND.y + (slot.y - DEAL_HAND.y) * t - lift;
              const flying = t < 1;
              return (
                <g key={k} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((1 - t) * -200).toFixed(1)}) scale(${(0.6 + 0.26 * t).toFixed(3)})`}>
                  {flying && <ellipse rx={70} ry={50} fill={inks.goldLight} opacity={0.35} />}
                  <PictureCard inks={inks} card={dealtCard(k)} face={t > 0.35} />
                </g>
              );
            })}
            <Magician variant={variant} pose={breathe(POSES.present, time)} x={1330} y={690} scale={0.74} ink={inks.ink} inLeft={<CardFan inks={inks} count={4} />} />
          </g>
        }
      />
    );
  },
};

/* ---------- The deck of curiosities, every card face up, for judging the designs ---------- */

export const deckShot: Shot = {
  still: 0,
  loop: 1,
  draw({ dark }) {
    const inks = inksFor(dark);
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%">
        <rect width={1920} height={1080} fill={inks.paper} />
        {Array.from({ length: 21 }, (_, k) => (
          <g key={k} transform={`translate(${170 + (k % 7) * 263} ${200 + Math.floor(k / 7) * 340}) scale(1.95)`}>
            <PictureCard inks={inks} card={k} />
          </g>
        ))}
      </svg>
    );
  },
};

/* ---------- 05c (a) Always 1089: the envelope tears open and the prediction rises ---------- */

const ENVELOPE_AT = { x: 972, y: 676 };
const SUMS = trickSteps(742);
const CORDS = [-232, 232];

export const envelopeShot: Shot = {
  still: 3.95,
  loop: 10,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const torn = clamp01((time - 1.1) / 0.18);
    const rise = ease((time - 1.5) / 1.9);
    const flare = ease((time - 2.9) / 0.6) * (1 - ease((time - 7.6) / 1.4));
    const gleam = clamp01((time - 3.1) / 1.4);
    const shine = clamp01((time - 3.3) / 1.1);
    const sway = Math.sin(time * 1.3) * 0.6 * (1 - rise);
    const card = { y: 262 * (1 - rise) - 244 };
    // The torn strip whips up and away into the flies, fluttering as it goes.
    const flight = clamp01((time - 1.15) / 3.2);
    const strip = {
      x: ENVELOPE_AT.x - ease(flight) * 330 - Math.sin(flight * 9) * 16,
      y: ENVELOPE_AT.y - 143 - ease(flight) * 420,
      turn: -flight * 50 + Math.sin(time * 6) * 9,
      curl: time * 5,
      scale: 1 - flight * 0.45,
    };
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: ENVELOPE_AT.x, y: 440 }}
        burstTurn={time * 1.5}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: ENVELOPE_AT.x - 60, y: 520 }, radius: 520 } : { kind: "daylight", window: "right" }}
        ribbon={rise > 0.4 ? "SEALED BEFORE YOU CHOSE" : "REVERSE · SUBTRACT · REVERSE · ADD"}
        billing="Act five · Always 1089 · reverse, subtract, reverse, add"
        title={<FlaringTitle inks={inks} flare={flare} gleam={gleam} time={time} />}
        performer={
          <g>
            {torn > 0 && flight < 1 && (
              <g transform={`translate(${strip.x.toFixed(1)} ${strip.y.toFixed(1)}) rotate(${strip.turn.toFixed(1)}) scale(${strip.scale.toFixed(3)})`}>
                <TornStrip inks={inks} curl={strip.curl} />
              </g>
            )}
            <g transform={`rotate(${sway.toFixed(2)} ${ENVELOPE_AT.x} 0)`}>
              {CORDS.map((dx) => (
                <g key={dx}>
                  <path d={`M${ENVELOPE_AT.x + dx} ${ENVELOPE_AT.y - 100}V200`} stroke={inks.ink} strokeWidth={10} />
                  <path d={`M${ENVELOPE_AT.x + dx} ${ENVELOPE_AT.y - 100}V200`} stroke={inks.gold} strokeWidth={5} strokeDasharray="6 4" />
                </g>
              ))}
              <g transform={`translate(${ENVELOPE_AT.x} ${ENVELOPE_AT.y})`}>
                <SealedEnvelope
                  inks={inks}
                  torn={torn}
                  inside={
                    <g transform={`translate(0 ${card.y.toFixed(1)})`}>
                      <RisingGlow inks={inks} amount={rise} time={time} />
                      <PredictionCard inks={inks} number={String(SUMS.total)} shine={shine} />
                    </g>
                  }
                />
                {CORDS.map((dx) => (
                  <g key={dx}>
                    <circle cx={dx} cy={-100} r={11} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3.4} />
                    <circle cx={dx} cy={-100} r={4.5} fill={inks.ink} />
                  </g>
                ))}
              </g>
            </g>
            {/* The slate stands downstage of the envelope, so the card's light never washes over the sums. */}
            <g transform="translate(590 574)">
              <ChalkSlate
                inks={inks}
                heading="your sums"
                lines={[
                  { text: String(SUMS.larger) },
                  { text: written(SUMS.smaller, 3), sign: "−", rule: "single" },
                  { text: written(SUMS.difference, 3) },
                  { text: written(SUMS.differenceMirror, 3), sign: "+", rule: "single" },
                  { text: String(SUMS.total), strong: true },
                ]}
              />
            </g>
            <Magician variant={variant} pose={breathe(POSES.conjure, time)} x={1318} y={690} scale={0.74} ink={inks.ink} />
          </g>
        }
        air={
          rise > 0 ? (
            <g>
              <g transform={`translate(${ENVELOPE_AT.x} ${ENVELOPE_AT.y + card.y})`}>
                <CardGlints inks={inks} amount={rise} time={time} />
              </g>
              <g transform={`translate(${ENVELOPE_AT.x} ${ENVELOPE_AT.y - 128})`}>
                <PaperFlecks inks={inks} age={time - 1.1} />
              </g>
            </g>
          ) : null
        }
      />
    );
  },
};

/* ---------- 05c (b) Doomsday: the calendar machine's rings spin and click into the answer ---------- */

const MACHINE = { x: 872, y: 650, scale: 0.68 };
const ASKED = { year: 1969, month: 7, day: 20 };
const WORKING = dateWorking(ASKED.year, ASKED.month, ASKED.day);

export const calendarShot: Shot = {
  still: proofTimes(WORKING, STATELY).date + 0.63,
  loop: 11,
  draw({ dark, time, variant }) {
    const inks = inksFor(dark);
    const machine = proofAt(WORKING, time, STATELY);
    const answered = machine.answer !== null;
    return (
      <Stage
        inks={inks}
        dark={dark}
        burst={{ x: MACHINE.x, y: 340 }}
        burstTurn={time * 1.5}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: MACHINE.x + 60, y: 600 }, radius: 520 } : { kind: "daylight" }}
        ribbon={answered ? "20 JULY 1969 WAS A SUNDAY" : "NAME A DATE · ANY DATE"}
        billing="Act six · Doomsday · any date, its weekday, at once"
        performer={
          <g>
            <CalendarMachine
              inks={inks}
              {...MACHINE}
              {...machine}
              leap={false}
              time={time}
            />
            <Magician
              variant={variant}
              pose={breathe(POSES.showDate, time)}
              x={1226}
              y={700}
              scale={0.74}
              ink={inks.ink}
              raisedLeft={
                <g transform="scale(1.1) translate(-72 84)">
                  <CalendarLeaf inks={inks} {...ASKED} />
                </g>
              }
            />
          </g>
        }
      />
    );
  },
};

export const SHOTS: Record<string, Shot> = {
  envelope: envelopeShot,
  calendar: calendarShot,
  deck: deckShot,
  deal: dealShot,
  twentyone: twentyOneShot,
  undo: undoShot,
  mindcards: mindCardsShot,
  magician: magicianShot,
  lineup: lineupShot,
  boomerang: boomerangShot,
  curtain: curtainShot,
};
