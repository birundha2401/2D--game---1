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
      difficulty: "Normal",
      description:
        "Navigate brisk vertical patrol blockers, execute longer dance sequences, and avoid wrong-step resets.",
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
          length: 7,
          mirrored: false,
          patternPlaceholder: ["left", "up", "right", "up", "down", "left", "right"],
        },
      ],
      obstacles: {
        blockers: [
          { id: "l2-blocker-1", axis: "vertical", startX: 340, startY: 85, range: 270, speed: 165 },
          { id: "l2-blocker-2", axis: "vertical", startX: 560, startY: 365, range: 270, speed: 185 },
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
        notes: "Navigate past fast moving blockers, complete the 7-step dance sequence, and exit.",
      },
    }),

    createLevelDefinition({
      id: 3,
      name: "Mirror Madness",
      difficulty: "Medium",
      description:
        "Mirrored sequences flip every arrow while blockers surge with unpredictable rhythmic speed shifts.",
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
          length: 8,
          mirrored: true,
          patternPlaceholder: ["up", "left", "down", "right", "up", "right", "down", "left"],
        },
      ],
      obstacles: {
        blockers: [
          {
            id: "l3-blocker-1",
            axis: "horizontal",
            startX: 250,
            startY: 160,
            range: 360,
            speed: 175,
            speedVariance: 0.35,
            speedPulseFreq: 2.6,
          },
          {
            id: "l3-blocker-2",
            axis: "vertical",
            startX: 520,
            startY: 100,
            range: 240,
            speed: 160,
            speedVariance: 0.4,
            speedPulseFreq: 3.1,
            phaseOffset: 1.2,
          },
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
        notes: "Input the 8-step reversed mirror sequence accurately while dodging variable-speed blockers.",
      },
    }),

    createLevelDefinition({
      id: 4,
      name: "Rhythm Rush",
      difficulty: "Hard",
      description:
        "Tight 45-second timer, dual doors, mixed normal/mirrored sequences, fast blockers, and shifting platforms.",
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
          length: 7,
          mirrored: false,
          patternPlaceholder: ["up", "down", "left", "right", "up", "right", "down"],
        },
        {
          id: "l4-seq-2",
          label: "Tempo Surge",
          length: 8,
          mirrored: true,
          patternPlaceholder: ["right", "up", "left", "down", "right", "down", "up", "left"],
        },
      ],
      obstacles: {
        blockers: [
          {
            id: "l4-blocker-1",
            axis: "vertical",
            startX: 300,
            startY: 95,
            range: 270,
            speed: 205,
            speedVariance: 0.3,
            speedPulseFreq: 2.8,
          },
          {
            id: "l4-blocker-2",
            axis: "horizontal",
            startX: 430,
            startY: 140,
            range: 220,
            speed: 190,
            speedVariance: 0.25,
            speedPulseFreq: 2.4,
            phaseOffset: 0.8,
          },
        ],
        platforms: [
          {
            id: "l4-platform-1",
            axis: "horizontal",
            startX: 460,
            startY: 250,
            width: 100,
            height: 32,
            range: 170,
            speed: 135,
          },
          {
            id: "l4-platform-2",
            axis: "vertical",
            startX: 660,
            startY: 120,
            width: 96,
            height: 32,
            range: 180,
            speed: 120,
          },
        ],
      },
      timeLimit: {
        enabled: true,
        seconds: 45,
      },
      completionCondition: {
        type: "unlock_all_doors_within_time",
        requiredDoors: 2,
        notes: "Unlock both doors under strict 45-second rush pressure.",
      },
    }),

    createLevelDefinition({
      id: 5,
      name: "Grand Dance Escape",
      difficulty: "Expert",
      description:
        "Ultimate finale: 3 doors, escalating mirrored sequences, triple surging blockers, twin platforms, and 65s clock.",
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
          length: 7,
          mirrored: false,
          patternPlaceholder: ["up", "right", "down", "left", "up", "down", "right"],
        },
        {
          id: "l5-seq-2",
          label: "Mirrored Crossfire",
          length: 8,
          mirrored: true,
          patternPlaceholder: ["left", "up", "right", "down", "left", "right", "up", "down"],
        },
        {
          id: "l5-seq-3",
          label: "Final Escape",
          length: 9,
          mirrored: true,
          patternPlaceholder: ["down", "left", "up", "right", "down", "right", "up", "left", "down"],
        },
      ],
      obstacles: {
        blockers: [
          {
            id: "l5-blocker-1",
            axis: "vertical",
            startX: 270,
            startY: 85,
            range: 280,
            speed: 225,
            speedVariance: 0.35,
            speedPulseFreq: 3.0,
          },
          {
            id: "l5-blocker-2",
            axis: "vertical",
            startX: 610,
            startY: 365,
            range: 280,
            speed: 240,
            speedVariance: 0.4,
            speedPulseFreq: 3.4,
            phaseOffset: 1.4,
          },
          {
            id: "l5-blocker-3",
            axis: "horizontal",
            startX: 340,
            startY: 165,
            range: 230,
            speed: 205,
            speedVariance: 0.3,
            speedPulseFreq: 2.7,
            phaseOffset: 0.6,
          },
        ],
        platforms: [
          {
            id: "l5-platform-1",
            axis: "horizontal",
            startX: 390,
            startY: 255,
            width: 100,
            height: 32,
            range: 170,
            speed: 145,
          },
          {
            id: "l5-platform-2",
            axis: "vertical",
            startX: 700,
            startY: 110,
            width: 92,
            height: 32,
            range: 200,
            speed: 130,
          },
        ],
      },
      timeLimit: {
        enabled: true,
        seconds: 65,
      },
      completionCondition: {
        type: "final_boss_escape",
        requiredDoors: 3,
        notes: "Conquer all 3 sequences, surging obstacles, and reach the final exit within 65 seconds.",
      },
    }),
  ];

  global.LEVEL_CONFIGS = LEVEL_CONFIGS;
})(window);

