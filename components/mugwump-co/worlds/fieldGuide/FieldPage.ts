import type { FieldFonts } from "../../fonts";
import { rgba } from "./ink";
import { layoutPage, scenery, type PageLayout } from "./layout";
import { paintCompassRose, paintGrid, paintMarsh } from "./marsh";
import { paletteFor, type FieldPalette } from "./palette";
import { paintPaper } from "./paper";

/*
 * The page itself: paper, marsh, grid and compass, painted once into a
 * backdrop and copied every frame. It is rebuilt only when the size or the
 * appearance changes, so the live layers above can spend the frame budget.
 */

export class FieldPage {
  layout: PageLayout = layoutPage(1, 1, 10);
  palette: FieldPalette = paletteFor(false);
  private backdrop: HTMLCanvasElement | null = null;
  private dpr = 1;
  private key = "";
  private coordinates = true;
  private mapOnly = false;

  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly fonts: FieldFonts,
  ) {}

  resize(width: number, height: number, dpr: number, size = 10, coordinates = true, mapOnly = false) {
    this.dpr = dpr;
    this.coordinates = coordinates;
    this.mapOnly = mapOnly;
    this.ctx.canvas.width = Math.round(width * dpr);
    this.ctx.canvas.height = Math.round(height * dpr);
    this.layout = layoutPage(width, height, size, mapOnly);
    this.key = "";
  }

  setNight(night: boolean) {
    if (this.palette.night !== night) {
      this.palette = paletteFor(night);
      this.key = "";
    }
  }

  /** Copies the backdrop onto the canvas and leaves the context in page units. */
  begin(): CanvasRenderingContext2D {
    const { ctx } = this;
    const key = `${this.layout.width}x${this.layout.height}@${this.dpr}:${this.layout.size}:${this.coordinates}:${this.palette.night}`;
    if (key !== this.key || !this.backdrop) {
      this.backdrop = this.paintBackdrop();
      this.key = key;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(this.backdrop, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return ctx;
  }

  private paintBackdrop(): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = this.ctx.canvas.width;
    canvas.height = this.ctx.canvas.height;
    const bctx = canvas.getContext("2d")!;
    bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const { layout, palette, fonts } = this;
    paintPaper(bctx, layout.width, layout.height, palette);
    paintMarsh(bctx, scenery(layout), palette);
    paintGrid(bctx, layout, palette, fonts.hand, this.coordinates);
    if (!this.mapOnly) paintCompassRose(bctx, layout.mapX + layout.mapSide + 6 * layout.unit, layout.mapY - 4 * layout.unit, 46 * layout.unit, palette, fonts.plate, layout.unit);
    return canvas;
  }

  /** Dims the whole page, for when something sits on top of it. */
  dim(amount: number) {
    const { ctx, layout, palette } = this;
    ctx.save();
    ctx.fillStyle = rgba(palette.night ? "#03050f" : "#3a2c1a", amount);
    ctx.fillRect(0, 0, layout.width, layout.height);
    ctx.restore();
  }
}
