import { css, jitter, mix, shade, type Rgb } from "../../scene/color";
import { dab, type Ctx } from "../../scene/paint";
import type { Palette } from "./palette";

/*
 * The things that stand on the coast's land, drawn side-on at any size:
 * cottages and a church tower, windmills, round-headed trees, stone walls,
 * gabions and fences, a lighthouse, a star fort, ships far out at sea.
 * `h` is the feature's height in pixels; (x, y) is where it meets the ground.
 */

/**
 * A whitewashed cottage side-on: the long front lit and darkening to its
 * foot, the gable end to the right in shade, a tiled roof lighter towards
 * the ridge with its courses showing, a chimney, and windows and a door
 * once it is big enough to carry them.
 */
export function cottage(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number, wall: Rgb = pal.stone) {
  const w = h * (1.3 + r() * 0.8);
  const roof = jitter(pal.roof, 0.08, r);
  const eave = y - h * 0.62;
  const left = x - w / 2;
  const gable = w * 0.3;
  const front = w - gable;
  const ridgeEnd = left + front + gable / 2;
  const face = ctx.createLinearGradient(0, eave, 0, y);
  face.addColorStop(0, css(shade(wall, 1.04)));
  face.addColorStop(1, css(shade(wall, 0.8)));
  ctx.fillStyle = face;
  ctx.fillRect(left, eave, front, y - eave + 1);
  ctx.fillStyle = css(shade(wall, 0.7));
  ctx.beginPath();
  ctx.moveTo(left + front, y + 1);
  ctx.lineTo(left + front, eave);
  ctx.lineTo(ridgeEnd, y - h);
  ctx.lineTo(left + w, eave);
  ctx.lineTo(left + w, y + 1);
  ctx.closePath();
  ctx.fill();
  // The eave's shadow along the top of the front.
  ctx.fillStyle = "rgb(0 0 0 / 0.22)";
  ctx.fillRect(left, eave, front, Math.max(1, h * 0.07));
  if (h > 6) {
    const glass = shade(wall, 0.32);
    for (const wx of [0.18, 0.62]) {
      ctx.fillStyle = css(mix(wall, [255, 255, 255], 0.3));
      ctx.fillRect(left + front * wx - h * 0.02, y - h * 0.45, h * 0.16, h * 0.2);
      ctx.fillStyle = css(glass);
      ctx.fillRect(left + front * wx, y - h * 0.43, h * 0.12, h * 0.16);
    }
    if (h > 10) {
      ctx.fillStyle = css(shade(roof, 0.55));
      ctx.fillRect(left + front * 0.4, y - h * 0.3, h * 0.13, h * 0.3);
    }
  }
  // The roof's front slope, from the eave up to the ridge.
  const roofPath = new Path2D();
  roofPath.moveTo(left - h * 0.06, eave + h * 0.02);
  roofPath.lineTo(left + front + h * 0.03, eave + h * 0.02);
  roofPath.lineTo(ridgeEnd, y - h);
  roofPath.lineTo(left + h * 0.12, y - h);
  roofPath.closePath();
  const slope = ctx.createLinearGradient(0, y - h, 0, eave);
  slope.addColorStop(0, css(shade(roof, 1.18)));
  slope.addColorStop(1, css(shade(roof, 0.82)));
  ctx.fillStyle = slope;
  ctx.fill(roofPath);
  if (h > 10) {
    ctx.save();
    ctx.clip(roofPath);
    ctx.strokeStyle = css(shade(roof, 0.6), 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let v = y - h + h * 0.08; v < eave; v += h * 0.08) {
      ctx.moveTo(left - h, v);
      ctx.lineTo(left + w, v);
    }
    ctx.stroke();
    ctx.restore();
  }
  // The chimney on the ridge.
  const cx = left + front * 0.22;
  ctx.fillStyle = css(shade(wall, 0.9));
  ctx.fillRect(cx, y - h * 1.16, Math.max(1.5, h * 0.11), h * 0.22);
  ctx.fillStyle = css(shade(roof, 0.5));
  ctx.fillRect(cx - h * 0.01, y - h * 1.18, Math.max(1.5, h * 0.13), Math.max(1, h * 0.04));
}

