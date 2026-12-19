/*
 * The light the ring gives back: the sky, the stands and the sand rendered
 * once from the middle of the ring into a cube and prefiltered (PMREM), and
 * given to every material as its environment. It is what lets gold look like
 * gold, silk like silk and a wet hide like a wet hide: each reflects the
 * stands and the sky it is really under, blurred as much as it is rough.
 * Rendered again only when the afternoon turns to evening.
 */

import * as THREE from "three";
import type { Lighting } from "./palette";

/** The sky: a gradient from the horizon haze to the zenith, with the sun's glow (or the stars' dark) in it. */
export function skyDome(l: Lighting, radius = 300): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(l.sky.top) },
      horizon: { value: new THREE.Color(l.sky.horizon) },
      sun: { value: new THREE.Vector3(0, 1, 0) },
      glow: { value: new THREE.Color(l.sun.color) },
      night: { value: l.stars ? 1 : 0 },
    },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 top; uniform vec3 horizon; uniform vec3 sun; uniform vec3 glow; uniform float night;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(horizon, top, pow(h, 0.55));
        // Below the horizon (seen only in reflections) the haze darkens towards the ground.
        c = mix(c, horizon * 0.55, smoothstep(0.0, -0.3, vDir.y));
        float s = max(0.0, dot(normalize(vDir), normalize(sun)));
        c += glow * (pow(s, 64.0) * 1.6 + pow(s, 6.0) * 0.25) * (1.0 - night * 0.8);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), material);
  dome.name = "sky";
  return dome;
}

/** Points the sky's sun glow the way the light comes from. */
export function aimSky(sky: THREE.Mesh, towardSun: THREE.Vector3) {
  (sky.material as THREE.ShaderMaterial).uniforms.sun.value.copy(towardSun).normalize();
}

/**
 * The environment for a lighting: `world` (the plaza, with its sky) rendered
 * from just above the middle of the sand; with no world, a stand-in of sky,
 * sand and a ring of stands, for the character lab.
 */
export function buildEnvironment(renderer: THREE.WebGLRenderer, l: Lighting, world?: THREE.Object3D, towardSun = new THREE.Vector3(0.5, 0.6, -0.4)): THREE.Texture {
  const scene = new THREE.Scene();
  if (world) scene.add(world);
  else {
    const sky = skyDome(l, 50);
    aimSky(sky, towardSun);
    scene.add(sky);
    const sand = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: l.stars ? "#5a4636" : "#d9b47a" }));
    sand.rotation.x = -Math.PI / 2;
    scene.add(sand);
    const stands = new THREE.Mesh(new THREE.CylinderGeometry(30, 26, 14, 48, 1, true), new THREE.MeshBasicMaterial({ color: l.stars ? "#2a2236" : "#c79a6a", side: THREE.BackSide }));
    stands.position.y = 5;
    scene.add(stands);
    if (l.lamps)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(l.lamps.color).multiplyScalar(6) }));
        lamp.position.set(Math.cos(a) * 27, 13, Math.sin(a) * 27);
        scene.add(lamp);
      }
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02, 0.1, 400, { size: 256, position: new THREE.Vector3(0, 1.6, 0) });
  pmrem.dispose();
  if (world) scene.remove(world);
  return target.texture;
}
