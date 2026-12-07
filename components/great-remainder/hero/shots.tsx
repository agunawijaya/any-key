import { Card, CardFan, Dial, Flight, type Arc } from "../art/Props";
import { GearMachine } from "../art/GearMachine";
import { inksFor } from "../art/inks";
import { Magician } from "../art/magician/Magician";
import { POSES, type Pose } from "../art/magician/rig";
import { VARIANTS, type MagicianVariant } from "../art/magician/variants";
import { FONT_STACKS } from "../fonts";
import { Stage } from "../art/Stage";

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

export const SHOTS: Record<string, Shot> = {
  magician: magicianShot,
  lineup: lineupShot,
  boomerang: boomerangShot,
  curtain: curtainShot,
};
