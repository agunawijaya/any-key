/*
 * Sculpts one mesh off the main thread: a person's or the bull's part, by
 * name. Several of these run side by side (sculptPool.ts), so the people and
 * the bull are ready in a fraction of the time one thread would take, and
 * the page never stalls while they are made.
 */

import { sculptBullPart, type BullPartName } from "./bull/bullMeshes";
import { sculptPersonPart, type PersonPartName } from "./people/personMeshes";

type Job = { id: number; kind: "person"; part: PersonPartName } | { id: number; kind: "bull"; part: BullPartName };

self.addEventListener("message", (event: MessageEvent<Job>) => {
  const job = event.data;
  try {
    const mesh = job.kind === "person" ? sculptPersonPart(job.part) : sculptBullPart(job.part);
    const buffers = [mesh.positions.buffer, mesh.normals.buffer, mesh.indices.buffer, mesh.joints.buffer, mesh.weights.buffer];
    if (mesh.uvs) buffers.push(mesh.uvs.buffer);
    (self as unknown as Worker).postMessage({ id: job.id, mesh }, buffers as ArrayBuffer[]);
  } catch (error) {
    (self as unknown as Worker).postMessage({ id: job.id, error: String(error) });
  }
});
