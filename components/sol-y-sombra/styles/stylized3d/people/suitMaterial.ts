/*
 * The suit of lights, the skin and the hair, painted per pixel.
 *
 * Every person mesh is sculpted in the rest pose, so its `position`
 * attribute is a point of the rest body: the shader reads which garment a
 * pixel belongs to from there (below the knee band the stockings, the
 * braided alamares down the outside of each thigh, the sash at the waist,
 * the white shirt and thin tie in the jacket's open front), with edges as
 * crisp as the hem of real cloth however coarse the mesh. Each region has its
 * own colour, roughness and metal. The jacket is bare silk with a figure
 * woven into it (the tile in textures.ts) and dense gold braid along every
 * edge and seam, sequins sewn down its middle; the relief becomes the
 * surface normal, so highlights run along the braid as the body turns and
 * each sequin flashes on its own.
 */

import * as THREE from "three";
import type { MatadorColours } from "../../../render/matadorFigure";
import { curlTexture, embroideryTexture, hairTexture } from "../textures";
import { EYE, FRONT_OPENING, jacketHem, LIPS } from "./humanSculpt";
import { humanRig } from "./humanRig";

export type PersonPart = "body" | "jacket" | "head" | "hair" | "hat" | "hand";

const PART_ID: Record<PersonPart, number> = { body: 0, jacket: 1, head: 2, hair: 3, hat: 4, hand: 5 };

/** Whoever wears a jacket the colour of their shirt is in shirtsleeves: an admirer from the stands, not a torero. */
export const inShirtsleeves = (c: MatadorColours & { jacket?: string }) => c.jacket !== undefined && c.jacket === c.shirt;

const v3 = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x, p.y, p.z);

function restUniforms() {
  const s = humanRig().rest;
  const q = new THREE.Quaternion(s.headQ.x, s.headQ.y, s.headQ.z, s.headQ.w).invert();
  return {
    uHem: { value: jacketHem() },
    uOpen: { value: new THREE.Vector3(FRONT_OPENING.base, FRONT_OPENING.widening, FRONT_OPENING.top) },
    uSashLow: { value: jacketHem() - 0.075 },
    uKneeBand: { value: s.kneeL.y - 0.045 },
    uAnkle: { value: 0.09 },
    uNeck: { value: s.neckBase.y },
    uShoulderY: { value: s.shoulderL.y },
    uHipL: { value: v3(s.hipL) },
    uHipR: { value: v3(s.hipR) },
    uKneeL: { value: v3(s.kneeL) },
    uKneeR: { value: v3(s.kneeR) },
    uWristL: { value: v3(s.wristL) },
    uWristR: { value: v3(s.wristR) },
    uElbowL: { value: v3(s.elbowL) },
    uElbowR: { value: v3(s.elbowR) },
    uHead: { value: v3(s.head) },
    uHeadInverse: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)) },
    uEye: { value: new THREE.Vector3(EYE.forward, EYE.up, EYE.apart) },
    uLipUpper: { value: new THREE.Vector3(LIPS.upper.f, LIPS.upper.u, LIPS.upper.r) },
    uLipUpperSize: { value: v3(LIPS.upper.radii) },
    uLipLower: { value: new THREE.Vector3(LIPS.lower.f, LIPS.lower.u, LIPS.lower.r) },
    uLipLowerSize: { value: v3(LIPS.lower.radii) },
  };
}

const colour = (c: string) => ({ value: new THREE.Color(c) });

export function personMaterial(part: PersonPart, c: MatadorColours & { jacket?: string }): THREE.MeshPhysicalMaterial {
  const civilian = inShirtsleeves(c);
  const material = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.5,
    metalness: 0,
    sheen: part === "body" || part === "jacket" ? 0.35 : part === "hair" ? 0.2 : 0,
    sheenColor: new THREE.Color(part === "hair" ? "#6a5240" : "#ffe8d0"),
    sheenRoughness: 0.5,
    // Skin and hair take less of the bright ring's reflection than silk and gold do.
    envMapIntensity: part === "head" || part === "hand" ? 0.55 : part === "hair" || part === "hat" ? 0.5 : 1,
  });
  const uniforms = {
    ...restUniforms(),
    uPart: { value: PART_ID[part] },
    uCivilian: { value: civilian ? 1 : 0 },
    uSuit: colour(c.suit),
    uJacket: colour(c.jacket ?? c.suit),
    uGold: colour(c.gold),
    uSkin: colour(c.skin),
    uHair: colour(c.hair),
    uStocking: colour(c.stocking),
    uSlipper: colour(c.slipper),
    uShirt: colour(c.shirt),
    uTie: colour(c.tie),
    uHat: colour(c.hat),
    uEmbroidery: { value: embroideryTexture() },
    uStrands: { value: part === "hat" ? curlTexture("astrakhan", 7) : hairTexture() },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;\nvarying vec3 vRestN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;\nvRestN = objectNormal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${PAINT}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nLook look = paint();\ndiffuseColor.rgb = look.color;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = look.rough;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = look.metal;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = reliefNormal(-vViewPosition, normal, look.height, faceDirection);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += look.glow;");
  };
  material.customProgramCacheKey = () => `person-${part}`;
  return material;
}

