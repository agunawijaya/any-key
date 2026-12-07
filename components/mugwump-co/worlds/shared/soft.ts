/*
 * Softening without a blur filter. A canvas blur costs dearly where there is
 * no graphics card (the painting of a scene could take seconds), so soft
 * things are drawn sharp onto a sheet of their own, and the whole sheet is
 * shrunk and stretched back as it is laid on: one cheap pass that blurs
 * everything on it by about `factor` pixels.
 */

/** A clear sheet the size of `like`, drawing in the same units. */
export function softSheet(like: CanvasRenderingContext2D): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = like.canvas.width;
  canvas.height = like.canvas.height;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(like.getTransform());
  return ctx;
}

/** Lays a sheet onto `ctx`, softened by shrinking it `factor` times and stretching it back. */
export function laySoft(ctx: CanvasRenderingContext2D, sheet: CanvasRenderingContext2D, factor: number, alpha = 1, operation: GlobalCompositeOperation = "source-over") {
  const { width, height } = sheet.canvas;
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.round(width / factor));
  small.height = Math.max(1, Math.round(height / factor));
  const s = small.getContext("2d")!;
  s.imageSmoothingEnabled = true;
  s.imageSmoothingQuality = "high";
  s.drawImage(sheet.canvas, 0, 0, small.width, small.height);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = operation;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, width, height);
  ctx.restore();
}
