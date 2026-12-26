import { Simulation } from "./simulation.js";
import { SimulationUI } from "./ui.js";
import { Canvas2DRenderer } from "./renderers/canvas2d.js";
import { NullRenderer } from "./renderers/null.js";
import { PixiRenderer } from "./renderers/pixi.js";

/**
 * @file main.js
 * @description Application bootstrap and render-engine switcher.
 *
 * Architecture:
 *   - Simulation (simulation.js) is completely headless: pure game logic.
 *   - Renderers (Canvas2DRenderer, PixiRenderer, NullRenderer) implement a common interface:
 *       init() / render(sim) / resize(w, h) / destroy()
 *   - The engine dropdown swaps the active renderer at runtime. The
 *     Simulation instance is NOT touched, so the game continues exactly
 *     where it left off. This proves that logic and rendering are separate.
 */

const simulationCanvas = document.getElementById("simulationCanvas");
const statsCanvas = document.getElementById("statsCanvas");
const graphCanvas = document.getElementById("graphCanvas");
const pixiContainer = document.getElementById("pixiContainer");
const nullStatsPanel = document.getElementById("nullStats");
const engineSelect = document.getElementById("engineSelect");
const playPauseBtn = document.getElementById("playPauseBtn");
const speedSelect = document.getElementById("speedSelect");

const ENGINE_STORAGE_KEY = "rpsls-render-engine";

// Simulation playback control: pause + fractional speed multiplier
let playing = true;
let speedMultiplier = 1;
let stepAccumulator = 0;

// The single source of truth for the game state
const simulation = new Simulation(window.innerWidth, window.innerHeight);

// Canvas2D UI overlays (hidden for the null renderer)
const ui = new SimulationUI(statsCanvas, graphCanvas);

/**
 * @class EngineManager
 * @description Owns the currently active renderer and handles live switching.
 */
class EngineManager {
  constructor() {
    this.active = null;
    this.switching = false;
    // Cached Pixi instance, reused across switches so there is never a second
    // WebGL context. Browsers limit the number of live contexts and drop old
    // ones, which causes "WebGL context was lost" errors.
    this.pixiInstance = null;
  }

  /**
   * @method createRenderer
   * @param {string} name - Renderer identifier ("canvas2d", "pixi" or "null")
   * @returns {Promise<Object>} Initialized renderer
   */
  async createRenderer(name) {
    if (name === "pixi") {
      if (this.pixiInstance) {
        this.pixiInstance.attach();
        return this.pixiInstance;
      }
      const renderer = new PixiRenderer(pixiContainer);
      await renderer.init();
      this.pixiInstance = renderer;
      return renderer;
    }
    if (name === "null") {
      const renderer = new NullRenderer();
      await renderer.init();
      return renderer;
    }
    // Default: canvas2d
    const renderer = new Canvas2DRenderer(simulationCanvas);
    await renderer.init();
    return renderer;
  }

  /**
   * @method switchTo
   * @param {string} name - Renderer to switch to
   * @description Starts the new renderer, then destroys the previous one.
   * Pixi is the exception: it is only detached and stays cached.
   * The simulation keeps running untouched — the switch is seamless.
   */
  async switchTo(name) {
    if (this.switching || (this.active && this.active.name === name)) return;
    this.switching = true;

    try {
      const next = await this.createRenderer(name);
      const previous = this.active;
      this.active = next;
      if (previous) {
        // Pixi is cached and only detached; other renderers are destroyed
        if (previous === this.pixiInstance && name !== "pixi") {
          previous.detach();
        } else if (previous !== next) {
          previous.destroy();
        }
      }
      // Show the right DOM layer. The canvas UI overlays (stats + graph)
      // are hidden for the null renderer, which shows plain HTML stats.
      const isNull = name === "null";
      simulationCanvas.style.display = name === "canvas2d" ? "block" : "none";
      pixiContainer.style.display = name === "pixi" ? "block" : "none";
      nullStatsPanel.style.display = isNull ? "block" : "none";
      statsCanvas.style.visibility = isNull ? "hidden" : "visible";
      graphCanvas.style.visibility = isNull ? "hidden" : "visible";

      // Draw one fresh frame immediately so the first visible frame after a
      // switch shows CURRENT entity positions instead of a stale image.
      if (!isNull) {
        this.active.render(simulation);
      }
    } catch (error) {
      console.error(`Failed to switch to ${name} renderer:`, error);
      // Fall back to canvas2d if Pixi failed
      if (!this.active) {
        this.active = await this.createRenderer("canvas2d");
        simulationCanvas.style.display = "block";
        pixiContainer.style.display = "none";
      }
    } finally {
      this.switching = false;
    }
  }
}

const engineManager = new EngineManager();

// Main loop: step the headless simulation, then let the active renderer draw it.
// An accumulator handles pause and speed: 0.5× steps every other frame and
// 4× steps four times per frame.
function animate() {
  if (playing) {
    stepAccumulator += speedMultiplier;
    while (stepAccumulator >= 1) {
      simulation.step();
      stepAccumulator -= 1;
    }
  }
  if (engineManager.active) {
    engineManager.active.render(simulation);
  }
  ui.update(simulation);
  requestAnimationFrame(animate);
}

playPauseBtn.addEventListener("click", () => {
  playing = !playing;
  playPauseBtn.textContent = playing ? "⏸" : "▶";
});

speedSelect.addEventListener("change", (event) => {
  speedMultiplier = parseFloat(event.target.value) || 1;
});

// Keep the simulation world size in sync with the viewport
window.addEventListener("resize", () => {
  simulation.resize(window.innerWidth, window.innerHeight);
  if (
    engineManager.active &&
    typeof engineManager.active.resize === "function"
  ) {
    engineManager.active.resize(window.innerWidth, window.innerHeight);
  }
});

// Live engine switching — the whole point of the architecture.
// The choice is persisted so a reload restores the last used engine.
engineSelect.addEventListener("change", (event) => {
  const name = event.target.value;
  localStorage.setItem(ENGINE_STORAGE_KEY, name);
  engineManager.switchTo(name);
});

// Boot: restore the persisted engine (default PixiJS), then run the loop
(async function boot() {
  let savedEngine = "pixi";
  try {
    savedEngine = localStorage.getItem(ENGINE_STORAGE_KEY) || "pixi";
  } catch (error) {
    // localStorage unavailable (private mode etc.) — use default
  }
  if (
    !["canvas2d", "pixi", "null"].includes(savedEngine)
  ) {
    savedEngine = "pixi";
  }
  engineSelect.value = savedEngine;
  await engineManager.switchTo(savedEngine);
  animate();
})();
