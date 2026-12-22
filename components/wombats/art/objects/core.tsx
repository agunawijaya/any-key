import { Dot, Ground, Ink, Shine, Wash, PIGMENT } from "../ink";
import type { ObjectArtMap } from "./types";

/*
 * The first few things in the book, drawn as the pattern for the rest: the
 * wombat (the book's mascot), an apple, a snail, and the gift box a word the
 * library doesn't know arrives in. Each sits in a 100 × 100 box on y = 94,
 * wash first, ink over it, highlights last.
 */

export const CORE_OBJECTS: ObjectArtMap = {
  wombat: () => (
    <>
      <Ground rx={38} />
      {/* A low barrel of a body; the rump is round, the back nearly flat. */}
      <Wash color="brown" d="M10 80c-3-14 4-28 20-33 14-5 34-5 46-1 8 3 12 8 13 14l-2 20c-1 7-6 10-14 10H24c-8 0-13-3-14-10z" />
      <Wash color="stone" opacity={0.55} pool={false} d="M24 87c12 3 34 3 50-1-4-6-15-8-26-8-11 0-20 3-24 9z" />
      <Ink d="M10 80c-3-14 4-28 20-33 14-5 34-5 46-1" />
      <Ink d="M75 90H24c-8 0-13-3-14-10" />
      {/* The head: broad and flat-topped, as wide as the shoulders, with a blunt square nose. */}
      <Wash color="brown" d="M62 52c4-8 14-11 24-9 8 2 12 8 12 16 0 6-1 11-5 14-5 4-13 5-20 3-7-2-12-7-12-14 0-4 0-7 1-10z" />
      <Wash color="sienna" opacity={0.35} pool={false} d="M70 66c4 4 12 5 19 3-3-4-12-6-19-3z" />
      <Ink d="M62 52c4-8 14-11 24-9 8 2 12 8 12 16 0 6-1 11-5 14-5 4-13 5-20 3-7-2-12-7-12-14" />
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M90 51c4-1 8 0 8 4v5c0 2-2 3-4 3h-4c-2 0-3-2-3-4v-4c0-2 1-4 3-4z" />
      <Ink d="M91 66c2 1 4 1 6 0" width={1.3} />
      {/* Small round ears set high and wide. */}
      <Wash color="brown" d="M66 46c-3-5-2-10 2-10 3 0 5 3 5 7zM76 43c-1-5 1-9 5-8 3 1 3 5 1 9z" />
      <Wash color="rose" opacity={0.55} pool={false} shift={0} d="M67.5 44c-1-3 0-5 1.5-5 1.5 0 2.5 2 2.5 4zM78 42c0-3 1-5 3-4.5 1.5.5 1.5 3 .5 5z" />
      <Ink d="M66 46c-3-5-2-10 2-10 3 0 5 3 5 7M76 43c-1-5 1-9 5-8 3 1 3 5 1 9" width={1.5} />
      {/* Short, strong legs with pale claws, the front pair set under the chest. */}
      <Wash color="brown" d="M20 85c-1 5 0 9 6 9s6-4 5-9zM64 85c0 5 1 9 6 9s6-4 5-9z" />
      <Ink d="M20 85c-1 5 0 9 6 9s6-4 5-9M64 85c0 5 1 9 6 9s6-4 5-9" width={1.5} />
      <Ink d="M23 93.5v1.4M26 93.5v1.4M29 93.5v1.4M67 93.5v1.4M70 93.5v1.4M73 93.5v1.4" width={1.1} strokeOpacity={0.7} />
      {/* Fur: short strokes, sparse, following the barrel. */}
      <Ink d="M24 55l3-2.5M37 50l3-2.5M50 49l3-2.5M30 64l3-2.5M44 60l3-2.5M18 70l3-2.5M56 63l2.5-2.5M76 51l2-2M84 49l2-2" width={1} strokeOpacity={0.5} />
      <g className="wb-blink">
        <Dot x={83} y={54} r={1.7} />
      </g>
    </>
  ),

  apple: () => (
    <>
      <Ground rx={24} />
      <Wash color="red" d="M50 34c-8-6-24-6-30 8-6 13-1 33 10 44 6 6 14 7 20 3 6 4 14 3 20-3 11-11 16-31 10-44-6-14-22-14-30-8z" />
      <Wash color="rose" opacity={0.5} pool={false} d="M26 46c-3 8-1 19 5 28 2-10 2-20-5-28z" />
      <Ink d="M50 34c-8-6-24-6-30 8-6 13-1 33 10 44 6 6 14 7 20 3 6 4 14 3 20-3 11-11 16-31 10-44-6-14-22-14-30-8" />
      <Ink d="M50 36c1-8 3-14 7-18" width={2.6} />
      <Wash color="green" d="M55 25c5-8 15-10 22-6-4 8-13 11-22 6z" />
      <Ink d="M55 25c5-8 15-10 22-6-4 8-13 11-22 6M57 24c6-2 11-3 15-4" width={1.6} />
      <Shine d="M31 44c-3 4-4 9-3 13" />
    </>
  ),

  snail: () => (
    <>
      <Ground rx={34} />
      {/* The foot, long and low, with its stalked eyes reaching forward. */}
      <Wash color="sap" opacity={0.75} d="M10 90c4-6 12-8 22-8h44c8 0 12-6 13-14 1-5 5-7 8-4 2 3 1 8-1 12-3 8-9 14-20 14H14c-3 0-5 0-4 0z" />
      <Ink d="M10 90c4-6 12-8 22-8h44c8 0 12-6 13-14 1-5 5-7 8-4 2 3 1 8-1 12-3 8-9 14-20 14H12" />
      <g className="wb-sway-slow">
        <Ink d="M88 66c0-7-1-12-3-16M93 66c1-7 3-11 6-14" width={1.6} />
        <Dot x={85} y={49} r={2.4} />
        <Dot x={99} y={51} r={2.4} />
      </g>
      {/* The shell: a spiral laid in ochre and sienna. */}
      <Wash color="ochre" d="M28 82c-8-10-6-28 8-36 14-8 32-4 38 10 5 12-1 26-14 28H28z" />
      <Wash color="sienna" opacity={0.55} pool={false} d="M40 76c-6-6-5-17 3-21 8-4 17 0 18 8 1 7-5 12-12 11" />
      <Ink d="M28 82c-8-10-6-28 8-36 14-8 32-4 38 10 5 12-1 26-14 28H28" />
      <Ink d="M60 84c9-2 13-11 10-19-3-9-14-13-23-9-9 4-11 15-6 21 4 5 12 6 16 1 4-4 3-11-2-13-4-2-9 1-8 5" width={1.8} />
      <Shine d="M38 52c4-3 9-4 13-3" />
    </>
  ),

  gift: ({ label }) => (
    <>
      <Ground rx={30} />
      <Wash color="teal" d="M20 50h60v41c0 2-1 3-3 3H23c-2 0-3-1-3-3z" />
      <Wash color="sky" opacity={0.8} d="M16 38h68v13H16z" />
      <Wash color="lemon" pool={false} d="M45 38h10v56H45z" />
      <Ink d="M20 51v40c0 2 1 3 3 3h54c2 0 3-1 3-3V51M16 38h68v13H16zM45 38v56M55 38v56" />
      {/* The bow, two loops and two tails. */}
      <Wash color="lemon" d="M50 38c-8-10-20-12-21-5-1 6 12 7 21 5zM50 38c8-10 20-12 21-5 1 6-12 7-21 5z" />
      <Ink d="M50 38c-8-10-20-12-21-5-1 6 12 7 21 5zM50 38c8-10 20-12 21-5 1 6-12 7-21 5zM50 38c-2 5-5 9-9 11M50 38c2 5 5 9 9 11" width={1.8} />
      {/* The tag, swinging on its string, with the word the player gave. */}
      <g className="wb-sway">
        <Ink d="M71 50c4 6 8 9 12 10" width={1.2} />
        <path d="M76 56l20 5-3.5 13-20-5z" fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.4} strokeLinejoin="round" />
        {label && (
          <text x={84.5} y={67.5} fontSize={label.length > 8 ? 4.2 : 5.4} textAnchor="middle" fill={PIGMENT.ink} transform="rotate(16 86 67)" style={{ fontFamily: "var(--wb-hand), cursive" }}>
            {label.length > 14 ? `${label.slice(0, 13)}…` : label}
          </text>
        )}
      </g>
    </>
  ),
};
