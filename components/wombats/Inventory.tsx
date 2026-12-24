"use client";

import { Results } from "@/components/kit/Results";
import { prettyWork } from "@/lib/wombats/numbers";
import { ShareButton } from "@/components/kit/ShareButton";
import { dailyShare } from "@/lib/wombats/daily";
import { RUNGS } from "@/lib/wombats/ladder";
import { LEVEL_NAMES } from "@/lib/wombats/registry";
import { standing, tally, type Outcome, type StoryTime } from "@/lib/wombats/session";
import type { Level } from "@/lib/wombats/types";
import styles from "./Inventory.module.css";

/*
 * The inventory, the 1981 program's report card, kept and made kind. It
 * printed a line per problem between two rows of percent signs: the things,
 * the sum and its answer, and a code for where the player went wrong; then
 * right and wrong, the score, and "WELL DONE" over ninety. Here each line
 * says in words how the page went, the frame is a ruled card in the book's
 * ink, and the score keeps the program's arithmetic: right answers against
 * right answers plus every wrong try.
 */

const OUTCOME_TEXT: Record<Outcome, string> = {
  "first-try": "first try",
  "after-tries": "got there",
  "with-walk": "walked through it",
  shown: "shown the way",
};

/** The walk's stages, as the inventory names the one a player tripped on. */
const SLIP_TEXT: Record<string, string> = { know: "the facts", asked: "the question", relation: "which sum", fill: "the numbers", work: "the working" };

type Props = { story: StoryTime; onAgain: () => void; onMenu: () => void; unlocked: string[] };

export function Inventory({ story, onAgain, onMenu, unlocked }: Props) {
  const t = tally(story.records);
  const name = story.words.player;
  const praise = t.praise === "very-well-done" ? `VERY WELL DONE, ${name.toUpperCase()}` : t.praise === "well-done" ? `WELL DONE, ${name.toUpperCase()}` : null;
  const pages = story.records.length;
  const placed = story.mode === "placement" ? RUNGS[story.placement ?? 1].name : null;
  const title = placed ? `You start at ${placed}` : (praise ?? `${name}'s inventory`);
  const kicker = {
    story: `Story Time · ${levelName(standing(story).level)} · ${pages} pages`,
    daily: `Daily Story #${story.daily?.number ?? ""} · ${levelName(story.level)}`,
    placement: `The placement · ${pages} pages`,
    practice: `Practice · ${pages} ${pages === 1 ? "page" : "pages"}`,
  }[story.mode];
  const again = { story: "Another story", daily: "Back to the menu", placement: "Start a story", practice: "Practise more" }[story.mode];
  return (
    <div className={styles.screen}>
      <Results
        title={title}
        tone={t.praise || placed ? "win" : "neutral"}
        kicker={kicker}
        playAgainLabel={again}
        onPlayAgain={onAgain}
        onMenu={onMenu}
        unlocked={{ gameId: "wombats", ids: unlocked }}
        art={<Score score={t.score} />}
      >
        <div className={styles.card}>
          <p className={styles.rule} aria-hidden>
            {"%".repeat(44)}
          </p>
          <ol className={styles.lines}>
            {story.records.map((r, i) => (
              <li key={i} data-outcome={r.outcome}>
                <span className={styles.thing}>{r.title}</span>
                <span className={styles.sum}>{prettyWork(r.sum)}</span>
                <span className={styles.how}>
                  {OUTCOME_TEXT[r.outcome]}
                  {r.wrongTries > 0 && r.outcome !== "shown" ? ` · ${r.wrongTries} ${r.wrongTries === 1 ? "try" : "tries"} before` : ""}
                  {r.hints ? ` · ${r.hints} ${r.hints === 1 ? "hint" : "hints"}` : ""}
                  {r.slips.length ? ` · tripped on ${r.slips.map((slip) => SLIP_TEXT[slip] ?? slip).join(", ")}` : ""}
                </span>
              </li>
            ))}
          </ol>
          <p className={styles.rule} aria-hidden>
            {"%".repeat(44)}
          </p>
          <p className={styles.summary}>
            {name} got <strong>{t.right}</strong> right and <strong>{t.wrong}</strong> wrong along the way, for a score of <strong>{t.score}%</strong>.
            {t.firstTry === pages && pages > 1 ? " Every page right the first time." : t.firstTry ? ` ${t.firstTry} right first time.` : ""}
            {t.walks ? ` The walk helped on ${t.walks} ${t.walks === 1 ? "page" : "pages"}.` : ""}
          </p>
          {story.mode === "daily" && story.daily && (
            <div className={styles.share}>
              <ShareButton text={dailyShare(story.daily.number, story.level, story.records)} label="Share today's story" />
            </div>
          )}
        </div>
      </Results>
    </div>
  );
}

const levelName = (level: Level) => LEVEL_NAMES[level];

function Score({ score }: { score: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className={styles.score} role="img" aria-label={`Score ${score} percent`}>
      <circle cx={60} cy={60} r={r} fill="none" stroke="var(--wb-paper-edge)" strokeWidth={10} />
      <circle cx={60} cy={60} r={r} fill="none" stroke="var(--wb-accent)" strokeWidth={10} strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} transform="rotate(-90 60 60)" />
      <text x={60} y={68} textAnchor="middle" className={styles.scoreText}>
        {score}%
      </text>
    </svg>
  );
}
