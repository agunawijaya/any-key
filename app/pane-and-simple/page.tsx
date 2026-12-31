import type { Metadata } from "next";
import { PaneAndSimple } from "@/components/pane-and-simple/PaneAndSimple";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Pane & Simple — Any Key",
  description: "A marble that never stops, two keys, and stained glass that rings when it is struck. A New Year's Day program from 1982, reborn.",
};

export default async function PaneAndSimplePage() {
  return <PaneAndSimple docs={await loadProgramDocs("pane-and-simple")} />;
}
