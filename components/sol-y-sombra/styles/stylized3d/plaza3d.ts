/*
 * The bullring, built once from the shapes in lib/sol-y-sombra/plaza.ts:
 * the red planked barrier with its burladeros and the bulls' door, the
 * passage, the wall, fifteen rows of stepped stone seats turned round the
 * ring as one profile, the arcaded gallery with its columns, the tiled roof,
 * and the great gate. The sand is its own (sand3d.ts). Everything casts and
 * takes the sun's shadow, so the line between sol and sombra falls across
 * the sand by itself.
 *
 * Two things move: the bulls' door swings open on its hinge (`swingToril`),
 * and the boards shake where the bull has knocked them (`shakeBoards`), both
 * as the frame says.
 */

import * as THREE from "three";
import { BURLADEROS, GATE_TUNNEL, gallery, gateCut, PLAZA, roofRim, row, wallRadius } from "@/lib/sol-y-sombra/plaza";
import type { Vec3 } from "@/lib/sol-y-sombra/rig/vec";
import type { PosterPalette } from "../poster/palette";
import { AO_LAYER } from "./post";
import { woodTexture } from "./textures";

const SEGMENTS = 160;

const standard = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, flatShading: true, ...extra });

function shadowed<T extends THREE.Object3D>(o: T, cast = true, receive = true): T {
  o.castShadow = cast;
  o.receiveShadow = receive;
  return o;
}

/** A ring-shaped surface turned from a profile of (radius, height) points, coloured band by band. */
function turned(points: [number, number][], colors: string[], segments = SEGMENTS): THREE.Mesh {
  const geometry = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
  // Each band between profile points takes its colour; the lathe lays out vertices profile point by profile point per segment.
  const count = geometry.attributes.position.count;
  const colorsAttr = new Float32Array(count * 3);
  const c = new THREE.Color();
  const perRing = points.length;
  for (let i = 0; i < count; i++) {
    c.set(colors[Math.min(colors.length - 1, i % perRing)]);
    colorsAttr.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colorsAttr, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true, side: THREE.DoubleSide }));
  return shadowed(mesh);
}

type Tunnel = { width: number; height: number; depth: number; arched: boolean; stone: THREE.Color; floor: THREE.Color; far: THREE.Color };

/**
 * A passage behind an opening, painted on the opening by interior mapping:
 * each pixel follows the view ray into an imaginary passage behind the wall
 * (walls of stone, a sanded floor, the far end lit), so the opening has real
 * depth and parallax without a hole cut through the stands. The great gate's
 * is vaulted; the way to the pens is square and low. `uGlow` brightens the
 * far end (the evening light outside the gate, a lamp in the pens).
 */
