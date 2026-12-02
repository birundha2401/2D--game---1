/**
 * Dance Escape - Phase 7: Player Entity, Sprite & Smooth WASD Movement
 * Supports continuous delta-time movement across all four directions within
 * room boundaries while preserving the stationary idle sprite appearance.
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

  const DEFAULT_MOVEMENT_CONTROLS = {
    up: "KeyW",
    down: "KeyS",
    left: "KeyA",
    right: "KeyD",
  };

  const CODE_TO_KEY_FALLBACK = {
    KeyW: "w",
    KeyS: "s",
    KeyA: "a",
    KeyD: "d",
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
     * @param {{ up: string, down: string, left: string, right: string }} [options.controls]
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
      this.frameCount = 4;
      this.frameIndex = 0;
      this.animTimer = 0;
      this.actionAnimTimer = 0;
      this.isMoving = false;
      this.victoryMode = false;

      this.spriteSheet = null;
      this.spriteLoaded = false;
      this.spriteError = false;

      this.controls = Object.assign({}, DEFAULT_MOVEMENT_CONTROLS, options.controls || {});
      this.activeDirections = {
        up: false,
        down: false,
        left: false,
        right: false,
      };

      this._boundKeyDown = null;
      this._boundKeyUp = null;
      this._boundBlur = null;
      this._inputTarget = null;
      this.enabled = true;
    }

    /**
     * Enables or disables player movement input (e.g. only active in PLAYING state).
     *
     * @param {boolean} isEnabled
     */
    setEnabled(isEnabled) {
      this.enabled = Boolean(isEnabled);
      if (!this.enabled) {
        this.resetInput();
      }
    }

    /**
     * Initializes player spawn position, default state, sprite asset, and controls.
     *
     * @param {{ x: number, y: number }} [spawnCenter]
     * @param {EventTarget} [inputTarget]
     */
    init(spawnCenter, inputTarget) {
      if (spawnCenter && typeof spawnCenter.x === "number" && typeof spawnCenter.y === "number") {
        this.x = Math.round(spawnCenter.x - this.width / 2);
        this.y = Math.round(spawnCenter.y - this.height / 2);
      }

      this.animationState = "idle";
      this.facing = "down";
      this.frameIndex = 0;
      this.animTimer = 0;
      this.actionAnimTimer = 0;
      this.isMoving = false;
      this.victoryMode = false;
      this.resetInput();

      this.loadSprite();
      this.bindControls(inputTarget || global);
    }

    /**
     * Clears all active directional inputs.
     */
    resetInput() {
      this.activeDirections.up = false;
      this.activeDirections.down = false;
      this.activeDirections.left = false;
      this.activeDirections.right = false;
    }

    /**
     * Updates a movement direction from on-screen touch controls.
     *
     * @param {"up" | "down" | "left" | "right"} direction
     * @param {boolean} isActive
     */
    setTouchDirection(direction, isActive) {
      if (!Object.prototype.hasOwnProperty.call(this.activeDirections, direction)) {
        return;
      }

      if (!this.enabled) {
        this.resetInput();
        return;
      }

      this.activeDirections[direction] = Boolean(isActive);
    }

    /**
     * Resolves a KeyboardEvent to a movement direction if it matches WASD controls.
     *
     * @param {KeyboardEvent} event
     * @returns {"up" | "down" | "left" | "right" | null}
     */
    matchDirection(event) {
      if (!event) {
        return null;
      }

      const code = event.code || "";
      const key = typeof event.key === "string" ? event.key.toLowerCase() : "";

      const directions = ["up", "down", "left", "right"];
      for (let i = 0; i < directions.length; i += 1) {
        const dir = directions[i];
        const expectedCode = this.controls[dir];
        const fallbackKey = CODE_TO_KEY_FALLBACK[expectedCode];

        if (code === expectedCode || (fallbackKey && key === fallbackKey)) {
          return dir;
        }
      }

      return null;
    }

    /**
     * Attaches keyboard listeners for smooth WASD movement and scroll prevention.
     *
     * @param {EventTarget} [target]
     */
    bindControls(target) {
      if (!target || typeof target.addEventListener !== "function") {
        return;
      }

      if (this._inputTarget === target && this._boundKeyDown) {
        return;
      }

      this.unbindControls();

      this._boundKeyDown = (event) => {
        if (!this.enabled) {
          return;
        }

        const direction = this.matchDirection(event);
        if (!direction) {
          return;
        }

        if (typeof event.preventDefault === "function") {
          event.preventDefault();
        }

        this.activeDirections[direction] = true;
      };

      this._boundKeyUp = (event) => {
        const direction = this.matchDirection(event);
        if (!direction) {
          return;
        }

        if (typeof event.preventDefault === "function") {
          event.preventDefault();
        }

        this.activeDirections[direction] = false;
      };

      this._boundBlur = () => {
        this.resetInput();
      };

      target.addEventListener("keydown", this._boundKeyDown);
      target.addEventListener("keyup", this._boundKeyUp);
      target.addEventListener("blur", this._boundBlur);
      this._inputTarget = target;
    }

    /**
     * Removes previously attached keyboard listeners.
     */
    unbindControls() {
      if (!this._inputTarget || typeof this._inputTarget.removeEventListener !== "function") {
        return;
      }

      if (this._boundKeyDown) {
        this._inputTarget.removeEventListener("keydown", this._boundKeyDown);
      }
      if (this._boundKeyUp) {
        this._inputTarget.removeEventListener("keyup", this._boundKeyUp);
      }
      if (this._boundBlur) {
        this._inputTarget.removeEventListener("blur", this._boundBlur);
      }

      this._boundKeyDown = null;
      this._boundKeyUp = null;
      this._boundBlur = null;
      this._inputTarget = null;
      this.enabled = true;
    }

    /**
     * Enables or disables player movement input (e.g. only active in PLAYING state).
     *
     * @param {boolean} isEnabled
     */
    setEnabled(isEnabled) {
      this.enabled = Boolean(isEnabled);
      if (!this.enabled) {
        this.resetInput();
      }
    }

    /**
     * Returns the player's axis-aligned bounding box.
     *
     * @returns {{ x: number, y: number, width: number, height: number }}
     */
    getBounds() {
      return {
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height,
      };
    }

    /**
     * Updates player position using deltaTime and resolves AABB collisions.
     *
     * @param {number} deltaTime Elapsed frame time in seconds.
     * @param {{ x: number, y: number, width: number, height: number }} [roomBounds]
     * @param {{
     *   colliders?: Array<{ x: number, y: number, width: number, height: number }>,
     *   inputOverride?: { up?: boolean, down?: boolean, left?: boolean, right?: boolean },
     *   up?: boolean, down?: boolean, left?: boolean, right?: boolean
     * }} [optionsOrInput]
     * @param {{ up?: boolean, down?: boolean, left?: boolean, right?: boolean }} [inputOverride]
     */
    update(deltaTime, roomBounds, optionsOrInput, inputOverride) {
      if (!this.enabled || typeof deltaTime !== "number" || deltaTime <= 0) {
        return;
      }

      const hasCollisionOpts =
        optionsOrInput &&
        (Array.isArray(optionsOrInput.colliders) ||
          Object.prototype.hasOwnProperty.call(optionsOrInput, "inputOverride"));
      const colliders = hasCollisionOpts && Array.isArray(optionsOrInput.colliders)
        ? optionsOrInput.colliders
        : [];
      const input =
        inputOverride ||
        (hasCollisionOpts ? optionsOrInput.inputOverride : optionsOrInput) ||
        this.activeDirections;

      let dx = 0;
      let dy = 0;

      if (input.left) dx -= 1;
      if (input.right) dx += 1;
      if (input.up) dy -= 1;
      if (input.down) dy += 1;

      let targetX = this.x;
      let targetY = this.y;

      const dxRaw = dx;
      const dyRaw = dy;
      this.isMoving = dxRaw !== 0 || dyRaw !== 0;

      if (dx !== 0 || dy !== 0) {
        if (dx !== 0 && dy !== 0) {
          const invSqrt2 = 1 / Math.SQRT2;
          dx *= invSqrt2;
          dy *= invSqrt2;
        }

        if (Math.abs(dx) >= Math.abs(dy)) {
          this.facing = dx < 0 ? "left" : "right";
        } else {
          this.facing = dy < 0 ? "up" : "down";
        }

        targetX += dx * this.speed * deltaTime;
        targetY += dy * this.speed * deltaTime;
      }

      const prevX = this.x;
      const prevY = this.y;

      if (global.Collision && typeof global.Collision.resolveMovement === "function") {
        const resolved = global.Collision.resolveMovement(
          this.getBounds(),
          targetX,
          targetY,
          { roomBounds, colliders }
        );
        this.x = resolved.x;
        this.y = resolved.y;
      } else {
        this.x = targetX;
        this.y = targetY;
        this.clampToBounds(roomBounds);
      }

      this.isMoving =
        Math.abs(this.x - prevX) > 0.01 || Math.abs(this.y - prevY) > 0.01;

      this.updateAnimation(deltaTime);
    }

    /**
     * Triggers a brief directional dance animation pose without interrupting movement.
     *
     * @param {"up" | "down" | "left" | "right"} direction
     */
    triggerDanceAnimation(direction) {
      const map = {
        up: "danceUp",
        down: "danceDown",
        left: "danceLeft",
        right: "danceRight",
      };
      this.animationState = map[direction] || "danceDown";
      this.frameIndex = 0;
      this.animTimer = 0;
      this.actionAnimTimer = 0.36;
    }

    /**
     * Triggers a brief alert flash pose when an incorrect dance move is entered.
     */
    triggerAlertAnimation() {
      this.animationState = "alert";
      this.frameIndex = 0;
      this.animTimer = 0;
      this.actionAnimTimer = 0.28;
    }

    /**
     * Toggles the celebratory victory animation loop.
     *
     * @param {boolean} active
     */
    setVictoryAnimation(active) {
      this.victoryMode = Boolean(active);
      if (this.victoryMode) {
        this.animationState = "victory";
        this.frameIndex = 0;
        this.animTimer = 0;
      } else if (this.actionAnimTimer <= 0) {
        this.animationState = this.isMoving ? "walk" : "idle";
      }
    }

    /**
     * Advances sprite sheet animation frames smoothly based on current state.
     *
     * @param {number} deltaTime
     */
    updateAnimation(deltaTime) {
      if (typeof deltaTime !== "number" || deltaTime <= 0) {
        return;
      }

      let fps = 4;

      if (this.victoryMode) {
        this.animationState = "victory";
        fps = 7;
      } else if (this.actionAnimTimer > 0) {
        this.actionAnimTimer = Math.max(0, this.actionAnimTimer - deltaTime);
        fps = 12;
        if (this.actionAnimTimer === 0) {
          this.animationState = this.isMoving ? "walk" : "idle";
          this.frameIndex = 0;
          this.animTimer = 0;
        }
      } else {
        const nextState = this.isMoving ? "walk" : "idle";
        if (this.animationState !== nextState) {
          this.animationState = nextState;
          this.frameIndex = 0;
          this.animTimer = 0;
        }
        fps = this.isMoving ? 10 : 4;
      }

      this.animTimer += deltaTime;
      const frameDuration = 1 / fps;
      while (this.animTimer >= frameDuration) {
        this.animTimer -= frameDuration;
        this.frameIndex = (this.frameIndex + 1) % this.frameCount;
      }
    }

    /**
     * Keeps the player completely inside the specified room boundaries.
     *
     * @param {{ x: number, y: number, width: number, height: number }} [roomBounds]
     */
    clampToBounds(roomBounds) {
      if (!roomBounds) {
        return;
      }

      const minX = roomBounds.x;
      const maxX = roomBounds.x + roomBounds.width - this.width;
      const minY = roomBounds.y;
      const maxY = roomBounds.y + roomBounds.height - this.height;

      if (this.x < minX) this.x = minX;
      if (this.x > maxX) this.x = maxX;
      if (this.y < minY) this.y = minY;
      if (this.y > maxY) this.y = maxY;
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
