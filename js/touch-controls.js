/**
 * Dance Escape - Phase 18: Mobile Touch Controls Manager
 * Binds responsive on-screen movement (D-pad) and dance (Arrow pad) buttons
 * with pointer/touch fallback and scroll prevention.
 */
(function (global) {
  "use strict";

  class TouchControlsManager {
    /**
     * @param {object} [options]
     * @param {HTMLElement | null} [options.container]
     * @param {(direction: string, active: boolean) => void} [options.onMoveChange]
     * @param {(direction: string) => void} [options.onDanceTap]
     */
    constructor(options = {}) {
      this.container = options.container || null;
      this.onMoveChange =
        typeof options.onMoveChange === "function" ? options.onMoveChange : null;
      this.onDanceTap =
        typeof options.onDanceTap === "function" ? options.onDanceTap : null;

      this.activeMoveButtons = new Set();
      this._boundReleaseAll = null;
    }

    /**
     * Initializes button listeners for all move and dance touch pads.
     */
    init() {
      if (!this.container || typeof this.container.querySelectorAll !== "function") {
        return;
      }

      const moveButtons = this.container.querySelectorAll("[data-move-dir]");
      this._moveMap = {};
      for (let i = 0; i < moveButtons.length; i += 1) {
        const dir = moveButtons[i].getAttribute("data-move-dir");
        if (dir) this._moveMap[dir] = moveButtons[i];
        this.bindMoveButton(moveButtons[i]);
      }

      const danceButtons = this.container.querySelectorAll("[data-dance-dir]");
      this._danceMap = {};
      for (let i = 0; i < danceButtons.length; i += 1) {
        const dir = danceButtons[i].getAttribute("data-dance-dir");
        if (dir) this._danceMap[dir] = danceButtons[i];
        this.bindDanceButton(danceButtons[i]);
      }

      this._boundReleaseAll = () => {
        this.releaseAllMoves();
      };

      if (typeof global.addEventListener === "function") {
        global.addEventListener("blur", this._boundReleaseAll);
      }
    }

    /**
     * Highlights a visual WASD or Dance keycap briefly or continuously for keyboard feedback.
     *
     * @param {"move" | "dance"} group
     * @param {string} direction
     * @param {boolean} pressed
     */
    setVisualPressed(group, direction, pressed) {
      const map = group === "dance" ? this._danceMap : this._moveMap;
      const btn = map && map[direction];
      if (!btn || !btn.classList) {
        return;
      }
      btn.classList.toggle("is-pressed", Boolean(pressed));
    }

    /**
     * Releases all pressed movement buttons (e.g., on blur or state exit).
     */
    releaseAllMoves() {
      this.activeMoveButtons.forEach((btn) => {
        const dir = btn.getAttribute("data-move-dir");
        if (btn.classList) {
          btn.classList.remove("is-pressed");
        }
        if (this.onMoveChange && dir) {
          this.onMoveChange(dir, false);
        }
      });
      this.activeMoveButtons.clear();

      [this._moveMap, this._danceMap].forEach((map) => {
        if (!map) return;
        Object.keys(map).forEach((key) => {
          const btn = map[key];
          if (btn && btn.classList) {
            btn.classList.remove("is-pressed");
          }
        });
      });
    }

    /**
     * Binds hold-to-move interactions on a movement D-pad button.
     *
     * @param {HTMLElement} button
     */
    bindMoveButton(button) {
      const dir = button.getAttribute("data-move-dir");
      if (!dir) {
        return;
      }

      const press = (event) => {
        if (event && typeof event.preventDefault === "function") {
          event.preventDefault();
        }
        this.activeMoveButtons.add(button);
        if (button.classList) {
          button.classList.add("is-pressed");
        }
        if (this.onMoveChange) {
          this.onMoveChange(dir, true);
        }
      };

      const release = (event) => {
        if (event && typeof event.preventDefault === "function") {
          event.preventDefault();
        }
        if (!this.activeMoveButtons.has(button)) {
          return;
        }
        this.activeMoveButtons.delete(button);
        if (button.classList) {
          button.classList.remove("is-pressed");
        }
        if (this.onMoveChange) {
          this.onMoveChange(dir, false);
        }
        if (typeof button.blur === "function") {
          button.blur();
        }
      };

      if (typeof global.PointerEvent !== "undefined") {
        button.addEventListener("pointerdown", press);
        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("pointerleave", release);
      } else {
        button.addEventListener("touchstart", press);
        button.addEventListener("touchend", release);
        button.addEventListener("touchcancel", release);
        button.addEventListener("mousedown", press);
        button.addEventListener("mouseup", release);
        button.addEventListener("mouseleave", release);
      }
    }

    /**
     * Binds single-tap dance input interactions on a dance arrow button.
     *
     * @param {HTMLElement} button
     */
    bindDanceButton(button) {
      const dir = button.getAttribute("data-dance-dir");
      if (!dir) {
        return;
      }

      const tap = (event) => {
        if (event && typeof event.preventDefault === "function") {
          event.preventDefault();
        }
        if (button.classList) {
          button.classList.add("is-pressed");
        }
        if (this.onDanceTap) {
          this.onDanceTap(dir);
        }
      };

      const releaseVisual = (event) => {
        if (event && typeof event.preventDefault === "function") {
          event.preventDefault();
        }
        if (button.classList) {
          button.classList.remove("is-pressed");
        }
        if (typeof button.blur === "function") {
          button.blur();
        }
      };

      if (typeof global.PointerEvent !== "undefined") {
        button.addEventListener("pointerdown", tap);
        button.addEventListener("pointerup", releaseVisual);
        button.addEventListener("pointercancel", releaseVisual);
        button.addEventListener("pointerleave", releaseVisual);
      } else {
        button.addEventListener("touchstart", tap);
        button.addEventListener("touchend", releaseVisual);
        button.addEventListener("touchcancel", releaseVisual);
        button.addEventListener("mousedown", tap);
        button.addEventListener("mouseup", releaseVisual);
        button.addEventListener("mouseleave", releaseVisual);
      }
    }
  }

  global.TouchControlsManager = TouchControlsManager;
})(window);

