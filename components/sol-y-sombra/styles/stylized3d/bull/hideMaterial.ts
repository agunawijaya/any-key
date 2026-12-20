/*
 * The bull's surfaces, painted per pixel from the rest pose (as the suit is,
 * see suitMaterial.ts): a black hide with a short coat lying back along the
 * body that catches a soft sheen where the light rakes it, the curly
 * forehead, the wet muzzle, horns pale at the base and dark at the tip, and
 * glossy hooves. As the fight goes on the neck and shoulders take a sweat
 * gloss and dust settles on the legs and belly. The barrel swells with each
 * breath and the nostrils flare, moved in the vertex shader before skinning.
 */

import * as THREE from "three";
import type { BullColours } from "../../../render/bullFigure";
import { curlTexture, furTexture } from "../textures";
import { bullRig } from "./bullRig";
import { BULL_EYE, bullHeadPoint, facePoint, FOREHEAD, NOSTRIL } from "./bullSculpt";

export type BullPart = "hide" | "head" | "horns" | "hooves";
const PART_ID: Record<BullPart, number> = { hide: 0, head: 1, horns: 2, hooves: 3 };

/** What changes on the bull through a fight: breath, sweat and dust, shared by all its surfaces. */
export type HideState = { breath: { value: number }; sweat: { value: number }; dust: { value: number } };

export const newHideState = (): HideState => ({ breath: { value: 0 }, sweat: { value: 0 }, dust: { value: 0 } });

const v3 = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x, p.y, p.z);

export function hideMaterial(part: BullPart, c: BullColours, state: HideState, sand: string): THREE.MeshPhysicalMaterial {
  const rest = bullRig().rest;
  const material = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.7,
    // A coat, not rubber: a faint sheen that only shows where the light rakes along the ridges.
    sheen: part === "hide" || part === "head" ? 0.32 : 0,
    sheenColor: new THREE.Color(c.sheen).lerp(new THREE.Color("#9aa4c0"), 0.35),
    sheenRoughness: 0.65,
    envMapIntensity: part === "hide" || part === "head" ? 0.45 : 1,
    clearcoat: part === "horns" || part === "hooves" ? 0.4 : 0,
    clearcoatRoughness: 0.35,
  });
  const uniforms = {
    uPart: { value: PART_ID[part] },
    // The poster's body colour is a print's near-black; lit in 3D it reads brown, so the hide starts darker and lets the sheen model it.
    uBody: { value: new THREE.Color(c.body).multiplyScalar(0.3) },
    uLight: { value: new THREE.Color(c.light).multiplyScalar(0.45) },
    uMuzzle: { value: new THREE.Color(c.muzzle) },
    // Old ivory at the base, not paint-white.
    uHorn: { value: new THREE.Color(c.horn).lerp(new THREE.Color("#8a7a62"), 0.35) },
    uHornTip: { value: new THREE.Color(c.hornTip) },
    uHoof: { value: new THREE.Color(c.hoof) },
    uSand: { value: new THREE.Color(sand) },
    uHornBaseL: { value: v3(rest.horns[0][0]) },
    uHornBaseR: { value: v3(rest.horns[1][0]) },
    uNostrilL: { value: v3(bullHeadPoint(NOSTRIL.f, NOSTRIL.u, -NOSTRIL.r)) },
    uNostrilR: { value: v3(bullHeadPoint(NOSTRIL.f, NOSTRIL.u, NOSTRIL.r)) },
    uForehead: { value: v3(facePoint(FOREHEAD.along, FOREHEAD.out, FOREHEAD.across)) },
    uFur: { value: furTexture() },
    uCurls: { value: curlTexture("curls", 9) },
    uBreath: state.breath,
    uSweat: state.sweat,
    uDust: state.dust,
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${BREATHE}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;\nvRestN = objectNormal;\ntransformed += objectNormal * breathing(position);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HIDE}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nLook look = paint();\ndiffuseColor.rgb = look.color;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = look.rough;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = reliefNormal(-vViewPosition, normal, look.height, faceDirection);");
  };
  material.customProgramCacheKey = () => `bull-${part}`;
  return material;
}

