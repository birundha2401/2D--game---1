/**
 * Dance Escape - Phase 14: HUD, Score & Countdown Timer Manager
 * Manages live display of level, difficulty, score, and conditional countdown
 * timer (only active for levels with timeLimit.enabled === true).
 */
(function (global) {
  "use strict";

  const DEFAULT_POINTS_PER_MOVE = 10;
  const DEFAULT_POINTS_PER_SEQUENCE = 50;

  /**
   * Formats a duration in seconds as MM:SS (ceiling so 59.2s displays 01:00, 0s displays 00:00).
   *
   * @param {number} seconds
   * @returns {string}
   */
  function formatTime(seconds) {
    const safeSeconds = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  class HUDManager {
    /**
     * @param {object} [options]
     * @param {object} [options.elements]
     * @param {number} [options.pointsPerMove]
     * @param {number} [options.pointsPerSequence]
     * @param {() => void} [options.onTimeUp]
     */
    constructor(options = {}) {
      this.elements = options.elements || {};
      this.pointsPerMove =
        typeof options.pointsPerMove === "number"
          ? options.pointsPerMove
          : DEFAULT_POINTS_PER_MOVE;
      this.pointsPerSequence =
        typeof options.pointsPerSequence === "number"
          ? options.pointsPerSequence
          : DEFAULT_POINTS_PER_SEQUENCE;
      this.onTimeUp = typeof options.onTimeUp === "function" ? options.onTimeUp : null;

      this.levelId = 1;
      this.levelName = "Training Room";
      this.difficulty = "Easy";
      this.score = 0;

      this.timerEnabled = false;
      this.timerRunning = false;
      this.timeLimitSeconds = null;
      this.remainingSeconds = 0;
      this.isTimeUp = false;
    }

    /**
     * Loads level metadata and timer configuration, optionally preserving campaign score.
     *
     * @param {object} levelConfig
     * @param {{ preserveScore?: boolean, initialScore?: number }} [options]
     */
    loadFromLevel(levelConfig, options = {}) {
      const cfg = levelConfig || {};
      const timeCfg = cfg.timeLimit || {};

      this.levelId = cfg.id || 1;
      this.levelName = cfg.name || "Training Room";
      this.difficulty = cfg.difficulty || "Easy";
      if (typeof options.initialScore === "number") {
        this.score = Math.max(0, options.initialScore);
      } else if (!options.preserveScore) {
        this.score = 0;
      }

      this.timerEnabled = Boolean(timeCfg.enabled && typeof timeCfg.seconds === "number");
      this.timeLimitSeconds = this.timerEnabled ? timeCfg.seconds : null;
      this.remainingSeconds = this.timerEnabled ? timeCfg.seconds : 0;
      this.timerRunning = this.timerEnabled;
      this.isTimeUp = false;

      this.render();
    }

    /**
     * Awards points for a single correct dance move and refreshes HUD score.
     *
     * @returns {number} Updated score.
     */
    awardMovePoints() {
      this.score += this.pointsPerMove;
      this.render();
      return this.score;
    }

    /**
     * Awards bonus points for completing a dance sequence and refreshes HUD score.
     *
     * @returns {number} Updated score.
     */
    awardSequencePoints() {
      this.score += this.pointsPerSequence;
      this.render();
      return this.score;
    }

    /**
     * Deducts points for an incorrect dance input, clamping score at zero.
     * @param {number} [penalty=5]
     * @returns {number}
     */
    penalizeIncorrectMove(penalty = 5) {
      const amount = Number.isFinite(penalty) && penalty > 0 ? penalty : 5;
      this.score = Math.max(0, this.score - amount);
      this.render();
      return this.score;
    }

    /**
     * Stops the active countdown timer (e.g. when a level is completed).
     */
    stopTimer() {
      this.timerRunning = false;
    }

    /**
     * Advances the countdown timer if enabled and running; triggers onTimeUp once at zero.
     *
     * @param {number} deltaTime Elapsed frame time in seconds.
     */
    update(deltaTime) {
      if (!this.timerEnabled || !this.timerRunning || this.isTimeUp) {
        return;
      }

      if (typeof deltaTime !== "number" || deltaTime <= 0) {
        return;
      }

      const prevDisplay = formatTime(this.remainingSeconds);
      this.remainingSeconds = Math.max(0, this.remainingSeconds - deltaTime);

      if (this.remainingSeconds <= 0) {
        this.remainingSeconds = 0;
        this.timerRunning = false;
        this.isTimeUp = true;
        this.render();

        if (this.onTimeUp) {
          this.onTimeUp();
        }
        return;
      }

      const nextDisplay = formatTime(this.remainingSeconds);
      if (nextDisplay !== prevDisplay) {
        this.render();
      }
    }

    /**
     * Returns a snapshot of current HUD values and timer state.
     *
     * @returns {object}
     */
    getState() {
      return {
        levelId: this.levelId,
        levelName: this.levelName,
        difficulty: this.difficulty,
        score: this.score,
        timerEnabled: this.timerEnabled,
        timerRunning: this.timerRunning,
        remainingSeconds: this.remainingSeconds,
        formattedTime: this.timerEnabled ? formatTime(this.remainingSeconds) : "--:--",
        isTimeUp: this.isTimeUp,
      };
    }

    /**
     * Updates the DOM HUD elements with current level, difficulty, score, and timer.
     */
    render() {
      const { levelEl, difficultyEl, scoreEl, timerEl, timerPanelEl } = this.elements;

      if (levelEl) {
        levelEl.textContent = String(this.levelId);
      }

      if (difficultyEl) {
        difficultyEl.textContent = this.difficulty;
      }

      if (scoreEl) {
        scoreEl.textContent = String(this.score);
      }

      if (timerEl) {
        timerEl.textContent = this.timerEnabled ? formatTime(this.remainingSeconds) : "--:--";
      }

      if (timerPanelEl && timerPanelEl.classList) {
        timerPanelEl.classList.toggle(
          "is-warning",
          this.timerEnabled && !this.isTimeUp && this.remainingSeconds <= 10
        );
        timerPanelEl.classList.toggle("is-expired", this.timerEnabled && this.isTimeUp);
      }
    }
  }

  global.HUDManager = HUDManager;
  global.formatHudTime = formatTime;
})(window);

