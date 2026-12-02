/**
 * Dance Escape - Phase 8: Dance Sequence & Rhythm Input Validation
 * Loads the active level's dance sequence from LEVEL_CONFIGS, validates Arrow Key
 * inputs independently of WASD movement, and renders sequence progress & feedback.
 */
(function (global) {
  "use strict";

  const DEFAULT_DANCE_CONTROLS = {
    up: "ArrowUp",
    down: "ArrowDown",
    left: "ArrowLeft",
    right: "ArrowRight",
  };

  const DIRECTION_SYMBOLS = {
    up: "\u2191",
    down: "\u2193",
    left: "\u2190",
    right: "\u2192",
  };

  const OPPOSITE_DIRECTION = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
  };

  class RhythmManager {
    /**
     * @param {object} [options]
     * @param {{ up: string, down: string, left: string, right: string }} [options.controls]
     * @param {object} [options.elements]
     */
    constructor(options = {}) {
      this.controls = Object.assign({}, DEFAULT_DANCE_CONTROLS, options.controls || {});
      this.elements = options.elements || {};
      this.onCorrectMove =
        typeof options.onCorrectMove === "function" ? options.onCorrectMove : null;
      this.onIncorrectMove =
        typeof options.onIncorrectMove === "function" ? options.onIncorrectMove : null;
      this.onSequenceComplete =
        typeof options.onSequenceComplete === "function" ? options.onSequenceComplete : null;
      this.enabled = true;

      this.sequenceId = "";
      this.sequenceLabel = "Dance Sequence";
      this.mirrored = false;
      this.penaltyMode = "step_back";
      this.sequence = [];

      this.currentIndex = 0;
      this.correctInputs = 0;
      this.incorrectInputs = 0;
      this.isComplete = false;
      this.lastFeedbackType = null;
      this.lastMessage = "Use Arrow Keys to match the dance sequence.";

      this._flashTimer = null;
      this._boundKeyDown = null;
      this._inputTarget = null;
    }

    /**
     * Loads the active dance sequence from a level configuration object.
     *
     * @param {object} levelConfig
     * @param {number} [sequenceIndex]
     */
    loadFromLevel(levelConfig, sequenceIndex = 0) {
      const sequences =
        levelConfig && Array.isArray(levelConfig.danceSequences)
          ? levelConfig.danceSequences
          : [];
      const activeSeq = sequences[sequenceIndex] || null;

      if (!activeSeq || !Array.isArray(activeSeq.patternPlaceholder)) {
        this.sequenceId = "";
        this.sequenceLabel = "No Sequence";
        this.mirrored = false;
        this.penaltyMode = levelConfig && levelConfig.id <= 1 ? "step_back" : "reset";
        this.sequence = [];
      } else {
        this.sequenceId = activeSeq.id || "";
        this.sequenceLabel = activeSeq.label || "Dance Sequence";
        this.mirrored = Boolean(activeSeq.mirrored);
        this.penaltyMode =
          activeSeq.penaltyMode ||
          (levelConfig && levelConfig.penaltyMode) ||
          (levelConfig && levelConfig.id <= 1 ? "step_back" : "reset");
        this.sequence = activeSeq.patternPlaceholder.map((dir) =>
          this.mirrored && OPPOSITE_DIRECTION[dir] ? OPPOSITE_DIRECTION[dir] : dir
        );
      }

      this.resetProgress();
    }

    /**
     * Resets sequence progress and counters without changing the loaded pattern.
     */
    resetProgress() {
      this.currentIndex = 0;
      this.correctInputs = 0;
      this.incorrectInputs = 0;
      this.isComplete = this.sequence.length === 0;
      this.lastFeedbackType = null;
      if (this.sequence.length > 0) {
        this.lastMessage = this.mirrored
          ? "Mirrored sequence active (directions reversed)! Enter with Arrow Keys."
          : "Enter moves with Arrow Keys.";
      } else {
        this.lastMessage = "No active sequence configured.";
      }

      this.clearFlash();
      this.renderUI();
    }

    /**
     * Resolves a KeyboardEvent to an arrow-key dance direction if matched.
     *
     * @param {KeyboardEvent} event
     * @returns {"up" | "down" | "left" | "right" | null}
     */
    matchDanceDirection(event) {
      if (!event) {
        return null;
      }

      const code = event.code || "";
      const key = event.key || "";
      const directions = ["up", "down", "left", "right"];

      for (let i = 0; i < directions.length; i += 1) {
        const dir = directions[i];
        const expectedCode = this.controls[dir];
        if (code === expectedCode || key === expectedCode) {
          return dir;
        }
      }

      return null;
    }

    /**
     * Attaches arrow-key listeners without interfering with WASD movement.
     *
     * @param {EventTarget} [target]
     */
    bindControls(target) {
      const listenTarget = target || global;
      if (!listenTarget || typeof listenTarget.addEventListener !== "function") {
        return;
      }

      if (this._inputTarget === listenTarget && this._boundKeyDown) {
        return;
      }

      this.unbindControls();

      this._boundKeyDown = (event) => {
        const direction = this.matchDanceDirection(event);
        if (!direction) {
          return;
        }

        if (typeof event.preventDefault === "function") {
          event.preventDefault();
        }

        if (event.repeat) {
          return;
        }

        this.handleInput(direction);
      };

      listenTarget.addEventListener("keydown", this._boundKeyDown);
      this._inputTarget = listenTarget;
    }

    /**
     * Removes attached keyboard listeners.
     */
    unbindControls() {
      if (!this._inputTarget || typeof this._inputTarget.removeEventListener !== "function") {
        return;
      }

      if (this._boundKeyDown) {
        this._inputTarget.removeEventListener("keydown", this._boundKeyDown);
      }

      this._boundKeyDown = null;
      this._inputTarget = null;
    }

    /**
     * Enables or disables dance sequence input handling (e.g. when time expires).
     *
     * @param {boolean} isEnabled
     */
    setEnabled(isEnabled) {
      this.enabled = Boolean(isEnabled);
    }

    /**
     * Validates a single dance direction input against the active sequence step.
     *
     * @param {"up" | "down" | "left" | "right"} direction
     * @returns {{ valid: boolean, complete: boolean, expected: string | null }}
     */
    handleInput(direction) {
      if (!this.enabled || this.sequence.length === 0 || this.isComplete) {
        return {
          valid: false,
          complete: this.isComplete,
          expected: null,
        };
      }

      const expected = this.sequence[this.currentIndex];
      const expectedSymbol = DIRECTION_SYMBOLS[expected] || expected;
      const enteredSymbol = DIRECTION_SYMBOLS[direction] || direction;

      if (direction === expected) {
        this.correctInputs += 1;
        this.currentIndex += 1;
        this.isComplete = this.currentIndex >= this.sequence.length;
        this.lastFeedbackType = "correct";
        this.lastMessage = this.isComplete
          ? "Sequence Complete! (" + this.currentIndex + "/" + this.sequence.length + ")"
          : "Correct move: " + enteredSymbol;

        this.triggerFlash("correct");
        this.renderUI();

        if (this.onCorrectMove) {
          this.onCorrectMove({
            direction,
            currentIndex: this.currentIndex,
            totalSteps: this.sequence.length,
          });
        }

        if (this.isComplete && this.onSequenceComplete) {
          this.onSequenceComplete({
            sequenceId: this.sequenceId,
            sequenceLabel: this.sequenceLabel,
          });
        }

        return { valid: true, complete: this.isComplete, expected };
      }

      const prevIndex = this.currentIndex;
      if (this.penaltyMode === "reset" && this.currentIndex > 0) {
        this.currentIndex = 0;
        this.lastMessage =
          "Wrong move (" + enteredSymbol + ")! Sequence reset (Expected " + expectedSymbol + ")";
      } else if (this.penaltyMode === "step_back" && this.currentIndex > 0) {
        this.currentIndex = Math.max(0, this.currentIndex - 1);
        this.lastMessage =
          "Wrong move (" + enteredSymbol + "). Stepped back! Expected: " + expectedSymbol;
      } else {
        this.lastMessage = "Wrong move (" + enteredSymbol + "). Expected: " + expectedSymbol;
      }

      this.incorrectInputs += 1;
      this.lastFeedbackType = "incorrect";

      this.triggerFlash("incorrect");
      this.renderUI();

      if (this.onIncorrectMove) {
        this.onIncorrectMove({
          direction,
          expected,
          prevIndex,
          currentIndex: this.currentIndex,
          resetOccurred: prevIndex > this.currentIndex,
          penaltyMode: this.penaltyMode,
        });
      }

      return {
        valid: false,
        complete: false,
        expected,
        resetOccurred: prevIndex > this.currentIndex,
      };
    }

    /**
     * Triggers brief CSS visual feedback classes on the sequence panel.
     *
     * @param {"correct" | "incorrect"} type
     */
    triggerFlash(type) {
      const panel = this.elements.panel;
      if (!panel || !panel.classList) {
        return;
      }

      this.clearFlash();
      panel.classList.add(type === "correct" ? "is-correct" : "is-incorrect");

      if (typeof setTimeout === "function") {
        this._flashTimer = setTimeout(() => {
          this.clearFlash();
        }, 320);
      }
    }

    /**
     * Clears transient visual feedback classes from the sequence panel.
     */
    clearFlash() {
      if (this._flashTimer !== null && typeof clearTimeout === "function") {
        clearTimeout(this._flashTimer);
        this._flashTimer = null;
      }

      const panel = this.elements.panel;
      if (panel && panel.classList) {
        panel.classList.remove("is-correct", "is-incorrect");
      }
    }

    /**
     * Returns a snapshot of the current sequence progress and counters.
     *
     * @returns {object}
     */
    getState() {
      return {
        sequenceId: this.sequenceId,
        sequenceLabel: this.sequenceLabel,
        sequence: this.sequence.slice(),
        currentIndex: this.currentIndex,
        totalSteps: this.sequence.length,
        correctInputs: this.correctInputs,
        incorrectInputs: this.incorrectInputs,
        isComplete: this.isComplete,
        lastFeedbackType: this.lastFeedbackType,
        lastMessage: this.lastMessage,
      };
    }

    /**
     * Updates the DOM sequence panel with steps, progress, counts, and feedback.
     */
    renderUI() {
      const {
        nameEl,
        progressEl,
        stepsEl,
        feedbackEl,
        correctEl,
        incorrectEl,
      } = this.elements;

      if (nameEl) {
        nameEl.textContent = this.mirrored
          ? this.sequenceLabel + " (MIRRORED)"
          : this.sequenceLabel;
      }

      if (progressEl) {
        progressEl.textContent = this.currentIndex + " / " + this.sequence.length;
      }

      if (correctEl) {
        correctEl.textContent = String(this.correctInputs);
      }

      if (incorrectEl) {
        incorrectEl.textContent = String(this.incorrectInputs);
      }

      if (feedbackEl) {
        feedbackEl.textContent = this.lastMessage;
        if (feedbackEl.classList) {
          feedbackEl.classList.remove("feedback-correct", "feedback-incorrect");
          if (this.lastFeedbackType === "correct") {
            feedbackEl.classList.add("feedback-correct");
          } else if (this.lastFeedbackType === "incorrect") {
            feedbackEl.classList.add("feedback-incorrect");
          }
        }
      }

      if (stepsEl && typeof document !== "undefined" && typeof document.createElement === "function") {
        stepsEl.innerHTML = "";
        for (let i = 0; i < this.sequence.length; i += 1) {
          const dir = this.sequence[i];
          const pill = document.createElement("span");
          pill.className = "sequence-step";
          pill.textContent = DIRECTION_SYMBOLS[dir] || dir;
          pill.setAttribute("data-direction", dir);

          if (i < this.currentIndex) {
            pill.classList.add("is-done");
          } else if (i === this.currentIndex && !this.isComplete) {
            pill.classList.add("is-current");
          }

          stepsEl.appendChild(pill);
        }
      }
    }
  }

  global.RhythmManager = RhythmManager;
})(window);

