import type { Metadata } from "next";
import { HeroStage } from "@/components/great-remainder/hero/HeroStage";

export const metadata: Metadata = {
  title: "The Great Remainder hero frames — Any Key",
  description: "The poster stage, the magicians and the gear machine, one moment at a time.",
  robots: { index: false },
};

/** The hero frames, for judging the art before the game is built around it. */
export default function GreatRemainderLabPage() {
  return <HeroStage />;
}
