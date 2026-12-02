/**
 * Dance Escape - Phase 15: Game State Management
 * Manages MENU, PLAYING, WON, and LOST states, coordinates stage overlay
 * screens, and restricts gameplay controls to the PLAYING state.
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
     * @param {object} [options.elements]
     * @param {(nextState: string, prevState: string, details?: object) => void} [options.onStateChange]
     */
    constructor(options = {}) {
      this.elements = options.elements || {};
      this.onStateChange =
        typeof options.onStateChange === "function" ? options.onStateChange : null;

      this.currentState =
        VALID_STATES.indexOf(options.initialState) !== -1
          ? options.initialState
          : GAME_STATES.MENU;

      this.syncOverlays();
    }

    /**
     * Returns the current game state.
     *
     * @returns {"MENU" | "PLAYING" | "WON" | "LOST"}
     */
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
     * Updates visibility and summary text for Menu, Victory, and Game Over screens.
     *
     * @param {object} [details]
     */
    syncOverlays(details = {}) {
      const {
        menuOverlay,
        victoryOverlay,
        gameOverOverlay,
        menuLevelInfo,
        victoryTitle,
        victorySummary,
        gameOverTitle,
        gameOverSummary,
      } = this.elements;

      if (menuOverlay && menuOverlay.classList) {
        menuOverlay.classList.toggle("is-active", this.currentState === GAME_STATES.MENU);
      }

      if (victoryOverlay && victoryOverlay.classList) {
        victoryOverlay.classList.toggle("is-active", this.currentState === GAME_STATES.WON);
      }

      if (gameOverOverlay && gameOverOverlay.classList) {
        gameOverOverlay.classList.toggle("is-active", this.currentState === GAME_STATES.LOST);
      }

      if (menuLevelInfo && details.menuInfoText) {
        menuLevelInfo.textContent = details.menuInfoText;
      }

      if (victoryTitle && details.victoryTitleText) {
        victoryTitle.textContent = details.victoryTitleText;
      }

      if (victorySummary && details.victorySummaryText) {
        victorySummary.textContent = details.victorySummaryText;
      }

      if (gameOverTitle && details.gameOverTitleText) {
        gameOverTitle.textContent = details.gameOverTitleText;
      }

      if (gameOverSummary && details.gameOverSummaryText) {
        gameOverSummary.textContent = details.gameOverSummaryText;
      }
    }
  }

  global.GAME_STATES = GAME_STATES;
  global.GameStateManager = GameStateManager;
})(window);

