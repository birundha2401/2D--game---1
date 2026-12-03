/**
 * Dance Escape - Phase 20: Audible Web Audio Synth & Volume Controls
 * Generates clear, energetic rhythm-arcade background music and sound effects
 * with user-gesture AudioContext unlocking, mute/unmute, and volume slider support.
 */
(function (global) {
  "use strict";

  const BASS_PATTERN = [130.81, 130.81, 164.81, 146.83, 174.61, 174.61, 196.0, 146.83];
  const LEAD_PATTERN = [523.25, 0, 659.25, 587.33, 698.46, 0, 783.99, 659.25];

  class AudioManager {
    /**
     * @param {object} [options]
     * @param {number} [options.bpm]
     * @param {boolean} [options.muted]
     * @param {number} [options.volume]
     * @param {HTMLElement | null} [options.muteButton]
     * @param {HTMLInputElement | null} [options.volumeSlider]
     */
    constructor(options = {}) {
      this.bpm = typeof options.bpm === "number" ? options.bpm : 116;
      this.muted = Boolean(options.muted);
      this.volume =
        typeof options.volume === "number"
          ? Math.min(1, Math.max(0, options.volume))
          : 0.75;
      this.muteButton = options.muteButton || null;
      this.volumeSlider = options.volumeSlider || null;

      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;

      this.musicPlaying = false;
      this._musicTimer = null;
      this._beatStep = 0;
      this._lastMoveSoundTime = 0;
      this._unlockBound = false;

      this.bindGestureUnlock();
      this.syncUI();
    }

    /**
     * Registers one-time global interaction listeners so AudioContext unlocks
     * on the earliest click, key press, or touch event.
     */
    bindGestureUnlock() {
      if (this._unlockBound || typeof global.addEventListener !== "function") {
        return;
      }

      const unlock = () => {
        this.ensureContext();
        if (this.ctx && this.ctx.state === "running") {
          if (typeof global.removeEventListener === "function") {
            global.removeEventListener("pointerdown", unlock);
            global.removeEventListener("keydown", unlock);
            global.removeEventListener("touchstart", unlock);
          }
        }
      };

      global.addEventListener("pointerdown", unlock);
      global.addEventListener("keydown", unlock);
      global.addEventListener("touchstart", unlock);
      this._unlockBound = true;
    }

    /**
     * Lazily creates and resumes the Web Audio context.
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

          this.masterGain.gain.value = this.muted ? 0 : this.volume;
          this.musicGain.gain.value = 0.36;
          this.sfxGain.gain.value = 0.72;

          this.musicGain.connect(this.masterGain);
          this.sfxGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);
        } catch (_err) {
          this.ctx = null;
          return false;
        }
      }

      if (this.ctx.state === "suspended" && typeof this.ctx.resume === "function") {
        this.ctx.resume().then(() => {
          this.applyMasterGain();
        }).catch(function () {});
      }

      return true;
    }

    isMuted() {
      return this.muted;
    }

    getVolume() {
      return this.volume;
    }

    setVolume(nextVolume) {
      const clamped = Math.min(1, Math.max(0, Number(nextVolume)));
      if (Number.isNaN(clamped)) {
        return this.volume;
      }

      this.ensureContext();
      this.volume = clamped;
      if (this.volume > 0 && this.muted) {
        this.muted = false;
      }

      this.applyMasterGain();
      this.syncUI();
      return this.volume;
    }

    setMuted(nextMuted) {
      if (!nextMuted) {
        this.ensureContext();
      }
      this.muted = Boolean(nextMuted);
      this.applyMasterGain();
      this.syncUI();
      return this.muted;
    }

    toggleMute() {
      this.ensureContext();
      return this.setMuted(!this.muted);
    }

    applyMasterGain() {
      if (!this.masterGain || !this.ctx) {
        return;
      }

      const targetGain = this.muted ? 0 : this.volume;
      this.masterGain.gain.setValueAtTime(targetGain, this.ctx.currentTime);
    }

    syncUI() {
      if (this.muteButton) {
        this.muteButton.textContent = this.muted ? "Unmute Audio" : "Mute Audio";
        this.muteButton.setAttribute("aria-pressed", String(this.muted));
        if (this.muteButton.classList) {
          this.muteButton.classList.toggle("is-muted", this.muted);
        }
      }

      if (this.volumeSlider) {
        const pct = Math.round((this.muted ? 0 : this.volume) * 100);
        this.volumeSlider.value = String(pct);
      }
    }

    /**
     * Plays a short synthesized tone routed to sfxGain or musicGain.
     *
     * @param {object} spec
     */
    playTone(spec) {
      if (this.muted || this.volume <= 0 || !this.ensureContext() || !this.ctx) {
        return;
      }

      const now = this.ctx.currentTime + (spec.delay || 0);
      const duration = spec.duration || 0.14;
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

      const peak = typeof spec.volume === "number" ? spec.volume : 0.25;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.014);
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

    playMusicStep() {
      if (!this.musicPlaying || this.muted || this.volume <= 0) {
        return;
      }

      const idx = this._beatStep % BASS_PATTERN.length;
      const bassFreq = BASS_PATTERN[idx];
      const leadFreq = LEAD_PATTERN[idx];
      const isDownbeat = this._beatStep % 2 === 0;

      // Bass groove pulse.
      this.playTone({
        channel: "music",
        type: isDownbeat ? "triangle" : "sine",
        freq: bassFreq,
        duration: 0.2,
        volume: isDownbeat ? 0.34 : 0.22,
      });

      // Synth arpeggio accent.
      if (leadFreq > 0) {
        this.playTone({
          channel: "music",
          type: "sine",
          freq: leadFreq,
          duration: 0.14,
          volume: 0.14,
          delay: 0.02,
        });
      }

      this._beatStep += 1;
    }

    startMusic() {
      this.ensureContext();
      if (this.musicPlaying) {
        return;
      }

      this.musicPlaying = true;
      this._beatStep = 0;

      const stepMs = Math.round((60 / this.bpm / 2) * 1000);
      this.playMusicStep();

      if (typeof setInterval === "function") {
        this._musicTimer = setInterval(() => {
          this.playMusicStep();
        }, stepMs);
      }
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
      if (nowMs - this._lastMoveSoundTime < 220) {
        return;
      }
      this._lastMoveSoundTime = nowMs;

      this.playTone({
        type: "triangle",
        freq: 210,
        endFreq: 145,
        duration: 0.055,
        volume: 0.12,
      });
    }

    playDanceCorrect(stepIndex = 0) {
      const baseFreq = 480 + Math.min(stepIndex, 10) * 38;
      this.playTone({
        type: "sine",
        freq: baseFreq,
        endFreq: baseFreq * 1.28,
        duration: 0.12,
        volume: 0.3,
      });
    }

    playDanceIncorrect() {
      this.playTone({
        type: "sawtooth",
        freq: 195,
        endFreq: 95,
        duration: 0.22,
        volume: 0.26,
      });
    }

    playDoorUnlock() {
      this.playTone({ type: "triangle", freq: 523.25, duration: 0.14, volume: 0.3, delay: 0 });
      this.playTone({ type: "triangle", freq: 659.25, duration: 0.14, volume: 0.3, delay: 0.08 });
      this.playTone({ type: "sine", freq: 783.99, duration: 0.24, volume: 0.34, delay: 0.16 });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i += 1) {
        this.playTone({
          type: "triangle",
          freq: notes[i],
          duration: i === notes.length - 1 ? 0.36 : 0.14,
          volume: 0.32,
          delay: i * 0.09,
        });
      }
    }

    playGameOver() {
      const notes = [392.0, 349.23, 311.13, 246.94];
      for (let i = 0; i < notes.length; i += 1) {
        this.playTone({
          type: "sawtooth",
          freq: notes[i],
          duration: 0.22,
          volume: 0.26,
          delay: i * 0.12,
        });
      }
    }
  }

  global.AudioManager = AudioManager;
})(window);
