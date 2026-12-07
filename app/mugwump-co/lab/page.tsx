import type { Metadata } from "next";
import { HeroStage } from "@/components/mugwump-co/lab/HeroStage";

export const metadata: Metadata = {
  title: "Mugwump & Co. lab — Any Key",
  description: "The Field Guide's hero frames, painted live, for judging the art.",
  robots: { index: false },
};

type Search = Promise<{ shot?: string; t?: string; night?: string }>;

/** The lab: the hero frames, one at a time. */
export default async function MugwumpCoLabPage({ searchParams }: { searchParams: Search }) {
  const { shot = "ripple", t, night } = await searchParams;
  return <HeroStage shot={shot} frozen={t ?? null} night={night === undefined ? null : night === "1"} />;
}
