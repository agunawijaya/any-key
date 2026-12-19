/*
 * Meshing a distance field: naive surface nets.
 *
 * The field is sampled on a grid; every cell the surface passes through gets
 * one vertex (the mean of where the surface crosses its edges), and every
 * grid edge the surface crosses joins the four cells around it with a quad.
 * The quads close up into a watertight surface by construction. Each vertex
 * is then slid onto the true surface along the field's gradient and takes
 * the gradient as its normal, so the mesh is smooth without any averaging.
 *
 * Only cells near the surface are sampled finely: a coarse pass finds them
 * first, which keeps sculpting a whole bull at centimetre detail to a
 * fraction of a second.
 */

import type { Box, Shape } from "./field";

export type MeshData = {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
};

const COARSE = 4;

export function surfaceNet(shape: Shape, step: number, bounds: Box = shape.box, smoothing = 2): MeshData {
  const pad = step * 2;
  const ox = bounds.min.x - pad;
  const oy = bounds.min.y - pad;
  const oz = bounds.min.z - pad;
  const nx = Math.ceil((bounds.max.x - bounds.min.x + 2 * pad) / step) + 1;
  const ny = Math.ceil((bounds.max.y - bounds.min.y + 2 * pad) / step) + 1;
  const nz = Math.ceil((bounds.max.z - bounds.min.z + 2 * pad) / step) + 1;
  const field = sampleNarrowBand(shape, ox, oy, oz, step, nx, ny, nz);
  const at = (i: number, j: number, k: number) => field[i + nx * (j + ny * k)];

  // One vertex per cell the surface passes through.
  const cx = nx - 1;
  const cy = ny - 1;
  const cz = nz - 1;
  const cellVertex = new Int32Array(cx * cy * cz).fill(-1);
  const positions: number[] = [];
  const corner = new Float32Array(8);
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          const value = at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1));
          corner[c] = value;
          if (value < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        // The mean of the crossings on the cell's twelve edges.
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            if (c & bit) continue;
            const a = corner[c];
            const b = corner[c | bit];
            if (a < 0 === b < 0) continue;
            const t = a / (a - b);
            const x0 = c & 1;
            const y0 = (c >> 1) & 1;
            const z0 = (c >> 2) & 1;
            sx += x0 + (bit === 1 ? t : 0);
            sy += y0 + (bit === 2 ? t : 0);
            sz += z0 + (bit === 4 ? t : 0);
            n++;
          }
        cellVertex[i + cx * (j + cy * k)] = positions.length / 3;
        positions.push(ox + (i + sx / n) * step, oy + (j + sy / n) * step, oz + (k + sz / n) * step);
      }

  // A quad round every crossed grid edge, wound so its front faces outward.
  const indices: number[] = [];
  const cell = (i: number, j: number, k: number) => cellVertex[i + cx * (j + cy * k)];
  const quad = (a: number, b: number, c: number, d: number, outward: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (!outward) [b, d] = [d, b];
    // Split along the shorter diagonal, for the evener pair of triangles.
    const ac = dist2(positions, a, c);
    const bd = dist2(positions, b, d);
    if (ac <= bd) indices.push(a, b, c, a, c, d);
    else indices.push(a, b, d, b, c, d);
  };
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        if (cell(i, j, k) < 0) continue;
        const f = at(i, j, k);
        // Along x, the cells round the edge in the (y, z) plane.
        if (j > 0 && k > 0) {
          const g = at(i + 1, j, k);
          if (f < 0 !== g < 0) quad(cell(i, j, k), cell(i, j - 1, k), cell(i, j - 1, k - 1), cell(i, j, k - 1), f < 0);
        }
        // Along y, in the (z, x) plane.
        if (k > 0 && i > 0) {
          const g = at(i, j + 1, k);
          if (f < 0 !== g < 0) quad(cell(i, j, k), cell(i, j, k - 1), cell(i - 1, j, k - 1), cell(i - 1, j, k), f < 0);
        }
        // Along z, in the (x, y) plane.
        if (i > 0 && j > 0) {
          const g = at(i, j, k + 1);
          if (f < 0 !== g < 0) quad(cell(i, j, k), cell(i - 1, j, k), cell(i - 1, j - 1, k), cell(i, j - 1, k), f < 0);
        }
      }

  const pos = Float32Array.from(positions);
  const normals = new Float32Array(pos.length);
  const index = Uint32Array.from(indices);
  settle(shape, pos, normals, step);
  unfold(pos, normals, index, Float32Array.from(positions));
  smoothNormals(normals, index, pos.length / 3, smoothing);
  faceTheFolds(pos, normals, index);
  return { positions: pos, normals, indices: index };
}