function tunnel(t: Tunnel): THREE.Mesh {
  const w = t.width;
  const h = t.arched ? t.height + w / 2 : t.height;
  const material = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uStone: { value: t.stone },
      uFloor: { value: t.floor },
      uFar: { value: t.far },
      uGlow: { value: 0 },
      uDark: { value: 0 },
    },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vEye;
      void main() {
        vPos = position;
        vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uStone, uFloor, uFar;
      uniform float uGlow, uDark;
      varying vec3 vPos;
      varying vec3 vEye;
      const float W = ${(w / 2).toFixed(3)};
      const float SPRING = ${(t.arched ? t.height : 1000).toFixed(3)};
      const float TOP = ${h.toFixed(3)};
      const float DEPTH = ${t.depth.toFixed(1)};
      void main() {
        // The arch's outline on the wall.
        if (vPos.y > SPRING && length(vec2(vPos.x, vPos.y - SPRING)) > W) discard;
        vec3 ray = normalize(vPos - vEye);
        float t = 1e5;
        float which = 0.0;
        // Side walls, the floor, a flat ceiling where there is no vault, the far end.
        if (abs(ray.x) > 1e-4) { float tw = (sign(ray.x) * W - vPos.x) / ray.x; if (tw > 0.0 && tw < t) { t = tw; which = 1.0; } }
        if (ray.y < -1e-4) { float tf = -vPos.y / ray.y; if (tf < t) { t = tf; which = 2.0; } }
        if (ray.y > 1e-4 && SPRING > 999.0) { float tc = (TOP - vPos.y) / ray.y; if (tc < t) { t = tc; which = 4.0; } }
        if (ray.z < -1e-4) { float te = (-DEPTH - vPos.z) / ray.z; if (te < t) { t = te; which = 3.0; } }
        vec3 hit = vPos + ray * t;
        // The vault above the springing line.
        if (hit.y > SPRING && which < 2.5) {
          vec2 o = vec2(vPos.x, vPos.y - SPRING);
          vec2 d = ray.xy;
          float a = dot(d, d);
          float b = dot(o, d);
          float c = dot(o, o) - W * W;
          float tv = (-b + sqrt(max(0.0, b * b - a * c))) / max(a, 1e-5);
          if (tv > 0.0 && tv < t) { t = tv; which = 4.0; hit = vPos + ray * t; }
        }
        float depth = clamp(-hit.z / DEPTH, 0.0, 1.0);
        vec3 c = uStone;
        if (which > 1.5 && which < 2.5) c = uFloor;
        // Courses of stone on the walls and vault.
        if (which < 1.5 || which > 3.5) c *= 0.85 + 0.15 * step(0.06, fract(hit.y * 2.2)) * step(0.04, fract(hit.z * 1.1 + floor(hit.y * 2.2) * 0.5));
        // Light falls off into the passage from the ring; the far end is lit from beyond.
        float lit = mix(0.8, 0.06, pow(depth, 0.5)) * (1.0 - 0.5 * uDark);
        // Open, the far end glows with the light outside; at night, where the bloom is keener, less so, or it would haze the whole picture.
        vec3 far = uFar * mix(0.07, mix(2.4, 0.9, uDark), uGlow);
        vec3 colour = which > 2.5 && which < 3.5 ? far : c * lit + far * 0.5 * depth * depth;
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  plane.geometry.translate(0, h / 2, 0);
  return plane;
}

function gateTunnel(p: PosterPalette): THREE.Mesh {
  return tunnel({
    width: PLAZA.gateWidth,
    height: PLAZA.gateHeight,
    depth: GATE_TUNNEL,
    arched: true,
    stone: new THREE.Color(p.arch.sun).multiplyScalar(0.3),
    floor: new THREE.Color(p.sand.sun).multiplyScalar(0.3),
    far: new THREE.Color(p.gateGlow),
  });
}

/* ---------- The boards ---------- */

/** Where the boards were last knocked, how hard and how long ago, shared by every material that shakes. */
type Shake = { uShakeAt: { value: THREE.Vector2 }; uShakeAmp: { value: number }; uShakeAge: { value: number } };

/**
 * Lets a material's boards shake: near the knock, the tops of the planks
 * spring out and back, dying away in a second. The bottoms, set in the sand,
 * stay put.
 */
function shaking(material: THREE.MeshStandardMaterial, shake: Shake, height: number, base: number) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shake);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform vec2 uShakeAt;
uniform float uShakeAmp;
uniform float uShakeAge;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
{
  vec4 world = modelMatrix * vec4(transformed, 1.0);
  float near = exp(-pow(distance(world.xz, uShakeAt) / 1.3, 2.0));
  float up = clamp((world.y - ${base.toFixed(3)}) / ${height.toFixed(3)}, 0.0, 1.0);
  float ring = exp(-uShakeAge * 5.0) * sin(uShakeAge * 48.0);
  vec2 out2 = normalize(world.xz + 1e-4);
  vec3 push = vec3(out2.x, 0.0, out2.y) * uShakeAmp * near * up * ring * 0.06;
  transformed += (inverse(mat3(modelMatrix)) * push);
}`,
      );
  };
  material.customProgramCacheKey = () => `shaking-boards/${height}/${base}`;
}

/* ---------- The bulls' door ---------- */

/** Half the bulls' door's opening as an angle round the ring. */
const TORIL_HALF_ANGLE = PLAZA.torilWidth / 2 / PLAZA.ring;
/**
 * The door's hinge post, and the post it shuts against. It hangs on the post
 * away from where the cameras watch the bull come in, so open, its face
 * shows through the gap.
 */
const HINGE_AZIMUTH = PLAZA.torilAzimuth + TORIL_HALF_ANGLE;
const LATCH_AZIMUTH = PLAZA.torilAzimuth - TORIL_HALF_ANGLE;

const around = (azimuth: number, radius: number, height = 0) => new THREE.Vector3(Math.cos(azimuth) * radius, height, Math.sin(azimuth) * radius);
/** The turn about the vertical that points an object's +x along a direction on the sand. */
const yawTowards = (d: THREE.Vector3) => Math.atan2(-d.z, d.x);

/**
 * The bulls' door: one leaf of the barrier's own planks, iron-strapped,
 * hinged at one post of its gap; open, it stands out across the passage,
 * closing it off so the bull comes straight through. Behind it, the low way
 * to the pens in the wall, and in the evening a lamp's warm light from
 * there, spilling across the passage and the sand.
 */
function bullsDoor(p: PosterPalette, boards: THREE.Texture, shake: Shake): THREE.Group {
  const group = new THREE.Group();
  const h = PLAZA.barrierHeight;
  const w = PLAZA.torilWidth - 0.03;
  const leaf = new THREE.Group();
  const planks = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.barrier.sun).multiplyScalar(0.86), roughness: 0.8, bumpMap: boards, bumpScale: 2.2 });
  shaking(planks, shake, h, 0);
  const iron = standard("#2a2422", { roughness: 0.55, metalness: 0.4, flatShading: false });
  const white = standard(p.barrierTop.sun, { flatShading: false });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.985, 0.07), planks);
  panel.position.set(w / 2, (h * 0.985) / 2, 0);
  leaf.add(shadowed(panel));
  for (const y of [0.28, h - 0.36]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.07, 0.09), iron);
    strap.position.set(w * 0.39 + 0.03, y, 0);
    leaf.add(shadowed(strap));
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.12), white);
  cap.position.set(w / 2, h - 0.03, 0);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.085), white);
  rail.position.set(w / 2, h * 0.33, 0);
  leaf.add(shadowed(cap), rail);
  const hinge = around(HINGE_AZIMUTH, PLAZA.ring - 0.03);
  leaf.position.copy(hinge);
  const shut = yawTowards(around(LATCH_AZIMUTH, PLAZA.ring - 0.03).sub(hinge).normalize());
  // Open, it stands straight out from its post across the passage, never into the ring.
  const open = yawTowards(new THREE.Vector3(Math.cos(HINGE_AZIMUTH), 0, Math.sin(HINGE_AZIMUTH)));
  leaf.rotation.y = shut;
  leaf.traverse((o) => o.layers.enable(AO_LAYER));
  group.add(leaf);

  // The two posts the door hangs between.
  const post = standard(p.barrierTop.sun, { flatShading: false });
  for (const a of [HINGE_AZIMUTH, LATCH_AZIMUTH]) {
    const at = around(a, PLAZA.ring + 0.02);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, h + 0.05, 0.16), post);
    mesh.position.set(at.x, (h + 0.05) / 2, at.z);
    mesh.lookAt(0, (h + 0.05) / 2, 0);
    group.add(shadowed(mesh));
  }

  // The way to the pens, low and square in the wall behind.
  const way = tunnel({
    width: PLAZA.torilWidth + 0.2,
    height: PLAZA.torilHeight,
    depth: 6,
    arched: false,
    stone: new THREE.Color(p.wall.sun).multiplyScalar(0.22),
    floor: new THREE.Color(p.passage.sun).multiplyScalar(0.25),
    far: new THREE.Color("#ffb45c"),
  });
  const wayAt = around(PLAZA.torilAzimuth, wallRadius() - 0.02);
  way.position.copy(wayAt);
  way.lookAt(0, 0, 0);
  group.add(way);

  // The lamp's light spilling out of the pens: a warm pool from the doorway across the passage and onto the sand.
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 6.5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uLight: { value: 0 }, uColour: { value: new THREE.Color("#ff9e48") } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uLight; uniform vec3 uColour; varying vec2 vUv;
        void main() {
          // Brightest at the doorway (v = 1), fanning and fading into the ring.
          float along = vUv.y;
          float across = abs(vUv.x - 0.5) * 2.0 / mix(0.55, 1.0, 1.0 - along);
          float light = uLight * pow(along, 1.6) * (1.0 - smoothstep(0.55, 1.0, across));
          gl_FragColor = vec4(uColour * light * 0.55, 1.0);
        }`,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.rotation.z = -(PLAZA.torilAzimuth + Math.PI / 2);
  const poolAt = around(PLAZA.torilAzimuth, wallRadius() - 3.25, 0.015);
  pool.position.copy(poolAt);
  pool.renderOrder = 1;
  group.add(pool);

  group.userData = { leaf, shut, open, way, pool };
  return group;
}

