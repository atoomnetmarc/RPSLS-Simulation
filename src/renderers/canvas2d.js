import { COLORS, CONFIG, SYMBOLS, groupColor } from "../config.js";

/**
 * @file renderer-canvas2d.js
 * @description Canvas2D renderer implementing the Renderer interface.
 * Draws the simulation state (entities, trails, group links, particles)
 * onto a 2D canvas. Pure presentation — contains no game logic.
 *
 * Renderer interface:
 *   init()                 - async setup
 *   render(simulation)     - draw one frame of the given simulation
 *   resize(width, height)  - notify renderer of new world dimensions
 *   destroy()              - clean up all resources
 */
class Canvas2DRenderer {
  /**
   * @constructor
   * @param {HTMLCanvasElement} canvas - The simulation canvas to draw on
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.name = "canvas2d";
  }

  async init() {
    this.resize(window.innerWidth, window.innerHeight);
    // Start from a clean slate: an old bitmap would show stale entity
    // positions for one frame after switching engines.
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  resize(width, height) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  /**
   * @method render
   * @param {Simulation} sim - The simulation state to draw
   */
  render(sim) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawGroupLinks(sim);
    for (const entity of sim.entities) {
      this.drawEntity(ctx, entity);
    }
    for (const particle of sim.particleManager.particles) {
      this.drawParticle(ctx, particle);
    }
  }

  /**
   * @method drawGroupLinks
   * @param {Simulation} sim - Simulation state
   * @description Draws connection lines between members of the same group.
   */
  drawGroupLinks(sim) {
    const ctx = this.ctx;
    const groups = {};
    for (const entity of sim.entities) {
      const key = `${entity.type}_${entity.groupId}`;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(entity);
    }

    const minDist = 1.5 * CONFIG.HITBOX_RADIUS;

    for (const groupKey in groups) {
      const group = groups[groupKey];
      if (group.length < 2) continue;

      const color = groupColor(parseInt(groupKey.split("_")[1]));
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.6;

      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const e1 = group[i];
          const e2 = group[j];
          const dx = e1.x - e2.x;
          const dy = e1.y - e2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > minDist && dist < CONFIG.MAX_ATTRACT_DIST) {
            const thicknessMultiplier =
              1 + 1 * (1 - dist / CONFIG.MAX_ATTRACT_DIST);
            ctx.lineWidth = 0.5 * thicknessMultiplier;

            ctx.beginPath();
            ctx.moveTo(e1.x, e1.y);
            ctx.lineTo(e2.x, e2.y);
            ctx.stroke();
          }
        }
      }
    }
    ctx.globalAlpha = 1.0;
    ctx.lineWidth = 1;
  }

  /**
   * @method drawEntity
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Entity} entity - Entity to draw
   */
  drawEntity(ctx, entity) {
    this.drawTrail(ctx, entity);

    const healthRatio = Math.max(
      0,
      Math.min(1, (entity.maxAge - entity.age) / entity.maxAge),
    );

    ctx.save();
    const hue = (entity.groupId * 137) % 360;
    ctx.shadowColor = `hsla(${hue}, 80%, 50%, 0.5)`;
    ctx.shadowBlur = 16;
    ctx.fillStyle = `hsla(${hue}, 80%, 50%, 0.2)`;
    ctx.beginPath();
    ctx.arc(entity.x, entity.y, CONFIG.HITBOX_RADIUS + 8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();

    ctx.globalAlpha = 1.0;
    ctx.font = "30px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(SYMBOLS[entity.type], entity.x, entity.y);

    ctx.save();
    const barWidth = 40;
    const barHeight = 6;
    const barX = entity.x - barWidth / 2;
    const barY = entity.y - CONFIG.ENTITY_RADIUS - 4;

    let healthColor;
    if (healthRatio > 0.5) {
      healthColor = COLORS.HEALTH_BAR_GREEN;
    } else if (healthRatio > 0.25) {
      healthColor = COLORS.HEALTH_BAR_YELLOW;
    } else {
      healthColor = COLORS.HEALTH_BAR_RED;
    }

    ctx.fillStyle = healthColor;
    ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight);

    ctx.strokeStyle = COLORS.HEALTH_BAR_BACKGROUND;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    ctx.restore();
  }

  /**
   * @method drawTrail
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Entity} entity - Entity whose trail to draw
   */
  drawTrail(ctx, entity) {
    if (entity.trail.length < 2) return;

    const hue = (entity.groupId * 137) % 360;
    ctx.save();

    for (let i = 0; i < entity.trail.length - 1; i++) {
      const alpha = (1 - i / entity.trail.length) * 0.3;
      const size = CONFIG.ENTITY_RADIUS * 0.5 * (1 - i / entity.trail.length);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = `hsl(${hue}, 80%, 50%)`;
      ctx.beginPath();
      ctx.arc(
        entity.trail[i].x,
        entity.trail[i].y,
        Math.max(1, size),
        0,
        2 * Math.PI,
      );
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * @method drawParticle
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Particle} particle - Particle to draw
   */
  drawParticle(ctx, particle) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    const currentSize = particle.size * alpha;

    if (currentSize < 0.5) return;

    ctx.save();
    ctx.globalAlpha = alpha;

    if (particle.type === "ring") {
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = Math.max(1, 2 * alpha);
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, Math.max(1, currentSize * 10), 0, 2 * Math.PI);
      ctx.stroke();
    } else {
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 4;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, Math.max(0.5, currentSize), 0, 2 * Math.PI);
      ctx.fill();
    }

    ctx.restore();
  }

  destroy() {
    // Nothing to clean up for Canvas2D
  }
}
export { Canvas2DRenderer };