/**
 * Averages each normal with its neighbours' a few times: the grid leaves a
 * faint ripple in the gradient, which a glossy surface would show as
 * quilting. The shape is untouched; only its shading is evened out.
 */
function smoothNormals(normals: Float32Array, index: Uint32Array, count: number, rounds: number) {
  if (rounds <= 0) return;
  const next = new Float32Array(normals.length);
  for (let r = 0; r < rounds; r++) {
    next.set(normals);
    for (let t = 0; t < index.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = index[t + e] * 3;
        const b = index[t + ((e + 1) % 3)] * 3;
        for (let c = 0; c < 3; c++) {
          next[a + c] += normals[b + c];
          next[b + c] += normals[a + c];
        }
      }
    for (let v = 0; v < count; v++) {
      const l = Math.hypot(next[v * 3], next[v * 3 + 1], next[v * 3 + 2]) || 1;
      normals[v * 3] = next[v * 3] / l;
      normals[v * 3 + 1] = next[v * 3 + 1] / l;
      normals[v * 3 + 2] = next[v * 3 + 2] / l;
    }
  }
}

/**
 * Where two creases meet (an eye socket's rim, between two fingers) sliding
 * vertices onto the surface can fold a triangle over. Those triangles'
 * corners are eased back towards where the net first put them until no
 * triangle faces the wrong way.
 */
function unfold(pos: Float32Array, normals: Float32Array, index: Uint32Array, original: Float32Array) {
  for (let round = 0; round < 6; round++) {
    const folded = new Set<number>();
    for (let t = 0; t < index.length; t += 3) if (faceDisagrees(pos, normals, index[t], index[t + 1], index[t + 2])) for (let k = 0; k < 3; k++) folded.add(index[t + k]);
    if (folded.size === 0) return;
    for (const v of folded) for (let c = 0; c < 3; c++) pos[v * 3 + c] = (pos[v * 3 + c] + original[v * 3 + c]) / 2;
  }
  // Whatever still folds goes back to where the net first put it: the net's own mesh does not fold there.
  for (let t = 0; t < index.length; t += 3)
    if (faceDisagrees(pos, normals, index[t], index[t + 1], index[t + 2])) for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) pos[index[t + k] * 3 + c] = original[index[t + k] * 3 + c];
}

/**
 * The last word on the normals of the few corners that still disagree with
 * their triangles (a sliver in the crease between two fingers): each takes
 * the average of its triangles' own normals, so the shading follows the
 * mesh there instead of the field.
 */
function faceTheFolds(pos: Float32Array, normals: Float32Array, index: Uint32Array) {
  for (let round = 0; round < 3; round++) {
    const flagged = new Set<number>();
    for (let t = 0; t < index.length; t += 3) if (faceDisagrees(pos, normals, index[t], index[t + 1], index[t + 2])) for (let k = 0; k < 3; k++) flagged.add(index[t + k]);
    if (flagged.size === 0) return;
    const sum = new Map<number, number[]>();
    for (let t = 0; t < index.length; t += 3) {
      const corners = [index[t], index[t + 1], index[t + 2]];
      if (!corners.some((v) => flagged.has(v))) continue;
      const n = faceNormal(pos, corners[0], corners[1], corners[2]);
      for (const v of corners) {
        if (!flagged.has(v)) continue;
        const acc = sum.get(v) ?? [0, 0, 0];
        acc[0] += n[0];
        acc[1] += n[1];
        acc[2] += n[2];
        sum.set(v, acc);
      }
    }
    for (const [v, n] of sum) {
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      normals[v * 3] = n[0] / l;
      normals[v * 3 + 1] = n[1] / l;
      normals[v * 3 + 2] = n[2] / l;
    }
  }
}

