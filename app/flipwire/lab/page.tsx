import type { Metadata } from "next";
import { BoardHero } from "@/components/flipwire/lab/BoardHero";
import type { StyleId } from "@/components/flipwire/styles/style";

export const metadata: Metadata = {
  title: "Flipwire lab — Any Key",
  description: "Flipwire's hero frames, drawn live in each style, for judging the art.",
  robots: { index: false },
};

type Search = Promise<{ shot?: string; t?: string; night?: string; style?: string }>;

/** The lab: one hero frame at a time. */
export default async function FlipwireLabPage({ searchParams }: { searchParams: Search }) {
  const { shot = "reveal", t, night, style } = await searchParams;
  return <BoardHero shot={shot} frozen={t === undefined ? null : Number(t)} night={night === undefined ? null : night === "1"} style={(style as StyleId | undefined) ?? "brass"} />;
}
