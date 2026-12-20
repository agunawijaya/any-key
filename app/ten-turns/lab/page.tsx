import type { Metadata } from "next";
import { LifelineHero } from "@/components/ten-turns/lab/LifelineHero";
import type { StyleId } from "@/components/ten-turns/styles/style";

export const metadata: Metadata = {
  title: "Ten Turns in the Pit lab — Any Key",
  description: "Hero frames, painted live, for judging the art.",
  robots: { index: false },
};

type Search = Promise<{ shot?: string; t?: string; night?: string; style?: string }>;

const STYLE_IDS: StyleId[] = ["storybook", "arena", "graph-paper", "lab"];

/** The lab: hero frames one at a time, in any style (`?style=arena|graph-paper|lab`). */
export default async function TenTurnsLabPage({ searchParams }: { searchParams: Search }) {
  const { shot = "walk", t, night, style } = await searchParams;
  return <LifelineHero shot={shot} frozen={t === undefined ? null : Number(t)} night={night === undefined ? null : night === "1"} style={STYLE_IDS.find((s) => s === style)} />;
}
