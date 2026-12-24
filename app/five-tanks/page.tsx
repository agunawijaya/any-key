import type { Metadata } from "next";
import { FiveTanks } from "@/components/five-tanks/FiveTanks";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Five Tanks — Any Key",
  description: "Five tanks a side, one keyboard, a battlefield the size of a tabletop. A user-group tank duel, reborn.",
};

export default async function FiveTanksPage() {
  return <FiveTanks docs={await loadProgramDocs("five-tanks")} />;
}
