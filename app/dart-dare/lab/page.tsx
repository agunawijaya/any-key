import type { Metadata } from "next";
import { LabPage } from "@/components/dart-dare/lab/LabPage";

export const metadata: Metadata = {
  title: "Dart Dare meter lab — Any Key",
  description: "The throw meter on a plain board, and the hero frames at the Lantern Festival.",
  robots: { index: false },
};

/** The meter prototype and the hero frames: `?shot=flight|bullseye|win` (with `&t=still` for the frame). */
export default function DartDareLabPage() {
  return <LabPage />;
}
