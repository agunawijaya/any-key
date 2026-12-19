/*
 * Hands sculpting jobs to a few workers and keeps what comes back for the
 * rest of the visit: every person shares one set of meshes, and switching
 * appearance or quality never sculpts anything twice. Where workers cannot
 * start, the same code runs on the main thread instead.
 */

import type { BullPartName } from "./bull/bullMeshes";
import type { PersonPartName, SkinnedMeshData } from "./people/personMeshes";

type Kind = "person" | "bull";
type Pending = { resolve: (m: SkinnedMeshData) => void; reject: (e: Error) => void };

const results = new Map<string, Promise<SkinnedMeshData>>();
let workers: Worker[] | null = null;
let next = 0;
let jobId = 0;
const pending = new Map<number, Pending>();

function pool(): Worker[] {
  if (workers) return workers;
  workers = [];
  if (typeof Worker === "undefined") return workers;
  const count = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
  try {
    for (let i = 0; i < count; i++) {
      const worker = new Worker(new URL("./sculpt.worker.ts", import.meta.url), { type: "module" });
      worker.addEventListener("message", (event: MessageEvent<{ id: number; mesh?: SkinnedMeshData; error?: string }>) => {
        const job = pending.get(event.data.id);
        if (!job) return;
        pending.delete(event.data.id);
        if (event.data.mesh) job.resolve(event.data.mesh);
        else job.reject(new Error(event.data.error ?? "sculpting failed"));
      });
      workers.push(worker);
    }
  } catch {
    workers = [];
  }
  return workers;
}

async function onThisThread(kind: Kind, part: string): Promise<SkinnedMeshData> {
  if (kind === "person") {
    const { sculptPersonPart } = await import("./people/personMeshes");
    return sculptPersonPart(part as PersonPartName);
  }
  const { sculptBullPart } = await import("./bull/bullMeshes");
  return sculptBullPart(part as BullPartName);
}

/** One sculpted part, made once per visit. */
export function sculpt(kind: "person", part: PersonPartName): Promise<SkinnedMeshData>;
export function sculpt(kind: "bull", part: BullPartName): Promise<SkinnedMeshData>;
export function sculpt(kind: Kind, part: string): Promise<SkinnedMeshData> {
  const key = `${kind}/${part}`;
  const known = results.get(key);
  if (known) return known;
  const all = pool();
  const made: Promise<SkinnedMeshData> = all.length
    ? new Promise<SkinnedMeshData>((resolve, reject) => {
        const id = ++jobId;
        pending.set(id, { resolve, reject });
        all[next++ % all.length].postMessage({ id, kind, part });
      }).catch(() => onThisThread(kind, part))
    : onThisThread(kind, part);
  results.set(key, made);
  return made;
}
