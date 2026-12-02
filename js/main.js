/**
 * Dance Escape - Phase 3: HTML Canvas Initialization & Rendering Loop
 * Preserves Phase 1 & Phase 2 functionality while setting up the 900x500 canvas stage.
 */
(function () {
  "use strict";

  const CANVAS_WIDTH = 900;
  const CANVAS_HEIGHT = 500;
  const GRID_SIZE = 50;
  const BACKGROUND_COLOR = "#090d1a";
  const GRID_COLOR = "rgba(129, 140, 248, 0.14)";

  let animationFrameId = null;

  /**
   * Handles the Start Game button click (Phase 1 behavior preserved).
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
   * Initializes the #game-canvas element and its 2D rendering context.
   *
   * @returns {{ canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D } | null}
   */
  function initCanvas() {
    const canvas = document.getElementById("game-canvas");

    if (!canvas) {
      console.error("[Dance Escape] Canvas element #game-canvas not found.");
      return null;
    }

    if (typeof canvas.getContext !== "function") {
      console.error("[Dance Escape] HTML5 Canvas is not supported on #game-canvas.");
      return null;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      console.error("[Dance Escape] Failed to acquire 2D rendering context.");
      return null;
    }

    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    return { canvas, ctx };
  }

  /**
   * Draws the dark stage background across the logical canvas bounds.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawBackground(ctx) {
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  /**
   * Draws a subtle evenly spaced grid pattern across the 900x500 stage.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = GRID_SIZE; x < CANVAS_WIDTH; x += GRID_SIZE) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
    }

    for (let y = GRID_SIZE; y < CANVAS_HEIGHT; y += GRID_SIZE) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(CANVAS_WIDTH, y + 0.5);
    }

    ctx.stroke();
    ctx.restore();
  }

  /**
   * Renders a single background-and-grid frame.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function renderFrame(ctx) {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawBackground(ctx);
    drawGrid(ctx);
  }

  /**
   * Starts the continuous requestAnimationFrame loop if not already running.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function startRenderLoop(ctx) {
    if (animationFrameId !== null) {
      return;
    }

    function loop() {
      renderFrame(ctx);
      animationFrameId = requestAnimationFrame(loop);
    }

    animationFrameId = requestAnimationFrame(loop);
  }

  /**
   * Main application entry point.
   */
  function init() {
    const startButton = document.getElementById("start-button");
    const statusMessage = document.getElementById("status-message");

    if (!startButton) {
      console.warn("[Dance Escape] Start button element not found.");
    } else {
      startButton.addEventListener("click", function () {
        handleStartClick(statusMessage);
      });
    }

    const canvasSetup = initCanvas();
    if (canvasSetup) {
      renderFrame(canvasSetup.ctx);
      startRenderLoop(canvasSetup.ctx);
    }

    console.log("[Dance Escape] Phase 3 initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
