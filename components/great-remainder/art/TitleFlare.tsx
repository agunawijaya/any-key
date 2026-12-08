import { useId } from "react";
import { FONT_STACKS } from "../fonts";
import { glint } from "./geometry";
import type { Inks } from "./inks";
import { ShowTitle } from "./Stage";

/*
 * The poster's own lettering catching the light of a trick: rays fan out
 * behind the arched title, the letters glow at their edges, and a gleam runs
 * along them left to right. Passed to `Stage` as its `title`.
 */

const TITLE = "THE GREAT REMAINDER";
const TITLE_ARC = "M250 218Q960 92 1670 218";

/** `flare` 0 to 1 is how bright; `gleam` 0 to 1 is how far the gleam has run along the letters. */
export function FlaringTitle({ inks, flare, gleam, time }: { inks: Inks; flare: number; gleam: number; time: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const sweep = 180 + gleam * 1560;
  return (
    <g>
      <defs>
        <path id={`${uid}arc`} d={TITLE_ARC} />
        <linearGradient id={`${uid}gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={inks.goldLight} />
          <stop offset="0.6" stopColor={inks.gold} />
          <stop offset="1" stopColor={inks.goldShade} />
        </linearGradient>
        {/* The rays stay on the poster's top band, above the arch, inside the border. */}
        <clipPath id={`${uid}sky`}>
          <rect x={40} y={40} width={1840} height={190} />
        </clipPath>
        <clipPath id={`${uid}band`}>
          <path d={`M${sweep - 70} 40L${sweep + 40} 40L${sweep - 30} 260L${sweep - 140} 260Z`} />
        </clipPath>
      </defs>
      {flare > 0 && (
        <g opacity={flare}>
          <path d={TITLE_RAYS} fill={inks.gold} opacity={inks.haloRays * 0.55} clipPath={`url(#${uid}sky)`} />
          <TitleText uid={uid} fill="none" stroke={inks.goldLight} strokeWidth={16} opacity={0.75} />
        </g>
      )}
      <ShowTitle inks={inks} />
      {flare > 0 && (
        <g opacity={flare}>
          <TitleText uid={uid} fill={`url(#${uid}gold)`} stroke={inks.ink} strokeWidth={3} opacity={1} />
          {gleam > 0 && gleam < 1 && (
            <g clipPath={`url(#${uid}band)`}>
              <TitleText uid={uid} fill="#fffbe8" stroke="none" strokeWidth={0} opacity={0.9} />
            </g>
          )}
          {[
            [330, 178, 26],
            [760, 104, 20],
            [1210, 112, 24],
            [1600, 180, 22],
            [980, 88, 14],
          ].map(([x, y, r], i) => (
            <path key={i} d={glint(x, y, r * (0.75 + 0.25 * Math.sin(time * 4 + i * 2)))} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.2} />
          ))}
        </g>
      )}
    </g>
  );
}

/** Thin rays fanning up from behind the keystone, as a second printing plate of gold would lay them. */
const TITLE_RAYS = titleRays();

function titleRays() {
  const centre = { x: 960, y: 250 };
  const count = 30;
  // From a little above the horizon on one side to the same on the other, so no ray lies flat along the arch.
  const from = Math.PI * 1.1;
  const span = Math.PI * 0.8;
  let d = "";
  for (let i = 0; i < count; i++) {
    const a0 = from + (i / count) * span;
    const a1 = a0 + span / count / 2.6;
    const reach = i % 2 === 0 ? 760 : 560;
    d += `M${centre.x} ${centre.y}L${(centre.x + Math.cos(a0) * reach).toFixed(1)} ${(centre.y + Math.sin(a0) * reach).toFixed(1)}L${(centre.x + Math.cos(a1) * reach).toFixed(1)} ${(centre.y + Math.sin(a1) * reach).toFixed(1)}Z`;
  }
  return d;
}

function TitleText({ uid, fill, stroke, strokeWidth, opacity }: { uid: string; fill: string; stroke: string; strokeWidth: number; opacity: number }) {
  return (
    <text
      fontFamily={FONT_STACKS.headline}
      fontSize={96}
      letterSpacing={6}
      textAnchor="middle"
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      paintOrder="stroke"
      opacity={opacity}
    >
      <textPath href={`#${uid}arc`} startOffset="50%">
        {TITLE}
      </textPath>
    </text>
  );
}