function faceNormal(p: Float32Array, a: number, b: number, c: number) {
  const ux = p[b * 3] - p[a * 3];
  const uy = p[b * 3 + 1] - p[a * 3 + 1];
  const uz = p[b * 3 + 2] - p[a * 3 + 2];
  const vx = p[c * 3] - p[a * 3];
  const vy = p[c * 3 + 1] - p[a * 3 + 1];
  const vz = p[c * 3 + 2] - p[a * 3 + 2];
  const fx = uy * vz - uz * vy;
  const fy = uz * vx - ux * vz;
  const fz = ux * vy - uy * vx;
  const l = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1;
  return [fx / l, fy / l, fz / l];
}

function faceDisagrees(p: Float32Array, n: Float32Array, a: number, b: number, c: number) {
  const f = faceNormal(p, a, b, c);
  const nx = n[a * 3] + n[b * 3] + n[c * 3];
  const ny = n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1];
  const nz = n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2];
  return f[0] * nx + f[1] * ny + f[2] * nz < 0;
}

function dist2(p: number[], a: number, b: number) {
  const dx = p[a * 3] - p[b * 3];
  const dy = p[a * 3 + 1] - p[b * 3 + 1];
  const dz = p[a * 3 + 2] - p[b * 3 + 2];
  return dx * dx + dy * dy + dz * dz;
}

/** Samples the field finely only where a coarse pass says the surface may be near. */
function sampleNarrowBand(shape: Shape, ox: number, oy: number, oz: number, step: number, nx: number, ny: number, nz: number) {
  const mx = Math.ceil((nx - 1) / COARSE) + 1;
  const my = Math.ceil((ny - 1) / COARSE) + 1;
  const mz = Math.ceil((nz - 1) / COARSE) + 1;
  const big = step * COARSE;
  const coarse = new Float32Array(mx * my * mz);
  for (let k = 0; k < mz; k++) for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) coarse[i + mx * (j + my * k)] = shape.at(ox + i * big, oy + j * big, oz + k * big);

  // A coarse cell is near the surface if any corner is within reach of it (generously: the field is only roughly a distance).
  const reach = big * 1.4;
  const near = new Uint8Array((mx - 1) * (my - 1) * (mz - 1));
  for (let k = 0; k < mz - 1; k++)
    for (let j = 0; j < my - 1; j++)
      for (let i = 0; i < mx - 1; i++) {
        let lo = Infinity;
        for (let c = 0; c < 8; c++) lo = Math.min(lo, Math.abs(coarse[i + (c & 1) + mx * (j + ((c >> 1) & 1) + my * (k + ((c >> 2) & 1)))]));
        if (lo < reach) near[i + (mx - 1) * (j + (my - 1) * k)] = 1;
      }

  const field = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    const ck = Math.min(mz - 2, Math.floor(k / COARSE));
    const tk = k / COARSE - ck;
    for (let j = 0; j < ny; j++) {
      const cj = Math.min(my - 2, Math.floor(j / COARSE));
      const tj = j / COARSE - cj;
      for (let i = 0; i < nx; i++) {
        const ci = Math.min(mx - 2, Math.floor(i / COARSE));
        const index = i + nx * (j + ny * k);
        if (near[ci + (mx - 1) * (cj + (my - 1) * ck)]) {
          field[index] = shape.at(ox + i * step, oy + j * step, oz + k * step);
          continue;
        }
        // Far from the surface only the sign matters: the coarse samples, blended.
        const ti = i / COARSE - ci;
        let value = 0;
        for (let c = 0; c < 8; c++) {
          const wx = c & 1 ? ti : 1 - ti;
          const wy = (c >> 1) & 1 ? tj : 1 - tj;
          const wz = (c >> 2) & 1 ? tk : 1 - tk;
          value += wx * wy * wz * coarse[ci + (c & 1) + mx * (cj + ((c >> 1) & 1) + my * (ck + ((c >> 2) & 1)))];
        }
        field[index] = value;
      }
    }
  }
  return field;
}