/** Swings the bulls' door: 0 shut, 1 standing right open. The pens' lamp shows only in the evening, and only through an open door. */
export function swingToril(plaza: THREE.Group, amount: number, dark: boolean) {
  const door = plaza.userData.toril as THREE.Group | undefined;
  if (!door) return;
  const { leaf, shut, open, way, pool } = door.userData as { leaf: THREE.Group; shut: number; open: number; way: THREE.Mesh; pool: THREE.Mesh };
  // A heavy leaf: it starts slowly, swings, and eases to a stop.
  const swing = amount * amount * (3 - 2 * amount);
  leaf.rotation.y = shut + Math.atan2(Math.sin(open - shut), Math.cos(open - shut)) * swing;
  const lit = dark ? swing : 0;
  const u = (way.material as THREE.ShaderMaterial).uniforms;
  u.uGlow.value = 0.1 + 0.9 * lit;
  u.uDark.value = dark ? 1 : 0;
  (pool.material as THREE.ShaderMaterial).uniforms.uLight.value = lit;
  pool.visible = lit > 0.01;
  const lamp = door.userData.lamp as THREE.PointLight | undefined;
  if (lamp) lamp.intensity = 7 * lit;
}

/** Shakes the boards where the bull knocked them, `age` seconds ago, as hard as `amount` (0–1). */
export function shakeBoards(plaza: THREE.Group, knock: { at: Vec3; shake: number; age: number } | null) {
  const shake = plaza.userData.shake as Shake | undefined;
  if (!shake) return;
  shake.uShakeAmp.value = knock ? knock.shake : 0;
  shake.uShakeAge.value = knock ? knock.age : 0;
  if (knock) shake.uShakeAt.value.set(knock.at.x, knock.at.z);
}