/* The painting, in GLSL. Distances are metres in the rest pose; x is forward, y up, z to the right. */
const PAINT = /* glsl */ `
varying vec3 vRest;
varying vec3 vRestN;
uniform float uPart, uCivilian, uHem, uSashLow, uKneeBand, uAnkle, uNeck, uShoulderY;
uniform vec3 uOpen;
uniform vec3 uHipL, uHipR, uKneeL, uKneeR, uWristL, uWristR, uElbowL, uElbowR, uHead, uEye, uLipUpper, uLipUpperSize, uLipLower, uLipLowerSize;
uniform mat3 uHeadInverse;
uniform vec3 uSuit, uJacket, uGold, uSkin, uHair, uStocking, uSlipper, uShirt, uTie, uHat;
uniform sampler2D uEmbroidery, uStrands;

struct Look { vec3 color; float rough; float metal; float height; vec3 glow; };

vec4 triplanar(sampler2D t, vec3 p, vec3 n, float scale) {
  vec3 w = pow(abs(n), vec3(4.0));
  w /= (w.x + w.y + w.z);
  return texture2D(t, p.zy * scale) * w.x + texture2D(t, p.xz * scale) * w.y + texture2D(t, p.xy * scale) * w.z;
}

// Bump mapping from a height in metres, by screen-space derivatives (Mikkelsen): no tangents needed on a sculpted mesh.
vec3 reliefNormal(vec3 surf, vec3 n, float h, float faceDirection) {
  vec3 dx = dFdx(surf);
  vec3 dy = dFdy(surf);
  vec2 dh = vec2(dFdx(h), dFdy(h));
  vec3 r1 = cross(dy, n);
  vec3 r2 = cross(n, dx);
  float det = dot(dx, r1) * faceDirection;
  vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
  return normalize(abs(det) * n - grad);
}

float segmentT(vec3 p, vec3 a, vec3 b) { vec3 ab = b - a; return clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0); }

Look plain(vec3 c, float rough, float height) {
  Look l;
  l.color = c; l.rough = rough; l.metal = 0.0; l.height = height; l.glow = vec3(0.0);
  return l;
}

vec3 toHead(vec3 p) { return uHeadInverse * (p - uHead); }

Look skin(vec3 p) {
  vec3 h = toHead(p);
  Look l = plain(uSkin, 0.55, 0.0);
  // A little warmth in the cheeks and the ears, a cooler shadow along the shaven jaw.
  float cheek = smoothstep(0.03, 0.0, length(vec2(h.y + 0.012, abs(h.z) - 0.042))) * step(0.04, h.x);
  l.color = mix(l.color, l.color * vec3(1.08, 0.9, 0.86), cheek * 0.6);
  float jaw = smoothstep(-0.035, -0.06, h.y) * step(0.015, h.x) * (1.0 - smoothstep(0.08, 0.1, h.x));
  l.color = mix(l.color, l.color * vec3(0.86, 0.85, 0.9), jaw * 0.35);
  if (uPart > 1.5 && uPart < 2.5) {
    // The lips, a deeper rose, shaded softly from their middles.
    float upper = length((h - uLipUpper) / uLipUpperSize);
    float lower = length((h - uLipLower) / uLipLowerSize);
    float lips = smoothstep(1.25, 0.85, min(upper, lower)) * step(0.075, h.x);
    l.color = mix(l.color, l.color * vec3(0.84, 0.6, 0.57), lips);
    l.rough = mix(l.rough, 0.38, lips);
    // Eyebrows: a dark, slightly arched stroke over each eye, thicker at the inner end.
    float bz = abs(h.z) - uEye.z;
    float arch = 0.024 + 0.006 * (1.0 - bz * bz / 0.0004);
    float thick = mix(0.0042, 0.0026, smoothstep(-0.012, 0.02, bz));
    float brow = step(0.075, h.x) * smoothstep(thick, thick * 0.5, abs(h.y - arch)) * step(abs(bz), 0.021) * step(-0.014, bz);
    l.color = mix(l.color, uHair * 0.9, brow * 0.9);
    l.height += brow * 0.0004;
  }
  // A faint warmth in the shadows, as light does in skin.
  l.glow = l.color * 0.035;
  return l;
}

float hash2(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }

// Gold braid: a band of raised chevrons between two cords, sequins sewn down its middle, each tilted its own way.
// across runs 0 to 1 from one edge of the band to the other; along is metres down its length.
Look braid(float across, float along) {
  float chevron = 1.0 - abs(fract(along * 70.0 + abs(across - 0.5) * 1.8) - 0.5) * 2.0;
  float cords = max(smoothstep(0.14, 0.04, abs(across - 0.07)), smoothstep(0.14, 0.04, abs(across - 0.93)));
  vec2 grid = vec2(across * 3.0, along * 240.0);
  vec2 cell = floor(grid);
  vec2 f = fract(grid) - 0.5;
  float a = hash2(cell) * 6.2831;
  float sequin = step(length(f * vec2(1.0, 1.2)), 0.42) * step(abs(across - 0.5), 0.33);
  Look l;
  l.color = uGold * mix(mix(0.7, 1.1, chevron), 1.25, max(cords * 0.5, sequin));
  l.rough = mix(mix(0.34, 0.26, cords), 0.12, sequin);
  l.metal = 1.0;
  l.height = (chevron * (1.0 - sequin) * 0.7 + cords) * 0.0009 + dot(f, vec2(cos(a), sin(a))) * 0.0012 * sequin;
  l.glow = vec3(0.0);
  return l;
}

// Bare silk, with a tone-on-tone figure woven into it (no gold).
Look silk(vec3 c) {
  vec4 e = triplanar(uEmbroidery, vRest, vRestN, 3.3);
  Look l = plain(c * mix(1.0, 1.12, smoothstep(0.4, 0.7, e.r)), 0.4, e.g * 0.00035);
  return l;
}

// A band test: 1 inside a band of the given width centred on d = 0, with soft edges.
float band(float d, float width) { return smoothstep(width * 0.5 + 0.002, width * 0.5 - 0.002, abs(d)); }

float halfOpenAt(float y) { return uOpen.x + max(0.0, uOpen.z - y) * uOpen.y; }

Look bodyLook() {
  vec3 p = vRest;
  // Slippers.
  if (p.y < uAnkle) return plain(uSlipper, 0.32, 0.0);
  // Stockings to just under the knee.
  if (p.y < uKneeBand) return plain(uStocking, 0.62, 0.0);
  if (p.y < uSashLow) {
    if (uCivilian > 0.5) return plain(uSuit, 0.7, 0.0);
    // The breeches: silk, with the braid of the alamares down the outside of each thigh and a band at the knee.
    bool left = p.z < 0.0;
    vec3 a = left ? uHipL : uHipR;
    vec3 b = left ? uKneeL : uKneeR;
    float t = segmentT(p, a, b);
    vec3 axis = a + (b - a) * t;
    vec3 off = normalize(p - axis);
    float outer = left ? -off.z : off.z;
    float side = atan(off.x, outer);
    if (abs(side) < 0.42 && outer > 0.0) return braid(side / 0.84 + 0.5, p.y);
    float garter = band(p.y - uKneeBand - 0.016, 0.03);
    if (garter > 0.5) return braid((p.y - uKneeBand - 0.001) / 0.03, atan(p.x, p.z) * 0.08);
    return silk(uSuit);
  }
  // The shirt's sleeves under the jacket's, seen only at the cuff.
  if (abs(p.z) > 0.21) return plain(uShirt, 0.6, 0.0);
  if (p.y < uHem + 0.005) {
    // The sash: satin, gathered in soft horizontal folds.
    float fold = sin(p.y * 260.0) * 0.0006;
    return plain(uCivilian > 0.5 ? uSuit : uTie, 0.34, fold);
  }
  if (p.y > uNeck + 0.055) return skin(p);
  // Above the sash: a white shirt, pleated down the front, with the thin tie.
  float centre = abs(p.z);
  float front = step(0.0, p.x);
  float tie = front * step(centre, 0.0085 - max(0.0, 1.24 - p.y) * 0.02) * step(1.16, p.y) * step(p.y, uNeck + 0.02);
  if (tie > 0.5) return plain(uTie, 0.4, 0.0);
  float pleat = sin(p.z * 700.0) * 0.00035 * front * step(centre, 0.07);
  return plain(uShirt, 0.58, pleat);
}

Look jacketLook() {
  vec3 p = vRest;
  float sideSign = p.z < 0.0 ? -1.0 : 1.0;
  // The epaulettes: raised rolls of gold thread, ridged across, with a fringe of loops at their edge.
  float epaulette = smoothstep(uShoulderY + 0.02, uShoulderY + 0.04, p.y) * smoothstep(0.09, 0.12, abs(p.z));
  if (epaulette > 0.5) {
    float ridge = sin(atan(p.x, abs(p.z) - 0.2) * 46.0) * 0.5 + 0.5;
    Look e;
    e.color = uGold * (0.8 + 0.35 * ridge);
    e.rough = 0.24;
    e.metal = 1.0;
    e.height = ridge * 0.0016;
    e.glow = vec3(0.0);
    return e;
  }
  // Braid down both edges of the open front, round the hem, round the cuffs, over the shoulders and down the seams.
  if (p.x > 0.0 && abs(p.z) < 0.2) {
    float d = abs(p.z) - halfOpenAt(p.y);
    if (d > 0.0 && d < 0.045) return braid(d / 0.045, p.y);
  }
  float hemAt = uHem + max(0.0, p.x) * 0.35 + max(0.0, p.x - 0.03) * 0.6;
  if (abs(p.z) < 0.21 && p.y - hemAt < 0.045) return braid((p.y - hemAt) / 0.045, atan(p.z, p.x) * 0.15);
  vec3 wrist = p.z < 0.0 ? uWristL : uWristR;
  vec3 elbow = p.z < 0.0 ? uElbowL : uElbowR;
  vec3 shoulder = vec3(-0.026, uShoulderY, 0.19 * sideSign);
  if (abs(p.z) > 0.19) {
    float t = segmentT(p, elbow, wrist);
    float reach = length(wrist - elbow);
    if (t * reach > reach - 0.075) return braid((reach - t * reach) / 0.075, atan(p.y - elbow.y, p.x - elbow.x) * 0.05);
    // The seam along the top and outside of the sleeve.
    bool upper = dot(p - elbow, shoulder - elbow) > 0.0;
    vec3 a = upper ? shoulder : elbow;
    vec3 b = upper ? elbow : wrist;
    vec3 axis = a + (b - a) * segmentT(p, a, b);
    vec3 off = normalize(p - axis);
    float outward = dot(off, normalize(vec3(0.0, 0.45, sideSign)));
    if (outward > 0.9) return braid((outward - 0.9) / 0.1, length(p - shoulder));
  } else {
    // Over the top of each shoulder, from the collar out.
    if (abs(p.z) > 0.06 && p.y > uShoulderY - 0.02 && abs(p.x + 0.012) < 0.016) return braid((p.x + 0.028) / 0.032, abs(p.z));
    // Down each side seam under the arm.
    if (abs(p.z) > 0.1 && p.y < uShoulderY - 0.07 && abs(p.x + 0.015) < 0.015) return braid((p.x + 0.03) / 0.03, p.y);
  }
  return silk(uJacket);
}

Look paint() {
  if (uPart < 0.5) return bodyLook();
  if (uPart < 1.5) return jacketLook();
  if (uPart < 2.5 || uPart > 4.5) return skin(vRest);
  vec4 strand = triplanar(uStrands, vRest, vRestN, uPart < 3.5 ? 22.0 : 8.0);
  if (uPart < 3.5) {
    Look l = plain(uHair * (0.8 + 0.4 * strand.r), 0.48, strand.r * 0.0006);
    return l;
  }
  // The montera: curled black astrakhan above a smooth band.
  vec3 h = toHead(vRest);
  float band = step(h.y, 0.062);
  Look l = plain(uHat * (1.0 + 0.5 * strand.r * (1.0 - band)), mix(0.7, 0.42, band), strand.r * 0.0009 * (1.0 - band));
  return l;
}
`;

/** The eyes: a wet white with the iris looking straight out of the head. */
export function eyeMaterial(map: THREE.Texture) {
  return new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
}

