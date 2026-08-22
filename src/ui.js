import { COLORS, CONFIG, SYMBOLS, TYPES } from "./config.js";

/**
 * @file ui.js
 * @description Canvas2D-based UI overlays: the oscilloscope-style population
 * graph and the stats panel. Reads only from the Simulation's public state
 * (computeStats, typeHistory, currentTime) — no game logic lives here.
 */
// Vertical offset so overlays clear the persistent top bar
const TOP_BAR_OFFSET = 46;

class SimulationUI {
  /**
   * @constructor
   * @param {HTMLCanvasElement} statsCanvas - Stats panel canvas
   * @param {HTMLCanvasElement} graphCanvas - Graph canvas
   */
  constructor(statsCanvas, graphCanvas) {
    this.statsCanvas = statsCanvas;
    this.statsCtx = statsCanvas.getContext("2d");
    this.graphCanvas = graphCanvas;
    this.graphCtx = graphCanvas.getContext("2d");
  }

  /**
   * @method update
   * @param {Simulation} sim - The simulation to visualize
   */
  update(sim) {
    const stats = sim.computeStats();
    sim.updateGraphHistory(stats);
    this.drawStats(sim, stats);
    this.drawGraph(sim);
  }

  /**
   * @method drawStats
   * @param {Simulation} sim - The simulation
   * @param {Object} stats - Precomputed statistics
   */
  drawStats(sim, stats) {
    const ctx = this.statsCtx;
    if (!ctx) return;

    try {
      const isMobile = window.innerWidth <= CONFIG.MOBILE_BREAKPOINT;
      const statsWidth = isMobile
        ? window.innerWidth * CONFIG.STATS_MOBILE_WIDTH_PCT
        : 250;
      const statsHeight = isMobile
        ? window.innerHeight * CONFIG.STATS_MOBILE_HEIGHT_PCT
        : 200;
      const statsFontSize = isMobile ? 14 : 12;

      this.statsCanvas.width = statsWidth;
      this.statsCanvas.height = statsHeight;
      this.statsCanvas.style.position = "absolute";
      this.statsCanvas.style.top = isMobile ? "auto" : `${TOP_BAR_OFFSET}px`;
      this.statsCanvas.style.right = isMobile ? "auto" : "10px";
      this.statsCanvas.style.bottom = isMobile ? "10px" : "auto";
      this.statsCanvas.style.left = isMobile ? "5%" : "auto";
      this.statsCanvas.style.transform = isMobile ? "translateX(-50%)" : "none";
      this.statsCanvas.style.background = "rgba(0,0,0,0.4)";
      this.statsCanvas.style.borderRadius = isMobile ? "12px" : "8px";
      this.statsCanvas.style.padding = isMobile ? "15px" : "10px";
      this.statsCanvas.style.fontFamily = "sans-serif";
      this.statsCanvas.style.fontSize = `${statsFontSize}px`;
      this.statsCanvas.style.color = "white";
      this.statsCanvas.style.textAlign = isMobile ? "center" : "left";

      ctx.clearRect(0, 0, this.statsCanvas.width, this.statsCanvas.height);

      let y = 20;
      ctx.fillStyle = COLORS.STATS_TITLE;
      ctx.font = `bold ${statsFontSize + 2}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("RPSLS Stats", this.statsCanvas.width / 2, y);
      y += 25;

      ctx.fillStyle = COLORS.STATS_TEXT;
      ctx.font = `${statsFontSize}px sans-serif`;
      for (const type of TYPES) {
        const data = stats[type];
        const health =
          data && typeof data.avgHealth !== "undefined"
            ? (data.avgHealth * 100).toFixed(1)
            : "0.0";
        ctx.fillText(
          `${SYMBOLS[type]} ${type}: ${data.count} (${health}% health)`,
          this.statsCanvas.width / 2,
          y,
        );
        y += 18;
      }

      ctx.fillStyle = COLORS.ND_FILTER_COLOR;
      ctx.fillRect(0, 0, this.statsCanvas.width, this.statsCanvas.height);
    } catch (error) {
      console.warn("Error updating UI:", error);
    }
  }

  /**
   * @method drawGraph
   * @param {Simulation} sim - The simulation
   */
  drawGraph(sim) {
    const ctx = this.graphCtx;
    if (!ctx) return;

    try {
      const dims = this.calculateDimensions(sim);

      this.graphCanvas.width = dims.baseWidth;
      this.graphCanvas.height = dims.baseHeight;
      this.graphCanvas.style.position = "absolute";
      this.graphCanvas.style.top = `${TOP_BAR_OFFSET}px`;
      this.graphCanvas.style.left = dims.isMobile ? "2.5%" : "10px";
      this.graphCanvas.style.background = `rgba(0,0,0,0.4)`;
      this.graphCanvas.style.borderRadius = dims.isMobile ? "8px" : "4px";
      this.graphCanvas.style.padding = "5px";

      ctx.clearRect(0, 0, this.graphCanvas.width, this.graphCanvas.height);

      // Axes (oscilloscope style)
      ctx.strokeStyle = COLORS.AXIS_COLOR;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(dims.xStart, dims.yStart);
      ctx.lineTo(dims.xStart, dims.yStart + dims.graphHeight);
      ctx.lineTo(dims.xStart + dims.graphWidth, dims.yStart + dims.graphHeight);
      ctx.stroke();

      // Traces
      const lastPoints = {};
      for (const type of TYPES) {
        const history = sim.typeHistory[type];
        if (!history || history.length < 2) continue;

        const typeColor = COLORS.GRAPH_LINE_COLORS[type];
        ctx.strokeStyle = typeColor;
        ctx.lineWidth = dims.isMobile ? 2 : 1.5;
        ctx.shadowColor = typeColor;
        ctx.shadowBlur = CONFIG.GRAPH_GLOW_BLUR;
        ctx.beginPath();

        for (let i = 0; i < history.length; i++) {
          const point = history[i];
          if (!point) continue;

          const timeOffset = sim.currentTime - point.time;
          const x =
            dims.xStart +
            (CONFIG.TIME_WINDOW_SECONDS - timeOffset) * dims.timeScale;
          const y =
            dims.yStart +
            dims.graphHeight -
            ((point.value - dims.minY) / dims.yRange) * dims.graphHeight;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }

          if (i === history.length - 1) {
            lastPoints[type] = { y };
          }
        }

        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Current value icons
      ctx.font = `${dims.iconSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const type of TYPES) {
        if (lastPoints[type]) {
          ctx.fillStyle = COLORS.GRAPH_LINE_COLORS[type];
          ctx.fillText(SYMBOLS[type], dims.iconX, lastPoints[type].y);
        }
      }

      // Time window label
      ctx.fillStyle = COLORS.AXIS_COLOR;
      ctx.font = `${dims.fontSize}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        "1 min window",
        dims.xStart + dims.graphWidth / 2,
        dims.yStart + dims.graphHeight + 15,
      );

      // ND-filter overlay
      ctx.fillStyle = COLORS.ND_FILTER_COLOR;
      ctx.fillRect(0, 0, this.graphCanvas.width, this.graphCanvas.height);
    } catch (error) {
      console.warn("Error drawing graph:", error);
    }
  }

  /**
   * @method calculateDimensions
   * @param {Simulation} sim - The simulation
   * @returns {Object} Responsive layout dimensions for the graph
   */
  calculateDimensions(sim) {
    const isMobile = window.innerWidth <= CONFIG.MOBILE_BREAKPOINT;
    const isVerySmall = window.innerWidth <= CONFIG.VERY_SMALL_BREAKPOINT;

    const baseWidth = isMobile
      ? window.innerWidth * CONFIG.GRAPH_MOBILE_WIDTH_PCT
      : 450;
    const baseHeight = isVerySmall
      ? window.innerHeight * CONFIG.GRAPH_VERY_SMALL_HEIGHT_PCT
      : isMobile
        ? window.innerHeight * CONFIG.GRAPH_MOBILE_HEIGHT_PCT
        : window.innerHeight * CONFIG.GRAPH_DESKTOP_HEIGHT_PCT;

    const graphWidth = baseWidth - (isMobile ? 20 : 70);
    const graphHeight = baseHeight - 40;

    const xStart = 10;
    const yStart = 20;
    const iconX = isMobile ? xStart + graphWidth + 5 : xStart + graphWidth + 10;

    const iconSize = isVerySmall
      ? CONFIG.ICON_VERY_SMALL_SIZE
      : isMobile
        ? CONFIG.ICON_MOBILE_SIZE
        : CONFIG.ICON_DESKTOP_SIZE;
    const fontSize = isVerySmall
      ? CONFIG.FONT_VERY_SMALL_SIZE
      : isMobile
        ? CONFIG.FONT_MOBILE_SIZE
        : CONFIG.FONT_DESKTOP_SIZE;

    const timeScale = graphWidth / CONFIG.TIME_WINDOW_SECONDS;

    let maxY = CONFIG.GRAPH_DEFAULT_MAX_Y;
    let minY = 0;
    for (const type of TYPES) {
      const history = sim.typeHistory[type];
      for (const point of history) {
        if (point && typeof point.value === "number") {
          maxY = Math.max(maxY, point.value);
          minY = Math.min(minY, point.value);
        }
      }
    }

    const yRange = Math.max(1, maxY - minY);

    return {
      baseWidth,
      baseHeight,
      graphWidth,
      graphHeight,
      xStart,
      yStart,
      iconX,
      iconSize,
      fontSize,
      timeScale,
      maxY,
      minY,
      yRange,
      isMobile,
      isVerySmall,
    };
  }
}
export { SimulationUI };
