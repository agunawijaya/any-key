import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import { clockTime, duration } from "../../numbers";
import type { Draft, Generator, MakeContext, Paragraph, Prop, PropKind, Quantity } from "../../types";
import { worldOf } from "../../worlds";
import { article } from "../../words";
import { nearMistakes, plainProp, propWith } from "./support";

/*
 * Time: what the clock says after a while, how long between two times, when to
 * leave, which of two journeys gets there first, and how long until the next
 * one on a timetable. Times of day are minutes after midnight and stay inside
 * one day, so nobody has to cross midnight. The smallest number size keeps to
 * quarter hours; the others use five-minute steps.
 */

const stepOf = (ctx: MakeContext) => (ctx.numberSize === 9 ? 15 : 5);

/** A time between seven in the morning and three in the afternoon, on the step. */
const morningTime = (ctx: MakeContext) => stepOf(ctx) * between(ctx.rng, (7 * 60) / stepOf(ctx), (15 * 60) / stepOf(ctx));

/** A journey or activity length in minutes, longer for the bigger number sizes. */
function span(ctx: MakeContext): number {
  if (ctx.numberSize === 9) return 15 * between(ctx.rng, 1, 8);
  if (ctx.numberSize === 99) return 5 * between(ctx.rng, 2, 24);
  return 5 * between(ctx.rng, 4, 48);
}

const clockAnswer = (value: number): Draft["answer"] => ({ kind: "number", value, unit: "clock", form: "clock", tolerance: { kind: "exact" }, units: ["clock"] });
const minutesAnswer = (value: number): Draft["answer"] => ({ kind: "number", value, unit: "min", form: "whole", tolerance: { kind: "exact" }, units: ["min"] });

const timeOfDay = (id: string, label: string, minutes: number, role: "given" | "between" | "asked" = "given") => quantity(id, label, minutes, "clock", role);
const lasting = (id: string, label: string, minutes: number, role: "given" | "between" | "asked" = "given") => quantity(id, label, minutes, "min", role);

/** "9:15 am" for the worked steps' words. */
const at = clockTime;

/* ---------- What time will it be? ---------- */

const later: Generator = {
  id: "primary.time.later",
  level: "primary",
  topic: "time",
  title: "What time will it be?",
  frames: ["film", "workshop", "oven", "walk", "repair"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const start = morningTime(ctx);
    const length = span(ctx);
    const end = start + length;
    const hours = Math.floor(length / 60);
    const minutes = length % 60;
    const halfway = start + hours * 60;
    const startQ = timeOfDay("start", "the starting time", start);
    const lengthQ = lasting("length", "how long it takes", length);
    const endQ = timeOfDay("end", "the finishing time", end, "asked");
    const hoursQ = timeOfDay("after-hours", "the time after the whole hours", halfway, "between");
    const long = given(lengthQ, duration(length));
    const story: Paragraph[] = {
      film: [para`${c.friend.run} and ${c.local.name} go to a film at ${given(startQ)}.`, para`The film lasts ${long}.`],
      workshop: [para`A workshop ${w.at} starts at ${given(startQ)}.`, para`It lasts ${long}.`],
      oven: [para`${c.friend.run} puts a tray of ${c.thing.plural} in the oven at ${given(startQ)}.`, para`They need ${long} to bake.`],
      walk: [para`${c.youRun}, you set off at ${given(startQ)} on a walk to ${w.places[3]}.`, para`The walk takes ${long}.`],
      repair: [para`${c.local.name}, ${c.local.role}, starts mending ${article(c.thing.name)} at ${given(startQ)}.`, para`The job takes ${long}.`],
    }[frame as "film"];
    const question = {
      film: para`What time does the film ${asked("finish")}?`,
      workshop: para`What time does it ${asked("end")}?`,
      oven: para`What time should ${c.friend.they} take the tray ${asked("out")}?`,
      walk: para`What time do you ${asked("get there")}?`,
      repair: para`What time is the ${key("job")} ${asked("finished")}?`,
    }[frame as "film"];
    const steps =
      hours && minutes
        ? [
            step(`Count on the ${hours} ${hours === 1 ? "hour" : "hours"} first.`, `${at(start)} + ${hours} × 60`, halfway, "clock", "after-hours"),
            step(`Then count on the ${minutes} minutes.`, `${at(halfway)} + ${minutes}`, end, "clock", "end"),
          ]
        : [step(`Count on ${duration(length)} from the start.`, `${at(start)} + ${length}`, end, "clock", "end")];
    const slips = [
      mistake(start - length, "That counts backwards. The activity starts at that time, so the end is later.", 0),
      mistake(end - 60, "An hour out: check you counted on all the hours.", steps.length - 1),
      mistake(end + 60, "An hour too far: check how many hours and minutes it lasts.", steps.length - 1),
    ];
    return {
      story,
      question,
      quantities: hours && minutes ? [startQ, lengthQ, hoursQ, endQ] : [startQ, lengthQ, endQ],
      asked: endQ,
      equations: [
        ...(hours && minutes ? [equation("after the hours = start + hours", ["after-hours", "start"], (v) => v["after-hours"] - (v.start + hours * 60))] : []),
        equation("end = start + how long", ["end", "start", "length"], (v) => v.end - (v.start + v.length)),
      ],
      relations: relations("finish = start + how long it takes", ["finish = start − how long it takes", "That would be a time before it began."], ["finish = how long it takes", "The clock doesn't start from zero here."]),
      steps,
      idea: "To find a later time, count on from the start: the hours first, then the minutes.",
      hints: ["Is the answer before or after the starting time?", "Add the whole hours first. Then add the minutes."],
      mistakes: nearMistakes(end, slips),
      keyWords: ["starts", "lasts", "takes", "finish"],
      answer: clockAnswer(end),
      scene: {
        groups: [],
        props: { film: [propWith("clock-face", startQ)], workshop: [propWith("clock-face", startQ), plainProp("banner")], oven: [propWith("clock-face", startQ)], walk: [propWith("clock-face", startQ), plainProp("signpost")], repair: [propWith("clock-face", startQ)] }[frame as "film"],
        caption: `${at(start)}, and ${duration(length)} later`,
        people: c.people,
      },
      diagram: { kind: "clock", start, end, elapsed: duration(length) },
    };
  },
};