/**
 * The bull's dark, wet eye: a deep brown iris filling the opening with a
 * horizontal pupil in it, the white showing at the back corner as a roused
 * bull's does, a moist rim, and a catchlight: the bright sky held in the
 * wet surface from wherever the eye is seen, so it reads even in shade.
 */
export function bullEyeMaterial(evening: boolean) {
  const q = bullRig().rest.headQ;
  const axis = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
  const material = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.4 });
  const uniforms = {
    uEyeL: { value: v3(facePoint(BULL_EYE.along, BULL_EYE.out, -BULL_EYE.across)) },
    uEyeR: { value: v3(facePoint(BULL_EYE.along, BULL_EYE.out, BULL_EYE.across)) },
    uForward: { value: axis(1, 0, 0) },
    uUp: { value: axis(0, 1, 0) },
    uSide: { value: axis(0, 0, 1) },
    // Under the evening's lamps and its keener bloom, a glint; in the afternoon sun, the sky's full spark.
    uGlint: { value: evening ? 0.6 : 3.2 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRestEye;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRestEye = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${EYE}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = eyeColour();")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += catchlight(normal);");
  };
  material.customProgramCacheKey = () => "bull-eye";
  return material;
}

const EYE = /* glsl */ `
varying vec3 vRestEye;
uniform vec3 uEyeL, uEyeR, uForward, uUp, uSide;
uniform float uGlint;

vec3 eyeColour() {
  vec3 c = distance(vRestEye, uEyeL) < distance(vRestEye, uEyeR) ? uEyeL : uEyeR;
  float side = dot(c - uEyeL, uSide) > 0.001 ? 1.0 : -1.0;
  vec3 d = normalize(vRestEye - c);
  float ahead = dot(d, uForward);
  float up = dot(d, uUp);
  float out_ = dot(d, uSide) * side;
  // Nearly black, a deep brown only where the light gets into it at the iris's edge.
  vec3 colour = mix(vec3(0.03, 0.016, 0.01), vec3(0.075, 0.038, 0.022), smoothstep(0.6, 0.78, out_) * (1.0 - smoothstep(0.86, 0.95, out_)));
  // The pupil: a soft, darker oval lying level across the middle.
  colour = mix(colour, vec3(0.006, 0.004, 0.004), smoothstep(0.86, 0.93, out_) * (1.0 - smoothstep(0.08, 0.2, abs(up))));
  // The white, a sliver at the back corner.
  colour = mix(colour, vec3(0.8, 0.74, 0.66), smoothstep(-0.45, -0.65, ahead) * smoothstep(0.1, 0.35, out_) * (1.0 - smoothstep(0.25, 0.45, abs(up))));
  // The moist rim where the lids would close.
  colour = mix(colour, vec3(0.22, 0.1, 0.08), 1.0 - smoothstep(0.08, 0.3, out_));
  return colour;
}

vec3 catchlight(vec3 n) {
  float glint = pow(max(dot(n, normalize(vec3(-0.25, 0.4, 0.88))), 0.0), 90.0);
  return vec3(1.0, 0.96, 0.88) * glint * uGlint;
}
`;

const BREATHE = /* glsl */ `
varying vec3 vRest;
varying vec3 vRestN;
uniform float uPart, uBreath;
uniform vec3 uNostrilL, uNostrilR;
// The barrel swells over the ribs with each breath; the nostrils flare.
float breathing(vec3 p) {
  if (uPart < 0.5) {
    float ribs = smoothstep(-1.05, -0.6, p.x) * smoothstep(0.35, -0.05, p.x) * smoothstep(1.3, 1.0, p.y);
    return ribs * uBreath * 0.012;
  }
  if (uPart < 1.5) {
    float n = max(smoothstep(0.035, 0.0, distance(p, uNostrilL)), smoothstep(0.035, 0.0, distance(p, uNostrilR)));
    return n * uBreath * 0.006;
  }
  return 0.0;
}
`;

