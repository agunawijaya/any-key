/*
 * Every texture the Stylized 3D style uses, painted in code at load and
 * cached: no image files. Most are relief (height) maps that the shaders turn
 * into surface normals; a few are colour.
 *
 * - embroidery: scrollwork, woven tone on tone into the suit's silk. R is
 *   where the figure lies, G the thread's relief, B the sequins: nothing between them, and on
 *   each disc a little slope of its own (from 0.2 to 1, in a random
 *   direction), so the sequins flash one by one as the body turns.
 * - hair, astrakhan (the hat's curled felt), fur (the bull's coat, running
 *   one way), curls (the bull's forehead), sand (rake lines and ripples),
 *   wood (the barrier's planks): relief in R.
 * - eye: the iris and pupil, in colour.
 */

import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return { c, ctx: c.getContext("2d", { willReadFrequently: true })! };
}

function finish(c: HTMLCanvasElement, srgb = false, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function once<T extends THREE.Texture>(key: string, make: () => T): T {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const t = make();
  cache.set(key, t);
  return t;
}

/** Draws a shape on a tile so it wraps round all four edges. */
function wrapped(size: number, draw: (dx: number, dy: number) => void) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(dx, dy);
}

/* ---------- The suit ---------- */

/**
 * Baroque scrollwork in gold thread (spirals with leaves budding off them)
 * over a field of sequins, on one wrapping tile.
 */