/* ---------- How long between two times? ---------- */

const howLong: Generator = {
  id: "primary.time.how-long",
  level: "primary",
  topic: "time",
  title: "How long was it?",
  frames: ["film", "shift", "practice", "journey", "market"],
  make(ctx, frame) {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const inHours = frame === "market";
    const start = inHours ? 60 * between(ctx.rng, 6, 10) : morningTime(ctx);
    const length = inHours ? 60 * between(ctx.rng, 2, 8) : span(ctx);
    const end = start + length;
    const startQ = timeOfDay("start", "the starting time", start);
    const endQ = timeOfDay("end", "the finishing time", end);
    const lengthQ = inHours ? quantity("length", "how many hours", length / 60, "h", "asked") : lasting("length", "how long it lasted", length, "asked");
    const story: Paragraph[] = {
      film: [para`A film began at ${given(startQ)}.`, para`It ended at ${given(endQ)}.`],
      shift: [para`${c.local.name}, ${c.local.role}, started work at ${given(startQ)}.`, para`${c.local.They} ${c.local.does("stop")} at ${given(endQ)}.`],
      practice: [para`${c.friend.run} began practising at ${given(startQ)}.`, para`${c.friend.They} ${c.friend.does("finish")} at ${given(endQ)}.`],
      journey: [para`${c.youRun}, you set off for ${w.places[2]} at ${given(startQ)}.`, para`You arrived at ${given(endQ)}.`],
      market: [para`The market ${w.at} opens at ${given(startQ)}.`, para`It closes at ${given(endQ)}.`],
    }[frame as "film"];
    const question = {
      film: para`How many ${asked("minutes")} did the film ${key("last")}?`,
      shift: para`For how many ${asked("minutes")} did ${c.local.name} ${key("work")}?`,
      practice: para`How many ${asked("minutes")} did ${c.friend.they} ${key("practise")}?`,
      journey: para`How many ${asked("minutes")} did the journey ${key("take")}?`,
      market: para`For how many ${asked("hours")} is the market ${key("open")}?`,
    }[frame as "film"];
    const hourGap = Math.floor(end / 60) - Math.floor(start / 60);
    const forgotBorrow = hourGap * 60 + Math.abs((end % 60) - (start % 60));
    const slips = inHours
      ? [mistake(length / 60 + 1, "That counts the hour the market opened in as well. Count the hours between the two times.", 0), mistake(length / 60 - 1, "That's one hour short: count every whole hour from opening to closing.", 0)]
      : [
          mistake(forgotBorrow, "Close: when the minutes of the finish are smaller, an hour has to be borrowed.", 0),
          mistake(hourGap * 60, "That counts the hours and forgets the extra minutes.", 0),
          mistake(length + 60, "An hour too many: count up from the start and stop at the finish.", 0),
          mistake(length - 60, "An hour too few: count up from the start all the way to the finish.", 0),
        ];
    return {
      story,
      question,
      quantities: [startQ, endQ, lengthQ],
      asked: lengthQ,
      equations: [
        inHours
          ? equation("hours × 60 = finish − start", ["length", "end", "start"], (v) => v.length * 60 - (v.end - v.start))
          : equation("how long = finish − start", ["length", "end", "start"], (v) => v.length - (v.end - v.start)),
      ],
      relations: relations("how long = finish − start", ["how long = finish + start", "Two times of day don't add up to a length of time."], ["how long = start − finish", "The finish is the later time, so this would come out backwards."]),
      steps: [
        inHours
          ? step("Find the gap between opening and closing, then turn minutes into hours.", `(${at(end)} − ${at(start)}) ÷ 60`, length / 60, "h", "length")
          : step("Count up from the earlier time to the later one, in minutes.", `${at(end)} − ${at(start)}`, length, "min", "length"),
      ],
      idea: "The time between two moments is the later one minus the earlier one.",
      hints: ["Which time is the later one?", "Count on from the earlier time to the next whole hour, then on to the later time."],
      mistakes: nearMistakes(inHours ? length / 60 : length, slips),
      keyWords: ["began", "ended", "opens", "closes"],
      answer: inHours ? { kind: "number", value: length / 60, unit: "h", form: "whole", tolerance: { kind: "exact" }, units: ["h"] } : minutesAnswer(length),
      scene: {
        groups: [],
        props: {
          film: [propWith("clock-face", startQ)],
          shift: [propWith("timetable", undefined, `${at(start)} to ${at(end)}`)],
          practice: [propWith("clock-face", endQ)],
          journey: [propWith("clock-face", startQ), plainProp("signpost")],
          market: [propWith("timetable", undefined, `${at(start)} to ${at(end)}`)],
        }[frame as "film"],
        caption: `From ${at(start)} to ${at(end)}`,
        people: c.people,
      },
      diagram: { kind: "clock", start, end },
    };
  },
};

