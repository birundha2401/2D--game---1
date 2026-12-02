/**
 * Dance Escape - Phase 10: AABB Collision Detection & Room Boundaries
 * Provides reusable Axis-Aligned Bounding Box (AABB) collision checks,
 * axis-separated movement resolution (prevents corner snagging), and
 * passive check helpers for future obstacles and doors.
 */
(function (global) {
  "use strict";

  /**
   * Tests whether two axis-aligned rectangles overlap.
   * Touching edges without overlap returns false to allow smooth wall sliding.
   *
   * @param {{ x: number, y: number, width: number, height: number }} rectA
   * @param {{ x: number, y: number, width: number, height: number }} rectB
   * @returns {boolean}
   */
  function rectsIntersect(rectA, rectB) {
    if (!rectA || !rectB) {
      return false;
    }

    return (
      rectA.x < rectB.x + rectB.width &&
      rectA.x + rectA.width > rectB.x &&
      rectA.y < rectB.y + rectB.height &&
      rectA.y + rectA.height > rectB.y
    );
  }

  /**
   * Builds the four solid wall AABB colliders enclosing the playable room bounds.
   *
   * @param {{ x: number, y: number, width: number, height: number }} roomBounds
   * @param {number} [wallThickness]
   * @returns {Array<{ id: string, x: number, y: number, width: number, height: number }>}
   */
  function createWallColliders(roomBounds, wallThickness = 24) {
    if (!roomBounds) {
      return [];
    }

    const { x, y, width, height } = roomBounds;
    return [
      {
        id: "wall-top",
        x: x - wallThickness,
        y: y - wallThickness,
        width: width + wallThickness * 2,
        height: wallThickness,
      },
      {
        id: "wall-bottom",
        x: x - wallThickness,
        y: y + height,
        width: width + wallThickness * 2,
        height: wallThickness,
      },
      {
        id: "wall-left",
        x: x - wallThickness,
        y: y,
        width: wallThickness,
        height: height,
      },
      {
        id: "wall-right",
        x: x + width,
        y: y,
        width: wallThickness,
        height: height,
      },
    ];
  }

  /**
   * Clamps a rectangle strictly inside the outer room bounds.
   *
   * @param {{ x: number, y: number, width: number, height: number }} rect
   * @param {{ x: number, y: number, width: number, height: number }} bounds
   * @returns {{ x: number, y: number }}
   */
  function clampRectToBounds(rect, bounds) {
    if (!bounds) {
      return { x: rect.x, y: rect.y };
    }

    const minX = bounds.x;
    const maxX = bounds.x + bounds.width - rect.width;
    const minY = bounds.y;
    const maxY = bounds.y + bounds.height - rect.height;

    return {
      x: Math.min(Math.max(rect.x, minX), maxX),
      y: Math.min(Math.max(rect.y, minY), maxY),
    };
  }

  /**
   * Resolves player movement along X then Y independently against solid AABB colliders
   * and clamps to roomBounds so diagonal corner presses slide smoothly without sticking.
   *
   * @param {{ x: number, y: number, width: number, height: number }} currentRect
   * @param {number} targetX
   * @param {number} targetY
   * @param {{
   *   roomBounds?: { x: number, y: number, width: number, height: number },
   *   colliders?: Array<{ x: number, y: number, width: number, height: number }>
   * }} [options]
   * @returns {{ x: number, y: number, collidedX: boolean, collidedY: boolean }}
   */
  function resolveMovement(currentRect, targetX, targetY, options = {}) {
    const colliders = Array.isArray(options.colliders) ? options.colliders : [];
    const width = currentRect.width;
    const height = currentRect.height;

    let resolvedX = targetX;
    let resolvedY = currentRect.y;
    let collidedX = false;
    let collidedY = false;

    const deltaX = targetX - currentRect.x;
    if (deltaX !== 0) {
      const testRectX = { x: resolvedX, y: resolvedY, width, height };
      for (let i = 0; i < colliders.length; i += 1) {
        const solid = colliders[i];
        if (!rectsIntersect(testRectX, solid)) {
          continue;
        }
        collidedX = true;
        if (deltaX > 0) {
          resolvedX = solid.x - width;
        } else {
          resolvedX = solid.x + solid.width;
        }
        testRectX.x = resolvedX;
      }
    }

    resolvedY = targetY;
    const deltaY = targetY - currentRect.y;
    if (deltaY !== 0) {
      const testRectY = { x: resolvedX, y: resolvedY, width, height };
      for (let i = 0; i < colliders.length; i += 1) {
        const solid = colliders[i];
        if (!rectsIntersect(testRectY, solid)) {
          continue;
        }
        collidedY = true;
        if (deltaY > 0) {
          resolvedY = solid.y - height;
        } else {
          resolvedY = solid.y + solid.height;
        }
        testRectY.y = resolvedY;
      }
    }

    if (options.roomBounds) {
      const clamped = clampRectToBounds(
        { x: resolvedX, y: resolvedY, width, height },
        options.roomBounds
      );
      if (clamped.x !== resolvedX) {
        collidedX = true;
        resolvedX = clamped.x;
      }
      if (clamped.y !== resolvedY) {
        collidedY = true;
        resolvedY = clamped.y;
      }
    }

    return {
      x: resolvedX,
      y: resolvedY,
      collidedX,
      collidedY,
    };
  }

  /**
   * Checks AABB overlaps against a list of future obstacles (no gameplay action taken).
   *
   * @param {{ x: number, y: number, width: number, height: number }} entityRect
   * @param {Array<{ x: number, y: number, width: number, height: number }>} obstacles
   * @returns {Array<object>}
   */
  function checkObstacleCollisions(entityRect, obstacles) {
    if (!entityRect || !Array.isArray(obstacles) || obstacles.length === 0) {
      return [];
    }

    const hits = [];
    for (let i = 0; i < obstacles.length; i += 1) {
      if (rectsIntersect(entityRect, obstacles[i])) {
        hits.push(obstacles[i]);
      }
    }
    return hits;
  }

  /**
   * Checks AABB overlaps (with optional contact margin) against level doors.
   *
   * @param {{ x: number, y: number, width: number, height: number }} entityRect
   * @param {Array<{ x: number, y: number, width: number, height: number }>} doors
   * @param {number} [contactMargin]
   * @returns {Array<object>}
   */
  function checkDoorCollisions(entityRect, doors, contactMargin = 0) {
    if (!entityRect || !Array.isArray(doors) || doors.length === 0) {
      return [];
    }

    const probeRect =
      contactMargin > 0
        ? {
            x: entityRect.x - contactMargin,
            y: entityRect.y - contactMargin,
            width: entityRect.width + contactMargin * 2,
            height: entityRect.height + contactMargin * 2,
          }
        : entityRect;

    const hits = [];
    for (let i = 0; i < doors.length; i += 1) {
      if (rectsIntersect(probeRect, doors[i])) {
        hits.push(doors[i]);
      }
    }
    return hits;
  }

  global.Collision = {
    rectsIntersect,
    createWallColliders,
    clampRectToBounds,
    resolveMovement,
    checkObstacleCollisions,
    checkDoorCollisions,
  };
})(window);

