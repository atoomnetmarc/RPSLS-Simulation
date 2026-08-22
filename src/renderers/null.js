import { SYMBOLS, TYPES } from "../config.js";

/**
 * @file renderer-null.js
 * @description Null renderer implementing the Renderer interface.
 * Draws NOTHING to a canvas — instead it proves the simulation core runs
 * entirely without a rendering backend by showing plain, Web 1.0-style
 * LIVE HTML stats (no graph). The simulation keeps running invisibly;
 * switching back to a visual engine restores the view exactly where the
 * simulation state actually is.
 */
class NullRenderer {
  constructor() {
    this.name = "null";
    this.panel = null;
    this.frame = 0;
  }

  async init() {
    this.panel = document.getElementById("nullStats");
    if (this.panel) {
      this.panel.style.display = "block";
    }
  }

  /**
   * @method render
   * @param {Simulation} sim - The simulation state to report on
   */
  render(sim) {
    // Update ~4x per second, like the canvas stats panel
    if (++this.frame % 15 !== 0 || !this.panel) return;

    const stats = sim.computeStats();
    const rows = TYPES.map((type) => {
      const data = stats[type];
      const health =
        data && typeof data.avgHealth !== "undefined"
          ? (data.avgHealth * 100).toFixed(1)
          : "0.0";
      return `<tr><td>${SYMBOLS[type]} ${type}</td><td>${data.count}</td><td>${health}%</td></tr>`;
    }).join("");

    this.panel.innerHTML =
      `<h2>RPSLS Stats</h2>` +
      `<table><tr><th>Type</th><th>Count</th><th>Health</th></tr>${rows}</table>` +
      `<div class="footer">Best viewed in Netscape Navigator 4.0 &mdash; frame ${sim.frameCount}</div>`;
  }

  resize() {
    // Nothing to resize
  }

  destroy() {
    if (this.panel) {
      this.panel.style.display = "none";
      this.panel.innerHTML = "";
    }
    this.panel = null;
  }
}
export { NullRenderer };
