/*
 * The frame after the render: ambient occlusion so feet sit on the sand and
 * armpits, folds and the bull's belly darken where light can't reach; bloom
 * on what is brighter than white (sequins in the sun, the lamps, the open
 * gate); the filmic tone curve; then a gentle grade (warm highlights, cool
 * shade, blacks lifted a touch) and a soft vignette; and antialiasing.
 *
 * Quality decides the cost: low has no occlusion and smooths edges with
 * FXAA; medium and high add GTAO (high with more samples) and smooth edges
 * with SMAA, high on a denser image.
 */

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { FXAAPass } from "three/examples/jsm/postprocessing/FXAAPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export type Quality = "low" | "medium" | "high";

/** Objects on this layer are the ring's own surfaces: the sand, the barrier and everyone on it. */
export const AO_LAYER = 1;

const GRADE = {
  uniforms: {
    tDiffuse: { value: null },
    shade: { value: new THREE.Color("#c8d2f0") },
    light: { value: new THREE.Color("#fff0d6") },
    amount: { value: 0.35 },
    lift: { value: 0.025 },
    vignette: { value: 0.22 },
    tOcclusion: { value: null },
    occlusion: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse, tOcclusion;
    uniform vec3 shade, light;
    uniform float amount, lift, vignette, occlusion;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // The occlusion, worked out at a lower resolution, darkens here rather than in a pass of its own.
      if (occlusion > 0.0) c *= mix(1.0, texture2D(tOcclusion, vUv).r, occlusion);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(c, c * shade, (1.0 - smoothstep(0.05, 0.55, l)) * amount);
      c = mix(c, c * light, smoothstep(0.45, 1.0, l) * amount);
      c = c * (1.0 - lift) + lift;
      vec2 d = (vUv - 0.5) * vec2(1.25, 1.0);
      c *= 1.0 - vignette * smoothstep(0.3, 0.85, length(d));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export class Post {
  private readonly composer: EffectComposer;
  private readonly occlusion: GTAOPass | null = null;
  private readonly occlusionCamera = new THREE.PerspectiveCamera();
  private readonly bloom: UnrealBloomPass;
  private readonly grade: ShaderPass;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly quality: Quality,
  ) {
    // No multisampling: every pass after the render would pay to resolve it. Edges are smoothed at the end instead.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass(new RenderPass(scene, camera));
    if (quality !== "low") {
      // Only the ring's own surfaces take part, so the stands are background to the occlusion and cost it nothing.
      this.occlusionCamera.layers.set(AO_LAYER);
      this.occlusion = new GTAOPass(scene, this.occlusionCamera, 1, 1);
      this.occlusion.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: quality === "high" ? 12 : 4 });
      this.occlusion.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: quality === "high" ? 12 : 4 });
      // It only works the occlusion out; the grade applies it, saving two full-size passes.
      this.occlusion.output = GTAOPass.OUTPUT.Off;
      this.occlusion.needsSwap = false;
      this.composer.addPass(this.occlusion);
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.45, 2.4);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GRADE);
    if (this.occlusion) {
      this.grade.uniforms.tOcclusion.value = this.occlusion.pdRenderTarget.texture;
      this.grade.uniforms.occlusion.value = 0.85;
    }
    this.composer.addPass(this.grade);
    if (quality === "low") this.composer.addPass(new FXAAPass());
    else this.composer.addPass(new SMAAPass());
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    // Occlusion and glow are soft by nature: worked out at half the resolution they cost a quarter and look the same.
    const ao = this.quality === "high" ? 0.5 : 0.4;
    this.occlusion?.setSize(Math.round(width * pixelRatio * ao), Math.round(height * pixelRatio * ao));
    this.bloom.setSize(Math.round(width * pixelRatio * 0.5), Math.round(height * pixelRatio * 0.5));
  }

  /** The grade for an appearance: the afternoon warm and blue-shaded, the evening amber under the lamps. */
  setLook(dark: boolean) {
    const u = this.grade.uniforms;
    u.shade.value.set(dark ? "#a6b2ec" : "#aab4f4");
    u.light.value.set(dark ? "#ffdcaa" : "#fff0d6");
    u.amount.value = dark ? 0.42 : 0.5;
    u.lift.value = dark ? 0.03 : 0.022;
    u.vignette.value = dark ? 0.3 : 0.2;
    this.bloom.strength = dark ? 0.75 : 0.5;
    this.bloom.threshold = dark ? 1.6 : 2.4;
  }

  render() {
    if (this.occlusion) {
      this.occlusionCamera.copy(this.camera, false);
      this.occlusionCamera.layers.set(AO_LAYER);
    }
    this.composer.render();
  }

  dispose() {
    this.composer.dispose();
  }
}
