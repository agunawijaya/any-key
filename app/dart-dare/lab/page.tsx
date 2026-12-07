import type { Metadata } from "next";
import { LabPage } from "@/components/dart-dare/lab/LabPage";

export const metadata: Metadata = {
  title: "Dart Dare meter lab — Any Key",
  description: "The throw meter on a plain board, and the hero frames at every venue.",
  robots: { index: false },
};

/**
 * The meter prototype and the hero frames: `?shot=aim|flight|bullseye|win`, with `&venue=` (lantern-festival,
 * rec-room, space-station), `&t=still` or seconds for a frozen frame, and `&reduced` for reduced motion.
 */
export default function DartDareLabPage() {
  return <LabPage />;
}