/**
 * A square church tower with a battlemented top and a little spire, a nave
 * running off to the right: faces lit from the left and darkening to the
 * ground, string courses round the tower, louvred belfry openings, the
 * nave's tall windows.
 */
export function churchTower(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number, wall: Rgb = pal.stone) {
  const tw = h * 0.22;
  const naveLeft = x + tw * 0.4;
  const naveWidth = h * 0.55;
  const naveTop = y - h * 0.4;
  const nave = ctx.createLinearGradient(0, naveTop, 0, y);
  nave.addColorStop(0, css(shade(wall, 0.95)));
  nave.addColorStop(1, css(shade(wall, 0.78)));
  ctx.fillStyle = nave;
  ctx.fillRect(naveLeft, naveTop, naveWidth, h * 0.4 + 1);
  if (h > 14) {
    ctx.fillStyle = css(shade(wall, 0.38));
    for (let k = 0; k < 3; k++) {
      const wx = naveLeft + naveWidth * (0.3 + k * 0.22);
      ctx.beginPath();
      ctx.moveTo(wx, y - h * 0.08);
      ctx.lineTo(wx, y - h * 0.26);
      ctx.arc(wx + tw * 0.1, y - h * 0.26, tw * 0.1, Math.PI, 0);
      ctx.lineTo(wx + tw * 0.2, y - h * 0.08);
      ctx.fill();
    }
  }
  const naveRoof = ctx.createLinearGradient(0, y - h * 0.55, 0, naveTop);
  naveRoof.addColorStop(0, css(shade(pal.roof, 1.15)));
  naveRoof.addColorStop(1, css(shade(pal.roof, 0.8)));
  ctx.fillStyle = naveRoof;
  ctx.beginPath();
  ctx.moveTo(x + tw * 0.3, naveTop + h * 0.02);
  ctx.lineTo(x + tw * 0.5, y - h * 0.55);
  ctx.lineTo(naveLeft + naveWidth, y - h * 0.55);
  ctx.lineTo(x + tw * 0.5 + h * 0.6, naveTop + h * 0.02);
  ctx.fill();
  // The tower: lit face, shaded side.
  const face = ctx.createLinearGradient(0, y - h * 0.82, 0, y);
  face.addColorStop(0, css(shade(wall, 1.06)));
  face.addColorStop(1, css(shade(wall, 0.82)));
  ctx.fillStyle = face;
  ctx.fillRect(x - tw / 2, y - h * 0.82, tw, h * 0.82 + 1);
  ctx.fillStyle = css(shade(wall, 0.7));
  ctx.fillRect(x + tw * 0.12, y - h * 0.82, tw * 0.38, h * 0.82 + 1);
  // String courses: thin lit ledges round the tower.
  ctx.fillStyle = css(mix(wall, [255, 252, 240], 0.35));
  for (const v of [0.3, 0.56]) ctx.fillRect(x - tw / 2 - 1, y - h * v, tw + 2, Math.max(1, h * 0.012));
  // Battlements, each merlon lit on its left.
  for (let k = 0; k < 4; k++) {
    const mx = x - tw / 2 + k * tw * 0.3;
    ctx.fillStyle = css(shade(wall, k === 3 ? 0.72 : 1));
    ctx.fillRect(mx, y - h * 0.87, tw * 0.16, h * 0.05);
  }
  const spire = ctx.createLinearGradient(x - tw * 0.3, 0, x + tw * 0.3, 0);
  spire.addColorStop(0, css(shade(pal.roof, 1.05)));
  spire.addColorStop(1, css(shade(pal.roof, 0.6)));
  ctx.fillStyle = spire;
  ctx.beginPath();
  ctx.moveTo(x - tw * 0.3, y - h * 0.84);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + tw * 0.3, y - h * 0.84);
  ctx.fill();
  if (h > 14) {
    // Louvred belfry openings, and the west door at the foot.
    ctx.fillStyle = css(shade(wall, 0.3));
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.17, y - h * 0.62);
    ctx.ellipse(x - tw * 0.05, y - h * 0.62, tw * 0.12, tw * 0.2, 0, Math.PI, 0);
    ctx.lineTo(x + tw * 0.07, y - h * 0.62 + tw * 0.22);
    ctx.lineTo(x - tw * 0.17, y - h * 0.62 + tw * 0.22);
    ctx.fill();
    ctx.strokeStyle = css(shade(wall, 0.7), 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 1; k < 4; k++) {
      ctx.moveTo(x - tw * 0.16, y - h * 0.62 - tw * 0.1 + k * tw * 0.08);
      ctx.lineTo(x + tw * 0.06, y - h * 0.62 - tw * 0.1 + k * tw * 0.08);
    }
    ctx.stroke();
    ctx.fillStyle = css(shade(wall, 0.35));
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.16, y);
    ctx.lineTo(x - tw * 0.16, y - h * 0.08);
    ctx.arc(x - tw * 0.05, y - h * 0.08, tw * 0.11, Math.PI, 0);
    ctx.lineTo(x + tw * 0.06, y);
    ctx.fill();
  }
  void r;
}