/* ---------- The latest time to leave ---------- */

const latestLeaving: Generator = {
  id: "primary.time.latest-leaving",
  level: "primary",
  topic: "time",
  title: "Leave in good time",
  frames: ["school", "ferry", "kick-off", "train", "delivery"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const step_ = stepOf(ctx);
    const length = span(ctx);
    const due = step_ * between(ctx.rng, (8 * 60) / step_, (17 * 60) / step_);
    const leave = due - length;
    const dueQ = timeOfDay("due", "the time to be there", due);
    const lengthQ = lasting("length", "how long it takes", length);
    const leaveQ = timeOfDay("leave", "the latest time to set off", leave, "asked");
    const long = given(lengthQ, duration(length));
    const story: Paragraph[] = {
      school: [para`School ${w.at} starts at ${given(dueQ)}.`, para`${c.friend.run}'s walk takes ${long}.`],
      ferry: [para`The last ferry to ${w.places[1]} sails at ${given(dueQ)}.`, para`${c.youRun}, your bike ride to the pier takes ${long}.`],
      "kick-off": [para`The match kicks off at ${given(dueQ)}.`, para`${c.friend.run} knows the trip to the ground takes ${long}.`],
      train: [para`${c.local.name}, ${c.local.role}, must catch a train at ${given(dueQ)}.`, para`Getting to the station takes ${long}.`],
      delivery: [para`${c.friend.run} promised to bring ${c.thing.plural} to ${w.places[2]} by ${given(dueQ)}.`, para`The trip takes ${long}.`],
    }[frame as "school"];
    const question = {
      school: para`What is the ${key("latest")} time ${c.friend.they} can ${asked("set off")} and still arrive on time?`,
      ferry: para`What is the ${key("latest")} time you can ${asked("leave")} and still catch it?`,
      "kick-off": para`What is the ${key("latest")} time ${c.friend.they} can ${asked("leave")} to be there for the start?`,
      train: para`What is the ${key("latest")} time ${c.local.they} can ${asked("leave")}?`,
      delivery: para`What is the ${key("latest")} time ${c.friend.they} can ${asked("set out")}?`,
    }[frame as "school"];
    const slips = [mistake(due + length, "That counts forwards. To arrive on time you have to leave earlier, not later.", 0), mistake(leave - 60, "An hour too early: check how many hours and minutes the trip takes.", 0), mistake(leave + 60, "An hour too late: check how many hours and minutes the trip takes.", 0)];
    return {
      story,
      question,
      quantities: [dueQ, lengthQ, leaveQ],
      asked: leaveQ,
      equations: [equation("leave = time to be there − how long it takes", ["leave", "due", "length"], (v) => v.leave - (v.due - v.length))],
      relations: relations("leave = time to be there − how long it takes", ["leave = time to be there + how long it takes", "That would get there after the time."], ["leave = how long it takes − time to be there", "A length of time can't be taken from a time of day this way."]),
      steps: [step(`Count back ${duration(length)} from the time to be there.`, `${at(due)} − ${length}`, leave, "clock", "leave")],
      idea: "To arrive on time, count back from the time you must be there.",
      hints: ["Do you set off before or after the time you must be there?", "Count back the hours first, then the minutes."],
      mistakes: nearMistakes(leave, slips),
      keyWords: ["latest", "by", "takes", "on time"],
      answer: clockAnswer(leave),
      scene: {
        groups: [],
        props: { school: [propWith("clock-face", dueQ)], ferry: [propWith("ferry", dueQ)], "kick-off": [propWith("clock-face", dueQ), plainProp("scoreboard")], train: [propWith("train", dueQ)], delivery: [propWith("delivery-van", dueQ)] }[frame as "school"],
        caption: `Be there at ${at(due)}`,
        people: c.people,
      },
      diagram: { kind: "clock", start: leave, end: due, elapsed: duration(length) },
    };
  },
};

