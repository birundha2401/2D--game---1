/**
 * Dance Escape - Phase 6: Player Entity & Sprite Integration
 * Defines a reusable stationary Player class using assets/player-spritesheet.png
 * (256x512 RGBA PNG, 4 columns x 8 rows of 64x64 pixel-art frames).
 */
(function (global) {
  "use strict";

  const SPRITE_ROWS = {
    idle: 0,
    walk: 1,
    danceUp: 2,
    danceDown: 3,
    danceLeft: 4,
    danceRight: 5,
    alert: 6,
    victory: 7,
  };

  class Player {
    /**
     * @param {object} [options]
     * @param {number} [options.x]
     * @param {number} [options.y]
     * @param {number} [options.width]
     * @param {number} [options.height]
     * @param {number} [options.speed]
     * @param {string} [options.animationState]
     * @param {string} [options.facing]
     * @param {string} [options.spriteSrc]
     */
    constructor(options = {}) {
      this.width = options.width || 64;
      this.height = options.height || 64;
      this.x = typeof options.x === "number" ? options.x : 0;
      this.y = typeof options.y === "number" ? options.y : 0;
      this.speed = typeof options.speed === "number" ? options.speed : 180;
      this.animationState = options.animationState || "idle";
      this.facing = options.facing || "down";

      this.spriteSrc = options.spriteSrc || "assets/player-spritesheet.png";
      this.frameWidth = options.frameWidth || 64;
      this.frameHeight = options.frameHeight || 64;
      this.frameIndex = 0;

      this.spriteSheet = null;
      this.spriteLoaded = false;
      this.spriteError = false;
    }

    /**
     * Initializes player spawn position, default state, and sprite asset loading.
     *
     * @param {{ x: number, y: number }} [spawnCenter]
     */
    init(spawnCenter) {
      if (spawnCenter && typeof spawnCenter.x === "number" && typeof spawnCenter.y === "number") {
        this.x = Math.round(spawnCenter.x - this.width / 2);
        this.y = Math.round(spawnCenter.y - this.height / 2);
      }

      this.animationState = "idle";
      this.facing = "down";
      this.frameIndex = 0;

      this.loadSprite();
    }

    /**
     * Loads the player spritesheet asynchronously with graceful fallback on error.
     */
    loadSprite() {
      if (typeof Image === "undefined") {
        return;
      }

      if (this.spriteSheet) {
        return;
      }

      const image = new Image();
      image.onload = () => {
        this.spriteLoaded = true;
      };
      image.onerror = () => {
        this.spriteError = true;
        console.warn("[Dance Escape] Failed to load player sprite:", this.spriteSrc);
      };
      image.src = this.spriteSrc;
      this.spriteSheet = image;
    }

    /**
     * Resolves the current spritesheet row/column for the active animation state.
     * Phase 6 keeps the player stationary at frame 0 of the idle row.
     *
     * @returns {{ sx: number, sy: number, sw: number, sh: number }}
     */
    getSourceFrame() {
      const row =
        Object.prototype.hasOwnProperty.call(SPRITE_ROWS, this.animationState)
          ? SPRITE_ROWS[this.animationState]
          : SPRITE_ROWS.idle;
      const col = this.frameIndex;

      return {
        sx: col * this.frameWidth,
        sy: row * this.frameHeight,
        sw: this.frameWidth,
        sh: this.frameHeight,
      };
    }

    /**
     * Draws a clean fallback silhouette if the sprite image has not finished loading.
     *
     * @param {CanvasRenderingContext2D} ctx
     */
    drawFallback(ctx) {
      const cx = this.x + this.width / 2;
      const cy = this.y + this.height / 2;

      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.fillRect(cx - 16, cy - 22, 32, 44);
      ctx.strokeRect(cx - 16, cy - 22, 32, 44);

      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(cx - 10, cy - 16, 20, 6);
    }

    /**
     * Renders the player character onto the 2D canvas above the dance floor.
     *
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      ctx.save();

      // Subtle cyan floor aura directly beneath the character's feet.
      const footCenterX = this.x + this.width / 2;
      const footCenterY = this.y + this.height - 6;
      ctx.fillStyle = "rgba(34, 211, 238, 0.22)";
      ctx.beginPath();
      ctx.ellipse(footCenterX, footCenterY, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.spriteLoaded && this.spriteSheet) {
        const frame = this.getSourceFrame();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          this.spriteSheet,
          frame.sx,
          frame.sy,
          frame.sw,
          frame.sh,
          this.x,
          this.y,
          this.width,
          this.height
        );
      } else {
        this.drawFallback(ctx);
      }

      ctx.restore();
    }
  }

  global.Player = Player;
})(window);

