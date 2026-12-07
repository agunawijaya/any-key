import type { Metadata } from "next";
import { HeroStage } from "@/components/mugwump-co/lab/HeroStage";
import { WorldStage } from "@/components/mugwump-co/lab/WorldStage";

export const metadata: Metadata = {
  title: "Mugwump & Co. lab — Any Key",
  description: "The worlds' hero frames, painted live, for judging the art.",
  robots: { index: false },
};

type Search = Promise<{ shot?: string; t?: string; night?: string; world?: string }>;

/** The lab: the hero frames, one at a time. `?world=` picks a newer world's staged hunts. */
export default async function MugwumpCoLabPage({ searchParams }: { searchParams: Search }) {
  const { shot = "ripple", t, night, world } = await searchParams;
  const nightChoice = night === undefined ? null : night === "1";
  if (world) return <WorldStage world={world} shot={shot} frozen={t ?? null} night={nightChoice} />;
  return <HeroStage shot={shot} frozen={t ?? null} night={nightChoice} />;
}