export function embroideryTexture() {
  return once("embroidery", () => {
    const size = 1024;
    const rand = seeded(91);
    const gold = canvas(size);
    const relief = canvas(size);
    const sequinMask = canvas(size);
    const sequinTilt = canvas(size);
    for (const l of [gold, relief, sequinMask, sequinTilt]) {
      l.ctx.fillStyle = "#000";
      l.ctx.fillRect(0, 0, size, size);
    }
    // Spirals of thread, each with leaves along it.
    const scrolls = 26;
    for (let n = 0; n < scrolls; n++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const turn = rand() < 0.5 ? 1 : -1;
      const r0 = 50 + rand() * 70;
      const start = rand() * Math.PI * 2;
      const width = 9 + rand() * 7;
      const points: [number, number][] = [];
      for (let k = 0; k <= 70; k++) {
        const t = k / 70;
        const a = start + turn * t * Math.PI * 3.1;
        const r = r0 * (1 - t * 0.85);
        points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      wrapped(size, (dx, dy) => {
        for (const [layer, style, w] of [
          [gold.ctx, "#fff", width],
          [relief.ctx, "#fff", width * 0.6],
        ] as const) {
          layer.strokeStyle = style;
          layer.lineWidth = w;
          layer.lineCap = "round";
          layer.beginPath();
          points.forEach(([x, y], i) => (i ? layer.lineTo(x + dx, y + dy) : layer.moveTo(x + dx, y + dy)));
          layer.stroke();
        }
        // Leaves budding off the outer turns.
        for (let k = 6; k < 40; k += 7) {
          const [x, y] = points[k];
          const [x2, y2] = points[k + 1];
          const a = Math.atan2(y2 - y, x2 - x) + turn * 1.1;
          for (const layer of [gold.ctx, relief.ctx]) {
            layer.save();
            layer.translate(x + dx, y + dy);
            layer.rotate(a);
            layer.fillStyle = "#fff";
            layer.beginPath();
            layer.ellipse(16, 0, 16, 6.5, 0, 0, Math.PI * 2);
            layer.fill();
            layer.restore();
          }
        }
      });
    }
    // The thread's relief is soft and rounded: blur it.
    const blurred = canvas(size);
    blurred.ctx.filter = "blur(3px)";
    blurred.ctx.drawImage(relief.c, 0, 0);
    // Sequins in rows, each a disc sloping its own way.
    const pitch = 15;
    for (let y = 0; y < size; y += pitch * 0.87) {
      const row = Math.round(y / (pitch * 0.87));
      for (let x = row % 2 ? pitch / 2 : 0; x < size; x += pitch) {
        const a = rand() * Math.PI * 2;
        const g = sequinTilt.ctx.createLinearGradient(x - Math.cos(a) * 6, y - Math.sin(a) * 6, x + Math.cos(a) * 6, y + Math.sin(a) * 6);
        g.addColorStop(0, "#000");
        g.addColorStop(1, "#fff");
        sequinTilt.ctx.fillStyle = g;
        sequinTilt.ctx.beginPath();
        sequinTilt.ctx.arc(x, y, 6.2, 0, Math.PI * 2);
        sequinTilt.ctx.fill();
        sequinMask.ctx.fillStyle = "#fff";
        sequinMask.ctx.beginPath();
        sequinMask.ctx.arc(x, y, 5.6, 0, Math.PI * 2);
        sequinMask.ctx.fill();
      }
    }
    const out = canvas(size);
    const image = out.ctx.createImageData(size, size);
    const r = gold.ctx.getImageData(0, 0, size, size).data;
    const g = blurred.ctx.getImageData(0, 0, size, size).data;
    const mask = sequinMask.ctx.getImageData(0, 0, size, size).data;
    const tilt = sequinTilt.ctx.getImageData(0, 0, size, size).data;
    for (let i = 0; i < size * size * 4; i += 4) {
      image.data[i] = r[i];
      image.data[i + 1] = g[i];
      // Sequins are sewn onto the gold work, not over the bare silk.
      image.data[i + 2] = mask[i] > 127 && r[i] > 100 ? Math.round(51 + tilt[i] * 0.8) : 0;
      image.data[i + 3] = 255;
    }
    out.ctx.putImageData(image, 0, 0);
    return finish(out.c);
  });
}

/* ---------- Relief tiles ---------- */

/** Short hair: fine strands combed one way. */
export function hairTexture() {
  return once("hair", () => {
    const size = 256;
    const { c, ctx } = canvas(size);
    const rand = seeded(7);
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    for (let n = 0; n < 2600; n++) {
      const x = rand() * size;
      const y = rand() * size;
      const l = 10 + rand() * 18;
      const shade = Math.floor(60 + rand() * 160);
      ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      ctx.lineWidth = 0.8 + rand() * 0.8;
      wrapped(size, (dx, dy) => {
        ctx.beginPath();
        ctx.moveTo(x + dx, y + dy);
        ctx.quadraticCurveTo(x + dx + 2, y + dy + l / 2, x + dx + (rand() - 0.5) * 3, y + dy + l);
        ctx.stroke();
      });
    }
    return finish(c);
  });
}

/** Tight curls packed side by side, for the montera's astrakhan or the bull's forehead. */
export function curlTexture(key: "astrakhan" | "curls", radius: number) {
  return once(key, () => {
    const size = 256;
    const { c, ctx } = canvas(size);
    const rand = seeded(key === "astrakhan" ? 13 : 17);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size, size);
    for (let n = 0; n < (size * size) / (radius * radius * 2.2); n++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = radius * (0.7 + rand() * 0.6);
      wrapped(size, (dx, dy) => {
        const g = ctx.createRadialGradient(x + dx - r * 0.3, y + dy - r * 0.3, 0, x + dx, y + dy, r);
        g.addColorStop(0, "#fff");
        g.addColorStop(0.7, "#888");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    return finish(c);
  });
}

/**
 * A short coat lying one way (along the tile's x), for the bull's hide:
 * locks of a few strands each, swelling in the middle and drawn out to a
 * fine tip, each lying a little across the last like shingles.
 */
export function furTexture() {
  return once("fur", () => {
    const size = 512;
    const { c, ctx } = canvas(size);
    const rand = seeded(29);
    ctx.fillStyle = "#767676";
    ctx.fillRect(0, 0, size, size);
    ctx.lineCap = "round";
    for (let n = 0; n < 5200; n++) {
      const x = rand() * size;
      const y = rand() * size;
      const length = 14 + rand() * 26;
      const bend = (rand() - 0.5) * 5;
      const strands = 3 + Math.floor(rand() * 3);
      for (let k = 0; k < strands; k++) {
        const off = (k - strands / 2) * 1.3;
        const shade = Math.floor(105 + rand() * 110);
        ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
        ctx.lineWidth = 2.2 - k * 0.2;
        wrapped(size, (dx, dy) => {
          ctx.beginPath();
          ctx.moveTo(x + dx, y + dy + off);
          ctx.quadraticCurveTo(x + dx + length * 0.5, y + dy + off + bend, x + dx + length, y + dy + off * 0.4 + bend * 0.6);
          ctx.stroke();
        });
      }
    }
    // Softened once, wrapping round the tile's edges: hard one-pixel strands turn to glitter at a distance.
    const soft = canvas(size);
    soft.ctx.filter = "blur(0.8px)";
    wrapped(size, (dx, dy) => soft.ctx.drawImage(c, dx, dy));
    return finish(soft.c);
  });
}

/** Raked sand: long shallow furrows, wind ripples across them, and grain. */
export function sandTexture() {
  return once("sand", () => {
    const size = 512;
    const { c, ctx } = canvas(size);
    const rand = seeded(37);
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const rake = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 22 + Math.sin(v * Math.PI * 2 * 2) * 1.2);
        const ripple = 0.5 + 0.5 * Math.sin((v + 0.06 * Math.sin(u * Math.PI * 2 * 3)) * Math.PI * 2 * 9);
        const grain = rand();
        const h = rake * 0.55 + ripple * 0.25 + grain * 0.2;
        const i = (y * size + x) * 4;
        image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.round(h * 255);
        image.data[i + 3] = 255;
      }
    ctx.putImageData(image, 0, 0);
    return finish(c);
  });
}

/** Planks of painted wood: boards with seams between them and the grain under the paint. */
export function woodTexture() {
  return once("wood", () => {
    const size = 512;
    const { c, ctx } = canvas(size);
    const rand = seeded(41);
    const image = ctx.createImageData(size, size);
    const boards = 8;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const board = Math.floor((x / size) * boards);
        const within = ((x / size) * boards) % 1;
        const seam = within < 0.03 || within > 0.97 ? 0 : 1;
        const grain = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 2 * 3 + Math.sin(within * 9 + board) * 2.5 + board * 1.7);
        const h = seam * (0.65 + grain * 0.25 + rand() * 0.1);
        const i = (y * size + x) * 4;
        image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.round(h * 255);
        image.data[i + 3] = 255;
      }
    ctx.putImageData(image, 0, 0);
    return finish(c);
  });
}

/* ---------- The eyes ---------- */

/** An eye's colour, wrapped round a sphere whose pole looks forward: the iris and pupil at the pole, the white beyond. */
export function eyeTexture(iris: string) {
  return once(`eye/${iris}`, () => {
    const w = 256;
    const h = 128;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    // The sphere's v runs from the pole (top row) to the back.
    const white = ctx.createLinearGradient(0, 0, 0, h);
    white.addColorStop(0, "#f2ebe0");
    white.addColorStop(1, "#d8c8b8");
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, w, h);
    const irisEdge = h * 0.16;
    const g = ctx.createLinearGradient(0, 0, 0, irisEdge);
    g.addColorStop(0, "#0b0605");
    g.addColorStop(0.42, "#0b0605");
    g.addColorStop(0.5, iris);
    g.addColorStop(0.9, iris);
    g.addColorStop(1, "#1c120c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, irisEdge);
    return finish(c, true, false);
  });
}
