/**
 * Dance Escape - Phase 6: Player Character Creation & Sprite Integration
 * Preserves Phase 1-5 functionality and the Phase 4 dance room while
 * spawning and rendering the stationary player character near ENTRY.
 */
(function (global) {
  "use strict";

  const gameConfig = global.GAME_CONFIG || {};
  const levelConfigs = Array.isArray(global.LEVEL_CONFIGS) ? global.LEVEL_CONFIGS : [];

  const CANVAS_WIDTH = (gameConfig.canvas && gameConfig.canvas.width) || 900;
  const CANVAS_HEIGHT = (gameConfig.canvas && gameConfig.canvas.height) || 500;
  const WALL_THICKNESS = (gameConfig.room && gameConfig.room.wallThickness) || 24;
  const TILE_SIZE = (gameConfig.room && gameConfig.room.tileSize) || 40;

  const ROOM_BOUNDS = {
    x: (gameConfig.room && gameConfig.room.x) || 70,
    y: (gameConfig.room && gameConfig.room.y) || 50,
    width: (gameConfig.room && gameConfig.room.width) || 760,
    height: (gameConfig.room && gameConfig.room.height) || 400,
  };

  const DEFAULT_LEVEL_ID = 1;
  const IMPLEMENTED_LEVEL_IDS = [1, 2, 3, 4, 5];

  let player = null;
  let rhythmManager = null;
  let doorManager = null;
  let obstacleManager = null;
  let hudManager = null;
  let gameStateManager = null;
  let audioManager = null;
  let effectsManager = null;
  let touchControlsManager = null;
  let wallColliders = [];
  let activeLevel = getLevelById(DEFAULT_LEVEL_ID) || levelConfigs[0] || {
    id: 1,
    name: "Training Room",
    difficulty: "Easy",
    description: "Introductory stage with no time pressure.",
    layoutVariant: "training-standard",
    spawn: { x: 176, y: 250 },
    doors: [],
    danceSequences: [],
    obstacles: { blockers: [], platforms: [] },
    timeLimit: { enabled: false, seconds: null },
  };
  let activeSequenceIndex = 0;
  let levelCompleted = false;
  let levelTimeUp = false;
  let levelStartScore = 0;
  let autoAdvanceTimerId = null;

  /**
   * Cancels any scheduled automatic advancement to the next level.
   */
  function clearAutoAdvanceTimer() {
    if (autoAdvanceTimerId !== null) {
      clearTimeout(autoAdvanceTimerId);
      autoAdvanceTimerId = null;
    }
  }

  /**
   * Resolves the active level's layoutVariant (supports room.layoutVariant from LEVEL_CONFIGS).
   *
   * @returns {string}
   */
  function getActiveLayoutVariant() {
    return (
      (activeLevel && activeLevel.room && activeLevel.room.layoutVariant) ||
      (activeLevel && activeLevel.layoutVariant) ||
      "training-standard"
    );
  }

  /**
   * Looks up an implemented level configuration (Levels 1-5).
   *
   * @param {number} levelId
   * @returns {object | null}
   */
  function getLevelById(levelId) {
    if (IMPLEMENTED_LEVEL_IDS.indexOf(levelId) === -1) {
      return null;
    }

    for (let i = 0; i < levelConfigs.length; i += 1) {
      if (levelConfigs[i] && levelConfigs[i].id === levelId) {
        return levelConfigs[i];
      }
    }
    return null;
  }

  const COLORS = {
    outerTop: "#070917",
    outerBottom: "#120d29",
    wallFill: "#1a1438",
    wallInnerTrim: "#2e245e",
    wallOuterEdge: "#4c3b8a",
    floorBase: "#0a0f22",
    floorTileAlt: "rgba(139, 92, 246, 0.055)",
    floorGrid: "rgba(56, 189, 248, 0.12)",
    floorCenterRing: "rgba(139, 92, 246, 0.22)",
    boundaryCyan: "#22d3ee",
    boundaryViolet: "#a855f7",
    neonCyan: "#22d3ee",
    neonViolet: "#a855f7",
    entranceFill: "rgba(34, 211, 238, 0.12)",
    exitFill: "rgba(168, 85, 247, 0.14)",
    labelText: "#e2e8f0",
  };

  let animationFrameId = null;
  let roomCacheCanvas = null;
  let roomCacheVariant = null;

  /**
   * Renders non-clickable informational cards for Levels 1-5 on the Home Screen.
   */
  function initHomeLevelCards() {
    const container = document.getElementById("home-level-cards");
    if (!container || typeof document.createElement !== "function") {
      return;
    }

    container.innerHTML = "";
    const sortedLevels = levelConfigs.slice().sort(function (a, b) {
      return (a.id || 0) - (b.id || 0);
    });

    for (let i = 0; i < sortedLevels.length; i += 1) {
      const level = sortedLevels[i];
      const card = document.createElement("article");
      card.className = "level-info-card";
      card.setAttribute("data-level-id", String(level.id));

      const topRow = document.createElement("div");
      topRow.className = "level-info-top";

      const badge = document.createElement("span");
      badge.className = "level-info-badge";
      badge.textContent = "Level " + level.id;

      const diff = document.createElement("span");
      diff.className =
        "level-info-difficulty diff-" + String(level.difficulty || "Easy").toLowerCase();
      diff.textContent = level.difficulty || "Easy";

      topRow.appendChild(badge);
      topRow.appendChild(diff);

      const title = document.createElement("h3");
      title.className = "level-info-title";
      title.textContent = level.name || "Stage " + level.id;

      const summary = document.createElement("p");
      summary.className = "level-info-desc";
      const seqCount = Array.isArray(level.danceSequences) ? level.danceSequences.length : 1;
      const blockerCount =
        level.obstacles && Array.isArray(level.obstacles.blockers)
          ? level.obstacles.blockers.length
          : 0;
      const platformCount =
        level.obstacles && Array.isArray(level.obstacles.platforms)
          ? level.obstacles.platforms.length
          : 0;
      const timerText =
        level.timeLimit && level.timeLimit.enabled && level.timeLimit.seconds
          ? level.timeLimit.seconds + "s timer"
          : "Untimed";
      const parts = [
        seqCount + (seqCount === 1 ? " sequence" : " sequences"),
        blockerCount > 0 ? blockerCount + (blockerCount === 1 ? " blocker" : " blockers") : "Clear floor",
      ];
      if (platformCount > 0) {
        parts.push(platformCount + " moving platforms");
      }
      parts.push(timerText);
      summary.textContent = parts.join(" • ");

      card.appendChild(topRow);
      card.appendChild(title);
      card.appendChild(summary);
      container.appendChild(card);
    }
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
   * Draws the dark navy and deep purple surroundings outside the dance room.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawBackground(ctx) {
    const bgGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bgGradient.addColorStop(0, COLORS.outerTop);
    bgGradient.addColorStop(1, COLORS.outerBottom);

    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle ambient corner lighting in cyan (left) and violet (right).
    const leftGlow = ctx.createRadialGradient(90, 250, 20, 90, 250, 260);
    leftGlow.addColorStop(0, "rgba(34, 211, 238, 0.14)");
    leftGlow.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const rightGlow = ctx.createRadialGradient(810, 250, 20, 810, 250, 260);
    rightGlow.addColorStop(0, "rgba(168, 85, 247, 0.15)");
    rightGlow.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = rightGlow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  /**
   * Draws the outer rectangular wall sections enclosing the dance floor.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawWallSections(ctx) {
    const outerX = ROOM_BOUNDS.x - WALL_THICKNESS;
    const outerY = ROOM_BOUNDS.y - WALL_THICKNESS;
    const outerW = ROOM_BOUNDS.width + WALL_THICKNESS * 2;
    const outerH = ROOM_BOUNDS.height + WALL_THICKNESS * 2;

    ctx.save();

    // Solid outer wall frame around the playable floor.
    ctx.fillStyle = COLORS.wallFill;
    ctx.fillRect(outerX, outerY, outerW, WALL_THICKNESS);
    ctx.fillRect(outerX, ROOM_BOUNDS.y + ROOM_BOUNDS.height, outerW, WALL_THICKNESS);
    ctx.fillRect(outerX, ROOM_BOUNDS.y, WALL_THICKNESS, ROOM_BOUNDS.height);
    ctx.fillRect(ROOM_BOUNDS.x + ROOM_BOUNDS.width, ROOM_BOUNDS.y, WALL_THICKNESS, ROOM_BOUNDS.height);

    // Outer wall trim and subtle structural panel seams.
    ctx.strokeStyle = COLORS.wallOuterEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(outerX + 1, outerY + 1, outerW - 2, outerH - 2);

    ctx.strokeStyle = COLORS.wallInnerTrim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = ROOM_BOUNDS.x; x <= ROOM_BOUNDS.x + ROOM_BOUNDS.width; x += TILE_SIZE * 2) {
      ctx.moveTo(x + 0.5, outerY);
      ctx.lineTo(x + 0.5, ROOM_BOUNDS.y);
      ctx.moveTo(x + 0.5, ROOM_BOUNDS.y + ROOM_BOUNDS.height);
      ctx.lineTo(x + 0.5, outerY + outerH);
    }
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draws the dark base surface of the rectangular dance floor.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawRoomFloor(ctx) {
    const floorGradient = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      40,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      ROOM_BOUNDS.width * 0.65
    );
    floorGradient.addColorStop(0, "#111834");
    floorGradient.addColorStop(1, COLORS.floorBase);

    ctx.fillStyle = floorGradient;
    ctx.fillRect(ROOM_BOUNDS.x, ROOM_BOUNDS.y, ROOM_BOUNDS.width, ROOM_BOUNDS.height);
  }

  /**
   * Draws subtle checkerboard floor tiles, grid seams, and a center arena motif.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawFloorTilePattern(ctx) {
    const cols = Math.floor(ROOM_BOUNDS.width / TILE_SIZE);
    const rows = Math.floor(ROOM_BOUNDS.height / TILE_SIZE);

    ctx.save();

    // Subtle alternating tile tint.
    ctx.fillStyle = COLORS.floorTileAlt;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        if ((row + col) % 2 === 0) {
          ctx.fillRect(
            ROOM_BOUNDS.x + col * TILE_SIZE,
            ROOM_BOUNDS.y + row * TILE_SIZE,
            TILE_SIZE,
            TILE_SIZE
          );
        }
      }
    }

    // Fine floor tile seams.
    ctx.strokeStyle = COLORS.floorGrid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let col = 1; col < cols; col += 1) {
      const x = ROOM_BOUNDS.x + col * TILE_SIZE + 0.5;
      ctx.moveTo(x, ROOM_BOUNDS.y);
      ctx.lineTo(x, ROOM_BOUNDS.y + ROOM_BOUNDS.height);
    }
    for (let row = 1; row < rows; row += 1) {
      const y = ROOM_BOUNDS.y + row * TILE_SIZE + 0.5;
      ctx.moveTo(ROOM_BOUNDS.x, y);
      ctx.lineTo(ROOM_BOUNDS.x + ROOM_BOUNDS.width, y);
    }
    ctx.stroke();

    // Decorative center dance arena emblem (static).
    const centerX = ROOM_BOUNDS.x + ROOM_BOUNDS.width / 2;
    const centerY = ROOM_BOUNDS.y + ROOM_BOUNDS.height / 2;
    const variant = getActiveLayoutVariant();

    ctx.strokeStyle =
      variant === "grand-finale"
        ? "rgba(250, 204, 21, 0.3)"
        : variant === "rhythm-rush"
          ? "rgba(232, 121, 249, 0.28)"
          : COLORS.floorCenterRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle =
      variant === "mirror-arena"
        ? "rgba(168, 85, 247, 0.32)"
        : variant === "grand-finale"
          ? "rgba(244, 63, 94, 0.28)"
          : "rgba(34, 211, 238, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - 46);
    ctx.lineTo(centerX + 46, centerY);
    ctx.lineTo(centerX, centerY + 46);
    ctx.lineTo(centerX - 46, centerY);
    ctx.closePath();
    ctx.stroke();

    // Level-specific subtle floor layout markers (Mirror Madness axis, Rhythm Rush lanes, Finale crest).
    if (variant === "mirror-arena") {
      ctx.strokeStyle = "rgba(168, 85, 247, 0.28)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(centerX, ROOM_BOUNDS.y + 12);
      ctx.lineTo(centerX, ROOM_BOUNDS.y + ROOM_BOUNDS.height - 12);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (variant === "rhythm-rush") {
      ctx.strokeStyle = "rgba(34, 211, 238, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        ROOM_BOUNDS.x + 110,
        ROOM_BOUNDS.y + 36,
        ROOM_BOUNDS.width - 220,
        ROOM_BOUNDS.height - 72
      );
    } else if (variant === "grand-finale") {
      ctx.strokeStyle = "rgba(250, 204, 21, 0.24)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 108, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Draws clear neon inner boundaries and corner indicators separating floor and walls.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawRoomBoundaries(ctx) {
    const { x, y, width, height } = ROOM_BOUNDS;
    const cornerLen = 18;

    ctx.save();

    // Primary perimeter boundary separating the playable floor from walls.
    ctx.strokeStyle = COLORS.boundaryCyan;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);

    // Inner violet accent inset line.
    ctx.strokeStyle = "rgba(168, 85, 247, 0.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 5.5, y + 5.5, width - 11, height - 11);

    // Highlighted corner boundary brackets.
    ctx.strokeStyle = COLORS.boundaryViolet;
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(x, y + cornerLen);
    ctx.lineTo(x, y);
    ctx.lineTo(x + cornerLen, y);
    // Top-right
    ctx.moveTo(x + width - cornerLen, y);
    ctx.lineTo(x + width, y);
    ctx.lineTo(x + width, y + cornerLen);
    // Bottom-right
    ctx.moveTo(x + width, y + height - cornerLen);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x + width - cornerLen, y + height);
    // Bottom-left
    ctx.moveTo(x + cornerLen, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + height - cornerLen);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draws static neon light bars along the top, bottom, and side walls.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawDecorativeLights(ctx) {
    const topWallY = ROOM_BOUNDS.y - WALL_THICKNESS / 2 - 2;
    const bottomWallY = ROOM_BOUNDS.y + ROOM_BOUNDS.height + WALL_THICKNESS / 2 - 2;
    const segmentXs = [150, 310, 530, 690];

    ctx.save();

    segmentXs.forEach(function (segX, index) {
      const color = index % 2 === 0 ? COLORS.neonCyan : COLORS.neonViolet;
      const glow = index % 2 === 0 ? "rgba(34, 211, 238, 0.24)" : "rgba(168, 85, 247, 0.24)";

      ctx.fillStyle = glow;
      ctx.fillRect(segX - 4, topWallY - 3, 68, 10);
      ctx.fillRect(segX - 4, bottomWallY - 3, 68, 10);

      ctx.fillStyle = color;
      ctx.fillRect(segX, topWallY, 60, 4);
      ctx.fillRect(segX, bottomWallY, 60, 4);
    });

    // Side wall corner sconce strips.
    const leftWallX = ROOM_BOUNDS.x - WALL_THICKNESS / 2 - 2;
    const rightWallX = ROOM_BOUNDS.x + ROOM_BOUNDS.width + WALL_THICKNESS / 2 - 2;
    const sideYs = [92, 360];

    sideYs.forEach(function (segY) {
      ctx.fillStyle = COLORS.neonCyan;
      ctx.fillRect(leftWallX, segY, 4, 48);

      ctx.fillStyle = COLORS.neonViolet;
      ctx.fillRect(rightWallX, segY, 4, 48);
    });

    ctx.restore();
  }

  /**
   * Draws a single decorative threshold zone (used for Entrance and Exit markers).
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {{
   *   padX: number,
   *   padY: number,
   *   padW: number,
   *   padH: number,
   *   frameX: number,
   *   frameY: number,
   *   frameW: number,
   *   frameH: number,
   *   fillColor: string,
   *   accentColor: string,
   *   label: string,
   *   isDashed: boolean
   * }} marker
   */
  function drawZoneMarker(ctx, marker) {
    ctx.save();

    // Decorative floor pad inside the room.
    ctx.fillStyle = marker.fillColor;
    ctx.fillRect(marker.padX, marker.padY, marker.padW, marker.padH);

    if (marker.isDashed) {
      ctx.setLineDash([6, 4]);
    }
    ctx.strokeStyle = marker.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(marker.padX + 0.5, marker.padY + 0.5, marker.padW - 1, marker.padH - 1);
    ctx.setLineDash([]);

    // Decorative wall threshold frame (reserved doorway slot).
    ctx.fillStyle = "#0d1228";
    ctx.fillRect(marker.frameX, marker.frameY, marker.frameW, marker.frameH);
    ctx.strokeStyle = marker.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(marker.frameX + 0.5, marker.frameY + 0.5, marker.frameW - 1, marker.frameH - 1);

    // Subtle zone label centered on the floor pad.
    ctx.fillStyle = COLORS.labelText;
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      marker.label,
      marker.padX + marker.padW / 2,
      marker.padY + marker.padH / 2
    );

    ctx.restore();
  }

  /**
   * Draws the decorative Entrance area (left) and reserved Exit door area (right).
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawEntranceAndExitMarkers(ctx) {
    const zoneHeight = 92;
    const zoneY = ROOM_BOUNDS.y + (ROOM_BOUNDS.height - zoneHeight) / 2;

    drawZoneMarker(ctx, {
      padX: ROOM_BOUNDS.x + 8,
      padY: zoneY,
      padW: 66,
      padH: zoneHeight,
      frameX: ROOM_BOUNDS.x - WALL_THICKNESS + 4,
      frameY: zoneY + 8,
      frameW: WALL_THICKNESS - 4,
      frameH: zoneHeight - 16,
      fillColor: COLORS.entranceFill,
      accentColor: COLORS.neonCyan,
      label: "ENTRY",
      isDashed: false,
    });

    drawZoneMarker(ctx, {
      padX: ROOM_BOUNDS.x + ROOM_BOUNDS.width - 74,
      padY: zoneY,
      padW: 66,
      padH: zoneHeight,
      frameX: ROOM_BOUNDS.x + ROOM_BOUNDS.width,
      frameY: zoneY + 8,
      frameW: WALL_THICKNESS - 4,
      frameH: zoneHeight - 16,
      fillColor: COLORS.exitFill,
      accentColor: COLORS.neonViolet,
      label: "EXIT",
      isDashed: true,
    });
  }

  /**
   * Initializes the player character near the room ENTRY area with WASD controls.
   *
   * @returns {Player | null}
   */
  function initPlayer() {
    if (typeof global.Player !== "function") {
      console.error("[Dance Escape] Player class not found.");
      return null;
    }

    const playerCfg = gameConfig.player || {};
    const movementControls =
      gameConfig.controls && gameConfig.controls.movement
        ? gameConfig.controls.movement
        : undefined;
    const firstLevel = levelConfigs[0] || {};
    const spawn = firstLevel.spawn || playerCfg.defaultSpawn || { x: 176, y: 250 };

    const instance = new global.Player({
      width: playerCfg.width || 64,
      height: playerCfg.height || 64,
      speed: playerCfg.moveSpeed || 180,
      animationState: "idle",
      facing: "down",
      controls: movementControls,
    });

    instance.init(spawn, global);
    return instance;
  }

  /**
   * Initializes solid AABB wall colliders enclosing the playable room.
   *
   * @returns {Array<object>}
   */
  function initCollisions() {
    if (!global.Collision || typeof global.Collision.createWallColliders !== "function") {
      console.error("[Dance Escape] Collision module not found.");
      return [];
    }

    return global.Collision.createWallColliders(ROOM_BOUNDS, WALL_THICKNESS);
  }

  /**
   * Displays the active level number, name, difficulty, and instructions in the HUD & banner.
   *
   * @param {object} level
   */
  function updateLevelBanner(level) {
    const hudLevelEl = document.getElementById("hud-level");
    const titleEl = document.getElementById("level-title");
    const difficultyEl = document.getElementById("level-difficulty");
    const descEl = document.getElementById("level-description");

    if (hudLevelEl) {
      hudLevelEl.textContent = String(level.id || 1);
    }

    if (titleEl) {
      titleEl.textContent = "Level " + (level.id || 1) + " — " + (level.name || "Training Room");
    }

    if (difficultyEl) {
      difficultyEl.textContent = level.difficulty || "Easy";
    }

    if (descEl) {
      const seqCount = Array.isArray(level.danceSequences) ? level.danceSequences.length : 1;
      const doorCount = Array.isArray(level.doors) ? level.doors.length : 1;
      const hint =
        doorCount > 1
          ? " Complete all " + seqCount + " sequences to unlock " + doorCount + " doors, then reach the EXIT."
          : " Move with WASD, dance with Arrow Keys, then walk to the unlocked EXIT.";
      descEl.textContent = (level.description || "") + hint;
    }

    const stageProgressEl = document.getElementById("stage-progress-badge");
    if (stageProgressEl) {
      const totalStages =
        (gameConfig.settings && gameConfig.settings.plannedLevelCount) ||
        IMPLEMENTED_LEVEL_IDS.length ||
        5;
      stageProgressEl.textContent = "Stage " + (level.id || 1) + " / " + totalStages;
    }
  }

  /**
   * Checks whether all level doors are unlocked and the player has reached the exit door.
   *
   * @param {HTMLElement | null} statusMessageEl
   */
  function checkLevelCompletion(statusMessageEl) {
    if (levelCompleted || !player || !doorManager || !global.Collision) {
      return;
    }

    if (!doorManager.areAllUnlocked()) {
      return;
    }

    const doors = doorManager.getDoors();
    const exitDoors = doors.filter(function (door) {
      return door.id.indexOf("exit") !== -1 || door.side === "right";
    });
    const targetDoors = exitDoors.length > 0 ? exitDoors : doors;

    const hitDoors = global.Collision.checkDoorCollisions(
      player.getBounds(),
      targetDoors,
      2
    );

    if (hitDoors.length === 0) {
      return;
    }

    levelCompleted = true;
    if (hudManager) {
      hudManager.stopTimer();
    }

    const levelId = activeLevel.id || 1;
    const levelName = activeLevel.name || "Training Room";
    const nextLevelId = gameStateManager ? gameStateManager.completeLevel(levelId) : null;
    const isFinalVictory = nextLevelId === null;
    updateLevelBanner(activeLevel);

    const completionMessage = isFinalVictory
      ? "Grand Victory! All 5 Levels Cleared!"
      : "Level " + levelId + " Complete! Level " + nextLevelId + " unlocked!";
    const hudState = hudManager ? hudManager.getState() : { score: 0, timerEnabled: false, formattedTime: "--:--" };
    const progress = gameStateManager ? gameStateManager.getProgress() : { completedLevels: [levelId], totalLevels: 5 };

    const summaryText = isFinalVictory
      ? "You conquered " +
        levelName +
        "! Score: " +
        hudState.score +
        " | Completed: " +
        progress.completedLevels.length +
        "/" +
        progress.totalLevels +
        " Levels"
      : (hudState.timerEnabled
          ? levelName + " cleared! Score: " + hudState.score + " | Time Left: " + hudState.formattedTime
          : levelName + " cleared! Score: " + hudState.score) +
        " | Level " +
        nextLevelId +
        " Unlocked!";

    if (statusMessageEl) {
      statusMessageEl.textContent = completionMessage;
    }

    const sequenceFeedbackEl = document.getElementById("sequence-feedback");
    if (sequenceFeedbackEl) {
      sequenceFeedbackEl.textContent = isFinalVictory
        ? "Grand Dance Escape complete! You beat the entire game!"
        : levelName + " complete! Level " + nextLevelId + " unlocked.";
    }

    if (gameStateManager && global.GAME_STATES) {
      gameStateManager.setState(global.GAME_STATES.WON, {
        hasNextLevel: !isFinalVictory,
        isFinalVictory: isFinalVictory,
        victoryEyebrowText: isFinalVictory ? "FINAL ESCAPE COMPLETE" : "STAGE CLEARED",
        victoryTitleText: isFinalVictory
          ? "Grand Victory! All 5 Stages Cleared!"
          : "Stage " + levelId + " Complete!",
        victoryAutoHintText: isFinalVictory
          ? ""
          : "Advancing automatically to Stage " + nextLevelId + "...",
        victorySummaryText: summaryText,
      });
    }

    if (audioManager) {
      audioManager.playVictory();
    }

    clearAutoAdvanceTimer();
    if (!isFinalVictory && nextLevelId) {
      autoAdvanceTimerId = setTimeout(function () {
        autoAdvanceTimerId = null;
        if (gameStateManager && !gameStateManager.isWon()) {
          return;
        }
        loadLevel(nextLevelId, statusMessageEl, {
          nextState: global.GAME_STATES ? global.GAME_STATES.PLAYING : "PLAYING",
          preserveScore: true,
        });
      }, 1800);
    }
    if (effectsManager) {
      effectsManager.triggerLevelComplete(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    }

    console.log("[Dance Escape]", completionMessage);
  }

  /**
   * Handles countdown timer expiration for time-limited levels.
   *
   * @param {HTMLElement | null} statusMessageEl
   */
  function handleTimeUp(statusMessageEl) {
    if (levelCompleted || levelTimeUp) {
      return;
    }

    levelTimeUp = true;

    const hudState = hudManager ? hudManager.getState() : { score: 0 };
    const timeUpMessage =
      "Time's Up! Game Over on Level " + (activeLevel.id || 1) + ".";
    if (statusMessageEl) {
      statusMessageEl.textContent = timeUpMessage;
    }

    const sequenceFeedbackEl = document.getElementById("sequence-feedback");
    if (sequenceFeedbackEl) {
      sequenceFeedbackEl.textContent = "Time expired! Use Restart or Main Menu.";
    }

    if (gameStateManager && global.GAME_STATES) {
      gameStateManager.setState(global.GAME_STATES.LOST, {
        gameOverTitleText: "Game Over",
        gameOverSummaryText:
          "Time's Up on " +
          (activeLevel.name || "Level " + (activeLevel.id || 1)) +
          "! Final Score: " +
          hudState.score,
      });
    }

    if (audioManager) {
      audioManager.playGameOver();
    }

    console.log("[Dance Escape]", timeUpMessage);
  }

  /**
   * Synchronizes gameplay controls, music, and victory animation with current state.
   *
   * @param {string} state
   */
  function syncControlsToState(state) {
    const isPlaying = global.GAME_STATES
      ? state === global.GAME_STATES.PLAYING
      : state === "PLAYING";
    const isWon = global.GAME_STATES
      ? state === global.GAME_STATES.WON
      : state === "WON";

    if (player && typeof player.setEnabled === "function") {
      player.setEnabled(isPlaying);
    }
    if (player && typeof player.setVictoryAnimation === "function") {
      player.setVictoryAnimation(isWon);
    }
    if (rhythmManager && typeof rhythmManager.setEnabled === "function") {
      rhythmManager.setEnabled(isPlaying);
    }
    if (audioManager) {
      if (isPlaying) {
        audioManager.startMusic();
      } else {
        audioManager.stopMusic();
      }
    }
    if (touchControlsManager && !isPlaying) {
      touchControlsManager.releaseAllMoves();
    }
  }

  /**
   * Initializes mobile/tablet on-screen touch controls for movement and dance inputs.
   *
   * @returns {TouchControlsManager | null}
   */
  function initTouchControls() {
    if (typeof global.TouchControlsManager !== "function") {
      console.error("[Dance Escape] TouchControlsManager class not found.");
      return null;
    }

    const manager = new global.TouchControlsManager({
      container: document.getElementById("touch-controls"),
      onMoveChange: function (direction, isActive) {
        if (audioManager && isActive) {
          audioManager.ensureContext();
        }
        if (player && typeof player.setTouchDirection === "function") {
          player.setTouchDirection(direction, isActive);
        }
      },
      onDanceTap: function (direction) {
        if (audioManager) {
          audioManager.ensureContext();
        }
        if (rhythmManager) {
          rhythmManager.handleInput(direction);
        }
      },
    });

    manager.init();
    return manager;
  }

  /**
   * Initializes AudioManager and binds the Mute/Unmute toggle button.
   *
   * @returns {AudioManager | null}
   */
  function initAudio() {
    if (typeof global.AudioManager !== "function") {
      console.error("[Dance Escape] AudioManager class not found.");
      return null;
    }

    const muteBtn = document.getElementById("mute-button");
    const volumeSlider = document.getElementById("volume-slider");
    const bpm = (gameConfig.settings && gameConfig.settings.defaultBpm) || 110;
    const manager = new global.AudioManager({
      bpm,
      muteButton: muteBtn,
      volumeSlider: volumeSlider,
    });

    if (muteBtn) {
      muteBtn.addEventListener("click", function () {
        manager.toggleMute();
        if (typeof muteBtn.blur === "function") {
          muteBtn.blur();
        }
      });
    }

    if (volumeSlider) {
      const handleVolumeChange = function () {
        const numeric = Number(volumeSlider.value);
        manager.setVolume(Number.isFinite(numeric) ? numeric / 100 : 0.75);
      };
      volumeSlider.addEventListener("input", handleVolumeChange);
      volumeSlider.addEventListener("change", handleVolumeChange);
    }

    if (typeof manager.bindGestureUnlock === "function") {
      manager.bindGestureUnlock(global);
    }

    return manager;
  }

  /**
   * Initializes canvas particle/ring/popup visual effects manager.
   *
   * @returns {EffectsManager | null}
   */
  function initEffects() {
    if (typeof global.EffectsManager !== "function") {
      console.error("[Dance Escape] EffectsManager class not found.");
      return null;
    }

    return new global.EffectsManager();
  }

  /**
   * Initializes GameStateManager (starts in MENU) and binds Start/Victory/Game Over buttons.
   *
   * @param {HTMLElement | null} statusMessageEl
   * @returns {GameStateManager | null}
   */
  function initGameState(statusMessageEl) {
    if (typeof global.GameStateManager !== "function" || !global.GAME_STATES) {
      console.error("[Dance Escape] GameStateManager class not found.");
      return null;
    }

    const plannedCount =
      (gameConfig.settings && gameConfig.settings.plannedLevelCount) ||
      IMPLEMENTED_LEVEL_IDS.length;

    const manager = new global.GameStateManager({
      initialState: global.GAME_STATES.MENU,
      totalLevels: plannedCount,
      elements: {
        homeScreen: document.getElementById("home-screen"),
        gameplayScreen: document.getElementById("gameplay-screen"),
        victoryScreen: document.getElementById("victory-screen"),
        gameOverScreen: document.getElementById("gameover-screen"),
        victoryCard: document.getElementById("victory-card"),
        victoryEyebrow: document.getElementById("victory-eyebrow"),
        victoryAutoHint: document.getElementById("victory-auto-hint"),
        victoryNextBtn: document.getElementById("victory-next-button"),
        victoryRestartBtn: document.getElementById("victory-restart-button"),
        victoryTitle: document.getElementById("victory-title"),
        victorySummary: document.getElementById("victory-summary"),
        gameOverTitle: document.getElementById("gameover-title"),
        gameOverSummary: document.getElementById("gameover-summary"),
      },
      onStateChange: function (nextState) {
        syncControlsToState(nextState);
      },
    });

    const playBtn = document.getElementById("play-button");
    const restartStageBtn = document.getElementById("restart-stage-button");
    const victoryNextBtn = document.getElementById("victory-next-button");
    const victoryRestartBtn = document.getElementById("victory-restart-button");
    const victoryMenuBtn = document.getElementById("victory-menu-button");
    const gameOverRestartBtn = document.getElementById("gameover-restart-button");
    const gameOverMenuBtn = document.getElementById("gameover-menu-button");

    const bindAction = function (button, handler) {
      if (!button) return;
      button.addEventListener("click", function () {
        if (audioManager && typeof audioManager.ensureContext === "function") {
          audioManager.ensureContext();
        }
        handler();
        if (typeof button.blur === "function") {
          button.blur();
        }
      });
    };

    const startNewGameFromStageOne = function () {
      clearAutoAdvanceTimer();
      loadLevel(DEFAULT_LEVEL_ID, statusMessageEl, {
        nextState: global.GAME_STATES.PLAYING,
        initialScore: 0,
      });
    };

    const restartActiveLevel = function () {
      clearAutoAdvanceTimer();
      loadLevel(activeLevel.id || DEFAULT_LEVEL_ID, statusMessageEl, {
        nextState: global.GAME_STATES.PLAYING,
        initialScore: levelStartScore,
      });
    };

    bindAction(playBtn, startNewGameFromStageOne);
    bindAction(restartStageBtn, restartActiveLevel);
    bindAction(victoryRestartBtn, restartActiveLevel);
    bindAction(gameOverRestartBtn, restartActiveLevel);

    bindAction(victoryNextBtn, function () {
      clearAutoAdvanceTimer();
      const nextId = (activeLevel.id || 1) + 1;
      if (getLevelById(nextId)) {
        loadLevel(nextId, statusMessageEl, {
          nextState: global.GAME_STATES.PLAYING,
          preserveScore: true,
        });
      }
    });

    const goToMenu = function () {
      clearAutoAdvanceTimer();
      loadLevel(DEFAULT_LEVEL_ID, statusMessageEl, {
        nextState: global.GAME_STATES.MENU,
        initialScore: 0,
      });
    };

    bindAction(victoryMenuBtn, goToMenu);
    bindAction(gameOverMenuBtn, goToMenu);

    const restartCode =
      (gameConfig.controls && gameConfig.controls.restart) || "KeyR";
    if (typeof global.addEventListener === "function") {
      global.addEventListener("keydown", function (event) {
        if (!event || event.repeat) {
          return;
        }
        const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
        const isFinalVictoryScreen =
          manager.isWon() && activeLevel && activeLevel.id >= IMPLEMENTED_LEVEL_IDS.length;
        if (
          (event.code === restartCode || key === "r") &&
          !manager.isMenu() &&
          !isFinalVictoryScreen
        ) {
          if (typeof event.preventDefault === "function") {
            event.preventDefault();
          }
          restartActiveLevel();
        }
      });
    }

    return manager;
  }

  /**
   * Initializes the HUDManager for live level, difficulty, score, and timer updates.
   *
   * @param {HTMLElement | null} statusMessageEl
   * @returns {HUDManager | null}
   */
  function initHUD(statusMessageEl) {
    if (typeof global.HUDManager !== "function") {
      console.error("[Dance Escape] HUDManager class not found.");
      return null;
    }

    const manager = new global.HUDManager({
      elements: {
        levelEl: document.getElementById("hud-level"),
        difficultyEl: document.getElementById("hud-difficulty"),
        scoreEl: document.getElementById("hud-score"),
        timerEl: document.getElementById("hud-timer"),
        timerPanelEl: document.getElementById("hud-timer-panel"),
      },
      onTimeUp: function () {
        handleTimeUp(statusMessageEl);
      },
    });

    manager.loadFromLevel(activeLevel);
    return manager;
  }

  /**
   * Initializes level obstacles / moving blockers manager.
   *
   * @returns {ObstacleManager | null}
   */
  function initObstacles() {
    if (typeof global.ObstacleManager !== "function") {
      console.error("[Dance Escape] ObstacleManager class not found.");
      return null;
    }

    const manager = new global.ObstacleManager();
    manager.loadFromLevel(activeLevel, ROOM_BOUNDS);
    return manager;
  }

  /**
   * Initializes level doors in their initial locked state.
   *
   * @returns {DoorManager | null}
   */
  function initDoors() {
    if (typeof global.DoorManager !== "function") {
      console.error("[Dance Escape] DoorManager class not found.");
      return null;
    }

    const manager = new global.DoorManager();
    manager.loadFromLevel(activeLevel);
    return manager;
  }

  /**
   * Handles door unlocking and multi-sequence progression within the active level.
   *
   * @param {{ sequenceId: string, sequenceLabel: string }} info
   * @param {HTMLElement | null} statusMessageEl
   * @param {HTMLElement | null} sequenceFeedbackEl
   */
  function handleSequenceComplete(info, statusMessageEl, sequenceFeedbackEl) {
    if (hudManager) {
      hudManager.awardSequencePoints();
    }

    if (!doorManager) {
      return;
    }

    const unlockedDoors = doorManager.unlockBySequenceId(info.sequenceId);
    const sequences = Array.isArray(activeLevel.danceSequences)
      ? activeLevel.danceSequences
      : [];

    if (effectsManager && player) {
      effectsManager.triggerSequenceSuccess(
        player.x + player.width / 2,
        player.y + player.height / 2
      );
    }
    if (audioManager && unlockedDoors.length > 0) {
      audioManager.playDoorUnlock();
    }
    if (effectsManager && unlockedDoors.length > 0) {
      for (let i = 0; i < unlockedDoors.length; i += 1) {
        effectsManager.triggerDoorUnlock(unlockedDoors[i]);
      }
    }

    if (activeSequenceIndex + 1 < sequences.length && rhythmManager) {
      activeSequenceIndex += 1;
      rhythmManager.loadFromLevel(activeLevel, activeSequenceIndex);

      const nextMsg =
        "Door unlocked (" +
        (unlockedDoors[0] ? unlockedDoors[0].id : "door") +
        ")! Next sequence (" +
        (activeSequenceIndex + 1) +
        "/" +
        sequences.length +
        "): " +
        rhythmManager.sequenceLabel;

      if (statusMessageEl) {
        statusMessageEl.textContent = nextMsg;
      }

      console.log("[Dance Escape]", nextMsg);
      return;
    }

    if (unlockedDoors.length === 0) {
      return;
    }

    const unlockMessage =
      doorManager.getDoors().length > 1
        ? "All doors unlocked! Reach the right EXIT!"
        : "Exit door unlocked!";

    if (statusMessageEl) {
      statusMessageEl.textContent = unlockMessage;
    }
    if (sequenceFeedbackEl) {
      sequenceFeedbackEl.textContent = "Sequence Complete! " + unlockMessage;
    }

    console.log(
      "[Dance Escape] Door unlocked:",
      unlockedDoors.map(function (door) {
        return door.id;
      }).join(", ")
    );
  }

  /**
   * Initializes dance sequence tracking and Arrow Key validation for Level 1.
   *
   * @param {HTMLElement | null} statusMessageEl
   * @returns {RhythmManager | null}
   */
  function initRhythm(statusMessageEl) {
    if (typeof global.RhythmManager !== "function") {
      console.error("[Dance Escape] RhythmManager class not found.");
      return null;
    }

    const danceControls =
      gameConfig.controls && gameConfig.controls.dance
        ? gameConfig.controls.dance
        : undefined;
    const sequenceFeedbackEl = document.getElementById("sequence-feedback");

    const manager = new global.RhythmManager({
      controls: danceControls,
      elements: {
        panel: document.getElementById("sequence-panel"),
        nameEl: document.getElementById("sequence-name"),
        progressEl: document.getElementById("sequence-progress"),
        stepsEl: document.getElementById("sequence-steps"),
        feedbackEl: sequenceFeedbackEl,
        correctEl: document.getElementById("sequence-correct"),
        incorrectEl: document.getElementById("sequence-incorrect"),
      },
      onCorrectMove: function (info) {
        if (hudManager) {
          hudManager.awardMovePoints();
        }
        if (player && typeof player.triggerDanceAnimation === "function") {
          player.triggerDanceAnimation(info.direction);
        }
        if (audioManager) {
          audioManager.playDanceCorrect(info.currentIndex);
        }
        if (effectsManager && player) {
          effectsManager.triggerMoveSuccess(
            player.x + player.width / 2,
            player.y + player.height / 2
          );
        }
      },
      onIncorrectMove: function () {
        if (hudManager && typeof hudManager.penalizeIncorrectMove === "function") {
          hudManager.penalizeIncorrectMove(5);
        }
        if (player && typeof player.triggerAlertAnimation === "function") {
          player.triggerAlertAnimation();
        }
        if (audioManager) {
          audioManager.playDanceIncorrect();
        }
        if (effectsManager && player) {
          effectsManager.triggerMoveError(
            player.x + player.width / 2,
            player.y + player.height / 2
          );
        }
      },
      onSequenceComplete: function (info) {
        handleSequenceComplete(info, statusMessageEl, sequenceFeedbackEl);
      },
    });

    manager.loadFromLevel(activeLevel, 0);
    manager.bindControls(global);
    return manager;
  }

  /**
   * Loads a stage (Levels 1-5) for automatic progression or reset.
   *
   * @param {number} levelId
   * @param {HTMLElement | null} [statusMessageEl]
   * @param {{ nextState?: string, preserveScore?: boolean, initialScore?: number }} [options]
   * @returns {boolean}
   */
  function loadLevel(levelId, statusMessageEl, options = {}) {
    clearAutoAdvanceTimer();

    const level = getLevelById(levelId);
    if (!level) {
      console.warn("[Dance Escape] Level not found:", levelId);
      return false;
    }

    const currentScore = hudManager ? hudManager.getState().score : 0;
    if (options.preserveScore) {
      levelStartScore = currentScore;
    } else if (typeof options.initialScore === "number") {
      levelStartScore = Math.max(0, options.initialScore);
    } else {
      levelStartScore = 0;
    }

    activeLevel = level;
    activeSequenceIndex = 0;
    levelCompleted = false;
    levelTimeUp = false;

    const statusEl = null;
    const playerCfg = gameConfig.player || {};
    const spawn = activeLevel.spawn || playerCfg.defaultSpawn || { x: 176, y: 250 };

    updateLevelBanner(activeLevel);

    if (effectsManager) {
      effectsManager.clear();
    }
    if (hudManager) {
      hudManager.loadFromLevel(activeLevel, { initialScore: levelStartScore });
    }
    if (player) {
      player.init(spawn, global);
    }
    if (doorManager) {
      doorManager.loadFromLevel(activeLevel);
    }
    if (obstacleManager) {
      obstacleManager.loadFromLevel(activeLevel, ROOM_BOUNDS);
    }
    if (rhythmManager) {
      rhythmManager.loadFromLevel(activeLevel, 0);
    }

    const targetState =
      options.nextState ||
      (gameStateManager && gameStateManager.isMenu()
        ? global.GAME_STATES.MENU
        : global.GAME_STATES
          ? global.GAME_STATES.PLAYING
          : "PLAYING");

    if (gameStateManager) {
      gameStateManager.setState(targetState, {
        menuInfoText:
          "Stage " + activeLevel.id + ": " + activeLevel.name +
          " (" + (activeLevel.difficulty || "Easy") + ")",
      });
    } else {
      syncControlsToState(targetState);
    }

    if (statusEl) {
      const isMenuState = gameStateManager && gameStateManager.isMenu();
      statusEl.textContent = isMenuState
        ? "Press START GAME to begin Stage 1."
        : "Stage " + activeLevel.id + ": " + activeLevel.name +
          " (" + (activeLevel.difficulty || "Easy") + ") — Complete the sequence and reach the exit.";
    }

    return true;
  }

  /**
   * Renders static dance-room layers into an offscreen cache per layoutVariant
   * to avoid redrawing 200+ static background/tile primitives every frame.
   *
   * @returns {HTMLCanvasElement | null}
   */
  function getStaticRoomCache() {
    const variant = getActiveLayoutVariant();

    if (roomCacheCanvas && roomCacheVariant === variant) {
      return roomCacheCanvas;
    }

    if (!roomCacheCanvas) {
      if (typeof document === "undefined" || typeof document.createElement !== "function") {
        return null;
      }

      const offscreen = document.createElement("canvas");
      if (!offscreen || typeof offscreen.getContext !== "function") {
        return null;
      }

      offscreen.width = CANVAS_WIDTH;
      offscreen.height = CANVAS_HEIGHT;
      roomCacheCanvas = offscreen;
    }

    const offCtx = roomCacheCanvas.getContext("2d");
    if (!offCtx) {
      return null;
    }

    offCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawBackground(offCtx);
    drawRoomFloor(offCtx);
    drawFloorTilePattern(offCtx);
    drawWallSections(offCtx);
    drawRoomBoundaries(offCtx);
    drawDecorativeLights(offCtx);
    drawEntranceAndExitMarkers(offCtx);

    roomCacheVariant = variant;
    return roomCacheCanvas;
  }

  /**
   * Renders a complete dance room frame onto the 900x500 canvas.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  function renderFrame(ctx) {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const cachedRoom = getStaticRoomCache();
    if (cachedRoom) {
      ctx.drawImage(cachedRoom, 0, 0);
    } else {
      drawBackground(ctx);
      drawRoomFloor(ctx);
      drawFloorTilePattern(ctx);
      drawWallSections(ctx);
      drawRoomBoundaries(ctx);
      drawDecorativeLights(ctx);
      drawEntranceAndExitMarkers(ctx);
    }

    if (doorManager) {
      doorManager.draw(ctx);
    }

    if (obstacleManager) {
      obstacleManager.drawPlatforms(ctx);
      obstacleManager.drawBlockers(ctx);
    }

    if (player) {
      player.draw(ctx);
    }

    if (effectsManager) {
      effectsManager.draw(ctx);
    }
  }

  /**
   * Starts the continuous delta-time requestAnimationFrame loop if not already running.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {HTMLElement | null} statusMessageEl
   */
  function startRenderLoop(ctx, statusMessageEl) {
    if (animationFrameId !== null) {
      return;
    }

    let lastTimestamp = null;

    function loop(timestamp) {
      const now =
        typeof timestamp === "number"
          ? timestamp
          : typeof performance !== "undefined"
            ? performance.now()
            : Date.now();

      if (lastTimestamp === null) {
        lastTimestamp = now;
      }

      const rawDelta = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const deltaTime = Math.min(Math.max(rawDelta, 0), 0.05);

      const isPlaying = gameStateManager ? gameStateManager.isPlaying() : true;

      if (isPlaying && !levelTimeUp && !levelCompleted) {
        if (hudManager) {
          hudManager.update(deltaTime);
        }

        if (gameStateManager ? gameStateManager.isPlaying() : !levelTimeUp) {
          const blockerColliders = obstacleManager ? obstacleManager.getColliders() : [];
          const solidColliders = wallColliders.concat(blockerColliders);

          if (obstacleManager) {
            obstacleManager.update(deltaTime);
            if (player) {
              obstacleManager.applyPlatformCarry(player, ROOM_BOUNDS, solidColliders);
            }
          }

          if (player) {
            player.update(deltaTime, ROOM_BOUNDS, { colliders: solidColliders });
            if (player.isMoving && audioManager) {
              audioManager.playMoveStep();
            }

            if (obstacleManager) {
              obstacleManager.resolvePlayerOverlap(player, ROOM_BOUNDS);
            }

            checkLevelCompletion(statusMessageEl);
          }
        }
      } else if (player && typeof player.updateAnimation === "function") {
        player.updateAnimation(deltaTime);
      }

      if (effectsManager) {
        effectsManager.update(deltaTime);
      }

      renderFrame(ctx);
      animationFrameId = requestAnimationFrame(loop);
    }

    animationFrameId = requestAnimationFrame(loop);
  }

  /**
   * Synchronizes visual press glow on WASD & Dance keycaps when using keyboard controls.
   */
  function bindKeyboardKeycapFeedback() {
    if (typeof global.addEventListener !== "function") {
      return;
    }

    const moveKeyToDir = { KeyW: "up", w: "up", KeyS: "down", s: "down", KeyA: "left", a: "left", KeyD: "right", d: "right" };
    const danceKeyToDir = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

    global.addEventListener("keydown", function (event) {
      if (!event || (gameStateManager && !gameStateManager.isPlaying())) {
        return;
      }
      const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
      const moveDir = moveKeyToDir[event.code] || moveKeyToDir[key];
      if (moveDir && touchControlsManager && typeof touchControlsManager.setVisualPressed === "function") {
        touchControlsManager.setVisualPressed("move", moveDir, true);
      }
      const danceDir = danceKeyToDir[event.code] || danceKeyToDir[event.key];
      if (danceDir && touchControlsManager && typeof touchControlsManager.setVisualPressed === "function") {
        touchControlsManager.setVisualPressed("dance", danceDir, true);
      }
    });

    global.addEventListener("keyup", function (event) {
      if (!event) return;
      const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
      const moveDir = moveKeyToDir[event.code] || moveKeyToDir[key];
      if (moveDir && touchControlsManager && typeof touchControlsManager.setVisualPressed === "function") {
        touchControlsManager.setVisualPressed("move", moveDir, false);
      }
      const danceDir = danceKeyToDir[event.code] || danceKeyToDir[event.key];
      if (danceDir && touchControlsManager && typeof touchControlsManager.setVisualPressed === "function") {
        touchControlsManager.setVisualPressed("dance", danceDir, false);
      }
    });
  }

  /**
   * Main application entry point.
   */
  function init() {
    const statusMessage = null;

    initHomeLevelCards();
    wallColliders = initCollisions();
    audioManager = initAudio();
    effectsManager = initEffects();
    player = initPlayer();
    doorManager = initDoors();
    obstacleManager = initObstacles();
    hudManager = initHUD(statusMessage);
    rhythmManager = initRhythm(statusMessage);
    gameStateManager = initGameState(statusMessage);
    touchControlsManager = initTouchControls();
    bindKeyboardKeycapFeedback();

    loadLevel(DEFAULT_LEVEL_ID, statusMessage, {
      nextState: global.GAME_STATES ? global.GAME_STATES.MENU : "MENU",
      initialScore: 0,
    });

    const canvasSetup = initCanvas();
    if (canvasSetup) {
      renderFrame(canvasSetup.ctx);
      startRenderLoop(canvasSetup.ctx, statusMessage);
    }

    global.DanceEscape = {
      getActiveLevel: function () {
        return activeLevel;
      },
      getHUDState: function () {
        return hudManager ? hudManager.getState() : null;
      },
      getGameState: function () {
        return gameStateManager ? gameStateManager.getState() : null;
      },
      getProgress: function () {
        return gameStateManager ? gameStateManager.getProgress() : null;
      },
      getAudioState: function () {
        return audioManager
          ? {
              muted: audioManager.isMuted(),
              volume: typeof audioManager.getVolume === "function" ? audioManager.getVolume() : 0.75,
              musicPlaying: audioManager.musicPlaying,
            }
          : null;
      },
    };

    const plannedLevels =
      (gameConfig.settings && gameConfig.settings.plannedLevelCount) || levelConfigs.length;

    console.log(
      "[Dance Escape] Phase 20 initialized. State:",
      gameStateManager ? gameStateManager.getState() : "MENU",
      "| Active Stage:",
      activeLevel.id + " (" + activeLevel.name + ")",
      "| Stages available:",
      levelConfigs.length + "/" + plannedLevels
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
