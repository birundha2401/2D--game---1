/**
 * Dance Escape - Phase 12: Moving Blockers & Obstacle Manager
 * Creates smooth oscillating blockers from level configuration and resolves
 * dynamic blocker-to-player pushback within room boundaries.
 */
(function (global) {
  "use strict";

  class MovingBlocker {
    /**
     * @param {object} config
     * @param {{ x: number, y: number, width: number, height: number }} [roomBounds]
     */
    constructor(config, roomBounds) {
      this.id = config.id || "blocker";
      this.axis = config.axis === "horizontal" ? "horizontal" : "vertical";
      this.width = config.width || 44;
      this.height = config.height || 64;
      this.speed = typeof config.speed === "number" ? config.speed : 110;
      this.range = typeof config.range === "number" ? config.range : 200;

      const bounds = roomBounds || { x: 70, y: 50, width: 760, height: 400 };
      const startX = typeof config.startX === "number" ? config.startX : bounds.x + 200;
      const startY = typeof config.startY === "number" ? config.startY : bounds.y + 80;

      if (this.axis === "vertical") {
        const roomMaxY = bounds.y + bounds.height - this.height;
        if (startY + this.range <= roomMaxY) {
          this.minPos = Math.max(bounds.y, startY);
          this.maxPos = Math.min(roomMaxY, this.minPos + this.range);
          this.direction = 1;
          this.y = this.minPos;
        } else {
          this.maxPos = Math.min(roomMaxY, startY);
          this.minPos = Math.max(bounds.y, this.maxPos - this.range);
          this.direction = -1;
          this.y = this.maxPos;
        }
        this.x = Math.min(Math.max(startX, bounds.x), bounds.x + bounds.width - this.width);
      } else {
        const roomMaxX = bounds.x + bounds.width - this.width;
        if (startX + this.range <= roomMaxX) {
          this.minPos = Math.max(bounds.x, startX);
          this.maxPos = Math.min(roomMaxX, this.minPos + this.range);
          this.direction = 1;
          this.x = this.minPos;
        } else {
          this.maxPos = Math.min(roomMaxX, startX);
          this.minPos = Math.max(bounds.x, this.maxPos - this.range);
          this.direction = -1;
          this.x = this.maxPos;
        }
        this.y = Math.min(Math.max(startY, bounds.y), bounds.y + bounds.height - this.height);
      }

      this.lastDeltaX = 0;
      this.lastDeltaY = 0;
    }

    /**
     * Advances the blocker smoothly along its assigned path, reversing at path endpoints.
     *
     * @param {number} deltaTime Elapsed time in seconds.
     */
    update(deltaTime) {
      if (typeof deltaTime !== "number" || deltaTime <= 0) {
        this.lastDeltaX = 0;
        this.lastDeltaY = 0;
        return;
      }

      const prevX = this.x;
      const prevY = this.y;

      if (this.axis === "vertical") {
        let nextY = this.y + this.direction * this.speed * deltaTime;
        if (nextY >= this.maxPos) {
          nextY = this.maxPos - (nextY - this.maxPos);
          this.direction = -1;
        } else if (nextY <= this.minPos) {
          nextY = this.minPos + (this.minPos - nextY);
          this.direction = 1;
        }
        this.y = Math.min(Math.max(nextY, this.minPos), this.maxPos);
      } else {
        let nextX = this.x + this.direction * this.speed * deltaTime;
        if (nextX >= this.maxPos) {
          nextX = this.maxPos - (nextX - this.maxPos);
          this.direction = -1;
        } else if (nextX <= this.minPos) {
          nextX = this.minPos + (this.minPos - nextX);
          this.direction = 1;
        }
        this.x = Math.min(Math.max(nextX, this.minPos), this.maxPos);
      }

      this.lastDeltaX = this.x - prevX;
      this.lastDeltaY = this.y - prevY;
    }

    /**
     * Returns the blocker's AABB rectangle.
     *
     * @returns {{ id: string, x: number, y: number, width: number, height: number }}
     */
    getBounds() {
      return {
        id: this.id,
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height,
      };
    }

    /**
     * Draws the blocker's subtle travel track and neon barrier body.
     *
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      ctx.save();

      // Subtle dashed track rail showing the blocker's assigned path.
      ctx.strokeStyle = "rgba(232, 121, 249, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      if (this.axis === "vertical") {
        const trackX = this.x + this.width / 2;
        ctx.moveTo(trackX, this.minPos + this.height / 2);
        ctx.lineTo(trackX, this.maxPos + this.height / 2);
      } else {
        const trackY = this.y + this.height / 2;
        ctx.moveTo(this.minPos + this.width / 2, trackY);
        ctx.lineTo(this.maxPos + this.width / 2, trackY);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Neon magenta/violet moving blocker chassis.
      ctx.fillStyle = "#2d124d";
      ctx.fillRect(this.x, this.y, this.width, this.height);

      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

      // Inner hazard core stripe.
      ctx.fillStyle = "rgba(244, 63, 94, 0.55)";
      ctx.fillRect(this.x + 8, this.y + 8, this.width - 16, this.height - 16);

      ctx.fillStyle = "#f5d0fe";
      ctx.fillRect(this.x + this.width / 2 - 4, this.y + this.height / 2 - 4, 8, 8);

      ctx.restore();
    }
  }

  class ObstacleManager {
    constructor() {
      this.blockers = [];
    }

    /**
     * Loads moving blockers from a level's obstacle configuration.
     *
     * @param {object} levelConfig
     * @param {{ x: number, y: number, width: number, height: number }} [roomBounds]
     */
    loadFromLevel(levelConfig, roomBounds) {
      const blockerConfigs =
        levelConfig &&
        levelConfig.obstacles &&
        Array.isArray(levelConfig.obstacles.blockers)
          ? levelConfig.obstacles.blockers
          : [];

      this.blockers = blockerConfigs.map((cfg) => new MovingBlocker(cfg, roomBounds));
    }

    /**
     * Updates all moving blockers for the current frame.
     *
     * @param {number} deltaTime
     */
    update(deltaTime) {
      for (let i = 0; i < this.blockers.length; i += 1) {
        this.blockers[i].update(deltaTime);
      }
    }

    /**
     * Returns collider rectangles for all active blockers.
     *
     * @returns {Array<{ id: string, x: number, y: number, width: number, height: number }>}
     */
    getColliders() {
      return this.blockers.map((blocker) => blocker.getBounds());
    }

    /**
     * Prevents a moving blocker from overlapping a stationary or cornered player
     * by pushing the player clear while staying strictly inside roomBounds.
     *
     * @param {Player} player
     * @param {{ x: number, y: number, width: number, height: number }} roomBounds
     */
    resolvePlayerOverlap(player, roomBounds) {
      if (!player || !global.Collision) {
        return;
      }

      for (let i = 0; i < this.blockers.length; i += 1) {
        const blocker = this.blockers[i];
        const bRect = blocker.getBounds();
        const pRect = player.getBounds();

        if (!global.Collision.rectsIntersect(pRect, bRect)) {
          continue;
        }

        if (blocker.axis === "vertical") {
          const pushDown = blocker.lastDeltaY >= 0;
          const candidateY = pushDown ? bRect.y + bRect.height : bRect.y - pRect.height;
          const minY = roomBounds.y;
          const maxY = roomBounds.y + roomBounds.height - pRect.height;

          if (candidateY >= minY && candidateY <= maxY) {
            player.y = candidateY;
          } else {
            // If pinned against top/bottom wall, slide player horizontally clear of blocker.
            const playerCenter = pRect.x + pRect.width / 2;
            const blockerCenter = bRect.x + bRect.width / 2;
            player.x =
              playerCenter < blockerCenter ? bRect.x - pRect.width : bRect.x + bRect.width;
          }
        } else {
          const pushRight = blocker.lastDeltaX >= 0;
          const candidateX = pushRight ? bRect.x + bRect.width : bRect.x - pRect.width;
          const minX = roomBounds.x;
          const maxX = roomBounds.x + roomBounds.width - pRect.width;

          if (candidateX >= minX && candidateX <= maxX) {
            player.x = candidateX;
          } else {
            const playerCenter = pRect.y + pRect.height / 2;
            const blockerCenter = bRect.y + bRect.height / 2;
            player.y =
              playerCenter < blockerCenter ? bRect.y - pRect.height : bRect.y + bRect.height;
          }
        }

        if (typeof player.clampToBounds === "function") {
          player.clampToBounds(roomBounds);
        }
      }
    }

    /**
     * Draws all active blockers onto the 2D canvas.
     *
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      for (let i = 0; i < this.blockers.length; i += 1) {
        this.blockers[i].draw(ctx);
      }
    }
  }

  global.MovingBlocker = MovingBlocker;
  global.ObstacleManager = ObstacleManager;
})(window);