/**
 * A tower windmill: a tapering stone tower, a cap, and four lattice sails
 * set at `turn` radians. Stopped sails in a painted tile; the observer's view turns them.
 */
export function windmill(ctx: Ctx, x: number, y: number, h: number, pal: Palette, turn: number, wall: Rgb = pal.stone) {
  const base = h * 0.22;
  const top = h * 0.14;
  const towerTop = y - h * 0.62;
  ctx.fillStyle = css(wall);
  ctx.beginPath();
  ctx.moveTo(x - base / 2, y + 1);
  ctx.lineTo(x - top / 2, towerTop);
  ctx.lineTo(x + top / 2, towerTop);
  ctx.lineTo(x + base / 2, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(wall, 0.78));
  ctx.beginPath();
  ctx.moveTo(x + base * 0.05, y + 1);
  ctx.lineTo(x + top * 0.05, towerTop);
  ctx.lineTo(x + top / 2, towerTop);
  ctx.lineTo(x + base / 2, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(pal.roof);
  ctx.beginPath();
  ctx.ellipse(x, towerTop, top * 0.75, top * 0.5, 0, Math.PI, 0);
  ctx.fill();
  if (h > 10) {
    ctx.fillStyle = css(shade(wall, 0.4));
    ctx.fillRect(x - h * 0.025, y - h * 0.16, h * 0.05, h * 0.16);
  }
  windmillSails(ctx, x, towerTop - top * 0.15, h * 0.5, turn, shade(pal.wicker, 0.7), mix(pal.stone, pal.cloudLight, 0.4));
}

/** Four sails round a hub: a stock, a lattice and a canvas on each. */
export function windmillSails(ctx: Ctx, x: number, y: number, length: number, turn: number, wood: Rgb, canvas: Rgb) {
  ctx.save();
  ctx.translate(x, y);
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.rotate(turn + (k * Math.PI) / 2);
    ctx.fillStyle = css(canvas, 0.92);
    ctx.fillRect(length * 0.12, -length * 0.02, length * 0.86, length * 0.16);
    ctx.strokeStyle = css(wood);
    ctx.lineWidth = Math.max(0.5, length * 0.03);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();
    if (length > 14) {
      ctx.lineWidth = Math.max(0.4, length * 0.012);
      for (let s = 0.2; s < 1; s += 0.13) {
        ctx.beginPath();
        ctx.moveTo(length * s, -length * 0.02);
        ctx.lineTo(length * s, length * 0.14);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.fillStyle = css(shade(wood, 0.7));
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1, length * 0.05), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * A round-headed hedgerow tree, oak or elm: a heap of foliage masses, each
 * lit on its upper left and shadowed below, with leaf texture when it is
 * large enough to show.
 */
export function roundTree(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number, leaf: Rgb = pal.hedge) {
  ctx.strokeStyle = css(shade(pal.wicker, 0.45));
  ctx.lineWidth = Math.max(1, h * 0.055);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 1);
  ctx.lineTo(x + (r() - 0.5) * h * 0.08, y - h * 0.5);
  ctx.stroke();
  const light = mix(leaf, pal.grassLight, 0.5);
  const dark = shade(leaf, 0.68);
  const lobes = 5 + Math.floor(r() * 4);
  const masses: [number, number, number][] = [];
  for (let i = 0; i < lobes; i++) {
    const a = Math.PI * (0.95 + (i / (lobes - 1)) * 1.1) + (r() - 0.5) * 0.3;
    const reach = h * (0.18 + r() * 0.08);
    masses.push([x + Math.cos(a) * reach, y - h * 0.6 + Math.sin(a) * reach * 0.8, h * (0.17 + r() * 0.09)]);
  }
  masses.push([x, y - h * 0.58, h * 0.27]);
  masses.sort((a, b) => b[1] - a[1]);
  for (const [mx, my, mr] of masses) {
    if (h < 14) {
      ctx.fillStyle = css(jitter(leaf, 0.05, r));
    } else {
      const g = ctx.createRadialGradient(mx - mr * 0.35, my - mr * 0.4, mr * 0.1, mx, my, mr);
      g.addColorStop(0, css(light));
      g.addColorStop(0.55, css(jitter(leaf, 0.04, r)));
      g.addColorStop(1, css(dark));
      ctx.fillStyle = g;
    }
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }
  if (h >= 28) {
    // Leaf texture: little dabs of light and shade over the masses.
    for (let i = 0; i < 26; i++) {
      const [mx, my, mr] = masses[Math.floor(r() * masses.length)];
      const a = r() * Math.PI * 2;
      const d = r() * mr * 0.85;
      const lx = mx + Math.cos(a) * d;
      const ly = my + Math.sin(a) * d;
      ctx.fillStyle = css(ly < my ? light : dark, 0.5);
      ctx.beginPath();
      ctx.ellipse(lx, ly, h * 0.03, h * 0.02, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A dry-stone wall running along the land: a low band with a capstone line and a few stones picked out. */
export function stoneWall(ctx: Ctx, x0: number, x1: number, ground: (x: number) => number, h: number, pal: Palette, r: () => number) {
  ctx.fillStyle = css(shade(pal.stoneDark, 0.85));
  ctx.beginPath();
  ctx.moveTo(x0, ground(x0) + 1);
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, ground(x) - h);
  ctx.lineTo(x1, ground(x1) + 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(pal.stone, 0.8);
  ctx.lineWidth = Math.max(0.8, h * 0.22);
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 4) {
    if (x === x0) ctx.moveTo(x, ground(x) - h);
    else ctx.lineTo(x, ground(x) - h);
  }
  ctx.stroke();
  if (h > 3) {
    for (let x = x0; x < x1; x += h * 0.9) {
      ctx.fillStyle = css(jitter(pal.stone, 0.12, r), 0.6);
      ctx.fillRect(x, ground(x) - h * (0.3 + r() * 0.4), h * 0.6, h * 0.25);
    }
  }
}

/** A gabion: a round wicker basket filled with earth, the field fortification of a gun line. */
export function gabion(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number) {
  const w = h * 0.62;
  const wicker = jitter(pal.wicker, 0.08, r);
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, css(mix(wicker, pal.rim, 0.25)));
  g.addColorStop(0.45, css(wicker));
  g.addColorStop(1, css(shade(wicker, 0.55)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - w * 0.47, y - h);
  ctx.lineTo(x + w * 0.47, y - h);
  ctx.lineTo(x + w / 2, y);
  ctx.ellipse(x, y, w / 2, h * 0.08, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  // The weave: stakes up, withies round.
  ctx.strokeStyle = css(shade(wicker, 0.55), 0.7);
  ctx.lineWidth = Math.max(0.5, h * 0.035);
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * w * 0.2, y + h * 0.05);
    ctx.lineTo(x + k * w * 0.19, y - h);
    ctx.stroke();
  }
  for (let k = 1; k < 5; k++) {
    ctx.beginPath();
    ctx.ellipse(x, y - (k / 5) * h, w * 0.48, h * 0.06, 0, 0, Math.PI);
    ctx.stroke();
  }
  // The earth heaped in the top, grass on it.
  ctx.fillStyle = css(pal.earth);
  ctx.beginPath();
  ctx.ellipse(x, y - h, w * 0.5, h * 0.16, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = css(pal.grass, 0.9);
  ctx.beginPath();
  ctx.ellipse(x - w * 0.08, y - h * 1.06, w * 0.3, h * 0.07, 0, Math.PI, 0);
  ctx.fill();
}

/** A post-and-rail fence along the ground. */
export function railFence(ctx: Ctx, x0: number, x1: number, ground: (x: number) => number, h: number, color: Rgb, gap: number) {
  ctx.strokeStyle = css(color);
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1, h * 0.09);
  for (let x = x0; x <= x1; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, ground(x) + 2);
    ctx.lineTo(x, ground(x) - h);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(1, h * 0.06);
  for (const level of [0.45, 0.85]) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 6) {
      const y = ground(x) - h * level;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/** A lighthouse: a white tapering tower banded red, its lantern room on top (lit at night by the sky overlay). */
export function lighthouse(ctx: Ctx, x: number, y: number, h: number, pal: Palette, night: boolean) {
  const base = h * 0.2;
  const top = h * 0.12;
  const white: Rgb = night ? pal.stone : [244, 240, 230];
  ctx.fillStyle = css(white);
  ctx.beginPath();
  ctx.moveTo(x - base / 2, y + 1);
  ctx.lineTo(x - top / 2, y - h * 0.82);
  ctx.lineTo(x + top / 2, y - h * 0.82);
  ctx.lineTo(x + base / 2, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(night ? shade(pal.roof, 1.2) : [178, 64, 48]);
  for (const band of [0.25, 0.55]) {
    const w = base - (base - top) * band;
    ctx.fillRect(x - w / 2, y - h * (band + 0.08), w, h * 0.1);
  }
  ctx.fillStyle = css(night ? [255, 220, 150] : [70, 74, 80]);
  ctx.fillRect(x - top * 0.4, y - h * 0.94, top * 0.8, h * 0.12);
  ctx.fillStyle = css(night ? shade(pal.stone, 0.6) : [60, 60, 64]);
  ctx.beginPath();
  ctx.moveTo(x - top * 0.6, y - h * 0.94);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + top * 0.6, y - h * 0.94);
  ctx.fill();
}

/** A star fort on a rise: a low angled rampart with bastions, a flag over it. */
export function starFort(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number) {
  const w = h * 5;
  ctx.fillStyle = css(mix(pal.stoneDark, pal.country, 0.3));
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - h * 0.6, y + 1);
  ctx.lineTo(x - w / 2, y - h * 0.55);
  ctx.lineTo(x - w * 0.3, y - h * 0.55);
  ctx.lineTo(x - w * 0.22, y - h * 0.75);
  ctx.lineTo(x + w * 0.22, y - h * 0.75);
  ctx.lineTo(x + w * 0.3, y - h * 0.55);
  ctx.lineTo(x + w / 2, y - h * 0.55);
  ctx.lineTo(x + w / 2 + h * 0.6, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(pal.stone, 0.85);
  ctx.fillRect(x - w * 0.22, y - h * 0.75, w * 0.44, h * 0.08);
  ctx.fillRect(x - w / 2, y - h * 0.55, w * 0.2, h * 0.06);
  ctx.fillRect(x + w * 0.3, y - h * 0.55, w * 0.2, h * 0.06);
  ctx.strokeStyle = css(shade(pal.wicker, 0.5));
  ctx.lineWidth = Math.max(0.6, h * 0.04);
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.75);
  ctx.lineTo(x, y - h * 1.5);
  ctx.stroke();
  ctx.fillStyle = css(jitter([180, 60, 50], 0.1, r));
  ctx.fillRect(x, y - h * 1.5, h * 0.4, h * 0.25);
}

/**
 * A ship far out at sea, under sail: a dark hull and two or three masts
 * of pale canvas. `facing` 1 sails right.
 */
export function distantShip(ctx: Ctx, x: number, y: number, h: number, pal: Palette, r: () => number, night: boolean, facing: 1 | -1 = 1) {
  const len = h * 1.2;
  const masts = 2 + Math.floor(r() * 2);
  const sail: Rgb = night ? mix(pal.cloudMid, pal.sea, 0.3) : mix([246, 240, 222], pal.haze, 0.25);
  const hull = night ? pal.seaDark : shade(pal.seaDark, 0.7);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  // Sails first, so the hull's rail crosses their feet; lit on the side towards the sun.
  for (let m = 0; m < masts; m++) {
    const mx = (m / (masts - 1) - 0.5) * len * 0.62;
    const mh = h * (m === Math.floor(masts / 2) ? 1 : 0.82);
    ctx.strokeStyle = css(shade(hull, 1.4));
    ctx.lineWidth = Math.max(0.6, h * 0.02);
    ctx.beginPath();
    ctx.moveTo(mx, -h * 0.12);
    ctx.lineTo(mx, -h * 0.14 - mh * 0.94);
    ctx.stroke();
    for (let s = 0; s < 3; s++) {
      const sy = -h * 0.14 - mh * (0.12 + s * 0.28);
      const sw = h * (0.34 - s * 0.07);
      const g = ctx.createLinearGradient(mx - sw / 2, 0, mx + sw / 2, 0);
      g.addColorStop(0, css(shade(sail, facing > 0 ? 1.05 : 0.75)));
      g.addColorStop(1, css(shade(sail, facing > 0 ? 0.75 : 1.05)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(mx - sw / 2, sy - mh * 0.24);
      ctx.lineTo(mx + sw / 2, sy - mh * 0.24);
      ctx.quadraticCurveTo(mx + sw * 0.62, sy - mh * 0.12, mx + sw / 2, sy);
      ctx.lineTo(mx - sw / 2, sy);
      ctx.closePath();
      ctx.fill();
    }
  }
  // A jib out to the bowsprit.
  ctx.fillStyle = css(shade(sail, 0.9));
  ctx.beginPath();
  ctx.moveTo(len * 0.31, -h * 0.85);
  ctx.lineTo(len * 0.66, -h * 0.2);
  ctx.lineTo(len * 0.36, -h * 0.2);
  ctx.closePath();
  ctx.fill();
  // The hull: a sheer rising to bow and stern, a pale band along the gun deck.
  ctx.fillStyle = css(hull);
  ctx.beginPath();
  ctx.moveTo(-len / 2, -h * 0.17);
  ctx.quadraticCurveTo(0, -h * 0.09, len / 2, -h * 0.19);
  ctx.quadraticCurveTo(len * 0.47, -h * 0.02, len * 0.4, 1);
  ctx.lineTo(-len * 0.4, 1);
  ctx.quadraticCurveTo(-len * 0.47, -h * 0.05, -len / 2, -h * 0.17);
  ctx.fill();
  if (h > 12) {
    ctx.strokeStyle = css(night ? shade(pal.stone, 0.8) : mix([206, 166, 78], pal.haze, 0.35));
    ctx.lineWidth = Math.max(0.8, h * 0.03);
    ctx.beginPath();
    ctx.moveTo(-len * 0.46, -h * 0.11);
    ctx.quadraticCurveTo(0, -h * 0.05, len * 0.45, -h * 0.13);
    ctx.stroke();
  }
  ctx.strokeStyle = css(hull);
  ctx.lineWidth = Math.max(0.6, h * 0.025);
  ctx.beginPath();
  ctx.moveTo(len * 0.48, -h * 0.17);
  ctx.lineTo(len * 0.68, -h * 0.26);
  ctx.stroke();
  ctx.restore();
  if (!night) return;
  // Her stern lantern, and its light lying on the water.
  const lx = x + len * 0.42 * facing;
  dab(ctx, lx, y - h * 0.2, h * 0.25, pal.torch, 0.7);
  ctx.fillStyle = css(pal.torch, 0.3);
  ctx.fillRect(lx - h * 0.02, y + 1, Math.max(1, h * 0.04), h * 0.28);
}

/** A torch or lantern glowing in the dark: a warm pool, a bright heart. */
export function torchGlow(ctx: Ctx, x: number, y: number, size: number, color: Rgb, strength = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  dab(ctx, x, y, size * 6, color, 0.18 * strength);
  dab(ctx, x, y, size * 2, mix(color, [255, 240, 200], 0.4), 0.45 * strength);
  dab(ctx, x, y, size * 0.7, [255, 248, 224], 0.9 * strength);
  ctx.restore();
}

/** A torch or brazier burning on the ground: its flame, and the pool of warm light it throws on the grass round it. */
export function torchPool(ctx: Ctx, x: number, y: number, size: number, color: Rgb, strength = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  dab(ctx, x, y + size * 3, size * 26, color, 0.2 * strength, 0.2);
  dab(ctx, x, y + size * 2, size * 10, color, 0.22 * strength, 0.3);
  ctx.restore();
  torchGlow(ctx, x, y, size, color, strength);
}
