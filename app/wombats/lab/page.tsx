import type { Metadata } from "next";
import { DiagramsLab } from "@/components/wombats/lab/DiagramsLab";
import { ObjectsLab } from "@/components/wombats/lab/ObjectsLab";
import { PeopleLab } from "@/components/wombats/lab/PeopleLab";
import { PropsLab } from "@/components/wombats/lab/PropsLab";
import { StoriesLab } from "@/components/wombats/lab/StoriesLab";

export const metadata: Metadata = {
  title: "Wombats lab — Any Key",
  description: "The book's object library, drawn by day and by lamp, for judging the art.",
  robots: { index: false },
};

type Search = Promise<{ only?: string; still?: string; sheet?: string }>;

/**
 * `?only=wombat,apple` or `?only=pre` narrows the sheet; `?still=1` stops the idle motion for screenshots;
 * `?sheet=people` shows the people instead of the objects, `?sheet=props` the story props, `?sheet=diagrams` the diagrams,
 * `?sheet=stories` each High School and University generator's diagram beside its story.
 */
export default async function WombatsLabPage({ searchParams }: { searchParams: Search }) {
  const { only, still, sheet } = await searchParams;
  if (sheet === "people") return <PeopleLab still={still === "1"} />;
  if (sheet === "props") return <PropsLab only={only} />;
  if (sheet === "diagrams") return <DiagramsLab only={only} />;
  if (sheet === "stories") return <StoriesLab only={only} />;
  return <ObjectsLab only={only} still={still === "1"} />;
}
