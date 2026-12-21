import type { Metadata } from "next";
import { HoldTheHill } from "@/components/hold-the-hill/HoldTheHill";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Hold the Hill — Any Key",
  description: "Two field guns, one hill, and the men are leaving. A 1982 artillery duel, reborn.",
};

export default async function HoldTheHillPage() {
  return <HoldTheHill docs={await loadProgramDocs("hold-the-hill")} />;
}
