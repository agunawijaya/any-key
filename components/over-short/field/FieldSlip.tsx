"use client";

import { useMemo } from "react";
import type { FieldShot } from "@/lib/over-short/field";
import { correctionWords, type Units } from "@/lib/over-short/words";
import type { Era } from "../eras/types";
import { TelephoneIcon } from "../icons";
import { tellCorrection } from "../play/telling";
import { TellerPicture } from "../play/TellerPicture";
import ui from "../ui.module.css";
import play from "../play/FiringScreen.module.css";

/** The observer's correction as it comes down the line: "Add 150. Right 40." */
export function FieldSlip({ shot, late, era, units, milsHint, hitsLeft }: { shot: FieldShot; late: boolean; era: Era; units: Units; milsHint: boolean; hitsLeft: number }) {
  const finished = era.words.finished;
  const text = late ? "Too late: the column was already across." : shot.report.kind === "target" && shot.report.destroyed && finished ? `Target! ${finished.says}` : correctionWords(shot.report, units, milsHint);
  const telling = useMemo(() => tellCorrection(shot, units, late), [shot, units, late]);
  return (
    <div className={`${ui.slip} ${play.slip}`} role="status" aria-live="assertive" data-call={shot.report.kind}>
      {era.teller && <TellerPicture teller={era.teller} telling={telling} />}
      <p className={ui.kicker}>
        <TelephoneIcon /> {era.words.observer} · round {shot.round}
      </p>
      <p className={play.message}>{text}</p>
      {shot.hit && !shot.destroyed && hitsLeft > 0 && <p className={play.note}>One more on the same spot will finish it.</p>}
      {shot.destroyed && <p className={ui.stamp}>{finished?.stamp ?? "Target destroyed"}</p>}
    </div>
  );
}
