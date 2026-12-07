import type { Metadata } from "next";
import { MugwumpCo } from "@/components/mugwump-co/MugwumpCo";
import { loadProgramDocs } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Mugwump & Co. — Any Key",
  description: "Something's hiding. Several somethings. Toss pebbles, plant a weathervane and fill a naturalist's journal with shy creatures from the earliest computer games.",
};

export default async function MugwumpCoPage() {
  return <MugwumpCo docs={await loadProgramDocs("mugwump-co")} />;
}
