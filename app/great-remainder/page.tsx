import type { Metadata } from "next";
import { GreatRemainder } from "@/components/great-remainder/GreatRemainder";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "The Great Remainder — Any Key",
  description: "A stage magician reads your mind with remainders, then shows you how. Seven tricks, a mind duel and a riddle every day.",
};

export default async function GreatRemainderPage() {
  return <GreatRemainder docs={await loadProgramDocs("great-remainder")} />;
}