/** Slides each vertex onto the surface along the gradient, then takes the gradient there as its normal. */
function settle(shape: Shape, pos: Float32Array, normals: Float32Array, step: number) {
  const e = step * 0.2;
  const g = [0, 0, 0];
  // Forward differences: four samples a step instead of seven, and plenty near a smooth surface.
  const gradientAt = (x: number, y: number, z: number, d: number) => {
    g[0] = (shape.at(x + e, y, z) - d) / e;
    g[1] = (shape.at(x, y + e, z) - d) / e;
    g[2] = (shape.at(x, y, z + e) - d) / e;
    return g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
  };
  for (let v = 0; v < pos.length; v += 3) {
    const x0 = pos[v];
    const y0 = pos[v + 1];
    const z0 = pos[v + 2];
    let x = x0;
    let y = y0;
    let z = z0;
    for (let it = 0; it < 2; it++) {
      const d = shape.at(x, y, z);
      if (Math.abs(d) < step * 1e-3) break;
      const g2 = gradientAt(x, y, z, d);
      if (g2 < 1e-12) break;
      x -= (g[0] * d) / g2;
      y -= (g[1] * d) / g2;
      z -= (g[2] * d) / g2;
    }
    // Never further than a cell from where the net put it, so a thin place cannot fold over.
    const dx = x - x0;
    const dy = y - y0;
    const dz = z - z0;
    const moved = Math.hypot(dx, dy, dz);
    const limit = step * 0.9;
    const k = moved > limit ? limit / moved : 1;
    pos[v] = x0 + dx * k;
    pos[v + 1] = y0 + dy * k;
    pos[v + 2] = z0 + dz * k;
    // The normal from central differences, for smooth shading.
    const px = pos[v];
    const py = pos[v + 1];
    const pz = pos[v + 2];
    const nx = shape.at(px + e, py, pz) - shape.at(px - e, py, pz);
    const ny = shape.at(px, py + e, pz) - shape.at(px, py - e, pz);
    const nz = shape.at(px, py, pz + e) - shape.at(px, py, pz - e);
    const l = Math.hypot(nx, ny, nz) || 1;
    normals[v] = nx / l;
    normals[v + 1] = ny / l;
    normals[v + 2] = nz / l;
  }
}

/* ---------- Checks the tests run on every sculpted mesh ---------- */

/** Every edge shared by exactly two triangles, in opposite directions: a closed, consistently wound surface. */
export function isWatertight(mesh: MeshData) {
  const edges = new Map<string, number>();
  const ix = mesh.indices;
  for (let t = 0; t < ix.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = ix[t + e];
      const b = ix[t + ((e + 1) % 3)];
      const key = `${a},${b}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  for (const [key, count] of edges) {
    const [a, b] = key.split(",");
    if (count !== edges.get(`${b},${a}`)) return false;
  }
  return true;
}

/** The share of triangles whose winding disagrees with their vertices' normals: should be nil. */
export function flippedShare(mesh: MeshData) {
  const { positions: p, normals: n, indices: ix } = mesh;
  let flipped = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t] * 3;
    const b = ix[t + 1] * 3;
    const c = ix[t + 2] * 3;
    const ux = p[b] - p[a];
    const uy = p[b + 1] - p[a + 1];
    const uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a];
    const vy = p[c + 1] - p[a + 1];
    const vz = p[c + 2] - p[a + 2];
    const fx = uy * vz - uz * vy;
    const fy = uz * vx - ux * vz;
    const fz = ux * vy - uy * vx;
    const nx = n[a] + n[b] + n[c];
    const ny = n[a + 1] + n[b + 1] + n[c + 1];
    const nz = n[a + 2] + n[b + 2] + n[c + 2];
    if (fx * nx + fy * ny + fz * nz < 0) flipped++;
  }
  return flipped / (ix.length / 3);
}
