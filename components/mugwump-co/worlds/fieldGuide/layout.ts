import type { Pt } from "./ink";

/*
 * Where things sit on the page: the square hunting ground on the left, the
 * margin for field notes on the right. Everything else is measured in cells,
 * so the marsh, the creatures and the tools scale together.
 */

export type PageLayout = {
  width: number;
  height: number;
  /** Cells along each side of the hunting ground. */
  size: number;
  /** One cell, in pixels. */
  cell: number;
  /** The hunting ground's top-left corner. */
  mapX: number;
  mapY: number;
  /** The hunting ground's side, in pixels. */
  mapSide: number;
  notesX: number;
  notesY: number;
  notesWidth: number;
  /** A unit for type and line weights that follows the page's scale. */
  unit: number;
};

export function layoutPage(width: number, height: number, size: number, mapOnly = false): PageLayout {
  const notesShare = mapOnly ? 0 : 0.62;
  const gap = mapOnly ? 0 : 0.07;
  const side = mapOnly ? Math.min(height, width) * 0.9 : Math.min(height * 0.8, width / (1 + gap + notesShare) * 0.86);
  const notesWidth = side * notesShare;
  const total = side * (1 + gap) + notesWidth;
  const mapX = (width - total) / 2;
  const mapY = (height - side) / 2 + (mapOnly ? 0 : height * 0.012);
  return {
    width,
    height,
    size,
    cell: side / size,
    mapX,
    mapY,
    mapSide: side,
    notesX: mapX + side * (1 + gap),
    notesY: mapY,
    notesWidth,
    unit: side / 900,
  };
}

/** A point on the hunting ground, in cell units with y growing north, to the page. */
export function toPage(layout: PageLayout, gx: number, gy: number): Pt {
  return { x: layout.mapX + gx * layout.cell, y: layout.mapY + (layout.size - gy) * layout.cell };
}

/** The centre of a cell on the page. */
export const cellCentre = (layout: PageLayout, x: number, y: number): Pt => toPage(layout, x + 0.5, y + 0.5);

/**
 * The same page measured for the scenery: the marsh, the vane and the
 * creatures are drawn as on the classic 10 by 10 page whatever the grid, so a
 * bigger grid only means finer squares over the same marsh.
 */
export const scenery = (layout: PageLayout): PageLayout => ({ ...layout, size: 10, cell: layout.mapSide / 10 });

/** A grid point, in the grid's own cells, as scenery units (0 to 10). */
export const toScenery = (layout: PageLayout, g: number) => (g * 10) / layout.size;
