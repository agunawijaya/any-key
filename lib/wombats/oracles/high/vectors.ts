import { inAskedUnit, the, type Oracle } from "..";
import { bisectRoot } from "../numeric";

/*
 * Vectors oracles: the boat, canoe or drone is moved in small time steps with
 * both velocities added at every step, and the answer is read off the track
 * it leaves. No Pythagoras and no tangent of the whole triangle is used; the
 * track itself is measured.
 */

const STEP = 0.005;

type Velocity = [east: number, ahead: number];

/** The position after `seconds`, moving at a constant velocity in small steps. */
function positionAfter(velocity: Velocity, seconds: number): [number, number] {
  let position: [number, number] = [0, 0];
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) position = [position[0] + velocity[0] * STEP, position[1] + velocity[1] * STEP];
  return position;
}

/** Moves in small steps until `ahead` has gone `distance`; the time it took and how far sideways it had moved by then. */
function untilAhead(velocity: Velocity, distance: number): { time: number; east: number } {
  let east = 0;
  let ahead = 0;
  let time = 0;
  while (ahead + velocity[1] * STEP < distance) {
    east += velocity[0] * STEP;
    ahead += velocity[1] * STEP;
    time += STEP;
  }
  const share = (distance - ahead) / (velocity[1] * STEP);
  return { time: time + share * STEP, east: east + share * velocity[0] * STEP };
}

const add = (a: Velocity, b: Velocity): Velocity => [a[0] + b[0], a[1] + b[1]];

const crossing: Oracle = (p) => {
  switch (p.frame) {
    case "canoe": {
      const seconds = 10;
      const [east, ahead] = positionAfter(add([0, the(p, "boat")], [the(p, "current"), 0]), seconds);
      return inAskedUnit(p, Math.hypot(east, ahead) / seconds);
    }
    case "drone": {
      const [east, ahead] = positionAfter(add([0, the(p, "airspeed")], [the(p, "wind"), 0]), 5);
      return (Math.atan2(east, ahead) * 180) / Math.PI;
    }
    case "ferry":
      return untilAhead(add([0, the(p, "boat")], [the(p, "current"), 0]), the(p, "width")).east;
    case "swimmer":
      return inAskedUnit(p, untilAhead([0, the(p, "stroke")], the(p, "width")).time);
    case "aim": {
      const [boat, current] = [the(p, "boat"), the(p, "current")];
      // The heading that leaves no sideways drift, found by searching rather than by solving.
      const aimed = bisectRoot((upstream) => current - boat * Math.sin(upstream), 0, Math.PI / 2);
      return untilAhead(add([-boat * Math.sin(aimed), boat * Math.cos(aimed)], [current, 0]), the(p, "width")).time;
    }
    case "angled": {
      const bow = (the(p, "angle") * Math.PI) / 180;
      const boat = the(p, "boat");
      return untilAhead(add([-boat * Math.sin(bow), boat * Math.cos(bow)], [the(p, "current"), 0]), the(p, "width")).east;
    }
    default:
      throw new Error(`high.vectors.crossing: no frame ${p.frame}`);
  }
};

/** A compass bearing as east and north components. */
const onBearing = (size: number, bearing: number): Velocity => [size * Math.sin((bearing * Math.PI) / 180), size * Math.cos((bearing * Math.PI) / 180)];

/** The two vectors added as east and north components, and the sum read back as a size and a bearing. */
const resultant: Oracle = (p) => {
  const bearings = p.frame === "plane" || p.frame === "walk";
  const start = bearings ? the(p, "heading") : 0;
  const sum = add(onBearing(the(p, "first"), start), onBearing(the(p, "second"), start + the(p, "turn")));
  const size = Math.hypot(sum[0], sum[1]);
  const bearing = ((Math.atan2(sum[0], sum[1]) * 180) / Math.PI + 360) % 360;
  switch (p.asked.id) {
    case "resultant":
      return size;
    case "track":
      return bearing;
    case "drift":
      return bearing - start;
    default:
      throw new Error(`high.vectors.resultant: no asked quantity ${p.asked.id}`);
  }
};

export const VECTORS_ORACLES: Record<string, Oracle> = {
  "high.vectors.resultant": resultant,
  "high.vectors.crossing": crossing,
};