const HIDE = /* glsl */ `
varying vec3 vRest;
varying vec3 vRestN;
uniform float uPart, uSweat, uDust;
uniform vec3 uBody, uLight, uMuzzle, uHorn, uHornTip, uHoof, uSand, uHornBaseL, uHornBaseR, uNostrilL, uNostrilR, uForehead;
uniform sampler2D uFur, uCurls;

struct Look { vec3 color; float rough; float height; };

vec4 triplanar(sampler2D t, vec3 p, vec3 n, float scale) {
  vec3 w = pow(abs(n), vec3(4.0));
  w /= (w.x + w.y + w.z);
  return texture2D(t, p.zy * scale) * w.x + texture2D(t, p.xz * scale) * w.y + texture2D(t, p.xy * scale) * w.z;
}

// The coat's tile has its strands along x. On the flanks and the back the hair lies back along the body (the
// body's x); on the chest and the rump, seen end on, it hangs down, so that view samples the tile turned.
vec4 coat(vec3 p, vec3 n, float scale) {
  vec3 w = pow(abs(n), vec3(4.0));
  w /= (w.x + w.y + w.z);
  return texture2D(uFur, p.yz * scale) * w.x + texture2D(uFur, p.xz * scale) * w.y + texture2D(uFur, p.xy * scale) * w.z;
}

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

float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }

Look hide(vec3 p) {
  // The coat lies back along the body: the fur tile's strands run along its x, the body's length.
  // Locks of hair a few centimetres long, deep enough to read from the camera of a close shot, over a fine grain.
  vec4 locks = coat(p, vRestN, 1.6);
  vec4 grain = coat(p * 1.7 + 0.37, vRestN, 3.2);
  vec4 fur = locks * 0.7 + grain * 0.3;
  Look l;
  l.color = mix(uBody, uLight, 0.2 * fur.r);
  l.rough = 0.66 - 0.12 * fur.r;
  l.height = locks.r * 0.0024 + grain.r * 0.0005;
  // Sweat on the neck and shoulders.
  float neck = smoothstep(-0.35, 0.15, p.x) * smoothstep(0.95, 1.25, p.y);
  l.rough = mix(l.rough, 0.28, neck * uSweat);
  // Dust on the legs and under the belly, patchy.
  float low = smoothstep(0.75, 0.2, p.y);
  float patchy = smoothstep(0.35, 0.75, hash(floor(p * 18.0)) * 0.5 + fur.g * 0.5);
  l.color = mix(l.color, uSand * 0.55, low * patchy * uDust * 0.7);
  l.rough = mix(l.rough, 0.9, low * uDust * 0.6);
  return l;
}

Look paint() {
  vec3 p = vRest;
  if (uPart < 0.5) return hide(p);
  if (uPart < 1.5) {
    Look l = hide(p);
    // The curly forehead between the horns.
    // The curly tuft on the forehead: tight curls standing out, a little browner where the sun bleaches them.
    float brow = smoothstep(0.12, 0.05, distance(p, uForehead));
    float curl = triplanar(uCurls, p, vRestN, 5.0).r;
    l.height = mix(l.height, curl * 0.005, brow);
    l.color = mix(l.color, mix(uBody, uLight * 1.6, 0.45 * curl), brow);
    l.rough = mix(l.rough, 0.8, brow);
    // The wet muzzle round the nostrils.
    float nose = smoothstep(0.075, 0.035, min(distance(p, uNostrilL), distance(p, uNostrilR)) - 0.0);
    l.color = mix(l.color, uMuzzle * 0.55, nose);
    l.rough = mix(l.rough, 0.22, nose);
    l.height *= 1.0 - nose;
    return l;
  }
  if (uPart < 2.5) {
    // Horns: pale at the base, darkening to the tip, with growth rings near the head.
    float t = clamp(min(distance(p, uHornBaseL), distance(p, uHornBaseR)) / 0.42, 0.0, 1.0);
    Look l;
    l.color = mix(uHorn, uHornTip, smoothstep(0.45, 0.95, t));
    l.rough = mix(0.5, 0.3, t);
    l.height = sin(t * 90.0) * 0.0003 * (1.0 - t);
    return l;
  }
  Look l;
  l.color = uHoof;
  l.rough = 0.38;
  l.height = 0.0;
  return l;
}
`;
