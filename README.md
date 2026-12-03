# Dance Escape

**Dance Escape** is a dark neon HTML5 Canvas & Vanilla JavaScript rhythm-escape game where players move across trapped dance chambers, enter directional rhythm sequences, dodge oscillating blockers, ride moving platforms, and unlock exit doors to conquer all 5 stages.

## Features

- **Home Screen & Sequential 5-Stage Progression**: Starts on the **DANCE ESCAPE** Home Screen (`MENU`) with non-clickable Level 1–5 overview cards and progresses sequentially **Stage 1 → Stage 2 → Stage 3 → Stage 4 → Stage 5 → Grand Final Victory** when you click **Next Level** on each stage clear screen (pausing gameplay, timers, and obstacles while on completion screens). Grand Victory offers **Home** and **Play Again**. Manual level skipping has been removed.
- **5 Escalating Stages**:
  1. **Stage 1 — Training Room (`Easy`)**: 4-step sequence (`Warm-Up Step`), no blockers, untimed tutorial. Wrong dance steps step back 1 position (`-5 pts`).
  2. **Stage 2 — Moving Blockers (`Normal`)**: 7-step sequence (`Side-Step Groove`) with 2 brisk vertical patrol blockers and wrong-step sequence resets (`-5 pts`).
  3. **Stage 3 — Mirror Madness (`Medium`)**: 8-step mirrored sequence (`Reverse Reflection`, inputs inverted relative to arrows) with horizontal + vertical blockers featuring variable rhythmic speed shifts.
  4. **Stage 4 — Rhythm Rush (`Hard`)**: 45-second countdown timer, dual doors, 2 sequences (normal + mirrored), 2 fast blockers, and 2 moving platforms.
  5. **Stage 5 — Grand Dance Escape (`Expert`)**: 65-second strict clock, 3 doors unlocked by 7-, 8-, and 9-step sequences (2 mirrored), 3 surging blockers, and 2 moving platforms.
- **Responsive Neon UI & Mobile Touch Controls**: Scales the 900x500 canvas smoothly across desktop, tablet, and mobile viewports with zero unwanted scrolling or overlap, complete with an on-screen D-Pad + Dance Pad (`js/touch-controls.js`).
- **Procedural Web Audio Synth & SFX**: Synthesizes multi-voice beat music (bass + lead + percussion) and sound effects (movement steps, correct/wrong dance tones, door unlock chimes, victory fanfare, and game-over descending tone) with automatic user-gesture `AudioContext` unlock, **Mute Audio** toggle, and **Vol** slider (`0–100%`).
- **Particles & Sprite Animations**: Offscreen static-room canvas caching, sprite sheet movement/dance/alert/victory animations, and confetti/shockwave/sparkle visual effects.

## Controls

| Action | Desktop Keyboard | Mobile / Tablet Touch |
| :--- | :--- | :--- |
| **Move Player** | `W`, `A`, `S`, `D` | Left Cyan WASD Keycaps (`W A S D`) |
| **Dance Input** | `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` | Right Magenta Arrow Keycaps (`↑ ↓ ← →`) |
| **Restart Active Stage** | `R` or `Restart (R)` button | Tap `Restart (R)` / `Retry Level` |
| **Audio** | Top `Mute Audio` button & `Vol` slider | Tap `Mute Audio` / Adjust slider |

## Project Structure

```text
2D  game - 1/
├── index.html             # Responsive layout, HUD, Home/Victory/Game Over overlays, script loader
├── README.md              # Project overview, stages, controls, and setup guide
├── assets/                # Sprite sheet & visual assets
├── css/
│   └── style.css          # Dark neon theme, animated buttons, responsive & touch styles
└── js/
    ├── config.js          # Canvas/room metrics, player speed, control bindings, settings
    ├── levels.js          # LEVEL_CONFIGS for Stages 1-5 (sequences, doors, blockers, platforms, timers)
    ├── collision.js       # AABB wall, solid blocker, door, and platform carry resolution
    ├── player.js          # Player movement, sprite animation state machine, bounds clamping
    ├── rhythm.js          # Arrow sequence validation, mirrored flip logic, step-back/reset penalties
    ├── doors.js           # Sequence-linked door unlock state & canvas rendering
    ├── obstacles.js       # MovingBlocker & MovingPlatform oscillation, variable speed pulsing, track rails
    ├── hud.js             # Score, level, difficulty, countdown timer, and move penalty deductions
    ├── game-state.js      # MENU, PLAYING, WON, LOST overlays & stage completion progress tracking
    ├── audio.js           # Web Audio synthesizer, user-gesture unlock, volume & mute controls
    ├── effects.js         # Particles, shockwave rings, confetti, and popup feedback
    ├── touch-controls.js  # Mobile/tablet touch D-Pad & dance pad handlers
    └── main.js            # Game loop, offscreen room cache, automatic stage progression, wiring
```

## Running Locally

Because browsers enforce asset and audio policies cleanly over HTTP, serve the project folder with a local static HTTP server (no build step required):

```bash
# Example using Python
python -m http.server 5173

# Or Node.js
npx serve -l 5173 .
```

Then open **http://127.0.0.1:5173/** in a desktop or mobile browser and click **START GAME**.