/**
 * The burladeros: board screens standing just off the barrier, each with a
 * gap behind it a person can slip into when the bull comes. Red planks like
 * the barrier, edged in white, with a white ring painted on.
 */
function burladeros(p: PosterPalette, boards: THREE.Texture, shake: Shake): THREE.Group {
  const group = new THREE.Group();
  const { width, height } = BURLADEROS;
  const red = new THREE.MeshStandardMaterial({ color: p.barrier.sun, roughness: 0.78, bumpMap: boards, bumpScale: 2.2 });
  shaking(red, shake, height, 0);
  const white = standard(p.barrierTop.sun, { flatShading: false });
  for (const a of BURLADEROS.azimuths) {
    const screen = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.07), red);
    board.position.y = height / 2;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.07, 0.09), white);
    edge.position.y = height;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 40), white);
    ring.position.set(0, height * 0.55, 0.04);
    screen.add(shadowed(board), shadowed(edge), ring);
    board.layers.enable(AO_LAYER);
    const r = PLAZA.ring - BURLADEROS.standOff;
    screen.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    screen.lookAt(0, 0, 0);
    group.add(screen);
  }
  return group;
}

/** A cylinder's start and sweep (three.js measures round from +z) that leave the bulls' door's gap open. */
const BARRIER_SWEEP = [Math.PI / 2 - PLAZA.torilAzimuth + TORIL_HALF_ANGLE, Math.PI * 2 - 2 * TORIL_HALF_ANGLE] as const;
/** The same for a flat ring laid on the ground (it measures from +x, the other way round once laid down). */
const GROUND_SWEEP = [-PLAZA.torilAzimuth + TORIL_HALF_ANGLE, Math.PI * 2 - 2 * TORIL_HALF_ANGLE] as const;

