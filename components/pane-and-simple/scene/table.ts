import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COLS, ROWS, type Pane } from "@/lib/pane-and-simple/table";
import { PANE, PANE_HEIGHT, sheet, SHEET_ROWS, windowOf } from "./glass";

/*
 * The tabletop, and the coloured light on it.
 *
 * The panes throw no shadows of the usual kind. Each one is drawn, as seen
 * from the lamp, into a "light map" of the table: white where the light
 * arrives untouched, coloured where it came through glass, dark where the
 * leading stopped it. There are two maps: one for the sun, redrawn only when
 * a pane moves, and one for the marble, redrawn as it rolls.
 */

/** From a cell's centre at the edge to the rail. */
const MARGIN = 0.78;
export const HALF_W = (COLS - 1) / 2 + MARGIN;
export const HALF_D = (ROWS - 1) / 2 + MARGIN;
const MOST_PANES = COLS * ROWS;
/** How far a shadow falls per unit of height, and which way: a morning sun from behind, a little to the left, so that both leanings catch it. */
const SUN = new THREE.Vector2(-0.42, -1.12);

const windowShader = /* glsl */ `
  uniform sampler2D sheet;
  float archTop(float u) { float k = 2.0 * u - 1.0; return ${PANE.straight.toFixed(3)} + ${PANE.arch.toFixed(3)} * sqrt(max(0.0, 1.0 - k * k)); }
  vec3 throughGlass(float u, float y, float window, float blur) {
    vec2 uv = vec2(clamp(u, 0.004, 0.996), clamp(y / ${PANE_HEIGHT.toFixed(3)}, 0.004, 0.996));
    vec2 cell = vec2(mod(window, 3.0), floor(window / 3.0));
    vec3 glass = texture2D(sheet, (cell + uv) / vec2(3.0, ${SHEET_ROWS.toFixed(1)})).rgb;
    glass = pow(glass, vec3(1.3)) * 1.35;
    float inside = smoothstep(-blur, blur, u) * smoothstep(-blur, blur, 1.0 - u) * smoothstep(-blur, blur, archTop(clamp(u, 0.0, 1.0)) - y);
    return mix(vec3(1.0), glass, inside);
  }`;

