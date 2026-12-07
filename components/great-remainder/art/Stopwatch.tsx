import { FONT_STACKS } from "../fonts";
import { polar } from "./geometry";
import type { Inks } from "./inks";

/*
 * Speed Apprentice's clock: a brass stopwatch the size of a cartwheel, with
 * a red wedge for the time left and the seconds in big figures, and beside
 * it a slate that keeps the score and the run of right answers.
 */

export function Stopwatch({ inks, x, y, scale, left, total, flash }: { inks: Inks; x: number; y: number; scale: number; left: number; total: number; flash: "good" | "bad" | null }) {
  const r = 150;
  const share = Math.max(0, Math.min(1, left / total));
  const end = polar(r - 14, -Math.PI / 2 + share * Math.PI * 2);
  const large = share > 0.5 ? 1 : 0;
  const wedge = share >= 1 ? `M0 ${-(r - 14)}A${r - 14} ${r - 14} 0 1 1 -0.01 ${-(r - 14)}Z` : `M0 0V${-(r - 14)}A${r - 14} ${r - 14} 0 ${large} 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}Z`;
  const hand = polar(r - 26, -Math.PI / 2 + share * Math.PI * 2);
  const ring = flash === "good" ? inks.good : flash === "bad" ? inks.red : inks.goldShade;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-22} y={-r - 52} width={44} height={34} rx={8} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={5} />
      <circle cy={-r - 64} r={20} fill="none" stroke={inks.ink} strokeWidth={14} />
      <circle cy={-r - 64} r={20} fill="none" stroke={inks.brass[1]} strokeWidth={7} />
      <circle r={r + 18} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={6} />
      <circle r={r + 6} fill="none" stroke={ring} strokeWidth={10} />
      <circle r={r} fill={inks.cardFace} stroke={inks.ink} strokeWidth={4} />
      {share > 0 && <path d={wedge} fill={inks.red} opacity={0.2} />}
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const p1 = polar(r - 6, a);
        const p2 = polar(i % 5 === 0 ? r - 26 : r - 16, a);
        return <path key={i} d={`M${p1.x.toFixed(1)} ${p1.y.toFixed(1)}L${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`} stroke={inks.ink} strokeWidth={i % 5 === 0 ? 4 : 1.6} />;
      })}
      <text y={14} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={92} fill={left <= 10 ? inks.red : inks.ink}>
        {Math.ceil(left)}
      </text>
      <path d={`M0 0L${hand.x.toFixed(1)} ${hand.y.toFixed(1)}`} stroke={inks.ink} strokeWidth={8} strokeLinecap="round" />
      <path d={`M0 0L${hand.x.toFixed(1)} ${hand.y.toFixed(1)}`} stroke={inks.red} strokeWidth={4} strokeLinecap="round" />
      <circle r={12} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3} />
    </g>
  );
}

/** A chalk slate on an easel: the round's score and its run of right answers. */
export function ScoreSlate({ inks, x, y, score, streak }: { inks: Inks; x: number; y: number; score: number; streak: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-70 60L-90 200M70 60L90 200M0 60V190" stroke={inks.ink} strokeWidth={12} strokeLinecap="round" />
      <path d="M-70 60L-90 200M70 60L90 200M0 60V190" stroke={inks.floorLight} strokeWidth={6} strokeLinecap="round" />
      <rect x={-110} y={-110} width={220} height={180} rx={12} fill={inks.floor} stroke={inks.ink} strokeWidth={5} />
      <rect x={-96} y={-96} width={192} height={152} rx={6} fill={inks.slate} />
      <text y={-60} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={24} fill={inks.chalk}>
        right answers
      </text>
      <text y={-6} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={62} fill={inks.chalk}>
        {score}
      </text>
      <text y={40} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={22} fill={inks.chalk}>
        {streak > 1 ? `${streak} in a row` : " "}
      </text>
    </g>
  );
}
