import type { Metadata } from "next";
import { LifelineHero } from "@/components/ten-turns/lab/LifelineHero";

export const metadata: Metadata = {
  title: "Ten Turns in the Pit lab — Any Key",
  description: "Hero frames, painted live, for judging the art.",
  robots: { index: false },
};

type Search = Promise<{ shot?: string; t?: string; night?: string }>;

/** The lab: Lifeline's and the Arena's hero frames, one at a time. */
export default async function TenTurnsLabPage({ searchParams }: { searchParams: Search }) {
  const { shot = "walk", t, night } = await searchParams;
  return <LifelineHero shot={shot} frozen={t === undefined ? null : Number(t)} night={night === undefined ? null : night === "1"} />;
}
