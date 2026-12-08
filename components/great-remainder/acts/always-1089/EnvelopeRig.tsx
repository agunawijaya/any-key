import { leadingZeros, trickSteps, written, type TrickSteps } from "@/lib/great-remainder/always-1089";
import { CardGlints, ChalkSlate, ENVELOPE, PaperFlecks, PredictionCard, RisingGlow, SealedEnvelope, TornStrip, type SlateLine } from "../../art/Envelope";
import type { Inks } from "../../art/inks";
import { FlaringTitle } from "../../art/TitleFlare";

/*
 * Always 1089 on stage: the envelope hanging on its two gold cords from the
 * moment the curtain rises, the slate where the player's sums are chalked up,
 * and the opening: the top edge tears away, the prediction card rises in gold
 * and the poster's lettering flares. Every screen of the act draws from here.
 */

export const ENVELOPE_AT = { x: 972, y: 676 };
export const SLATE_AT = { x: 590, y: 574 };
export const MAGICIAN_AT = { x: 1318, y: 690, scale: 0.74 };
const CORDS = [-232, 232];

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** How far the opening has got, `seconds` after it began; null while the envelope is still sealed. */
export function openingAt(seconds: number | null) {
  if (seconds === null) return { torn: 0, rise: 0, flare: 0, gleam: 0, shine: 0, flight: 0, flecks: -1 };
  return {
    torn: clamp01((seconds - 0.1) / 0.18),
    rise: ease((seconds - 0.5) / 1.9),
    flare: ease((seconds - 1.9) / 0.6) * (1 - 0.45 * ease((seconds - 6) / 1.5)),
    gleam: clamp01((seconds - 2.1) / 1.4),
    shine: clamp01((seconds - 2.3) / 1.1),
    flight: clamp01((seconds - 0.15) / 3.2),
    flecks: seconds - 0.1,
  };
}

/** When the card has finished rising, in seconds from the start of the opening. */
export const OPENED_AFTER = 2.6;

/** The envelope on its cords, the strip flying off and the card rising out of it. Drawn upstage. */
export function HangingEnvelope({ inks, time, opening, number }: { inks: Inks; time: number; opening: ReturnType<typeof openingAt>; number: string }) {
  const { torn, rise, shine, flight } = opening;
  const sway = Math.sin(time * 1.3) * 0.6 * (1 - rise);
  const cardY = 262 * (1 - rise) - 244;
  const strip = {
    x: ENVELOPE_AT.x - ease(flight) * 330 - Math.sin(flight * 9) * 16,
    y: ENVELOPE_AT.y - 143 - ease(flight) * 420,
    turn: -flight * 50 + Math.sin(time * 6) * 9,
    scale: 1 - flight * 0.45,
  };
  return (
    <g>
      {torn > 0 && flight < 1 && (
        <g transform={`translate(${strip.x.toFixed(1)} ${strip.y.toFixed(1)}) rotate(${strip.turn.toFixed(1)}) scale(${strip.scale.toFixed(3)})`}>
          <TornStrip inks={inks} curl={time * 5} />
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
              torn > 0 ? (
                <g transform={`translate(0 ${cardY.toFixed(1)})`}>
                  <RisingGlow inks={inks} amount={rise} time={time} />
                  <PredictionCard inks={inks} number={number} shine={shine} />
                </g>
              ) : null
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
    </g>
  );
}

/** Glints round the risen card and the scraps of the tear, in the air over everything. */
export function OpeningAir({ inks, time, opening }: { inks: Inks; time: number; opening: ReturnType<typeof openingAt> }) {
  if (opening.torn <= 0) return null;
  const cardY = 262 * (1 - opening.rise) - 244;
  return (
    <g>
      <g transform={`translate(${ENVELOPE_AT.x} ${ENVELOPE_AT.y + cardY})`}>
        <CardGlints inks={inks} amount={opening.rise} time={time} />
      </g>
      <g transform={`translate(${ENVELOPE_AT.x} ${ENVELOPE_AT.y - ENVELOPE.h / 2 + ENVELOPE.tear})`}>
        <PaperFlecks inks={inks} age={opening.flecks} />
      </g>
    </g>
  );
}

/** The poster's title, flaring as the card rises; nothing while the envelope is sealed. */
export const openingTitle = (inks: Inks, time: number, opening: ReturnType<typeof openingAt>) =>
  opening.flare > 0 ? <FlaringTitle inks={inks} flare={opening.flare} gleam={opening.gleam} time={time} /> : undefined;

/** One number for the slate, always three digits, its leading zeros in fainter chalk. */
const chalked = (n: number, extra: Partial<SlateLine> = {}): SlateLine => ({ text: written(n, 3), faint: leadingZeros(n, 3), ...extra });

/**
 * The slate after `lines` of the sums are done: the number, its reverse, the
 * subtraction (larger on top), the difference reversed, the total.
 */
export function slateLines(steps: TrickSteps, lines: number): SlateLine[] {
  if (lines <= 0) return [];
  if (lines === 1) return [chalked(steps.start)];
  if (lines === 2) return [chalked(steps.start), chalked(steps.mirror)];
  const out = [chalked(steps.larger), chalked(steps.smaller, { sign: "−", rule: "single" }), chalked(steps.difference)];
  if (lines >= 4) out.push(chalked(steps.differenceMirror, { sign: "+", rule: "single" }));
  if (lines >= 5) out.push({ text: String(steps.total), strong: true });
  return out;
}

/** The slate on its easel, downstage left. */
export function SumsSlate({ inks, start, lines }: { inks: Inks; start: number | null; lines: number }) {
  const steps = start === null ? null : trickSteps(start, 3);
  return (
    <g transform={`translate(${SLATE_AT.x} ${SLATE_AT.y})`}>
      <ChalkSlate inks={inks} heading="your sums" rows={5} lines={steps ? slateLines(steps, lines) : []} />
    </g>
  );
}
