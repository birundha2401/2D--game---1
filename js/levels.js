/**
 * Dance Escape - Phase 5: Level Architecture & Definitions
 * Reusable configuration definitions for all 5 planned levels.
 * Mechanics referenced here are configuration placeholders only.
 */
(function (global) {
  "use strict";

  const baseConfig = global.GAME_CONFIG || {
    room: { x: 70, y: 50, width: 760, height: 400, wallThickness: 24, tileSize: 40 },
    player: { defaultSpawn: { x: 111, y: 250 } },
  };

  /**
   * Builds a normalized level definition object with reusable structure.
   *
   * @param {object} spec
   * @returns {object}
   */
  function createLevelDefinition(spec) {
    return {
      id: spec.id,
      name: spec.name,
      difficulty: spec.difficulty,
      description: spec.description,
      room: {
        bounds: {
          x: baseConfig.room.x,
          y: baseConfig.room.y,
          width: baseConfig.room.width,
          height: baseConfig.room.height,
        },
        layoutVariant: spec.layoutVariant || "standard",
      },
      spawn: spec.spawn || {
        x: baseConfig.player.defaultSpawn.x,
        y: baseConfig.player.defaultSpawn.y,
      },
      doors: spec.doors || [],
      danceSequences: spec.danceSequences || [],
      obstacles: {
        blockers: (spec.obstacles && spec.obstacles.blockers) || [],
        platforms: (spec.obstacles && spec.obstacles.platforms) || [],
      },
      timeLimit: spec.timeLimit || {
        enabled: false,
        seconds: null,
      },
      completionCondition: spec.completionCondition || {
        type: "unlock_and_reach_exit",
        requiredDoors: 1,
        notes: "",
      },
    };
  }

  const LEVEL_CONFIGS = [
    createLevelDefinition({
      id: 1,
      name: "Training Room",
      difficulty: "Easy",
      description:
        "Introductory stage for learning basic dance sequences in a clear room with no time pressure.",
      layoutVariant: "training-standard",
      doors: [
        {
          id: "l1-exit-door",
          side: "right",
          x: 830,
          y: 212,
          width: 20,
          height: 76,
          requiredSequenceId: "l1-seq-1",
        },
      ],
      danceSequences: [
        {
          id: "l1-seq-1",
          label: "Warm-Up Step",
          length: 4,
          mirrored: false,
          patternPlaceholder: ["up", "right", "down", "left"],
        },
      ],
      obstacles: {
        blockers: [],
        platforms: [],
      },
      timeLimit: {
        enabled: false,
        seconds: null,
      },
      completionCondition: {
        type: "unlock_and_reach_exit",
        requiredDoors: 1,
        notes: "Complete the introductory dance sequence and reach the exit.",
      },
    }),

    createLevelDefinition({
      id: 2,
      name: "Moving Blockers",
      difficulty: "Easy-Medium",
      description:
        "Introduces moving blockers across the dance floor, requiring careful movement and timing.",
      layoutVariant: "moving-blockers",
      doors: [
        {
          id: "l2-exit-door",
          side: "right",
          x: 830,
          y: 212,
          width: 20,
          height: 76,
          requiredSequenceId: "l2-seq-1",
        },
      ],
      danceSequences: [
        {
          id: "l2-seq-1",
          label: "Side-Step Groove",
          length: 5,
          mirrored: false,
          patternPlaceholder: ["left", "up", "right", "up", "down"],
        },
      ],
      obstacles: {
        blockers: [
          { id: "l2-blocker-1", axis: "vertical", startX: 340, startY: 120, range: 220, speed: 110 },
          { id: "l2-blocker-2", axis: "vertical", startX: 560, startY: 360, range: 220, speed: 130 },
        ],
        platforms: [],
      },
      timeLimit: {
        enabled: false,
        seconds: null,
      },
      completionCondition: {
        type: "unlock_and_reach_exit",
        requiredDoors: 1,
        notes: "Navigate past moving blockers, complete the dance sequence, and exit.",
      },
    }),

    createLevelDefinition({
      id: 3,
      name: "Mirror Madness",
      difficulty: "Medium",
      description:
        "Introduces mirrored dance sequences where directional patterns are reversed to test memory and direction.",
      layoutVariant: "mirror-arena",
      doors: [
        {
          id: "l3-exit-door",
          side: "right",
          x: 830,
          y: 212,
          width: 20,
          height: 76,
          requiredSequenceId: "l3-seq-1",
        },
      ],
      danceSequences: [
        {
          id: "l3-seq-1",
          label: "Reverse Reflection",
          length: 6,
          mirrored: true,
          patternPlaceholder: ["up", "left", "down", "right", "left", "up"],
        },
      ],
      obstacles: {
        blockers: [
          { id: "l3-blocker-1", axis: "horizontal", startX: 450, startY: 170, range: 200, speed: 125 },
        ],
        platforms: [],
      },
      timeLimit: {
        enabled: false,
        seconds: null,
      },
      completionCondition: {
        type: "unlock_and_reach_exit",
        requiredDoors: 1,
        notes: "Input the reversed mirror sequence accurately and reach the exit.",
      },
    }),

    createLevelDefinition({
      id: 4,
      name: "Rhythm Rush",
      difficulty: "Hard",
      description:
        "Time-limited challenge with multiple doors, demanding sequences, and planned moving platforms.",
      layoutVariant: "rhythm-rush",
      doors: [
        {
          id: "l4-door-1",
          side: "top",
          x: 412,
          y: 30,
          width: 76,
          height: 20,
          requiredSequenceId: "l4-seq-1",
        },
        {
          id: "l4-exit-door",
          side: "right",
          x: 830,
          y: 212,
          width: 20,
          height: 76,
          requiredSequenceId: "l4-seq-2",
        },
      ],
      danceSequences: [
        {
          id: "l4-seq-1",
          label: "Pulse Gate",
          length: 6,
          mirrored: false,
          patternPlaceholder: ["up", "down", "left", "right", "up", "right"],
        },
        {
          id: "l4-seq-2",
          label: "Tempo Surge",
          length: 7,
          mirrored: false,
          patternPlaceholder: ["right", "up", "left", "down", "right", "down", "up"],
        },
      ],
      obstacles: {
        blockers: [
          { id: "l4-blocker-1", axis: "vertical", startX: 300, startY: 110, range: 260, speed: 150 },
        ],
        platforms: [
          { id: "l4-platform-1", axis: "horizontal", startX: 480, startY: 250, width: 96, height: 32, range: 140 },
        ],
      },
      timeLimit: {
        enabled: true,
        seconds: 60,
      },
      completionCondition: {
        type: "unlock_all_doors_within_time",
        requiredDoors: 2,
        notes: "Unlock multiple doors with demanding sequences before the timer expires.",
      },
    }),

    createLevelDefinition({
      id: 5,
      name: "Grand Dance Escape",
      difficulty: "Hard",
      description:
        "Final boss-style escape combining mirrored sequences, moving obstacles, multiple doors, and escalating patterns.",
      layoutVariant: "grand-finale",
      doors: [
        {
          id: "l5-door-1",
          side: "top",
          x: 310,
          y: 30,
          width: 76,
          height: 20,
          requiredSequenceId: "l5-seq-1",
        },
        {
          id: "l5-door-2",
          side: "bottom",
          x: 530,
          y: 450,
          width: 76,
          height: 20,
          requiredSequenceId: "l5-seq-2",
        },
        {
          id: "l5-exit-door",
          side: "right",
          x: 830,
          y: 212,
          width: 20,
          height: 76,
          requiredSequenceId: "l5-seq-3",
        },
      ],
      danceSequences: [
        {
          id: "l5-seq-1",
          label: "Opening Encore",
          length: 6,
          mirrored: false,
          patternPlaceholder: ["up", "right", "down", "left", "up", "down"],
        },
        {
          id: "l5-seq-2",
          label: "Mirrored Crossfire",
          length: 7,
          mirrored: true,
          patternPlaceholder: ["left", "up", "right", "down", "left", "right", "up"],
        },
        {
          id: "l5-seq-3",
          label: "Final Escape",
          length: 8,
          mirrored: true,
          patternPlaceholder: ["down", "left", "up", "right", "down", "right", "up", "left"],
        },
      ],
      obstacles: {
        blockers: [
          { id: "l5-blocker-1", axis: "vertical", startX: 280, startY: 110, range: 260, speed: 170 },
          { id: "l5-blocker-2", axis: "vertical", startX: 600, startY: 380, range: 260, speed: 185 },
        ],
        platforms: [
          { id: "l5-platform-1", axis: "horizontal", startX: 430, startY: 250, width: 100, height: 32, range: 160 },
        ],
      },
      timeLimit: {
        enabled: true,
        seconds: 90,
      },
      completionCondition: {
        type: "final_boss_escape",
        requiredDoors: 3,
        notes: "Conquer mirrored sequences, moving obstacles, and all doors to escape.",
      },
    }),
  ];

  global.LEVEL_CONFIGS = LEVEL_CONFIGS;
})(window);

