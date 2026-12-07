import type { RivalId } from "@/lib/dart-dare/match";
import { RIVALS } from "@/lib/dart-dare/rivals";

/*
 * The rivals' faces, drawn as friendly round portraits. Each wears one thing
 * that says how it plays: Daredevil's goggles pushed up, Steady's round
 * glasses, Wildcard's star clip in a cloud of curls, Clutch's visor and its
 * pencil behind the ear. Moods follow the last dart.
 */

export type Mood = "calm" | "happy" | "glum";

const SKIN: Record<RivalId, string> = { daredevil: "#d9956a", steady: "#8a5a3c", wildcard: "#f0c39c", clutch: "#b77a52" };
const HAIR: Record<RivalId, string> = { daredevil: "#2b1a14", steady: "#d9d2c5", wildcard: "#6b3fa0", clutch: "#1f1a2e" };

function Mouth({ mood }: { mood: Mood }) {
  if (mood === "happy") return <path d="M38 62q12 11 24 0" fill="#7a2b22" stroke="#4a1a14" strokeWidth={2} />;
  if (mood === "glum") return <path d="M40 66q10-7 20 0" fill="none" stroke="#4a1a14" strokeWidth={3} strokeLinecap="round" />;
  return <path d="M40 63q10 5 20 0" fill="none" stroke="#4a1a14" strokeWidth={3} strokeLinecap="round" />;
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === "happy")
    return (
      <g fill="none" stroke="#2a1a12" strokeWidth={3} strokeLinecap="round">
        <path d="M33 47q5-5 10 0M57 47q5-5 10 0" />
      </g>
    );
  return (
    <g fill="#2a1a12">
      <circle cx="38" cy="47" r={mood === "glum" ? 3 : 3.6} />
      <circle cx="62" cy="47" r={mood === "glum" ? 3 : 3.6} />
    </g>
  );
}

function Features({ id }: { id: RivalId }) {
  switch (id) {
    case "daredevil":
      return (
        <g>
          {/* Goggles pushed up on the forehead, a strap round the head. */}
          <path d="M16 34q34-12 68 0" stroke="#3a2a22" strokeWidth={5} fill="none" />
          <circle cx="38" cy="31" r="9" fill="#9fd3ee" stroke="#3a2a22" strokeWidth={4} />
          <circle cx="62" cy="31" r="9" fill="#9fd3ee" stroke="#3a2a22" strokeWidth={4} />
          <path d="M34 28l5-3M58 28l5-3" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case "steady":
      return (
        <g fill="none" stroke="#2c2c34" strokeWidth={2.6}>
          <circle cx="38" cy="47" r="8.5" />
          <circle cx="62" cy="47" r="8.5" />
          <path d="M46.5 47h7" />
        </g>
      );
    case "wildcard":
      return (
        <path
          d="M77 26l2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.8 2.7 1-5.3-4-3.7 5.4-.6z"
          fill="#ffd34d"
          stroke="#a8791a"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      );
    case "clutch":
      return (
        <g>
          {/* A green-tinted visor and a pencil behind the ear. */}
          <path d="M14 33q36-16 72 0l-6 7q-30-10-60 0z" fill="#2f8f6a" opacity={0.92} />
          <path d="M14 33q36-16 72 0" stroke="#1d5c44" strokeWidth={3} fill="none" />
          <path d="M82 44l10-16" stroke="#e8b33a" strokeWidth={5} strokeLinecap="round" />
          <path d="M91 30l2-4" stroke="#3a2a22" strokeWidth={5} strokeLinecap="round" />
        </g>
      );
  }
}

function Hair({ id }: { id: RivalId }) {
  const fill = HAIR[id];
  switch (id) {
    case "wildcard":
      return (
        <g fill={fill}>
          {[18, 30, 44, 58, 72, 84].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 22 : 28} r={12} />
          ))}
          <circle cx="14" cy="44" r="10" />
          <circle cx="86" cy="44" r="10" />
        </g>
      );
    case "steady":
      return <path d="M18 40q2-24 32-24t32 24q-8-12-32-12t-32 12z" fill={fill} />;
    case "daredevil":
      return <path d="M16 42q0-30 34-30t34 30q-6-6-14-8 4 6 2 10-8-10-22-12-14 2-22 12-2-4 2-10-8 2-14 8z" fill={fill} />;
    case "clutch":
      return <path d="M17 44q-2-28 33-28t33 28q-6-14-33-14t-33 14z" fill={fill} />;
  }
}

export function RivalFace({ id, mood = "calm", size = 56 }: { id: RivalId; mood?: Mood; size?: number }) {
  const rival = RIVALS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${rival.name}, looking ${mood === "happy" ? "pleased" : mood === "glum" ? "glum" : "calm"}`}>
      <circle cx="50" cy="50" r="48" fill={rival.colour} />
      <path d="M22 96q4-20 28-20t28 20z" fill="rgb(0 0 0 / 0.22)" />
      <ellipse cx="50" cy="50" rx="31" ry="33" fill={SKIN[id]} />
      <Hair id={id} />
      <ellipse cx="29" cy="58" rx="5" ry="3.2" fill="#e5735e" opacity={0.35} />
      <ellipse cx="71" cy="58" rx="5" ry="3.2" fill="#e5735e" opacity={0.35} />
      <Eyes mood={mood} />
      <Features id={id} />
      <Mouth mood={mood} />
    </svg>
  );
}
