/**
 * Dance Escape - Phase 5: Centralized Game Configuration
 * Defines shared constants, room metrics, control mappings, and placeholders
 * for future gameplay phases without introducing phase 6+ mechanics.
 */
(function (global) {
  "use strict";

  const GAME_CONFIG = {
    title: "Dance Escape",
    canvas: {
      width: 900,
      height: 500,
    },
    room: {
      x: 70,
      y: 50,
      width: 760,
      height: 400,
      wallThickness: 24,
      tileSize: 40,
    },
    player: {
      width: 64,
      height: 64,
      moveSpeed: 180,
      defaultSpawn: {
        x: 176,
        y: 250,
      },
    },
    controls: {
      movement: {
        up: "KeyW",
        down: "KeyS",
        left: "KeyA",
        right: "KeyD",
      },
      dance: {
        up: "ArrowUp",
        down: "ArrowDown",
        left: "ArrowLeft",
        right: "ArrowRight",
      },
      restart: "KeyR",
    },
    settings: {
      plannedLevelCount: 5,
      startingLevelId: 1,
      defaultBpm: 110,
    },
  };

  global.GAME_CONFIG = GAME_CONFIG;
})(window);