/** Draws every pane's patch of coloured light. `lamp` is a height and place for the marble, or the sun's slope. */
function patchMaterial(isSun: boolean) {
  return new THREE.ShaderMaterial({
    defines: (isSun ? { SUN: 1 } : {}) as { [name: string]: number },
    uniforms: { sheet: { value: sheet() }, lamp: { value: new THREE.Vector3() }, half2: { value: new THREE.Vector2(HALF_W, HALF_D) } },
    vertexShader: /* glsl */ `
      attribute vec4 ends; attribute vec2 kind;
      uniform vec3 lamp; uniform vec2 half2;
      varying vec2 floorAt; varying vec4 pane; varying vec2 what;
      void main() {
        vec2 along = normalize(ends.zw - ends.xy);
        vec2 foot = mix(ends.xy - along * 0.06, ends.zw + along * 0.06, position.x);
        #ifdef SUN
          vec2 away = -lamp.xy * ${(PANE_HEIGHT * 1.05).toFixed(3)} * position.y;
        #else
          vec2 away = normalize(foot - lamp.xy) * 60.0 * position.y;
        #endif
        floorAt = foot + away;
        pane = ends; what = kind;
        gl_Position = vec4(floorAt.x / half2.x, -floorAt.y / half2.y, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 lamp;
      varying vec2 floorAt; varying vec4 pane; varying vec2 what;
      ${windowShader}
      float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
      void main() {
        #ifdef SUN
          vec2 ray = lamp.xy;
        #else
          vec2 ray = lamp.xy - floorAt;
        #endif
        vec2 side = pane.zw - pane.xy;
        float denominator = cross2(ray, side);
        if (abs(denominator) < 1e-4) discard;
        float s = cross2(pane.xy - floorAt, side) / denominator;
        float u = cross2(pane.xy - floorAt, ray) / denominator;
        #ifdef SUN
          float y = s;
        #else
          if (s > 1.0) discard;
          float y = s * lamp.z;
        #endif
        if (s < -0.02) discard;
        float rise = max(0.02, what.y);
        gl_FragColor = vec4(throughGlass(u, y / rise, what.x, 0.012 + 0.05 * y), 1.0);
      }`,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

class LightMap {
  readonly target: THREE.WebGLRenderTarget;
  readonly material: THREE.ShaderMaterial;
  private scene = new THREE.Scene();

  constructor(isSun: boolean, size: number, geometry: THREE.BufferGeometry) {
    this.target = new THREE.WebGLRenderTarget(size, Math.round((size * HALF_D) / HALF_W), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
    this.material = patchMaterial(isSun);
    const patches = new THREE.Mesh(geometry, this.material);
    patches.frustumCulled = false;
    this.scene.add(patches);
  }

  draw(renderer: THREE.WebGLRenderer) {
    renderer.setRenderTarget(this.target);
    renderer.setClearColor("#ffffff", 1);
    renderer.clear();
    renderer.render(this.scene, flat);
    renderer.setRenderTarget(null);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
  }
}

const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** The glowing track the marble leaves, fading as it ages. */
class Trail {
  private now: THREE.WebGLRenderTarget;
  private before: THREE.WebGLRenderTarget;
  private material: THREE.ShaderMaterial;
  private scene = new THREE.Scene();
  private fresh = true;

  /** A new round starts on a clean table. */
  clear() {
    this.fresh = true;
  }

  constructor() {
    const make = () => new THREE.WebGLRenderTarget(800, Math.round((800 * HALF_D) / HALF_W), { type: THREE.HalfFloatType, depthBuffer: false });
    this.now = make();
    this.before = make();
    this.material = new THREE.ShaderMaterial({
      uniforms: { old: { value: null as THREE.Texture | null }, from: { value: new THREE.Vector2() }, to: { value: new THREE.Vector2() }, tint: { value: new THREE.Color() }, keep: { value: 1 }, half2: { value: new THREE.Vector2(HALF_W, HALF_D) } },
      vertexShader: `varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D old; uniform vec2 from, to, half2; uniform vec3 tint; uniform float keep; varying vec2 v;
        void main() {
          vec2 p = (v * 2.0 - 1.0) * half2 * vec2(1.0, -1.0);
          vec2 d = to - from;
          float t = clamp(dot(p - from, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
          float near = length(p - from - d * t);
          gl_FragColor = vec4(max(texture2D(old, v).rgb * keep, tint * smoothstep(0.17, 0.03, near)), 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    const sheetOfPaper = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    sheetOfPaper.frustumCulled = false;
    this.scene.add(sheetOfPaper);
  }

  draw(renderer: THREE.WebGLRenderer, x: number, z: number, tint: THREE.Color, seconds: number) {
    const { uniforms } = this.material;
    [this.now, this.before] = [this.before, this.now];
    uniforms.old.value = this.before.texture;
    uniforms.from.value.copy(uniforms.to.value);
    uniforms.to.value.set(x, z);
    if (uniforms.from.value.distanceTo(uniforms.to.value) > 2) uniforms.from.value.copy(uniforms.to.value);
    uniforms.tint.value.copy(tint);
    uniforms.keep.value = this.fresh ? 0 : Math.exp(-seconds * 0.55);
    this.fresh = false;
    renderer.setRenderTarget(this.now);
    renderer.render(this.scene, flat);
    renderer.setRenderTarget(null);
    return this.now.texture;
  }

  dispose() {
    this.now.dispose();
    this.before.dispose();
    this.material.dispose();
  }
}

const MOST_RIPPLES = 6;
export const MOST_FLOWERS = 5;

const tableShader = {
  vertexShader: `varying vec3 at; varying vec2 v; void main() { v = uv; vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D sunMap, marbleMap, trail;
    uniform float day, seconds, guides, shine;
    uniform vec2 half2, sunSlope;
    uniform vec3 marble, tint;
    uniform vec4 flowers[${MOST_FLOWERS}]; uniform vec3 flowerTints[${MOST_FLOWERS}]; uniform float tinting;
    uniform vec4 ripples[${MOST_RIPPLES}]; uniform vec3 rippleTints[${MOST_RIPPLES}];
    uniform vec4 beamA, beamB; uniform float beamGold;
    uniform vec4 pick;
    varying vec3 at; varying vec2 v;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float cloud(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.2; }
    float beam(vec2 p, vec4 b, float width) {
      float t = clamp(dot(p - b.xy, b.zw) / max(dot(b.zw, b.zw), 1e-5), 0.0, 1.0);
      return smoothstep(width, 0.0, length(p - b.xy - b.zw * t));
    }

    void main() {
      vec2 p = at.xz;
      // Pale marble with a few soft veins, and a brass pin at the middle of every cell.
      float vein = abs(cloud(p * 0.34 + cloud(p * 0.9) * 1.7) - 0.5);
      vec3 stone = mix(vec3(0.80, 0.77, 0.73), vec3(0.95, 0.935, 0.91), smoothstep(0.0, 0.07, vein) * 0.6 + 0.4);
      stone *= 0.96 + 0.05 * cloud(p * 6.0);
      vec2 grid = vec2(fract(p.x), fract(p.y + 0.5)) - 0.5;
      float pin = smoothstep(0.05, 0.03, length(grid));
      float inField = step(abs(p.x), half2.x - 0.4) * step(abs(p.y), half2.y - 0.4);
      stone = mix(stone, vec3(0.62, 0.45, 0.2), pin * inField * 0.8);

      stone = mix(stone * vec3(0.72, 0.66, 0.74), stone, day);

      vec2 edge = half2 - abs(p);
      float corner = smoothstep(-0.05, 0.7, edge.x) * smoothstep(-0.05, 0.7, edge.y);

      // Sunlight, through whatever glass is in its way; the marble stops it but gathers a bright spot.
      vec3 sun = texture2D(sunMap, v).rgb;
      vec2 thrown = p - marble.xy + sunSlope * 0.25;
      vec2 lengthways = normalize(sunSlope);
      float across = dot(thrown, vec2(-lengthways.y, lengthways.x)), along = dot(thrown, lengthways);
      float shade = smoothstep(1.15, 0.8, length(vec2(across, along * 0.62)) / 0.25);
      sun *= 1.0 - 0.62 * shade;
      sun += vec3(1.0, 0.9, 0.7) * 0.8 * smoothstep(0.13, 0.0, length(vec2(across, along * 0.7 + 0.02)));

      // The marble's own light, coloured by the same glass.
      vec3 own = texture2D(marbleMap, v).rgb;
      float far = length(vec3(p - marble.xy, marble.z));
      vec3 lampLight = own * mix(vec3(1.0, 0.93, 0.8), tint, tinting) * (1.15 / (1.0 + far * far * 0.055)) * smoothstep(20.0, 5.0, far);

      vec3 light = mix(vec3(0.030, 0.034, 0.085), vec3(0.27, 0.29, 0.36), day) * mix(0.55, 1.0, corner);
      light += sun * vec3(0.76, 0.69, 0.57) * day * mix(0.75, 1.0, corner);
      light += lampLight * mix(1.0, 0.0, day);

      vec3 extra = texture2D(trail, v).rgb * mix(0.55, 0.0, day);
      vec3 worn = texture2D(trail, v).rgb;
      stone = mix(stone, stone * mix(vec3(1.0), worn, 0.85), day * smoothstep(0.02, 0.5, max(worn.r, max(worn.g, worn.b))));

      for (int i = 0; i < ${MOST_FLOWERS}; i++) {
        vec4 f = flowers[i];
        if (f.w <= 0.0) continue;
        vec2 q = p - f.xy;
        float d = length(q);
        light += flowerTints[i] * f.w * mix(1.5, 0.35, day) / (1.0 + d * d * 2.4);
        // The time left, as a ring of light that burns away.
        float turnAt = fract(atan(q.x, -q.y) / 6.28318 + 1.0);
        float ring = smoothstep(0.045, 0.02, abs(d - 0.66));
        float left = smoothstep(f.z + 0.004, f.z - 0.004, turnAt);
        vec3 hot = mix(vec3(1.0, 0.16, 0.12), vec3(1.0, 0.72, 0.2), smoothstep(0.12, 0.4, f.z));
        extra += hot * ring * left * step(0.0, f.z) * mix(2.6, 0.0, day);
        stone = mix(stone, hot * 0.9, ring * left * step(0.0, f.z) * day);
        stone *= 1.0 - 0.16 * ring * (1.0 - left) * step(0.0, f.z);
      }

      for (int i = 0; i < ${MOST_RIPPLES}; i++) {
        float age = seconds - ripples[i].z;
        if (age < 0.0 || age > 1.6) continue;
        float d = length(p - ripples[i].xy);
        float wave = smoothstep(0.34, 0.0, abs(d - age * 7.0 * ripples[i].w)) * (1.0 - age / 1.6);
        extra += rippleTints[i] * wave * mix(0.85, 0.12, day) * ripples[i].w;
        stone = mix(stone, stone * rippleTints[i], wave * 0.6 * day);
      }

      // Which way each key would send the marble.
      float a = beam(p, beamA, 0.06), b = beam(p, beamB, 0.06);
      vec3 warm = vec3(1.0, 0.36, 0.2), cool = vec3(0.2, 0.5, 1.0), gold = vec3(1.0, 0.75, 0.15);
      float dash = 0.55 + 0.45 * step(0.45, fract((p.x + p.y) * 2.5 - seconds * 1.6));
      vec3 colourA = mix(warm, gold, step(0.5, mod(beamGold, 2.0))), colourB = mix(cool, gold, step(1.5, beamGold));
      extra += (colourA * a + colourB * b) * guides * dash * mix(0.9, 0.0, day);
      stone = mix(stone, colourA * 0.85, a * guides * dash * day * 0.9);
      stone = mix(stone, colourB * 0.85, b * guides * dash * day * 0.9);

      // Puzzle: the cell under the pointer.
      vec2 box = abs(p - pick.xy);
      float frame = smoothstep(0.47, 0.45, max(box.x, box.y)) * smoothstep(0.39, 0.41, max(box.x, box.y));
      stone = mix(stone, vec3(0.9, 0.6, 0.15), frame * pick.z);
      extra += vec3(1.0, 0.7, 0.2) * frame * pick.z * mix(0.7, 0.0, day);

      gl_FragColor = vec4(stone * light + extra, mix(0.84, 0.9, day));
    }`,
};

export class Table {
  readonly group = new THREE.Group();
  readonly under: THREE.MeshBasicMaterial;
  private ends = new THREE.InstancedBufferAttribute(new Float32Array(MOST_PANES * 4), 4);
  private kind = new THREE.InstancedBufferAttribute(new Float32Array(MOST_PANES * 2), 2);
  private patches: THREE.InstancedBufferGeometry;
  private sunMap: LightMap;
  private marbleMap: LightMap;
  private trail = new Trail();
  private nextRipple = 0;
  private sunStale = true;
  readonly uniforms;

  constructor() {
    const quad = new THREE.InstancedBufferGeometry();
    quad.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    quad.setAttribute("ends", this.ends);
    quad.setAttribute("kind", this.kind);
    quad.instanceCount = 0;
    this.patches = quad;
    this.sunMap = new LightMap(true, 2048, quad);
    this.sunMap.material.uniforms.lamp.value.set(SUN.x, SUN.y, 0);
    this.marbleMap = new LightMap(false, 1024, quad);

    this.uniforms = {
      sunMap: { value: this.sunMap.target.texture },
      marbleMap: { value: this.marbleMap.target.texture },
      trail: { value: null as THREE.Texture | null },
      day: { value: 1 },
      seconds: { value: 0 },
      guides: { value: 0 },
      half2: { value: new THREE.Vector2(HALF_W, HALF_D) },
      sunSlope: { value: SUN },
      marble: { value: new THREE.Vector3(0, 0, 0.3) },
      tint: { value: new THREE.Color("#ffffff") },
      /** How far the marble's light takes its colour: a hint of it, or all of it where the colour is the puzzle. */
      tinting: { value: 0.18 },
      flowerTints: { value: Array.from({ length: MOST_FLOWERS }, () => new THREE.Color("#ffb857")) },
      flowers: { value: Array.from({ length: MOST_FLOWERS }, () => new THREE.Vector4()) },
      ripples: { value: Array.from({ length: MOST_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 1)) },
      rippleTints: { value: Array.from({ length: MOST_RIPPLES }, () => new THREE.Color()) },
      beamA: { value: new THREE.Vector4() },
      beamB: { value: new THREE.Vector4() },
      beamGold: { value: 0 },
      pick: { value: new THREE.Vector4() },
    };
    const top = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, HALF_D * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...tableShader, uniforms: this.uniforms, transparent: true }));
    top.renderOrder = -1;
    const body = housing();
    this.under = body.under;
    this.group.add(top, body.group);
  }

  setPanes(panes: { x: number; z: number; pane: Pane; rise: number }[]) {
    panes.forEach((p, i) => {
      const k = PANE.half * Math.SQRT1_2;
      const s = p.pane.lean === "/" ? 1 : -1;
      this.ends.setXYZW(i, p.x - k, p.z + k * s, p.x + k, p.z - k * s);
      this.kind.setXY(i, windowOf(p.pane), p.rise);
    });
    this.ends.needsUpdate = this.kind.needsUpdate = true;
    this.patches.instanceCount = panes.length;
    this.sunStale = true;
  }

  clearTrail() {
    this.trail.clear();
  }

  dispose() {
    this.sunMap.dispose();
    this.marbleMap.dispose();
    this.trail.dispose();
  }

  ripple(x: number, z: number, colour: string, strength = 1) {
    const i = this.nextRipple++ % MOST_RIPPLES;
    this.uniforms.ripples.value[i].set(x, z, this.uniforms.seconds.value, strength);
    this.uniforms.rippleTints.value[i].set(colour);
  }

  draw(renderer: THREE.WebGLRenderer, marble: THREE.Vector3, tint: THREE.Color, seconds: number) {
    if (this.sunStale) this.sunMap.draw(renderer);
    this.sunStale = false;
    this.marbleMap.material.uniforms.lamp.value.set(marble.x, marble.z, 0.34);
    this.marbleMap.draw(renderer);
    this.uniforms.trail.value = this.trail.draw(renderer, marble.x, marble.z, tint, seconds);
    this.uniforms.marble.value.set(marble.x, marble.z, 0.34);
    this.uniforms.tint.value.copy(tint);
    this.uniforms.seconds.value += seconds;
  }
}

/** The brass rail, its corner posts and the dark wooden body the stone lies in. */
function housing() {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: "#c08a3a", metalness: 1, roughness: 0.27 });
  const wood = new THREE.MeshPhysicalMaterial({ color: "#5a2a24", roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const add = (geometry: THREE.BufferGeometry, paint: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.position.set(x, y, z);
    group.add(mesh);
  };
  const w = HALF_W * 2;
  const d = HALF_D * 2;
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(w + 0.36, 0.2, 0.18, 4, 0.07), brass, 0, 0.07, s * (HALF_D + 0.09));
    add(new RoundedBoxGeometry(0.18, 0.2, d + 0.36, 4, 0.07), brass, s * (HALF_W + 0.09), 0.07, 0);
    add(new RoundedBoxGeometry(w + 1.5, 0.62, 0.62, 5, 0.16), wood, 0, -0.27, s * (HALF_D + 0.44));
    add(new RoundedBoxGeometry(0.62, 0.62, d + 1.5, 5, 0.16), wood, s * (HALF_W + 0.44), -0.27, 0);
    for (const t of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.17, 0.2, 0.3, 28), brass, s * (HALF_W + 0.09), 0.12, t * (HALF_D + 0.09));
      add(new THREE.SphereGeometry(0.17, 28, 18), brass, s * (HALF_W + 0.09), 0.36, t * (HALF_D + 0.09));
    }
  }
  // What the polish shows where nothing stands: the dark under the stone.
  const under = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8f8880", depthWrite: false }));
  under.position.y = -0.4;
  under.renderOrder = -3;
  group.add(under);
  return { group, under: under.material };
}
