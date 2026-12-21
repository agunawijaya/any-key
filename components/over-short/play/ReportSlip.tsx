"use client";

import { useMemo } from "react";
import type { Engagement, Shot } from "@/lib/over-short/engagement";
import { spokenReport, type Units } from "@/lib/over-short/words";
import type { Era } from "../eras/types";
import { TelephoneIcon } from "../icons";
import { tellReport } from "./telling";
import { TellerPicture } from "./TellerPicture";
import ui from "../ui.module.css";
import styles from "./FiringScreen.module.css";

/** The observer's report as it comes down the line: a slip torn from the message pad. */
export function ReportSlip({ shot, late, engagement, era, units }: { shot: Shot; late: boolean; engagement: Engagement; era: Era; units: Units }) {
  const target = engagement.targets[shot.target];
  const finished = era.words.finished;
  const text = late ? "Too late. Time was up before it came down." : shot.destroyed && finished ? `Direct hit. ${finished.says}` : spokenReport(shot.report, units, shot.destroyed);
  const further = target.hits > 1 && shot.hit && !shot.destroyed;
  const telling = useMemo(() => tellReport(shot, units, late), [shot, units, late]);
  return (
    <div className={`${ui.slip} ${styles.slip}`} role="status" aria-live="assertive" data-call={shot.report.call}>
      {era.teller && <TellerPicture teller={era.teller} telling={telling} />}
      <p className={ui.kicker}>
        <TelephoneIcon /> {era.words.observer} · round {shot.round}
      </p>
      <p className={styles.message}>{text}</p>
      {further && <p className={styles.note}>One more on the same spot will finish it.</p>}
      {shot.destroyed && <p className={ui.stamp}>{finished?.stamp ?? "Target destroyed"}</p>}
    </div>
  );
}
