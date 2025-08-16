import {
  CliRenderer,
  FrameBufferRenderable,
  OptimizedBuffer,
  RGBA,
  type MouseEvent,
} from "@opentui/core";
import { debug } from "./debug";

interface TrailCell {
  x: number;
  y: number;
  timestamp: number;
  isDrag?: boolean;
}

// NOTE: If you uncomment the mouse trail/click features, main app will be hidden.
export class MouseInteractionFrameBuffer extends FrameBufferRenderable {
  private readonly trailCells = new Map<string, TrailCell>();
  private readonly activatedCells = new Set<string>();
  private readonly TRAIL_FADE_DURATION = 3000;
  private readonly DOUBLE_CLICK_THRESHOLD = 500; // milliseconds
  private lastClickTime = 0;
  private lastClickPosition = { x: 0, y: 0 };
  private readonly renderer: CliRenderer;

  private readonly TRAIL_COLOR = RGBA.fromInts(64, 224, 208, 255);
  private readonly DRAG_COLOR = RGBA.fromInts(255, 165, 0, 255);
  private readonly ACTIVATED_COLOR = RGBA.fromInts(255, 20, 147, 255);
  private readonly BACKGROUND_COLOR = RGBA.fromInts(0, 0, 0, 255);
  private readonly CURSOR_COLOR = RGBA.fromInts(255, 255, 255, 255);
  private readonly DOUBLE_CLICK_COLOR = RGBA.fromInts(255, 255, 0, 255);

  constructor(id: string, renderer: CliRenderer) {
    super(id, {
      width: renderer.terminalWidth,
      height: renderer.terminalHeight,
      zIndex: 0,
    });
    this.renderer = renderer;
  }

  protected renderSelf(buffer: OptimizedBuffer): void {
    const currentTime = Date.now();

    this.frameBuffer.clear(this.BACKGROUND_COLOR);

    for (const [key, cell] of this.trailCells.entries()) {
      if (currentTime - cell.timestamp > this.TRAIL_FADE_DURATION) {
        this.trailCells.delete(key);
      }
    }

    for (const [, cell] of this.trailCells.entries()) {
      const age = currentTime - cell.timestamp;
      const fadeRatio = 1 - age / this.TRAIL_FADE_DURATION;

      if (fadeRatio > 0) {
        const baseColor = cell.isDrag ? this.DRAG_COLOR : this.TRAIL_COLOR;
        const smoothAlpha = fadeRatio;

        const fadedColor = RGBA.fromValues(
          baseColor.r,
          baseColor.g,
          baseColor.b,
          smoothAlpha
        );

        this.frameBuffer.setCellWithAlphaBlending(
          cell.x,
          cell.y,
          "█",
          fadedColor,
          this.BACKGROUND_COLOR
        );
      }
    }

    for (const cellKey of this.activatedCells) {
      const [x, y] = cellKey.split(",").map(Number);

      if (x !== undefined && y !== undefined) {
        this.frameBuffer.drawText(
          "█",
          x,
          y,
          this.ACTIVATED_COLOR,
          this.BACKGROUND_COLOR
        );
      }
    }

    const recentTrails = Array.from(this.trailCells.values())
      .filter((cell) => currentTime - cell.timestamp < 100)
      .sort((a, b) => b.timestamp - a.timestamp);

    if (recentTrails.length > 0) {
      const latest = recentTrails[0];
      if (latest) {
        this.frameBuffer.setCellWithAlphaBlending(
          latest.x,
          latest.y,
          "+",
          this.CURSOR_COLOR,
          this.BACKGROUND_COLOR
        );
      }
    }

    super.renderSelf(buffer);
  }

  protected onMouseEvent(event: MouseEvent): void {
    if (event.defaultPrevented) return;

    // const cellKey = `${event.x},${event.y}`;

    switch (event.type) {
      // ========================================
      // MOUSE TRAIL FEATURE
      // ========================================
      // Uncomment the code below to enable mouse trail visualization
      // This will show a fading trail behind your mouse cursor as you move it
      // The trail will fade out over 3 seconds with a teal color
      // 
      // case "move":
      //   this.trailCells.set(cellKey, {
      //     x: event.x,
      //     y: event.y,
      //     timestamp: Date.now(),
      //     isDrag: false,
      //   });
      //   break;

      // ========================================
      // DRAG TRAIL FEATURE  
      // ========================================
      // Uncomment the code below to enable drag trail visualization
      // This will show an orange trail when you click and drag the mouse
      // Useful for drawing or selecting areas on the terminal
      //
      // case "drag":
      //   this.trailCells.set(cellKey, {
      //     x: event.x,
      //     y: event.y,
      //     timestamp: Date.now(),
      //     isDrag: true,
      //   });
      //   break;

      case "down":
        const currentTime = Date.now();
        const timeDiff = currentTime - this.lastClickTime;
        const positionDiff =
          Math.abs(event.x - this.lastClickPosition.x) +
          Math.abs(event.y - this.lastClickPosition.y);

        // Check if this is a double-click (within threshold time and position)
        if (timeDiff < this.DOUBLE_CLICK_THRESHOLD && positionDiff <= 1) {
          // Double-click detected!
          
          // ========================================
          // DOUBLE-CLICK TRAIL ANIMATION
          // ========================================
          // Uncomment the code below to show a trail effect on double-click
          // This creates a visual indicator when you double-click
          //
          // this.trailCells.set(cellKey, {
          //   x: event.x,
          //   y: event.y,
          //   timestamp: Date.now(),
          //   isDrag: false,
          // });

          // ========================================
          // DOUBLE-CLICK STAR INDICATOR
          // ========================================
          // Uncomment the code below to show a yellow star (★) on double-click
          // This provides a clear visual feedback for double-click events
          //
          // this.frameBuffer.setCellWithAlphaBlending(
          //   event.x,
          //   event.y,
          //   "★",
          //   this.DOUBLE_CLICK_COLOR,
          //   this.BACKGROUND_COLOR
          // );

          // You can add custom double-click behavior here
          debug(this.renderer);
        } else {
          // Single click - toggle activation
          
          // ========================================
          // SINGLE-CLICK CELL ACTIVATION
          // ========================================
          // Uncomment the code below to enable clickable colored cells
          // This will toggle cells between activated (pink) and normal states
          // Each click will change the cell color, creating an interactive grid
          //
          // if (this.activatedCells.has(cellKey)) {
          //   this.activatedCells.delete(cellKey);
          // } else {
          //   this.activatedCells.add(cellKey);
          // }
        }

        // Update last click info for next potential double-click
        this.lastClickTime = currentTime;
        this.lastClickPosition = { x: event.x, y: event.y };
        break;
    }
  }

  public clearState(): void {
    this.trailCells.clear();
    this.activatedCells.clear();
    this.lastClickTime = 0;
    this.lastClickPosition = { x: 0, y: 0 };
  }

  public clearDoubleClickState(): void {
    this.lastClickTime = 0;
    this.lastClickPosition = { x: 0, y: 0 };
  }
}
