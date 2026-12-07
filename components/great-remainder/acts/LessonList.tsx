import type { ActProgress, LessonSpec, Stage } from "@/lib/great-remainder/acts";
import type { HintLevel } from "@/lib/great-remainder/progress";
import styles from "../GreatRemainder.module.css";
import { CardIcon, CheckIcon, StarIcon } from "../icons";
import list from "./boomerang/reveal.module.css";

/** The Apprentice track's contents: lessons in order, then the performance for the crowd. */
export function LessonList({
  lessons,
  progress,
  mastery,
  hints,
  onStart,
}: {
  lessons: readonly LessonSpec[];
  progress: ActProgress;
  mastery: number;
  hints: HintLevel;
  onStart: (stage: Stage) => void;
}) {
  const nextLesson = lessons.find((l) => !progress.lessonsPassed.includes(l.id));
  return (
    <>
      <ol className={list.lessons}>
        {lessons.map((lesson, i) => {
          const passed = progress.lessonsPassed.includes(lesson.id);
          return (
            <li key={lesson.id}>
              <button type="button" className={list.lesson} data-primary={lesson === nextLesson ? "" : undefined} onClick={() => onStart({ kind: "lesson", lesson: lesson.id })}>
                <span className={list.lessonMark} aria-hidden>
                  {passed ? <CheckIcon size={16} /> : i + 1}
                </span>
                <span>
                  <span className={list.lessonTitle}>{lesson.title}</span>
                  <span className={list.lessonText}>{lesson.teaches}</span>
                </span>
                <span className={list.lessonMeta}>{passed ? "Passed" : `${lesson.needed} in a row`}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" className={list.lesson} data-primary={!nextLesson ? "" : undefined} onClick={() => onStart({ kind: "performance" })}>
            <span className={list.lessonMark} aria-hidden>
              {progress.mastered ? <StarIcon size={16} /> : <CardIcon size={16} />}
            </span>
            <span>
              <span className={list.lessonTitle}>Perform for the crowd</span>
              <span className={list.lessonText}>{progress.mastered ? "Mastered. The crowd still loves it." : `${mastery} performances without a hint masters the act.`}</span>
            </span>
            <span className={list.lessonMeta}>
              {Math.min(progress.cleanPerformances, mastery)} / {mastery}
            </span>
          </button>
        </li>
      </ol>
      {hints === "gears" && !progress.mastered && (
        <p className={styles.small}>The gears are on show for every exercise (Settings → hints). To master the act, turn them to &ldquo;on request&rdquo; or off.</p>
      )}
    </>
  );
}