export function buildPlaza(palette: PosterPalette): THREE.Group {
  const group = new THREE.Group();
  const p = palette;
  const shake: Shake = { uShakeAt: { value: new THREE.Vector2(0, 0) }, uShakeAmp: { value: 0 }, uShakeAge: { value: 0 } };

  // The barrier: red planks facing the sand, the grain showing through the paint, a pale cap, a white rail line; a gap for the bulls' door.
  const planks = woodTexture();
  const boards = planks.clone();
  boards.repeat.set(70, 1);
  boards.needsUpdate = true;
  const boardMaterial = new THREE.MeshStandardMaterial({ color: p.barrier.sun, roughness: 0.78, bumpMap: boards, bumpScale: 2.2, side: THREE.DoubleSide });
  shaking(boardMaterial, shake, PLAZA.barrierHeight, 0);
  const barrier = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.ring, PLAZA.ring, PLAZA.barrierHeight, SEGMENTS * 2, 1, true, ...BARRIER_SWEEP), boardMaterial);
  barrier.position.y = PLAZA.barrierHeight / 2;
  barrier.layers.enable(AO_LAYER);
  group.add(shadowed(barrier));
  const cap = new THREE.Mesh(new THREE.RingGeometry(PLAZA.ring - 0.02, PLAZA.ring + 0.14, SEGMENTS, 1, ...GROUND_SWEEP), standard(p.barrierTop.sun, { flatShading: false }));
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = PLAZA.barrierHeight;
  group.add(shadowed(cap));
  const rail = new THREE.Mesh(
    new THREE.CylinderGeometry(PLAZA.ring - 0.03, PLAZA.ring - 0.03, 0.06, SEGMENTS, 1, true, ...BARRIER_SWEEP),
    standard(p.barrierTop.sun, { side: THREE.DoubleSide, flatShading: false }),
  );
  rail.position.y = PLAZA.barrierHeight * 0.33;
  group.add(rail);
  group.add(burladeros(p, boards, shake));
  const passage = new THREE.Mesh(new THREE.RingGeometry(PLAZA.ring, wallRadius(), SEGMENTS), standard(p.passage.sun));
  passage.rotation.x = -Math.PI / 2;
  passage.position.y = 0.005;
  group.add(shadowed(passage, false, true));

  const toril = bullsDoor(p, boards, shake);
  group.add(toril);

  // The stands: the wall, then a step per row, turned round the ring as one profile.
  const profile: [number, number][] = [
    [wallRadius(), 0],
    [wallRadius(), PLAZA.wallHeight],
  ];
  const bands: string[] = [p.wall.sun, p.wall.sun];
  for (let i = 0; i <= PLAZA.rows; i++) {
    const r = row(i);
    const prev = i === 0 ? { radius: wallRadius(), height: PLAZA.wallHeight } : row(i - 1);
    // Riser up from the row below, then the seat (tread) out to this row's edge.
    profile.push([i === 0 ? wallRadius() + 0.3 : r.radius - 0.001, prev.height + (i === 0 ? 0 : 0)]);
    profile.push([r.radius, r.height]);
    profile.push([r.radius + PLAZA.rowDepth * 0.999, r.height]);
    bands.push(p.riser.sun, p.riser.sun, i % 2 ? p.step.sun : p.wall.sun);
  }
  group.add(turned(profile, bands));

  // The gallery: a floor, a back wall, columns and a band of arches above them, then the roof.
  const g = gallery();
  const galleryFloor = new THREE.Mesh(new THREE.RingGeometry(g.radius, g.back, SEGMENTS), standard(p.step.sun));
  galleryFloor.rotation.x = -Math.PI / 2;
  galleryFloor.position.y = g.floor;
  group.add(shadowed(galleryFloor));
  const back = new THREE.Mesh(new THREE.CylinderGeometry(g.back, g.back, g.height - g.floor, SEGMENTS, 1, true), standard(p.arch.sun, { side: THREE.DoubleSide }));
  back.position.y = (g.floor + g.height) / 2;
  group.add(shadowed(back));
  const columns = 72;
  const column = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, g.height - g.floor - 0.9, 12), standard(new THREE.Color(p.column.sun).lerp(new THREE.Color("#efe2c8"), 0.45).getStyle(), { flatShading: false }), columns);
  const m = new THREE.Matrix4();
  for (let i = 0; i < columns; i++) {
    const a = (i / columns) * Math.PI * 2;
    m.makeTranslation(Math.cos(a) * (g.radius + 0.35), g.floor + (g.height - g.floor - 0.9) / 2, Math.sin(a) * (g.radius + 0.35));
    column.setMatrixAt(i, m);
  }
  // The columns cast no shade: their thin stripes would break the one clean line between sol and sombra that the ring is named for.
  group.add(shadowed(column, false, true));
  const arches = new THREE.Mesh(new THREE.CylinderGeometry(g.radius + 0.35, g.radius + 0.35, 0.9, SEGMENTS, 1, true), standard(p.arch.sun, { side: THREE.DoubleSide }));
  arches.position.y = g.height - 0.45;
  group.add(shadowed(arches));
  const rim = roofRim();
  const roof = turned(
    [
      [g.radius + 0.2, g.height],
      [rim.radius + 0.6, rim.height],
    ],
    [p.roof.sun, p.roof.sun],
  );
  group.add(roof);

  // The great gate: a dark arched opening cut through the lower rows, with a pale surround.
  const cut = gateCut();
  const gateR = row(cut.rows).radius;
  const gate = new THREE.Group();
  const surround = new THREE.Mesh(new THREE.BoxGeometry(PLAZA.gateWidth + 1.4, cut.top, 0.6), standard(p.arch.sun));
  surround.position.set(0, cut.top / 2, -0.32);
  const opening = gateTunnel(p);
  opening.position.z = 0.01;
  gate.add(shadowed(surround), opening);
  const a = PLAZA.gateAzimuth;
  gate.position.set(Math.cos(a) * (wallRadius() + 0.02), 0, Math.sin(a) * (wallRadius() + 0.02));
  gate.lookAt(0, 0, 0);
  // The block that fills the rows above the gate's arch, reaching back to the row it is cut through.
  const block = new THREE.Mesh(new THREE.BoxGeometry(PLAZA.gateWidth + 1.4, cut.top - PLAZA.wallHeight, gateR - wallRadius()), standard(p.wall.sun));
  block.position.set(0, (cut.top + PLAZA.wallHeight) / 2, -(gateR - wallRadius()) / 2);
  gate.add(shadowed(block));
  group.add(gate);
  group.userData.gateOpening = opening;
  group.userData.toril = toril;
  group.userData.shake = shake;
  // The stands' shade comes from a plain stand-in, not from thousands of steps and columns drawn into the shadow map every frame.
  group.traverse((o) => (o.castShadow = false));
  group.add(shadowCaster());
  // The door leaf throws its own shadow, open or shut.
  toril.userData.leaf.traverse((o: THREE.Object3D) => (o.castShadow = true));
  return group;
}

