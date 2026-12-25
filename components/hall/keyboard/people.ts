import * as THREE from "three";
import { clay, egg, enamel, limb, sculpt, solid, type Part } from "./sculpt";

type Headgear = "bobble" | "montera" | "topper" | "shako" | "helmet";

type Look = {
  head: Headgear;
  hat: string;
  coat: string;
  trousers: string;
  boots?: string;
  scarf?: string;
  skin?: string;
  hair?: string;
  /** Astride something, legs apart. */
  seated?: boolean;
  /** Arms held out to the side, as for a flourish. */
  flourish?: boolean;
  /** Size of the clay's grain: bigger is quicker to make, for figures seen small. */
  cell?: number;
};

function headgear(kind: Headgear, hat: string): Part[] {
  switch (kind) {
    case "bobble":
      return [egg([-0.004, 0.302, 0], [0.05, 0.038, 0.052], hat, 0.004), limb([-0.004, 0.296, -0.03], [-0.004, 0.296, 0.03], 0.034, 0.034, hat, 0.01), egg([-0.006, 0.35, 0], [0.018, 0.018, 0.018], "#fff4e0", 0.004)];
    case "montera":
      return [egg([-0.004, 0.305, 0], [0.048, 0.027, 0.05], hat, 0.004), egg([0, 0.306, 0.047], [0.02, 0.018, 0.016], hat, 0.008), egg([0, 0.306, -0.047], [0.02, 0.018, 0.016], hat, 0.008)];
    case "topper":
      return [egg([-0.002, 0.307, 0], [0.072, 0.008, 0.07], hat, 0.003), limb([-0.004, 0.33, 0], [-0.006, 0.385, 0], 0.037, 0.043, hat, 0.004), limb([-0.004, 0.322, 0], [-0.004, 0.326, 0], 0.0405, 0.0405, "#b3202c", 0.002)];
    case "shako":
      return [limb([-0.002, 0.312, 0], [-0.004, 0.36, 0], 0.041, 0.034, hat, 0.004), egg([0.03, 0.299, 0], [0.032, 0.006, 0.036], "#17130f", 0.003), egg([0.022, 0.4, 0], [0.011, 0.024, 0.011], "#fff4e0", 0.004)];
    case "helmet":
      return [egg([-0.012, 0.275, 0], [0.066, 0.066, 0.066], hat, 0.004)];
  }
}

/** A little person, about 0.3 tall, looking along +x. */
export function person({ head, hat, coat, trousers, boots = "#3b2a20", scarf, skin = "#e2a679", hair = "#3c2519", seated = false, flourish = false, cell = 0.0048 }: Look) {
  const HIP = 0.12;
  const parts: Part[] = [egg([0, 0.175, 0], [0.04, 0.052, 0.047], coat, 0.02), egg([0, 0.13, 0], [0.042, 0.026, 0.046], coat, 0.02)];
  for (const s of [-1, 1]) {
    if (flourish) parts.push(limb([0.002, 0.205, s * 0.04], [0.02, 0.2, s * 0.1], 0.018, 0.015, coat, 0.012), egg([0.024, 0.203, s * 0.116], [0.015, 0.014, 0.014], "#fdf8ee", 0.004));
    else parts.push(limb([0.002, 0.2, s * 0.04], [0.032, 0.145, s * 0.062], 0.019, 0.016, coat, 0.012), egg([0.04, 0.133, s * 0.06], [0.015, 0.015, 0.014], skin, 0.004));
  }
  parts.push(egg([0, 0.268, 0], [0.047, 0.05, 0.047], skin, 0.008), egg([-0.014, 0.276, 0], [0.045, 0.047, 0.05], hair, 0.004), egg([0.048, 0.258, 0], [0.01, 0.009, 0.009], skin, 0.006));
  for (const s of [-1, 1]) parts.push(egg([0.002, 0.262, s * 0.048], [0.01, 0.013, 0.008], skin, 0.004));
  parts.push(...headgear(head, hat));
  if (scarf) parts.push(limb([0.012, 0.222, -0.024], [0.012, 0.222, 0.024], 0.024, 0.024, scarf, 0.006), limb([0.036, 0.215, 0.014], [0.05, 0.165, 0.02], 0.012, 0.014, scarf, 0.006));
  for (const s of [-1, 1]) {
    if (seated) parts.push(limb([0, HIP, s * 0.03], [0.03, 0.09, s * 0.075], 0.024, 0.021, trousers, 0.01), limb([0.03, 0.09, s * 0.075], [0.015, 0.03, s * 0.088], 0.02, 0.017, trousers, 0.008), egg([0.026, 0.02, s * 0.09], [0.028, 0.015, 0.016], boots, 0.005));
    else parts.push(limb([0, HIP, s * 0.021], [0, 0.035, s * 0.025], 0.023, 0.018, trousers, 0.01), egg([0.01, 0.015, s * 0.026], [0.03, 0.016, 0.018], boots, 0.005));
  }
  const group = new THREE.Group();
  group.add(solid(sculpt(parts, { min: [-0.085, -0.01, -0.14], max: [0.09, 0.44, 0.14], cell }), clay()));
  if (head === "helmet") {
    // The gold visor covers the face.
    const visor = solid(new THREE.SphereGeometry(0.05, 24, 18), enamel("#f0b83c", { metalness: 0.8, roughness: 0.12, clearcoat: 1 }), 0.012, 0.272, 0);
    visor.scale.set(0.95, 0.82, 0.92);
    group.add(visor);
    return group;
  }
  const eye = enamel("#1d1512", { roughness: 0.15 });
  for (const s of [-1, 1]) group.add(solid(new THREE.SphereGeometry(0.0062, 12, 10), eye, 0.0435, 0.273, s * 0.017));
  return group;
}
