/*
 * The bullring as a low-poly diorama, built once from the shapes in
 * lib/sol-y-sombra/plaza.ts: the sand with its painted circles, the red
 * barrier with the bulls' door, the passage, the wall, fifteen rows of
 * stepped stone seats turned round the ring as one profile, the arcaded
 * gallery with its columns, the tiled roof, and the great gate. Everything
 * casts and takes the sun's shadow, so the line between sol and sombra
 * falls across the sand by itself.
 */

import * as THREE from "three";
import { gallery, gateCut, PLAZA, roofRim, row, wallRadius } from "@/lib/sol-y-sombra/plaza";
import type { PosterPalette } from "../poster/palette";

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

export function buildPlaza(palette: PosterPalette): THREE.Group {
  const group = new THREE.Group();
  const p = palette;

  // The sand, a little darker towards the barrier, with the two painted circles.
  // The poster's sand has almost no blue in it, so the sky's light in the shade would turn it olive;
  // a paler, greyer sand takes the gold from the sun and the lilac from the sky instead.
  const sand = new THREE.Mesh(new THREE.CircleGeometry(PLAZA.ring + 0.05, 96), standard(new THREE.Color(p.sand.sun).lerp(new THREE.Color("#e9dcc8"), 0.45).getStyle(), { roughness: 1 }));
  sand.rotation.x = -Math.PI / 2;
  group.add(shadowed(sand, false, true));
  for (const inset of PLAZA.rings) {
    const r = PLAZA.ring - inset;
    const painted = new THREE.Mesh(new THREE.RingGeometry(r - 0.09, r + 0.09, 128), standard(p.painted.sun, { roughness: 1 }));
    painted.rotation.x = -Math.PI / 2;
    painted.position.y = 0.012;
    group.add(shadowed(painted, false, true));
  }

  // The barrier: red boards facing the sand, a pale cap, the passage and the wall behind.
  const barrier = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.ring, PLAZA.ring, PLAZA.barrierHeight, SEGMENTS, 1, true), standard(p.barrier.sun, { side: THREE.DoubleSide }));
  barrier.position.y = PLAZA.barrierHeight / 2;
  group.add(shadowed(barrier));
  const cap = new THREE.Mesh(new THREE.RingGeometry(PLAZA.ring - 0.02, PLAZA.ring + 0.14, SEGMENTS), standard(p.barrierTop.sun));
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = PLAZA.barrierHeight;
  group.add(shadowed(cap));
  // A board line along the barrier.
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.ring - 0.03, PLAZA.ring - 0.03, 0.08, SEGMENTS, 1, true), standard(p.barrierTop.sun, { side: THREE.DoubleSide }));
  rail.position.y = PLAZA.barrierHeight * 0.33;
  group.add(rail);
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
  const column = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, g.height - g.floor - 0.9, 8), standard(p.column.sun), columns);
  const m = new THREE.Matrix4();
  for (let i = 0; i < columns; i++) {
    const a = (i / columns) * Math.PI * 2;
    m.makeTranslation(Math.cos(a) * (g.radius + 0.35), g.floor + (g.height - g.floor - 0.9) / 2, Math.sin(a) * (g.radius + 0.35));
    column.setMatrixAt(i, m);
  }
  group.add(shadowed(column));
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
  const opening = new THREE.Mesh(new THREE.PlaneGeometry(PLAZA.gateWidth, PLAZA.gateHeight), new THREE.MeshBasicMaterial({ color: p.gateDark }));
  opening.position.y = PLAZA.gateHeight / 2;
  const surround = new THREE.Mesh(new THREE.BoxGeometry(PLAZA.gateWidth + 1.4, cut.top, 0.6), standard(p.arch.sun));
  surround.position.set(0, cut.top / 2, -0.32);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(PLAZA.gateWidth / 2, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: p.gateDark }));
  arch.position.y = PLAZA.gateHeight;
  gate.add(shadowed(surround), opening, arch);
  opening.position.z = 0.01;
  arch.position.z = 0.01;
  const a = PLAZA.gateAzimuth;
  gate.position.set(Math.cos(a) * (wallRadius() + 0.02), 0, Math.sin(a) * (wallRadius() + 0.02));
  gate.lookAt(0, 0, 0);
  // The block that fills the rows above the gate's arch, reaching back to the row it is cut through.
  const block = new THREE.Mesh(new THREE.BoxGeometry(PLAZA.gateWidth + 1.4, cut.top - PLAZA.wallHeight, gateR - wallRadius()), standard(p.wall.sun));
  block.position.set(0, (cut.top + PLAZA.wallHeight) / 2, -(gateR - wallRadius()) / 2);
  gate.add(shadowed(block));
  group.add(gate);
  group.userData.gateOpening = opening;
  return group;
}
