"use client";

import { isLeapYear, WEEKDAYS, type DoomsdayGiven } from "@/lib/great-remainder/doomsday";
import { CalendarLeaf, CalendarMachine } from "../../art/CalendarMachine";
import type { QuickProps, QuickQuestion } from "../types";
import { AskedDate } from "./DoomsdayApprentice";
import { WeekdayAnswer } from "./DateParts";

/* Doomsday as a Speed Apprentice question: a date (and in the warm-up its year's doomsday); which day of the week? */

function Ask({ given, answered, onReply }: QuickProps) {
  return (
    <>
      <AskedDate given={given as DoomsdayGiven} />
      <WeekdayAnswer onPick={onReply} disabled={answered} />
    </>
  );
}

export const doomsdayQuick: QuickQuestion = {
  ask: (props) => <Ask key={JSON.stringify(props.given)} {...props} />,
  stage: (inks, given) => {
    const g = given as DoomsdayGiven;
    return (
      <g>
        <CalendarMachine inks={inks} x={836} y={650} scale={0.56} shows={{ century: 1.4, year: 3.6, date: 5.3 }} month={g.month} litMonth={g.month} leap={isLeapYear(g.year)} time={0} />
        <g transform="translate(1136 560) scale(1.25)">
          <CalendarLeaf inks={inks} year={g.year} month={g.month} day={g.day} />
        </g>
      </g>
    );
  },
  tell: (answer) => `a ${WEEKDAYS[answer as number]}`,
};
