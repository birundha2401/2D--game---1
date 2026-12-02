/**
 * Dance Escape - Phase 9: Reusable Door System
 * Renders level-configured exit doors with clear locked and unlocked visual states.
 * Door unlocking is driven by dance sequence completion without collision or level progression.
 */
(function (global) {
  "use strict";

  class Door {
    /**
     * @param {object} config
     * @param {string} config.id
     * @param {string} [config.side]
     * @param {number} config.x
     * @param {number} config.y
     * @param {number} config.width
     * @param {number} config.height
     * @param {string} [config.requiredSequenceId]
     */
    constructor(config) {
      this.id = config.id || "exit-door";
      this.side = config.side || "right";
      this.x = config.x;
      this.y = config.y;
      this.width = config.width;
      this.height = config.height;
      this.requiredSequenceId = config.requiredSequenceId || null;
      this.isLocked = true;
    }

    /**
     * Unlocks this door.
     *
     * @returns {boolean} True if state changed from locked to unlocked.
     */
    unlock() {
      if (!this.isLocked) {
        return false;
      }
      this.isLocked = false;
      return true;
    }

    /**
     * Locks this door.
     */
    lock() {
      this.isLocked = true;
    }

    /**
     * Draws a geometric padlock emblem for locked doors or open portal bars for unlocked doors.
     *
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      ctx.save();

      const centerX = this.x + this.width / 2;
      const centerY = this.y + this.height / 2;
      const badgeX = this.side === "right" ? this.x - 41 : centerX;
      const badgeY = this.side === "top" ? this.y + this.height + 14 : this.side === "bottom" ? this.y - 14 : centerY + 24;

      if (this.isLocked) {
        // Locked barrier fill & neon rose frame across doorway.
        ctx.fillStyle = "rgba(244, 63, 94, 0.35)";
        ctx.fillRect(this.x, this.y, this.width, this.height);

        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

        // Horizontal laser lock bars across doorway.
        ctx.strokeStyle = "#fda4af";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let offset = 16; offset < this.height - 10; offset += 16) {
          ctx.moveTo(this.x + 3, this.y + offset);
          ctx.lineTo(this.x + this.width - 3, this.y + offset);
        }
        ctx.stroke();

        // Compact padlock icon centered on door.
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(centerX - 5, centerY - 2, 10, 8);
        ctx.strokeStyle = "#ffe4e6";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(centerX, centerY - 3, 3.5, Math.PI, 0);
        ctx.stroke();

        // Status tag inside the adjacent exit zone.
        ctx.fillStyle = "#fda4af";
        ctx.font = "bold 10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LOCKED", badgeX, badgeY);
      } else {
        // Unlocked glowing emerald passage.
        ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
        ctx.fillRect(this.x, this.y, this.width, this.height);

        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

        // Retracted top/bottom door leaves to indicate open passage.
        ctx.fillStyle = "#6ee7b7";
        ctx.fillRect(this.x + 2, this.y + 2, this.width - 4, 8);
        ctx.fillRect(this.x + 2, this.y + this.height - 10, this.width - 4, 8);

        // Open portal status tag.
        ctx.fillStyle = "#6ee7b7";
        ctx.font = "bold 10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("OPEN", badgeX, badgeY);
      }

      ctx.restore();
    }
  }

  class DoorManager {
    constructor() {
      this.doors = [];
    }

    /**
     * Loads doors from a level configuration, keeping all doors initially locked.
     *
     * @param {object} levelConfig
     */
    loadFromLevel(levelConfig) {
      const doorConfigs =
        levelConfig && Array.isArray(levelConfig.doors) ? levelConfig.doors : [];

      this.doors = doorConfigs.map((cfg) => new Door(cfg));
    }

    /**
     * Unlocks any door linked to the completed sequenceId.
     *
     * @param {string} sequenceId
     * @returns {Door[]} Newly unlocked doors.
     */
    unlockBySequenceId(sequenceId) {
      const newlyUnlocked = [];

      for (let i = 0; i < this.doors.length; i += 1) {
        const door = this.doors[i];
        const matches =
          !door.requiredSequenceId || door.requiredSequenceId === sequenceId;

        if (matches && door.unlock()) {
          newlyUnlocked.push(door);
        }
      }

      return newlyUnlocked;
    }

    /**
     * Returns all managed doors.
     *
     * @returns {Door[]}
     */
    getDoors() {
      return this.doors.slice();
    }

    /**
     * Returns true when at least one door exists and all doors are unlocked.
     *
     * @returns {boolean}
     */
    areAllUnlocked() {
      return this.doors.length > 0 && this.doors.every((door) => !door.isLocked);
    }

    /**
     * Renders all doors onto the 2D canvas.
     *
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      for (let i = 0; i < this.doors.length; i += 1) {
        this.doors[i].draw(ctx);
      }
    }
  }

  global.Door = Door;
  global.DoorManager = DoorManager;
})(window);

