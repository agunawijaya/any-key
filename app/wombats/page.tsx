import type { Metadata } from "next";
import { Wombats } from "@/components/wombats/Wombats";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Wombats & Other Problems — Any Key",
  description: "A storybook that writes maths problems with you: your names, your things, and a walk through every step. A 1981 program, reborn.",
};

export default async function WombatsPage() {
  return <Wombats docs={await loadProgramDocs("wombats")} />;
}