/** The pens' lamp, for the evening: its warm light catches the bull as it comes through the door. */
export function pensLamp(plaza: THREE.Group): THREE.PointLight {
  const lamp = new THREE.PointLight("#ffa552", 0, 11, 2);
  lamp.position.copy(around(PLAZA.torilAzimuth, wallRadius() + 0.6, 1.9));
  (plaza.userData.toril as THREE.Group).userData.lamp = lamp;
  return lamp;
}

/**
 * What throws the stands' shade: the rim of the roof and the wall below it
 * as one open drum, the barrier as another, drawn only into the shadow map.
 * The line it lays across the sand is the same as the real stands would; it
 * costs a few hundred triangles instead of the whole plaza.
 */
function shadowCaster(): THREE.Group {
  const group = new THREE.Group();
  const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const rim = roofRim();
  const g = gallery();
  const stands = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(wallRadius(), 0),
        new THREE.Vector2(g.radius, g.floor),
        new THREE.Vector2(g.radius + 0.2, g.height),
        new THREE.Vector2(rim.radius + 0.6, rim.height),
      ],
      96,
    ),
    hidden,
  );
  const barrier = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.ring, PLAZA.ring, PLAZA.barrierHeight, 96, 1, true, ...BARRIER_SWEEP), hidden);
  barrier.position.y = PLAZA.barrierHeight / 2;
  for (const m of [stands, barrier]) {
    m.castShadow = true;
    m.receiveShadow = false;
    // Drawn into the shadow map from either side.
    (m.material as THREE.Material).side = THREE.DoubleSide;
    m.renderOrder = -1;
  }
  group.add(stands, barrier);
  return group;
}