/* ---------- Two journeys, which gets there first ---------- */

const earliestArrival: Generator = {
  id: "primary.time.earliest-arrival",
  level: "primary",
  topic: "time",
  title: "Which gets there first?",
  frames: ["coaches", "ferries", "trains", "shuttles", "trams"],
  make(ctx, frame) {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const step_ = stepOf(ctx);
    const depart1 = morningTime(ctx);
    const gap = step_ * between(ctx.rng, 1, 4);
    const depart2 = depart1 + gap;
    const length1 = Math.max(step_ * 3, span(ctx));
    const faster = ctx.rng.float() < 0.5;
    const difference = step_ * between(ctx.rng, 1, 3);
    const length2 = length1 - gap + (faster ? -difference : difference);
    const safeLength2 = length2 > 0 ? length2 : length1 + difference;
    const arrive1 = depart1 + length1;
    const arrive2 = depart2 + safeLength2;
    const earliest = Math.min(arrive1, arrive2);
    const depart1Q = timeOfDay("depart1", "the first one leaves", depart1);
    const length1Q = lasting("length1", "the first one's journey", length1);
    const depart2Q = timeOfDay("depart2", "the second one leaves", depart2);
    const length2Q = lasting("length2", "the second one's journey", safeLength2);
    const arrive1Q = timeOfDay("arrive1", "the first one arrives", arrive1, "between");
    const arrive2Q = timeOfDay("arrive2", "the second one arrives", arrive2, "between");
    const earliestQ = timeOfDay("earliest", "the earliest arrival", earliest, "asked");
    const vehicle = { coaches: "coach", ferries: "ferry", trains: "train", shuttles: "shuttle", trams: "tram" }[frame as "coaches"];
    const plural = { coaches: "coaches", ferries: "ferries", trains: "trains", shuttles: "shuttles", trams: "trams" }[frame as "coaches"];
    const story: Paragraph[] = [
      para`Two ${plural} go to ${w.places[1]}, and ${c.friend.run} will take whichever gets there sooner.`,
      para`The first ${vehicle} leaves at ${given(depart1Q)} and the journey takes ${given(length1Q, duration(length1))}.`,
      para`The second leaves at ${given(depart2Q)} and takes ${given(length2Q, duration(safeLength2))}.`,
    ];
    const verb = { coaches: "arrive", ferries: "step ashore", trains: "get off", shuttles: "arrive", trams: "get off" }[frame as "coaches"];
    const question = para`What is the ${key("earliest")} time ${c.friend.they} can ${asked(verb)}?`;
    const slips = [
      mistake(Math.max(arrive1, arrive2), `That's the ${vehicle} that gets in later. ${c.friend.Name} wants the sooner one.`, 2),
      mistake(arrive1, `That only works out the first ${vehicle}. Work out both.`, 2),
      mistake(arrive2, `That only works out the second ${vehicle}. Work out both.`, 2),
      mistake(Math.min(depart1, depart2) + Math.min(length1, safeLength2), "That mixes the earlier leaving time with the shorter journey. Each journey goes with its own leaving time.", 2),
    ];
    return {
      story,
      question,
      quantities: [depart1Q, length1Q, depart2Q, length2Q, arrive1Q, arrive2Q, earliestQ],
      asked: earliestQ,
      equations: [
        equation("first arrival = first leaves + its journey", ["arrive1", "depart1", "length1"], (v) => v.arrive1 - (v.depart1 + v.length1)),
        equation("second arrival = second leaves + its journey", ["arrive2", "depart2", "length2"], (v) => v.arrive2 - (v.depart2 + v.length2)),
        equation("earliest = the sooner of the two arrivals", ["earliest", "arrive1", "arrive2"], (v) => v.earliest - Math.min(v.arrive1, v.arrive2)),
      ],
      relations: relations("work out each arrival (leaves + journey), then pick the sooner", ["pick the one that leaves first", "Leaving first doesn't mean arriving first."], ["pick the one with the shorter journey", "A short journey that starts late can still arrive later."]),
      steps: [
        step(`First ${vehicle}: count on its journey from when it leaves.`, `${at(depart1)} + ${length1}`, arrive1, "clock", "arrive1"),
        step(`Second ${vehicle}: count on its journey from when it leaves.`, `${at(depart2)} + ${safeLength2}`, arrive2, "clock", "arrive2"),
        step("Pick the sooner of the two arrival times.", `${at(earliest)}`, earliest, "clock", "earliest"),
      ],
      idea: "Compare arrival times, not leaving times or journey lengths: find each arrival, then pick the sooner.",
      hints: ["Does the one that leaves first always get there first?", "Work out when each one arrives."],
      mistakes: nearMistakes(earliest, slips),
      keyWords: ["leaves", "takes", "earliest", "sooner"],
      answer: clockAnswer(earliest),
      scene: {
        groups: [],
        props: { coaches: [propWith("bus", depart1Q)], ferries: [propWith("ferry", depart1Q)], trains: [propWith("train", depart1Q)], shuttles: [propWith("timetable", depart1Q)], trams: [propWith("train", depart1Q), plainProp("timetable")] }[frame as "coaches"],
        caption: `Leaving at ${at(depart1)} and ${at(depart2)}`,
        people: c.people,
      },
      diagram: {
        kind: "number-line",
        from: depart1,
        to: Math.max(arrive1, arrive2),
        marks: [
          { at: depart1, label: at(depart1), ref: "depart1" },
          { at: depart2, label: at(depart2), ref: "depart2" },
          { at: arrive1, label: at(arrive1), ref: "arrive1" },
          { at: arrive2, label: at(arrive2), ref: "arrive2" },
        ],
        jumps: [
          { from: depart1, to: arrive1, label: duration(length1) },
          { from: depart2, to: arrive2, label: duration(safeLength2) },
        ],
      },
    };
  },
};

