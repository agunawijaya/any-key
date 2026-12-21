"use client";

import { ShareButton } from "@/components/kit/ShareButton";
import type { PlayContext } from "@/lib/sol-y-sombra/awards";
import type { EventReport, Outcome } from "@/lib/sol-y-sombra/career";
import { dailyShare } from "@/lib/sol-y-sombra/daily";
import { goalLine, TIER_NAMES } from "@/lib/sol-y-sombra/season";
import panel from "../panel.module.css";
import styles from "./play.module.css";

/*
 * What the results add for a Career event (the goal, the reputation, the
 * crews and the poster it brings, the table against the rivals) and for
 * the Daily (the day's line, ready to share).
 */

const measureOf = (outcome: Outcome, value: number) =>
  outcome.tradition === "recortes" ? `${value.toFixed(1)} from the jury` : outcome.tradition === "course-camarguaise" ? `${value} points` : `the crowd at ${value.toFixed(1)}`;

export function ContextResults({
  context,
  outcome,
  report,
  rivals,
  dailyLine,
}: {
  context: PlayContext;
  outcome: Outcome | null;
  report: EventReport | null;
  rivals: { name: string; result: number }[];
  dailyLine: string | null;
}) {
  if (!outcome) return null;
  if (context.mode === "daily" && dailyLine) {
    return (
      <div className={styles.contextResults}>
        <p className={panel.kicker}>Daily #{context.daily.number}</p>
        <p>{dailyLine}</p>
        <ShareButton text={dailyShare(context.daily.number, dailyLine)} label="Share the day" className={panel.secondary} />
      </div>
    );
  }
  if (context.mode !== "career" || !report) return null;
  const event = context.event;
  const goal = event.goals[outcome.tradition];
  return (
    <div className={styles.contextResults}>
      <p className={panel.kicker}>
        {event.name} · {goal ? goalLine(goal, event) : ""}
      </p>
      <p>
        <strong>{report.met ? "Goal met." : "Not this time."}</strong> {report.gained > 0 ? `+${report.gained} reputation` : "No new reputation"} · {report.reputation} in all.
      </p>
      {rivals.length > 0 && (
        <ol className={styles.table}>
          {[{ name: "You", result: outcome.measure, you: true }, ...rivals.map((r) => ({ ...r, you: false }))]
            .sort((a, b) => b.result - a.result)
            .map((row) => (
              <li key={row.name} data-you={row.you || undefined}>
                <span>{row.name}</span>
                <strong>{measureOf(outcome, row.result)}</strong>
              </li>
            ))}
        </ol>
      )}
      {report.opened && (
        <p>
          <strong>{TIER_NAMES[report.opened].name}</strong> open to you now.
        </p>
      )}
      {report.newCrews.length > 0 && <p>Ready to work with you: {report.newCrews.join(", ")}.</p>}
      {report.poster && <p>A new poster for your wall.</p>}
    </div>
  );
}
