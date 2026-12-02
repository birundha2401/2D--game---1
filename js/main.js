/**
 * Dance Escape - Phase 1 Foundation
 * Clear entry point for future game initialization and modules.
 */
(function () {
  "use strict";

  /**
   * Handles the Start Game button click for Phase 1.
   * Future phases will attach canvas/game loop startup here.
   *
   * @param {HTMLElement | null} statusElement
   */
  function handleStartClick(statusElement) {
    const message = "Dance Escape is ready! Phase 1 foundation loaded.";

    if (statusElement) {
      statusElement.textContent = message;
    }

    console.log("[Dance Escape]", message);
  }

  /**
   * Main application entry point.
   */
  function init() {
    const startButton = document.getElementById("start-button");
    const statusMessage = document.getElementById("status-message");

    if (!startButton) {
      console.warn("[Dance Escape] Start button element not found.");
      return;
    }

    startButton.addEventListener("click", function () {
      handleStartClick(statusMessage);
    });

    console.log("[Dance Escape] Phase 1 initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