/* ---------- Reading a timetable ---------- */

/** The vehicle waited for and the timetable it runs to. */
function waitingProps(frame: string, now: Quantity): Prop[] {
  const vehicle: Partial<Record<string, PropKind>> = { "bus-stop": "bus", "ferry-pier": "ferry", platform: "train", "tram-stop": "train" };
  const kind = vehicle[frame];
  return [...(kind ? [plainProp(kind)] : []), propWith("timetable", now)];
}

const waiting: Generator = {
  id: "primary.time.wait",
  level: "primary",
  topic: "time",
  title: "How long until the next one?",
  frames: ["bus-stop", "ferry-pier", "platform", "shuttle-bay", "tram-stop"],
  make(ctx, frame) {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const step_ = stepOf(ctx);
    const spacing = ctx.rng.pick(step_ === 15 ? [30, 45, 60] : [10, 15, 20, 30]);
    const first = morningTime(ctx);
    const times = [0, 1, 2, 3].map((i) => first + i * spacing);
    const lastGone = between(ctx.rng, -1, 2);
    const into = step_ * between(ctx.rng, 1, Math.max(1, Math.floor((spacing - 1) / step_)));
    const now = lastGone < 0 ? first - into : times[lastGone] + into;
    const nextIndex = lastGone + 1;
    const next = times[nextIndex];
    const wait = next - now;
    const nowQ = timeOfDay("now", "the time now", now);
    const departures = times.map((t, i) => timeOfDay(`d${i}`, `departure ${i + 1}`, t));
    const waitQ = lasting("wait", "the wait", wait, "asked");
    const list = departures.flatMap((q, i) => [i === 0 ? "" : i === departures.length - 1 ? " and " : ", ", given(q)]);
    const [kind, plural, place] = {
      "bus-stop": ["bus", "buses", "the bus stop"],
      "ferry-pier": ["ferry", "ferries", "the pier"],
      platform: ["train", "trains", "the platform"],
      "shuttle-bay": ["shuttle", "shuttles", "the shuttle bay"],
      "tram-stop": ["tram", "trams", "the tram stop"],
    }[frame as "bus-stop"];
    const story: Paragraph[] = [
      para`The ${plural} from ${place} near ${w.places[0]} leave at ${list}.`,
      para`${c.friend.run} arrives at ${given(nowQ)}.`,
    ];
    const question = para`How many ${asked("minutes")} must ${c.friend.they} ${key("wait")} for the next ${kind}?`;
    const previous = lastGone >= 0 ? times[lastGone] : null;
    const slips = [
      ...(previous === null ? [] : [mistake(now - previous, `That's how long ago the last ${kind} left. ${c.friend.Name} needs the next one.`, 0)]),
      ...(nextIndex + 1 < times.length ? [mistake(times[nextIndex + 1] - now, `That's the wait for the ${kind} after next. The next one is sooner.`, 0)] : []),
      mistake(spacing, `That's the gap between one ${kind} and the next. ${c.friend.Name} didn't arrive just as one left.`, 0),
    ];
    return {
      story,
      question,
      quantities: [nowQ, ...departures, waitQ],
      asked: waitQ,
      equations: [equation("wait = the first departure after now − now", ["wait", "now", ...departures.map((q) => q.id)], (v) => v.wait - (Math.min(...departures.map((q) => v[q.id]).filter((t) => t > v.now)) - v.now))],
      relations: relations("wait = next departure − time now", ["wait = time now − last departure", "That is how long ago the last one left."], ["wait = next departure + time now", "Two times of day don't add up to a wait."]),
      steps: [step(`Find the first ${kind} after the time now, then count on to it.`, `${at(next)} − ${at(now)}`, wait, "min", "wait")],
      idea: "Find the first departure after the time you arrive, then count on to it.",
      hints: [`Which ${kind} is the first one after ${at(now)}?`, "How many minutes is it from the time now to that one?"],
      mistakes: nearMistakes(wait, slips),
      keyWords: ["leave", "next", "wait", "arrives"],
      answer: minutesAnswer(wait),
      scene: {
        groups: [],
        props: waitingProps(frame, nowQ),
        caption: `The ${plural} leave every ${spacing} minutes`,
        people: c.people,
      },
      diagram: {
        kind: "number-line",
        from: Math.min(now, next),
        to: Math.max(now, next),
        marks: [
          { at: now, label: at(now), ref: "now" },
          { at: next, label: at(next), ref: `d${nextIndex}` },
        ],
        jumps: [{ from: now, to: next, label: `${wait} min` }],
      },
    };
  },
};

export const TIME: Generator[] = [later, howLong, latestLeaving, earliestArrival, waiting];
