"use client";

import { useSyncExternalStore } from "react";
import { HeroStage } from "../hero/HeroStage";
import { MeterLab } from "./MeterLab";

const readSearch = () => window.location.search;
const subscribeNever = () => () => {};

/** Picks the hero stage or the meter lab from the address, after hydration. */
export function LabPage() {
  const search = useSyncExternalStore(subscribeNever, readSearch, () => null);
  if (search === null) return null;
  const params = new URLSearchParams(search);
  const shot = params.get("shot");
  return shot ? <HeroStage shot={shot} venue={params.get("venue") ?? "lantern-festival"} frozen={params.get("t")} reducedMotion={params.has("reduced")} /> : <MeterLab />;
}
