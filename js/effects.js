/**
 * Dance Escape - Phase 17: Canvas Visual Effects Manager
 * Renders non-blocking ring pulses, particle bursts, and floating callouts for
 * dance moves, sequence completion, door unlocking, and level victory.
 */
(function (global) {
  "use strict";

  class EffectsManager {
    constructor() {
      this.rings = [];
      this.particles = [];
      this.popups = [];
    }

    clear() {
      this.rings = [];
      this.particles = [];
      this.popups = [];
    }

    spawnRing(x, y, color, maxRadius = 46, duration = 0.42) {
      this.rings.push({
        x,
        y,
        color: color || "#22d3ee",
        radius: 10,
        maxRadius,
        age: 0,
        duration,
      });
    }

    spawnBurst(x, y, colors, count = 12, speed = 135) {
      const palette = Array.isArray(colors) && colors.length > 0 ? colors : ["#22d3ee", "#e879f9"];
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.18;
        const mag = speed * (0.55 + ((i * 37) % 10) / 18);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          size: 3 + (i % 3),
          color: palette[i % palette.length],
          age: 0,
          duration: 0.45 + (i % 4) * 0.08,
        });
      }
    }

    spawnPopup(x, y, text, color = "#6ee7b7") {
      this.popups.push({
        x,
        y,
        text,
        color,
        age: 0,
        duration: 0.85,
      });
    }

    triggerMoveSuccess(x, y) {
      this.spawnRing(x, y, "#34d399", 42, 0.35);
      this.spawnBurst(x, y, ["#34d399", "#22d3ee"], 8, 95);
    }

    triggerMoveError(x, y) {
      this.spawnRing(x, y, "#fb7185", 38, 0.32);
      this.spawnBurst(x, y, ["#fb7185", "#fda4af"], 6, 80);
    }

    triggerSequenceSuccess(x, y) {
      this.spawnRing(x, y, "#6ee7b7", 68, 0.52);
      this.spawnBurst(x, y, ["#34d399", "#22d3ee", "#facc15"], 16, 155);
      this.spawnPopup(x, y - 34, "SEQUENCE!", "#6ee7b7");
    }

    triggerDoorUnlock(doorRect) {
      if (!doorRect) {
        return;
      }
      const cx = doorRect.x + doorRect.width / 2;
      const cy = doorRect.y + doorRect.height / 2;
      this.spawnRing(cx, cy, "#34d399", 56, 0.55);
      this.spawnBurst(cx, cy, ["#34d399", "#67e8f9", "#a7f3d0"], 14, 130);
      this.spawnPopup(cx - 26, cy - 28, "UNLOCKED!", "#34d399");
    }

    triggerLevelComplete(centerX, centerY) {
      this.spawnRing(centerX, centerY, "#facc15", 130, 0.7);
      this.spawnBurst(centerX, centerY, ["#34d399", "#22d3ee", "#e879f9", "#facc15"], 26, 210);
      this.spawnPopup(centerX, centerY - 40, "CLEAR!", "#fde047");
    }

    update(deltaTime) {
      if (typeof deltaTime !== "number" || deltaTime <= 0) {
        return;
      }

      for (let i = this.rings.length - 1; i >= 0; i -= 1) {
        const ring = this.rings[i];
        ring.age += deltaTime;
        const t = Math.min(ring.age / ring.duration, 1);
        ring.radius = 10 + (ring.maxRadius - 10) * t;
        if (ring.age >= ring.duration) {
          this.rings.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.age += deltaTime;
        p.x += p.vx * deltaTime;
        p.y += p.vy * deltaTime;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.age >= p.duration) {
          this.particles.splice(i, 1);
        }
      }

      for (let i = this.popups.length - 1; i >= 0; i -= 1) {
        const pop = this.popups[i];
        pop.age += deltaTime;
        pop.y -= 28 * deltaTime;
        if (pop.age >= pop.duration) {
          this.popups.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      if (!ctx) {
        return;
      }

      ctx.save();

      for (let i = 0; i < this.rings.length; i += 1) {
        const ring = this.rings[i];
        const alpha = Math.max(0, 1 - ring.age / ring.duration);
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        const alpha = Math.max(0, 1 - p.age / p.duration);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }

      for (let i = 0; i < this.popups.length; i += 1) {
        const pop = this.popups[i];
        const alpha = Math.max(0, 1 - pop.age / pop.duration);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pop.color;
        ctx.font = "bold 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pop.text, pop.x, pop.y);
      }

      ctx.restore();
    }
  }

  global.EffectsManager = EffectsManager;
})(window);

