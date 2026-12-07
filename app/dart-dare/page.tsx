import type { Metadata } from "next";
import { DartDare } from "@/components/dart-dare/DartDare";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Dart Dare — Any Key",
  description: "Three throws, one average, a lot of nerve. Darts at a lantern-lit festival, with friends on one screen or against rivals who each have their own idea of risk.",
};

export default async function DartDarePage() {
  return <DartDare docs={await loadProgramDocs("dart-dare")} />;
}
