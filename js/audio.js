/**
 * Dance Escape - Phase 17: Web Audio Synthesizer & Sound Controls
 * Generates non-blocking background music and sound effects using the Web Audio API
 * with mute/unmute support and graceful fallback when audio is unavailable.
 */
(function (global) {
  "use strict";

  const MUSIC_PATTERN = [130.81, 164.81, 196.0, 246.94, 196.0, 164.81, 146.83, 196.0];

  class AudioManager {
    /**
     * @param {object} [options]
     * @param {number} [options.bpm]
     * @param {boolean} [options.muted]
     * @param {HTMLElement | null} [options.muteButton]
     */
    constructor(options = {}) {
      this.bpm = typeof options.bpm === "number" ? options.bpm : 110;
      this.muted = Boolean(options.muted);
      this.muteButton = options.muteButton || null;

      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;

      this.musicPlaying = false;
      this._musicTimer = null;
      this._beatStep = 0;
      this._lastMoveSoundTime = 0;

      this.updateMuteButton();
    }

    /**
     * Lazily creates and unlocks the Web Audio context on user interaction.
     *
     * @returns {boolean}
     */
    ensureContext() {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (typeof AudioCtx !== "function") {
        return false;
      }

      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();

          this.masterGain.gain.value = this.muted ? 0 : 0.7;
          this.musicGain.gain.value = 0.22;
          this.sfxGain.gain.value = 0.55;

          this.musicGain.connect(this.masterGain);
          this.sfxGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);
        } catch (_err) {
          this.ctx = null;
          return false;
        }
      }

      if (this.ctx.state === "suspended" && typeof this.ctx.resume === "function") {
        this.ctx.resume().catch(function () {});
      }

      return true;
    }

    isMuted() {
      return this.muted;
    }

    setMuted(nextMuted) {
      this.muted = Boolean(nextMuted);

      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0 : 0.7,
          this.ctx.currentTime
        );
      }

      this.updateMuteButton();
      return this.muted;
    }

    toggleMute() {
      this.ensureContext();
      return this.setMuted(!this.muted);
    }

    updateMuteButton() {
      if (!this.muteButton) {
        return;
      }

      this.muteButton.textContent = this.muted ? "Unmute Audio" : "Mute Audio";
      this.muteButton.setAttribute("aria-pressed", String(this.muted));
      if (this.muteButton.classList) {
        this.muteButton.classList.toggle("is-muted", this.muted);
      }
    }

    /**
     * Plays a short synthesized tone routed to sfxGain or musicGain.
     *
     * @param {object} spec
     */
    playTone(spec) {
      if (this.muted || !this.ensureContext() || !this.ctx) {
        return;
      }

      const now = this.ctx.currentTime + (spec.delay || 0);
      const duration = spec.duration || 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = spec.type || "sine";
      osc.frequency.setValueAtTime(spec.freq || 440, now);
      if (spec.endFreq) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, spec.endFreq),
          now + duration
        );
      }

      const peak = typeof spec.volume === "number" ? spec.volume : 0.2;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(spec.channel === "music" ? this.musicGain : this.sfxGain);

      osc.onended = function () {
        if (typeof osc.disconnect === "function") osc.disconnect();
        if (typeof gain.disconnect === "function") gain.disconnect();
      };

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    startMusic() {
      if (this.musicPlaying) {
        return;
      }

      this.ensureContext();
      this.musicPlaying = true;
      this._beatStep = 0;

      const stepMs = Math.round((60 / this.bpm / 2) * 1000);
      if (typeof setInterval !== "function") {
        return;
      }

      const tick = () => {
        if (!this.musicPlaying || this.muted) {
          return;
        }
        const note = MUSIC_PATTERN[this._beatStep % MUSIC_PATTERN.length];
        const isDownbeat = this._beatStep % 2 === 0;
        this.playTone({
          channel: "music",
          type: isDownbeat ? "triangle" : "sine",
          freq: note,
          duration: 0.18,
          volume: isDownbeat ? 0.24 : 0.14,
        });
        this._beatStep += 1;
      };

      this._musicTimer = setInterval(tick, stepMs);
    }

    stopMusic() {
      this.musicPlaying = false;
      if (this._musicTimer !== null && typeof clearInterval === "function") {
        clearInterval(this._musicTimer);
        this._musicTimer = null;
      }
    }

    playMoveStep() {
      const nowMs = Date.now();
      if (nowMs - this._lastMoveSoundTime < 240) {
        return;
      }
      this._lastMoveSoundTime = nowMs;

      this.playTone({
        type: "triangle",
        freq: 190,
        endFreq: 140,
        duration: 0.05,
        volume: 0.08,
      });
    }

    playDanceCorrect(stepIndex = 0) {
      const baseFreq = 440 + Math.min(stepIndex, 8) * 35;
      this.playTone({
        type: "sine",
        freq: baseFreq,
        endFreq: baseFreq * 1.25,
        duration: 0.11,
        volume: 0.22,
      });
    }

    playDanceIncorrect() {
      this.playTone({
        type: "sawtooth",
        freq: 185,
        endFreq: 110,
        duration: 0.18,
        volume: 0.18,
      });
    }

    playDoorUnlock() {
      this.playTone({ type: "triangle", freq: 523.25, duration: 0.14, volume: 0.24, delay: 0 });
      this.playTone({ type: "triangle", freq: 659.25, duration: 0.14, volume: 0.24, delay: 0.08 });
      this.playTone({ type: "sine", freq: 783.99, duration: 0.22, volume: 0.26, delay: 0.16 });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i += 1) {
        this.playTone({
          type: "triangle",
          freq: notes[i],
          duration: i === notes.length - 1 ? 0.32 : 0.13,
          volume: 0.24,
          delay: i * 0.09,
        });
      }
    }

    playGameOver() {
      const notes = [392.0, 349.23, 311.13, 261.63];
      for (let i = 0; i < notes.length; i += 1) {
        this.playTone({
          type: "sawtooth",
          freq: notes[i],
          duration: 0.2,
          volume: 0.18,
          delay: i * 0.12,
        });
      }
    }
  }

  global.AudioManager = AudioManager;
})(window);

