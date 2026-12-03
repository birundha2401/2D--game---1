/**
 * Dance Escape - Phase 16: Game State & Level Progression Management
 * Manages MENU, PLAYING, WON, and LOST states, tracks unlocked and completed
 * levels across navigation, and updates Menu, Victory, Final Victory, and Game Over screens.
 */
(function (global) {
  "use strict";

  const GAME_STATES = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    WON: "WON",
    LOST: "LOST",
  });

  const VALID_STATES = [
    GAME_STATES.MENU,
    GAME_STATES.PLAYING,
    GAME_STATES.WON,
    GAME_STATES.LOST,
  ];

  class GameStateManager {
    /**
     * @param {object} [options]
     * @param {string} [options.initialState]
     * @param {number} [options.totalLevels]
     * @param {object} [options.elements]
     * @param {(nextState: string, prevState: string, details?: object) => void} [options.onStateChange]
     */
    constructor(options = {}) {
      this.elements = options.elements || {};
      this.totalLevels = typeof options.totalLevels === "number" ? options.totalLevels : 5;
      this.onStateChange =
        typeof options.onStateChange === "function" ? options.onStateChange : null;

      this.currentState =
        VALID_STATES.indexOf(options.initialState) !== -1
          ? options.initialState
          : GAME_STATES.MENU;

      this.unlockedLevels = new Set([1]);
      this.completedLevels = new Set();

      this.syncOverlays();
    }

    getState() {
      return this.currentState;
    }

    isMenu() {
      return this.currentState === GAME_STATES.MENU;
    }

    isPlaying() {
      return this.currentState === GAME_STATES.PLAYING;
    }

    isWon() {
      return this.currentState === GAME_STATES.WON;
    }

    isLost() {
      return this.currentState === GAME_STATES.LOST;
    }

    /**
     * Marks a level as completed and unlocks the next level (up to totalLevels).
     *
     * @param {number} levelId
     * @returns {number | null} Next unlocked level ID, or null if final level.
     */
    completeLevel(levelId) {
      if (typeof levelId !== "number" || levelId < 1) {
        return null;
      }

      this.unlockedLevels.add(levelId);
      this.completedLevels.add(levelId);

      const nextLevelId = levelId + 1;
      if (nextLevelId <= this.totalLevels) {
        this.unlockedLevels.add(nextLevelId);
        return nextLevelId;
      }

      return null;
    }

    isLevelUnlocked(levelId) {
      return this.unlockedLevels.has(levelId);
    }

    isLevelCompleted(levelId) {
      return this.completedLevels.has(levelId);
    }

    getProgress() {
      return {
        totalLevels: this.totalLevels,
        unlockedLevels: Array.from(this.unlockedLevels).sort((a, b) => a - b),
        completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b),
      };
    }

    /**
     * Transitions to a valid game state and updates stage screen visibility.
     *
     * @param {"MENU" | "PLAYING" | "WON" | "LOST"} nextState
     * @param {object} [details]
     * @returns {boolean}
     */
    setState(nextState, details) {
      if (VALID_STATES.indexOf(nextState) === -1) {
        console.warn("[Dance Escape] Invalid game state:", nextState);
        return false;
      }

      const prevState = this.currentState;
      this.currentState = nextState;

      this.syncOverlays(details);

      if (this.onStateChange) {
        this.onStateChange(nextState, prevState, details || {});
      }

      return true;
    }

    /**
     * Updates visibility, labels, and button states across mutually exclusive screens:
     * Home Screen (MENU), Gameplay Screen (PLAYING), Victory / Final Victory (WON), and Game Over (LOST).
     *
     * @param {object} [details]
     */
    syncOverlays(details = {}) {
      const {
        homeScreen,
        gameplayScreen,
        victoryScreen,
        gameOverScreen,
        victoryCard,
        victoryEyebrow,
        victoryNextBtn,
        victoryRestartBtn,
        victoryPlayAgainBtn,
        victoryTitle,
        victorySummary,
        gameOverTitle,
        gameOverSummary,
      } = this.elements;

      const setScreenActive = (el, active) => {
        if (!el) return;
        el.hidden = !active;
        if (el.classList) {
          el.classList.toggle("is-active", active);
        }
      };

      setScreenActive(homeScreen, this.currentState === GAME_STATES.MENU);
      setScreenActive(gameplayScreen, this.currentState === GAME_STATES.PLAYING);
      setScreenActive(victoryScreen, this.currentState === GAME_STATES.WON);
      setScreenActive(gameOverScreen, this.currentState === GAME_STATES.LOST);

      const isFinalVictory = Boolean(details.isFinalVictory);

      if (victoryCard && victoryCard.classList) {
        victoryCard.classList.toggle("is-final-victory", isFinalVictory);
      }

      if (victoryEyebrow && details.victoryEyebrowText) {
        victoryEyebrow.textContent = details.victoryEyebrowText;
      }

      if (victoryNextBtn) {
        const showNext = this.currentState === GAME_STATES.WON && Boolean(details.hasNextLevel);
        victoryNextBtn.hidden = !showNext;
        if (victoryNextBtn.classList) {
          victoryNextBtn.classList.toggle("is-hidden", !showNext);
        }
      }

      if (victoryRestartBtn) {
        const showRestart = this.currentState === GAME_STATES.WON && !isFinalVictory;
        victoryRestartBtn.hidden = !showRestart;
        if (victoryRestartBtn.classList) {
          victoryRestartBtn.classList.toggle("is-hidden", !showRestart);
        }
      }

      if (victoryPlayAgainBtn) {
        const showPlayAgain = this.currentState === GAME_STATES.WON && isFinalVictory;
        victoryPlayAgainBtn.hidden = !showPlayAgain;
        if (victoryPlayAgainBtn.classList) {
          victoryPlayAgainBtn.classList.toggle("is-hidden", !showPlayAgain);
        }
      }

      if (victoryTitle) {
        victoryTitle.textContent =
          details.victoryTitleText ||
          (this.currentState === GAME_STATES.WON ? "Level Complete!" : "");
      }

      if (victorySummary) {
        victorySummary.textContent =
          details.victorySummaryText || "";
      }

      if (gameOverTitle) {
        gameOverTitle.textContent =
          details.gameOverTitleText ||
          (this.currentState === GAME_STATES.LOST ? "Game Over" : "");
      }

      if (gameOverSummary) {
        gameOverSummary.textContent =
          details.gameOverSummaryText || "";
      }
    }
  }

  global.GAME_STATES = GAME_STATES;
  global.GameStateManager = GameStateManager;
})(window);
