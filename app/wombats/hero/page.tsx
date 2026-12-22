import type { Metadata } from "next";
import { HeroStage } from "@/components/wombats/lab/HeroStage";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Wombats hero frames — Any Key",
  description: "Staged moments of the real game screen, for judging the art.",
  robots: { index: false },
};

type Search = Promise<{ shot?: string; seed?: string }>;

/** `?shot=primary-story | middle-diagram | walk | solution | inventory | menu | words`, `?seed=` for other numbers. */
export default async function WombatsHeroPage({ searchParams }: { searchParams: Search }) {
  const { shot = "primary-story", seed = "hero-1" } = await searchParams;
  return <HeroStage docs={await loadProgramDocs("wombats")} shot={shot} seed={seed} />;
}
