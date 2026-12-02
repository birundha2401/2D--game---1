/**
 * Dance Escape - Phase 13: Moving Blockers & Moving Platforms
 * Supports horizontal and vertical oscillating blockers (solid collision + push)
 * and hover platforms (carry overlapping players smoothly within room bounds).
 */
(function (global) {
  "use strict";

  /**
   * Initializes axis-aligned oscillation bounds and starting position inside roomBounds.
   *
   * @param {object} entity
   * @param {object} config
   * @param {{ x: number, y: number, width: number, height: number }} roomBounds
   */
  function initOscillationState(entity, config, roomBounds) {
    const bounds = roomBounds || { x: 70, y: 50, width: 760, height: 400 };
    const startX = typeof config.startX === "number" ? config.startX : bounds.x + 200;
    const startY = typeof config.startY === "number" ? config.startY : bounds.y + 80;

    if (entity.axis === "vertical") {
      const roomMaxY = bounds.y + bounds.height - entity.height;
      if (startY + entity.range <= roomMaxY) {
        entity.minPos = Math.max(bounds.y, startY);
        entity.maxPos = Math.min(roomMaxY, entity.minPos + entity.range);
        entity.direction = 1;
        entity.y = entity.minPos;
      } else {
        entity.maxPos = Math.min(roomMaxY, startY);
        entity.minPos = Math.max(bounds.y, entity.maxPos - entity.range);
        entity.direction = -1;
        entity.y = entity.maxPos;
      }
      entity.x = Math.min(Math.max(startX, bounds.x), bounds.x + bounds.width - entity.width);
    } else {
      const roomMaxX = bounds.x + bounds.width - entity.width;
      if (startX + entity.range <= roomMaxX) {
        entity.minPos = Math.max(bounds.x, startX);
        entity.maxPos = Math.min(roomMaxX, entity.minPos + entity.range);
        entity.direction = 1;
        entity.x = entity.minPos;
      } else {
        entity.maxPos = Math.min(roomMaxX, startX);
        entity.minPos = Math.max(bounds.x, entity.maxPos - entity.range);
        entity.direction = -1;
        entity.x = entity.maxPos;
      }
      entity.y = Math.min(Math.max(startY, bounds.y), bounds.y + bounds.height - entity.height);
    }

    entity.phaseTime = typeof config.phaseOffset === "number" ? config.phaseOffset : 0;
    entity.speedVariance =
      typeof config.speedVariance === "number"
        ? Math.min(0.6, Math.max(0, config.speedVariance))
        : 0;
    entity.speedPulseFreq =
      typeof config.speedPulseFreq === "number" ? config.speedPulseFreq : 2.3;
    entity.lastDeltaX = 0;
    entity.lastDeltaY = 0;
  }

  /**
   * Advances an oscillating entity along its assigned axis and reverses at endpoints.
   *
   * @param {object} entity
   * @param {number} deltaTime
   */
  function stepOscillation(entity, deltaTime) {
    if (typeof deltaTime !== "number" || deltaTime <= 0) {
      entity.lastDeltaX = 0;
      entity.lastDeltaY = 0;
      return;
    }

    const prevX = entity.x;
    const prevY = entity.y;

    let effectiveSpeed = entity.speed;
    if (entity.speedVariance > 0) {
      entity.phaseTime = (entity.phaseTime || 0) + deltaTime;
      const pulse = Math.sin(entity.phaseTime * (entity.speedPulseFreq || 2.3));
      effectiveSpeed = entity.speed * (1 + entity.speedVariance * pulse);
    }

    if (entity.axis === "vertical") {
      let nextY = entity.y + entity.direction * effectiveSpeed * deltaTime;
      if (nextY >= entity.maxPos) {
        nextY = entity.maxPos - (nextY - entity.maxPos);
        entity.direction = -1;
      } else if (nextY <= entity.minPos) {
        nextY = entity.minPos + (entity.minPos - nextY);
        entity.direction = 1;
      }
      entity.y = Math.min(Math.max(nextY, entity.minPos), entity.maxPos);
    } else {
      let nextX = entity.x + entity.direction * effectiveSpeed * deltaTime;
      if (nextX >= entity.maxPos) {
        nextX = entity.maxPos - (nextX - entity.maxPos);
        entity.direction = -1;
      } else if (nextX <= entity.minPos) {
        nextX = entity.minPos + (entity.minPos - nextX);
        entity.direction = 1;
      }
      entity.x = Math.min(Math.max(nextX, entity.minPos), entity.maxPos);
    }

    entity.lastDeltaX = entity.x - prevX;
    entity.lastDeltaY = entity.y - prevY;
  }

  /**
   * Draws a dashed track rail with clear endpoint nodes showing an entity's movement path.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} entity
   * @param {string} strokeStyle
   */
  function drawTrackRail(ctx, entity, strokeStyle) {
    let startX;
    let startY;
    let endX;
    let endY;

    if (entity.axis === "vertical") {
      startX = entity.x + entity.width / 2;
      endX = startX;
      startY = entity.minPos + entity.height / 2;
      endY = entity.maxPos + entity.height / 2;
    } else {
      startY = entity.y + entity.height / 2;
      endY = startY;
      startX = entity.minPos + entity.width / 2;
      endX = entity.maxPos + entity.width / 2;
    }

    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = strokeStyle;
    ctx.beginPath();
    ctx.arc(startX, startY, 4, 0, Math.PI * 2);
    ctx.arc(endX, endY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  class MovingBlocker {
    /**
     * @param {object} config
     * @param {{ x: number, y: number, width: number, height: number }} [roomBounds]
     */
    constructor(config, roomBounds) {
      this.id = config.id || "blocker";
      this.axis = config.axis === "horizontal" ? "horizontal" : "vertical";
      this.width = config.width || (this.axis === "horizontal" ? 64 : 44);
      this.height = config.height || (this.axis === "horizontal" ? 44 : 64);
      this.speed = typeof config.speed === "number" ? config.speed : 110;
      this.range = typeof config.range === "number" ? config.range : 200;

      initOscillationState(this, config, roomBounds);
    }

    update(deltaTime) {
      stepOscillation(this, deltaTime);
    }

    getBounds() {
      return {
        id: this.id,
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height,
      };
    }

    draw(ctx) {
      ctx.save();
      drawTrackRail(ctx, this, "rgba(232, 121, 249, 0.25)");

      ctx.fillStyle = "#2d124d";
      ctx.fillRect(this.x, this.y, this.width, this.height);

      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

      ctx.fillStyle = "rgba(244, 63, 94, 0.55)";
      ctx.fillRect(this.x + 8, this.y + 8, this.width - 16, this.height - 16);

      ctx.fillStyle = "#f5d0fe";
      ctx.fillRect(this.x + this.width / 2 - 4, this.y + this.height / 2 - 4, 8, 8);

      ctx.restore();
    }
  }

  class MovingPlatform {
    /**
     * @param {object} config
     * @param {{ x: number, y: number, width: number, height: number }} [roomBounds]
     */
    constructor(config, roomBounds) {
      this.id = config.id || "platform";
      this.axis = config.axis === "vertical" ? "vertical" : "horizontal";
      this.width = config.width || 96;
      this.height = config.height || 32;
      this.speed = typeof config.speed === "number" ? config.speed : 95;
      this.range = typeof config.range === "number" ? config.range : 140;

      initOscillationState(this, config, roomBounds);
    }

    update(deltaTime) {
      stepOscillation(this, deltaTime);
    }

    getBounds() {
      return {
        id: this.id,
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height,
      };
    }

    draw(ctx) {
      ctx.save();
      drawTrackRail(ctx, this, "rgba(34, 211, 238, 0.24)");

      ctx.fillStyle = "rgba(14, 116, 144, 0.42)";
      ctx.fillRect(this.x, this.y, this.width, this.height);

      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

      ctx.fillStyle = "rgba(103, 232, 249, 0.7)";
      ctx.fillRect(this.x + 10, this.y + 5, this.width - 20, 4);
      ctx.fillRect(this.x + 10, this.y + this.height - 9, this.width - 20, 4);

      ctx.restore();
    }
  }

  class ObstacleManager {
    constructor() {
      this.blockers = [];
      this.platforms = [];
    }

    /**
     * Loads moving blockers and platforms from a level's obstacle configuration.
     *
     * @param {object} levelConfig
     * @param {{ x: number, y: number, width: number, height: number }} [roomBounds]
     */
    loadFromLevel(levelConfig, roomBounds) {
      const obstacles = (levelConfig && levelConfig.obstacles) || {};
      const blockerConfigs = Array.isArray(obstacles.blockers) ? obstacles.blockers : [];
      const platformConfigs = Array.isArray(obstacles.platforms) ? obstacles.platforms : [];

      this.blockers = blockerConfigs.map((cfg) => new MovingBlocker(cfg, roomBounds));
      this.platforms = platformConfigs.map((cfg) => new MovingPlatform(cfg, roomBounds));
    }

    /**
     * Updates all moving blockers and platforms for the current frame.
     *
     * @param {number} deltaTime
     */
    update(deltaTime) {
      for (let i = 0; i < this.blockers.length; i += 1) {
        this.blockers[i].update(deltaTime);
      }
      for (let i = 0; i < this.platforms.length; i += 1) {
        this.platforms[i].update(deltaTime);
      }
    }

    /**
     * Returns solid collider rectangles for active moving blockers.
     *
     * @returns {Array<{ id: string, x: number, y: number, width: number, height: number }>}
     */
    getColliders() {
      return this.blockers.map((blocker) => blocker.getBounds());
    }

    /**
     * Carries an overlapping player along with moving platforms safely inside bounds/colliders.
     *
     * @param {Player} player
     * @param {{ x: number, y: number, width: number, height: number }} roomBounds
     * @param {Array<object>} solidColliders
     */
    applyPlatformCarry(player, roomBounds, solidColliders) {
      if (!player || !global.Collision || this.platforms.length === 0) {
        return;
      }

      const pRect = player.getBounds();
      for (let i = 0; i < this.platforms.length; i += 1) {
        const platform = this.platforms[i];
        if (!global.Collision.rectsIntersect(pRect, platform.getBounds())) {
          continue;
        }

        const resolved = global.Collision.resolveMovement(
          player.getBounds(),
          player.x + platform.lastDeltaX,
          player.y + platform.lastDeltaY,
          { roomBounds, colliders: solidColliders }
        );
        player.x = resolved.x;
        player.y = resolved.y;
        break;
      }
    }

    /**
     * Prevents a moving blocker from overlapping a stationary or cornered player.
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
     * Draws moving platforms beneath blockers/player, then moving blockers.
     *
     * @param {CanvasRenderingContext2D} ctx
     */
    drawPlatforms(ctx) {
      for (let i = 0; i < this.platforms.length; i += 1) {
        this.platforms[i].draw(ctx);
      }
    }

    drawBlockers(ctx) {
      for (let i = 0; i < this.blockers.length; i += 1) {
        this.blockers[i].draw(ctx);
      }
    }

    draw(ctx) {
      this.drawPlatforms(ctx);
      this.drawBlockers(ctx);
    }
  }

  global.MovingBlocker = MovingBlocker;
  global.MovingPlatform = MovingPlatform;
  global.ObstacleManager = ObstacleManager;
})(window);
