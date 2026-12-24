import { GRAVITY } from "../../data/materials";
import { bisectRoot, integrate } from "../numeric";
import { inAskedUnit, si, the, type Oracle } from "..";

/*
 * Energy and power oracles. Nothing here uses an energy balance or a power
 * formula to answer: speeds come from stepping a falling or climbing body in
 * small time steps under the net force on it, lifting times from adding the
 * motor's energy slice by slice until the load has risen, bills from heating
 * the water a few kelvin at a time and counting what the mains must supply.
 * Where friction is stated as work or as a share of an energy, it is spread
 * as a steady force over the height, since the shape of the track does not
 * change the speed it reaches at a given height.
 */

const DT = 1e-4;

/** Speed after falling `distance` from rest with a steady downward acceleration, in small time steps. */
function fallSpeed(distance: number, acceleration: number): number {
  let speed = 0;
  let travelled = 0;
  for (;;) {
    const next = speed + acceleration * DT;
    const step = ((speed + next) / 2) * DT;
    if (travelled + step >= distance) return speed + (next - speed) * ((distance - travelled) / step);
    travelled += step;
    speed = next;
  }
}

/** Distance climbed by a body launched at `speed` and slowed by a steady `deceleration` until it stops, in small time steps. */
function climbDistance(speed: number, deceleration: number): number {
  let velocity = speed;
  let climbed = 0;
  while (velocity > 0) {
    const next = Math.max(0, velocity - deceleration * DT);
    climbed += ((velocity + next) / 2) * DT;
    velocity = next;
  }
  return climbed;
}

/**
 * The height a body of this mass reaches when launched at `speed` and the
 * air or friction does `lostWork` joules of work over the climb. The loss is
 * a steady force of lostWork ÷ height, so the height is the one at which the
 * climb the simulation gives is that same height.
 */
function heightReached(mass: number, speed: number, lostWork: number, g: number): number {
  return bisectRoot((height) => climbDistance(speed, g + lostWork / (mass * height)) - height, 1e-3, (speed * speed) / (2 * g) + 1);
}

const energyChanges: Oracle = (p) => {
  const g = p.frame === "bounce" ? GRAVITY : the(p, "g");
  switch (p.frame) {
    case "coaster": {
      const drop = si(p, "drop");
      const mass = si(p, "mass");
      // Friction and air take their share of the weight's work, as a steady force over the drop.
      const resisting = (the(p, "loss") / 100) * mass * g;
      return { value: inAskedUnit(p, fallSpeed(drop, g - resisting / mass)), share: 2e-3 };
    }
    case "skier": {
      const drop = si(p, "drop");
      const resisting = si(p, "work") / drop;
      return { value: fallSpeed(drop, g - resisting / si(p, "mass")), share: 2e-3 };
    }
    case "kick":
      return { value: heightReached(si(p, "mass"), si(p, "speed"), si(p, "air"), g), share: 2e-3 };
    case "climb": {
      const mass = si(p, "mass");
      const speed = si(p, "speed");
      // The movement energy is the area under m·v from rest up to the speed.
      const movement = integrate((v) => mass * v, 0, speed);
      return { value: heightReached(mass, speed, (the(p, "loss") / 100) * movement, g), share: 2e-3 };
    }
    case "lost": {
      const mass = si(p, "mass");
      const drop = si(p, "drop");
      const measured = si(p, "speed");
      // Find the acceleration that really brings the train to the measured speed over the drop; the rest of g is friction.
      const acceleration = bisectRoot((a) => fallSpeed(drop, a) - measured, 0.2 * g, 1.05 * g);
      return { value: inAskedUnit(p, mass * (g - acceleration) * drop), share: 3e-3 };
    }
    case "bounce": {
      // The story gives no g here: the ball falls on the same Earth before and after the bounce.
      const before = fallSpeed(the(p, "start"), GRAVITY);
      const launch = bisectRoot((u) => climbDistance(u, GRAVITY) - the(p, "back"), 0.01, 40);
      return { value: 100 * (1 - (launch / before) ** 2), share: 3e-3 };
    }
    default:
      throw new Error(`high.energy-power.energy-changes: no frame ${p.frame}`);
  }
};

/* ---------- Work and power ---------- */

const SLICE = 0.01;

/** Time for a motor of steady `watts` to raise `mass` through `height`, adding its energy a slice at a time. */
function liftTime(mass: number, height: number, watts: number, g: number): number {
  let delivered = 0;
  let elapsed = 0;
  const needed = mass * g * height;
  for (;;) {
    const gain = watts * SLICE;
    if (delivered + gain >= needed) return elapsed + (SLICE * (needed - delivered)) / gain;
    delivered += gain;
    elapsed += SLICE;
  }
}

/** The work a steady force does on a body moving at `speed` for `seconds`, summed a slice at a time. */
function workOver(force: number, speed: number, seconds: number): number {
  let work = 0;
  const slices = Math.round(seconds / SLICE);
  for (let slice = 0; slice < slices; slice++) work += force * speed * SLICE;
  return work;
}

