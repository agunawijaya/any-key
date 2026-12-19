/*
 * The bullring, built once from the shapes in lib/sol-y-sombra/plaza.ts:
 * the red planked barrier with its burladeros and the bulls' door, the
 * passage, the wall, fifteen rows of stepped stone seats turned round the
 * ring as one profile, the arcaded gallery with its columns, the tiled roof,
 * and the great gate. The sand is its own (sand3d.ts). Everything casts and
 * takes the sun's shadow, so the line between sol and sombra falls across
 * the sand by itself.
 */

import * as THREE from "three";
import { GATE_TUNNEL, gallery, gateCut, PLAZA, roofRim, row, wallRadius } from "@/lib/sol-y-sombra/plaza";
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

/**
 * The great gate's tunnel, painted on the opening by interior mapping: each
 * pixel follows the view ray into an imaginary vaulted passage behind the
 * wall (walls of stone, a sanded floor, the far end lit), so the opening has
 * real depth and parallax without a hole cut through the stands. `glow`
 * brightens the far end into the evening light when the gate stands open.
 */
function gateTunnel(p: PosterPalette): THREE.Mesh {
  const w = PLAZA.gateWidth;
  const h = PLAZA.gateHeight + w / 2;
  const material = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uStone: { value: new THREE.Color(p.arch.sun).multiplyScalar(0.3) },
      uFloor: { value: new THREE.Color(p.sand.sun).multiplyScalar(0.3) },
      uFar: { value: new THREE.Color(p.gateGlow) },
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
      const float SPRING = ${PLAZA.gateHeight.toFixed(3)};
      const float DEPTH = ${GATE_TUNNEL.toFixed(1)};
      void main() {
        // The arch's outline on the wall.
        if (vPos.y > SPRING && length(vec2(vPos.x, vPos.y - SPRING)) > W) discard;
        vec3 ray = normalize(vPos - vEye);
        float t = 1e5;
        float which = 0.0;
        // Side walls, the floor, the far end.
        if (abs(ray.x) > 1e-4) { float tw = (sign(ray.x) * W - vPos.x) / ray.x; if (tw > 0.0 && tw < t) { t = tw; which = 1.0; } }
        if (ray.y < -1e-4) { float tf = -vPos.y / ray.y; if (tf < t) { t = tf; which = 2.0; } }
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

/** Where the four burladeros stand round the ring: away from the gate and the bulls' door. */
const BURLADEROS = [0.35, 1.95, 3.55, 4.75];

/**
 * The burladeros: board screens standing just off the barrier, each with a
 * gap behind it a person can slip into when the bull comes. Red planks like
 * the barrier, edged in white, with a white ring painted on.
 */
function burladeros(p: PosterPalette, boards: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const width = 1.9;
  const height = 1.6;
  const red = new THREE.MeshStandardMaterial({ color: p.barrier.sun, roughness: 0.78, bumpMap: boards, bumpScale: 2.2 });
  const white = standard(p.barrierTop.sun, { flatShading: false });
  for (const a of BURLADEROS) {
    const screen = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.07), red);
    board.position.y = height / 2;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.07, 0.09), white);
    edge.position.y = height;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 40), white);
    ring.position.set(0, height * 0.55, 0.04);
    screen.add(shadowed(board), shadowed(edge), ring);
    board.layers.enable(AO_LAYER);
    const r = PLAZA.ring - 0.75;
    screen.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    screen.lookAt(0, 0, 0);
    group.add(screen);
  }
  return group;
}

export function buildPlaza(palette: PosterPalette): THREE.Group {
  const group = new THREE.Group();
  const p = palette;

  // The barrier: red planks facing the sand, the grain showing through the paint, a pale cap, a white rail line.
  const planks = woodTexture();
  const boards = planks.clone();
  boards.repeat.set(70, 1);
  boards.needsUpdate = true;
  const barrier = new THREE.Mesh(
    new THREE.CylinderGeometry(PLAZA.ring, PLAZA.ring, PLAZA.barrierHeight, SEGMENTS * 2, 1, true),
    new THREE.MeshStandardMaterial({ color: p.barrier.sun, roughness: 0.78, bumpMap: boards, bumpScale: 2.2, side: THREE.DoubleSide }),
  );
  barrier.position.y = PLAZA.barrierHeight / 2;
  barrier.layers.enable(AO_LAYER);
  group.add(shadowed(barrier));
  const cap = new THREE.Mesh(new THREE.RingGeometry(PLAZA.ring - 0.02, PLAZA.ring + 0.14, SEGMENTS), standard(p.barrierTop.sun, { flatShading: false }));
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = PLAZA.barrierHeight;
  group.add(shadowed(cap));
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.ring - 0.03, PLAZA.ring - 0.03, 0.06, SEGMENTS, 1, true), standard(p.barrierTop.sun, { side: THREE.DoubleSide, flatShading: false }));
  rail.position.y = PLAZA.barrierHeight * 0.33;
  group.add(rail);
  group.add(burladeros(p, boards));
  const passage = new THREE.Mesh(new THREE.RingGeometry(PLAZA.ring, wallRadius(), SEGMENTS), standard(p.passage.sun));
  passage.rotation.x = -Math.PI / 2;
  passage.position.y = 0.005;
  group.add(shadowed(passage, false, true));

  // The bulls' door: a darker set of boards in the barrier.
  const torilAngle = PLAZA.torilAzimuth;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(PLAZA.torilWidth, PLAZA.barrierHeight * 0.96), standard("#5a1a16"));
  door.position.set(Math.cos(torilAngle) * (PLAZA.ring - 0.04), PLAZA.barrierHeight * 0.48, Math.sin(torilAngle) * (PLAZA.ring - 0.04));
  door.lookAt(0, PLAZA.barrierHeight * 0.48, 0);
  group.add(door);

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
  // The stands' shade comes from a plain stand-in, not from thousands of steps and columns drawn into the shadow map every frame.
  group.traverse((o) => (o.castShadow = false));
  group.add(shadowCaster());
  return group;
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
  const barrier = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.ring, PLAZA.ring, PLAZA.barrierHeight, 96, 1, true), hidden);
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
