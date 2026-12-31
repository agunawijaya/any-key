import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildFlower, buildMarble, buildPane, MARBLE } from "@/components/pane-and-simple/scene/glass";
import { turn, type Heading, type Lean } from "@/lib/pane-and-simple/table";
import { enamel, landscape, live, noise, rgb, solid, tint, type Diorama } from "../sculpt";

/* Pane & Simple: the marble going round and round four panes of the game's own glass, and a flower in the middle. */

const GLASS = 0.27;
/** The corners of the marble's round, clockwise from the top left, and how the pane at each leans. */
const CORNERS: { x: number; z: number; lean: Lean; look: number }[] = [
  { x: -0.25, z: -0.2, lean: "/", look: 0 },
  { x: 0.25, z: -0.2, lean: "\\", look: 3 },
  { x: 0.25, z: 0.2, lean: "/", look: 2 },
  { x: -0.25, z: 0.2, lean: "\\", look: 5 },
];
const SPEED = 0.42;
const TABLE = 0.055;
/** Which way the Hall's sun carries the colours for each unit of height; shorter than life, to keep them on the table. */
const THROW = { x: 0.5, z: -0.13 };
const EDGE = 0.345;

export function paneAndSimple(): Diorama {
  const group = new THREE.Group();
  group.add(
    landscape({
      height: () => TABLE,
      color: (x, z) => tint(rgb("#efe8dc"), 0.9 + 0.14 * noise(x * 9 + noise(x * 22, z * 22) * 2, z * 9)),
      strata: ["#6a3029", "#5a2a24", "#4a201c"],
      depth: 0.07,
      roughness: 0.35,
    }).group,
  );
  const brass = enamel("#c08a3a", { metalness: 1, roughness: 0.28, clearcoat: 0 });
  for (const s of [-1, 1]) {
    group.add(solid(new RoundedBoxGeometry(0.72, 0.03, 0.02, 3, 0.008), brass, 0, TABLE + 0.01, s * 0.36));
    group.add(solid(new RoundedBoxGeometry(0.02, 0.03, 0.72, 3, 0.008), brass, s * 0.36, TABLE + 0.01, 0));
    for (const t of [-1, 1]) group.add(solid(new THREE.SphereGeometry(0.026, 18, 12), brass, s * 0.36, TABLE + 0.035, t * 0.36));
  }

  const panes = CORNERS.map(({ x, z, lean, look }) => {
    const { above, glass } = buildPane({ c: 0, r: 0, lean, look, knocks: 0 });
    const window = above.children[0] as THREE.Mesh;
    above.position.set(x, TABLE, z);
    above.scale.setScalar(GLASS);
    live(above);
    group.add(above, live(colouredShade(window.geometry, glass.map!, above)));
    return { above, glass, swing: 0 };
  });

  const flower = buildFlower();
  flower.above.position.y = TABLE;
  flower.above.scale.setScalar(0.42);
  live(flower.above);
  group.add(flower.above);

  const marble = buildMarble();
  marble.above.scale.setScalar(0.15);
  live(marble.above);
  marble.above.castShadow = true;
  group.add(marble.above);
  const radius = MARBLE * 0.15;

  let heading: Heading = [1, 0];
  let corner = 1;
  const place = new THREE.Vector3(CORNERS[0].x + 0.12, TABLE + radius, CORNERS[0].z);
  const axis = new THREE.Vector3();
  const roll = new THREE.Quaternion();
  return {
    group,
    lamp: "#ffd9a0",
    glow: [...panes.map((p) => p.glass), marble.paint, flower.core, ...flower.petals],
    step(dt, time) {
      const step = SPEED * dt;
      const target = CORNERS[corner];
      const left = Math.abs(target.x - place.x) + Math.abs(target.z - place.z);
      if (step >= left) {
        place.set(target.x, place.y, target.z);
        heading = turn(heading, target.lean);
        panes[corner].swing = 1;
        corner = (corner + 1) % CORNERS.length;
      } else {
        place.x += heading[0] * step;
        place.z += heading[1] * step;
      }
      marble.above.position.copy(place);
      if (step) marble.above.quaternion.premultiply(roll.setFromAxisAngle(axis.set(heading[1], 0, -heading[0]), step / radius));
      for (const pane of panes) {
        pane.swing *= Math.exp(-dt * 4);
        pane.above.rotation.x = Math.sin(pane.swing * 24) * pane.swing * 0.12;
      }
      flower.open(0.62 + Math.sin(time * 1.4) * 0.3);
      flower.above.rotation.y = time * 0.3;
    },
  };
}

/** The pane's own window laid flat along its shadow: the colour the sun carries through it. */
function colouredShade(window: THREE.BufferGeometry, map: THREE.Texture, pane: THREE.Object3D) {
  pane.updateMatrix();
  const geometry = window.clone().applyMatrix4(pane.matrix);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const height = position.getY(i) - pane.position.y;
    position.setXYZ(i, Math.min(EDGE, position.getX(i) + height * THROW.x), TABLE + 0.002, position.getZ(i) + height * THROW.z);
  }
  // Flattened, its own normals would point sideways.
  const up = new Float32Array(position.count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0));
  geometry.setAttribute("normal", new THREE.BufferAttribute(up, 3));
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
}
