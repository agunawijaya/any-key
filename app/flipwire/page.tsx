import type { Metadata } from "next";
import { Flipwire } from "@/components/flipwire/Flipwire";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Flipwire — Any Key",
  description: "Every switch is wired to a secret. Work out the hidden wiring and light every lamp.",
};

export default async function FlipwirePage() {
  return <Flipwire docs={await loadProgramDocs("flipwire")} />;
}