const workPower: Oracle = (p) => {
  switch (p.frame) {
    case "lift": {
      const time = si(p, "time");
      const rise = si(p, "height") / time;
      // At a steady speed the cable's pull just holds the car's weight.
      const pull = si(p, "mass") * the(p, "g");
      return inAskedUnit(p, workOver(pull, rise, time) / time);
    }
    case "crane": {
      const lifting = (si(p, "input") * the(p, "efficiency")) / 100;
      return { value: liftTime(si(p, "mass"), si(p, "height"), lifting, the(p, "g")), share: 2e-3 };
    }
    case "payload": {
      const watts = si(p, "power");
      const g = the(p, "g");
      const height = si(p, "height");
      const target = si(p, "time");
      return { value: bisectRoot((mass) => liftTime(mass, height, watts, g) - target, 1, 1e6), share: 2e-3 };
    }
    case "cyclist": {
      const speed = si(p, "speed");
      return inAskedUnit(p, workOver(the(p, "force"), speed, 60) / 60);
    }
    case "ride": {
      const force = the(p, "force");
      const stretch = 0.5;
      let work = 0;
      for (let travelled = 0; travelled < si(p, "distance"); travelled += stretch) work += force * stretch;
      return inAskedUnit(p, work);
    }
    case "car": {
      const watts = si(p, "power");
      const speed = si(p, "speed");
      // The force whose work, summed over a minute of driving, gives the stated power.
      return bisectRoot((force) => workOver(force, speed, 60) / 60 - watts, 1, 1e5);
    }
    case "hill": {
      const time = si(p, "time");
      const weight = si(p, "mass") * the(p, "g");
      const climbRate = si(p, "height") / time;
      let work = 0;
      const slice = 0.5;
      for (let at = 0; at < time; at += slice) work += weight * climbRate * Math.min(slice, time - at);
      return inAskedUnit(p, work / time);
    }
    default:
      throw new Error(`high.energy-power.work-power: no frame ${p.frame}`);
  }
};

/* ---------- Efficiency and cost ---------- */

const JOULES_PER_KWH = 3.6e6;

/** Joules of heat to warm `mass` of water from `from` to `to`, a tenth of a kelvin at a time. */
function heatToWarm(mass: number, specific: number, from: number, to: number): number {
  const rise = 0.1;
  let heat = 0;
  for (let temperature = from; temperature < to - 1e-9; temperature += rise) heat += mass * specific * Math.min(rise, to - temperature);
  return heat;
}

const efficiencyCost: Oracle = (p) => {
  switch (p.frame) {
    case "kettle": {
      const useful = heatToWarm(si(p, "water"), si(p, "spec"), si(p, "start"), si(p, "boil"));
      let supplied = 0;
      for (let second = 0; second < si(p, "time"); second++) supplied += si(p, "power");
      return (useful / supplied) * 100;
    }
    case "bill": {
      const perBoil = heatToWarm(si(p, "water"), si(p, "spec"), si(p, "start"), si(p, "boil")) / (the(p, "efficiency") / 100);
      let supplied = 0;
      for (let day = 0; day < the(p, "days"); day++) for (let boil = 0; boil < the(p, "boils"); boil++) supplied += perBoil;
      return inAskedUnit(p, (supplied / JOULES_PER_KWH) * si(p, "price"));
    }
    case "turbine":
    case "income": {
      let joules = 0;
      for (let hour = 0; hour < si(p, "hours") / 3600; hour++) joules += ((si(p, "wind") * the(p, "efficiency")) / 100) * 3600;
      const kilowattHours = joules / JOULES_PER_KWH;
      return p.frame === "income" ? inAskedUnit(p, kilowattHours * si(p, "price")) : kilowattHours;
    }
    case "solar": {
      let joules = 0;
      for (let hour = 0; hour < si(p, "hours") / 3600; hour++) joules += si(p, "area") * the(p, "sun") * (the(p, "efficiency") / 100) * 3600;
      return joules / JOULES_PER_KWH;
    }
    case "area": {
      const load = si(p, "load");
      const perMetre = the(p, "sun") * (the(p, "efficiency") / 100);
      return bisectRoot((area) => area * perMetre - load, 0.01, 1e4);
    }
    case "megajoules": {
      let remaining = si(p, "energy");
      let units = 0;
      while (remaining >= JOULES_PER_KWH) {
        remaining -= JOULES_PER_KWH;
        units++;
      }
      return inAskedUnit(p, (units + remaining / JOULES_PER_KWH) * si(p, "price"));
    }
    default:
      throw new Error(`high.energy-power.efficiency-cost: no frame ${p.frame}`);
  }
};

export const ENERGY_POWER_ORACLES: Record<string, Oracle> = {
  "high.energy-power.energy-changes": energyChanges,
  "high.energy-power.work-power": workPower,
  "high.energy-power.efficiency-cost": efficiencyCost,
};
