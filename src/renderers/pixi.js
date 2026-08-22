import { CONFIG } from "../config.js";

/**
 * @file renderer-pixi.js
 * @description PixiJS v8 (WebGL/WebGPU) renderer implementing the Renderer interface.
 *
 * Synthwave look & feel — everything Canvas 2D cannot (easily) do:
 *   - GPU bloom: pulsing halos rendered through a BlurFilter with additive blending
 *   - Neon VECTOR icons instead of emoji: stroked Graphics shapes per RPSLS type
 *   - Synthwave background: retro sun + scrolling perspective grid
 *   - Motion-blur trails via a RenderTexture that is faded each frame (the
 *     previous frame bleeds through, creating filmic smear trails)
 *   - Additive blend particles in ParticleContainers (single draw call)
 *
 * Pure presentation — contains no game logic.
 * Requires the PixiJS v8 IIFE build (global `PIXI`) to be loaded first.
 */
class PixiRenderer {
  /**
   * @constructor
   * @param {HTMLElement} container - DOM element the Pixi canvas is appended to
   */
  constructor(container) {
    this.container = container;
    this.app = null;
    this.name = "pixi";

    // Pools of display objects keyed by simulation object reference
    this.entityViews = new Map(); // Entity -> Container
    this.ringViews = []; // ring-type particles
    this.entityPool = [];
  }

  async init() {
    this.app = new PIXI.Application();
    await this.app.init({
      resizeTo: window,
      // Synthwave night sky
      background: "#0d0221",
      backgroundAlpha: 1,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });
    this.container.appendChild(this.app.canvas);
    this.attached = true;

    // Guard against GPU context loss: prevent default so Pixi can restore
    this.app.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      console.warn("PixiJS WebGL context lost — attempting restoration");
    });
    this.app.canvas.addEventListener("webglcontextrestored", () => {
      console.info("PixiJS WebGL context restored");
    });

    this.buildTextures();
    this.buildScene();
    this.clearTrailBuffer();
  }

  /**
   * @method clearTrailBuffer
   * @description Wipes the motion-blur RenderTexture. Without this, switching
   * back to Pixi shows a brief flash of stale trails from the previous session.
   */
  clearTrailBuffer() {
    if (this.app && this.trailRT) {
      this.app.renderer.render({
        container: new PIXI.Container(),
        target: this.trailRT,
        clear: true,
      });
    }
  }

  /**
   * @method attach
   * @description Re-attaches an existing Pixi application to the DOM after
   * the renderer was detached (engine switched away and back).
   */
  attach() {
    if (!this.attached) {
      this.container.appendChild(this.app.canvas);
      this.attached = true;
      this.clearTrailBuffer();
    }
  }

  /**
   * @method detach
   * @description Removes the Pixi canvas from the DOM WITHOUT destroying the
   * WebGL context, so switching engines back is instant and does not create
   * a new context (browsers limit the number of live WebGL contexts).
   */
  detach() {
    if (this.attached && this.app && this.app.canvas.parentNode) {
      this.app.canvas.parentNode.removeChild(this.app.canvas);
      this.attached = false;
    }
  }

  buildTextures() {
    // Small soft dot for spark/explosion particles
    const dot = new PIXI.Graphics().circle(0, 0, 8).fill(0xffffff);
    this.dotTexture = this.app.renderer.generateTexture(dot);
    dot.destroy();

    // Ring outline for conversion-ring particles
    const ring = new PIXI.Graphics()
      .circle(0, 0, 30)
      .stroke({ width: 4, color: 0xffffff });
    this.ringTexture = this.app.renderer.generateTexture(ring);
    ring.destroy();
  }

  buildScene() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Motion-blur trail buffer: previous frames bleed through and are faded
    // each frame using an 'erase' blend rect — filmic smear trails.
    this.trailRT = PIXI.RenderTexture.create({ width: w, height: h });
    this.trailSprite = new PIXI.Sprite(this.trailRT);
    this.trailSprite.blendMode = "add";

    // Fade rect used to erase part of the trail buffer every frame
    this.trailFadeRect = new PIXI.Graphics()
      .rect(0, 0, w, h)
      .fill({ color: 0x000000, alpha: 0.12 });
    this.trailFadeRect.blendMode = "erase";

    // Source graphics rendered INTO the trail buffer each frame
    this.trailDrawGraphics = new PIXI.Graphics();

    // Bloom layer: blurred by the GPU and added on top — classic neon glow
    this.glowGraphics = new PIXI.Graphics();
    this.glowLayer = new PIXI.Container();
    this.glowLayer.addChild(this.glowGraphics);
    this.glowLayer.filters = [new PIXI.BlurFilter({ strength: 12, quality: 2 })];
    this.glowLayer.blendMode = "add";

    this.linkGraphics = new PIXI.Graphics();
    this.linkGraphics.blendMode = "add";
    this.trailGraphics = new PIXI.Graphics();
    this.trailGraphics.blendMode = "add";

    this.entityLayer = new PIXI.Container();

    // Two particle containers: dots (spark/explosion) and rings,
    // so each container shares a single base texture as required.
    this.dotParticles = new PIXI.ParticleContainer({
      texture: this.dotTexture,
      boundsArea: new PIXI.Rectangle(0, 0, w, h),
      dynamicProperties: { position: true, rotation: false, color: true },
    });
    this.ringParticles = new PIXI.ParticleContainer({
      texture: this.ringTexture,
      boundsArea: new PIXI.Rectangle(0, 0, w, h),
      dynamicProperties: { position: true, rotation: false, color: true },
    });
    this.dotParticles.blendMode = "add";
    this.ringParticles.blendMode = "add";

    this.app.stage.addChild(
      this.trailSprite,
      this.glowLayer,
      this.linkGraphics,
      this.trailGraphics,
      this.entityLayer,
      this.dotParticles,
      this.ringParticles,
    );
  }

  resize() {
    if (!this.app) return;
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Recreate the motion-blur buffer at the new size
    if (this.trailRT) {
      this.trailSprite.destroy();
      this.trailRT.destroy(true);
      this.trailRT = PIXI.RenderTexture.create({ width: w, height: h });
      this.trailSprite = new PIXI.Sprite(this.trailRT);
      this.trailSprite.blendMode = "add";
      this.app.stage.addChildAt(this.trailSprite, 0);
    }
    this.trailFadeRect.clear();
    this.trailFadeRect.rect(0, 0, w, h).fill({ color: 0x000000, alpha: 0.12 });

    this.dotParticles.boundsArea = new PIXI.Rectangle(0, 0, w, h);
    this.ringParticles.boundsArea = new PIXI.Rectangle(0, 0, w, h);
  }

  /**
   * @method render
   * @param {Simulation} sim - The simulation state to draw
   */
  render(sim) {
    this.syncMotionBlurTrails(sim);
    this.syncGlow(sim);
    this.syncLinks(sim);
    this.syncEntities(sim);
    this.syncParticles(sim);
  }

  /**
   * @method pulseColor
   * @param {number} groupId - Group identifier
   * @param {number} time - Simulation time in seconds
   * @returns {number} Hue-shifted, saturated neon color for the group
   */
  pulseColor(groupId, time) {
    const baseHue = (groupId * 137) % 360;
    const hue = (baseHue + time * 40) % 360;
    return hslToNumber(hue, 100, 60);
  }

  /**
   * @method syncMotionBlurTrails
   * @param {Simulation} sim - Simulation state
   * @description RenderTexture motion blur: fade the previous frame slightly
   * (erase blend), then stamp the current trail positions into the buffer.
   * Old positions linger and dim over several frames — smooth smear trails.
   */
  syncMotionBlurTrails(sim) {
    const renderer = this.app.renderer;

    // 1. Fade the existing buffer content
    renderer.render({
      container: this.trailFadeRect,
      target: this.trailRT,
      clear: false,
    });

    // 2. Stamp current trail dots into the buffer
    const g = this.trailDrawGraphics;
    g.clear();
    for (const entity of sim.entities) {
      const color = this.pulseColor(entity.groupId, sim.currentTime);
      for (let i = 0; i < entity.trail.length; i++) {
        const point = entity.trail[i];
        const size =
          CONFIG.ENTITY_RADIUS * 0.45 * (1 - i / entity.trail.length);
        g.circle(point.x, point.y, Math.max(1, size));
        g.fill({ color, alpha: 0.5 });
      }
    }
    renderer.render({
      container: g,
      target: this.trailRT,
      clear: false,
    });
    g.clear();
  }

  /**
   * @method syncGlow
   * @param {Simulation} sim - Simulation state
   * @description Draws pulsing neon halos into the blurred, additive bloom
   * layer, plus neon outlines of each entity icon for extra glow.
   */
  syncGlow(sim) {
    const g = this.glowGraphics;
    g.clear();
    const t = sim.currentTime;

    for (const entity of sim.entities) {
      const color = this.pulseColor(entity.groupId, t);
      const pulse = Math.sin(t * 3 + entity.groupId) * 3;
      const radius = CONFIG.HITBOX_RADIUS + 10 + pulse;

      g.circle(entity.x, entity.y, radius);
      g.fill({ color, alpha: 0.5 });

      // Icon outline also blooms
      drawTypeIcon(g, entity.type, entity.x, entity.y, 1.15);
      g.stroke({ width: 3, color, alpha: 0.9 });
    }
  }

  /**
   * @method syncLinks
   * @param {Simulation} sim - Simulation state
   */
  syncLinks(sim) {
    const g = this.linkGraphics;
    g.clear();

    const groups = {};
    for (const entity of sim.entities) {
      const key = `${entity.type}_${entity.groupId}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(entity);
    }

    const minDist = 1.5 * CONFIG.HITBOX_RADIUS;

    for (const groupKey in groups) {
      const group = groups[groupKey];
      if (group.length < 2) continue;

      const color = this.pulseColor(parseInt(groupKey.split("_")[1]), sim.currentTime);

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

            g.moveTo(e1.x, e1.y);
            g.lineTo(e2.x, e2.y);
            g.stroke({
              width: 0.8 * thicknessMultiplier,
              color,
              alpha: 0.7,
            });
          }
        }
      }
    }
  }

  /**
   * @method syncEntities
   * @param {Simulation} sim - Simulation state
   * @description Creates/reuses/destroys per-entity view containers so the
   * number of views always matches the number of entities.
   */
  syncEntities(sim) {
    const seen = new Set();

    for (const entity of sim.entities) {
      seen.add(entity);
      let view = this.entityViews.get(entity);
      if (!view) {
        view = this.acquireEntityView(entity);
      }
      this.updateEntityView(view, entity);
    }

    for (const [entity, view] of this.entityViews) {
      if (!seen.has(entity)) {
        this.releaseEntityView(entity, view);
      }
    }
  }

  acquireEntityView(entity) {
    let view = this.entityPool.pop();
    if (!view) {
      view = new PIXI.Container();

      // Neon vector icon (redrawn only when the type changes)
      view.icon = new PIXI.Graphics();
      view.addChild(view.icon);

      // Health bar (redrawn every frame)
      view.healthBar = new PIXI.Graphics();
      view.addChild(view.healthBar);
    }

    view.visible = true;
    this.entityLayer.addChild(view);
    this.entityViews.set(entity, view);
    return view;
  }

  releaseEntityView(entity, view) {
    this.entityViews.delete(entity);
    this.entityLayer.removeChild(view);
    view.visible = false;
    this.entityPool.push(view);
  }

  updateEntityView(view, entity) {
    view.position.set(entity.x, entity.y);

    // Redraw the vector icon only when the type changed — entities can
    // CONVERT mid-game (RPSLS prey becomes the hunter's type).
    if (view.iconType !== entity.type) {
      view.iconType = entity.type;
      view.icon.clear();
      drawTypeIcon(view.icon, entity.type, 0, 0, 1);
      view.icon.stroke({ width: 2.5, color: 0xffffff, alpha: 1 });
    }

    const healthRatio = Math.max(
      0,
      Math.min(1, (entity.maxAge - entity.age) / entity.maxAge),
    );

    let healthColor;
    if (healthRatio > 0.5) {
      healthColor = 0x00ff00;
    } else if (healthRatio > 0.25) {
      healthColor = 0xffff00;
    } else {
      healthColor = 0xff0000;
    }

    const barWidth = 40;
    const barHeight = 6;
    const barX = -barWidth / 2;
    const barY = -CONFIG.ENTITY_RADIUS - 4;

    const bar = view.healthBar;
    bar.clear();
    bar.rect(barX, barY, barWidth * healthRatio, barHeight);
    bar.fill({ color: healthColor, alpha: 0.5 });
    bar.rect(barX, barY, barWidth, barHeight);
    bar.stroke({ width: 1, color: 0xffffff, alpha: 0.5 });
  }

  /**
   * @method syncParticles
   * @param {Simulation} sim - Simulation state
   * @description Mirrors the simulation's particle list into the two
   * ParticleContainers using pooled Particle instances.
   */
  syncParticles(sim) {
    const particles = sim.particleManager.particles;

    let dotIndex = 0;
    let ringIndex = 0;

    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      const isRing = p.type === "ring";
      const list = isRing ? this.ringViews : this.dotViewsList();
      const pc = isRing ? this.ringParticles : this.dotParticles;
      const index = isRing ? ringIndex++ : dotIndex++;

      let view = list[index];
      if (!view) {
        view = new PIXI.Particle({
          texture: isRing ? this.ringTexture : this.dotTexture,
          anchorX: 0.5,
          anchorY: 0.5,
        });
        pc.addParticle(view);
        list.push(view);
      }

      view.x = p.x;
      view.y = p.y;
      view.alpha = alpha;
      view.tint = cssColorToNumber(p.color);

      if (isRing) {
        const scale = Math.max(1, p.size * alpha * 10) / 30; // texture radius = 30
        view.scaleX = scale;
        view.scaleY = scale;
      } else {
        const scale = Math.max(0.06, p.size * alpha) / 8; // texture radius = 8
        view.scaleX = scale;
        view.scaleY = scale;
      }
    }

    this.hideSurplus(this.dotViewsList(), dotIndex);
    this.hideSurplus(this.ringViews, ringIndex);
  }

  dotViewsList() {
    if (!this._dotViews) this._dotViews = [];
    return this._dotViews;
  }

  hideSurplus(list, activeCount) {
    for (let i = activeCount; i < list.length; i++) {
      list[i].alpha = 0;
    }
  }

  destroy() {
    this.detach();
    if (this.app) {
      this.app.destroy({ releaseGlobalResources: true }, { children: true });
      this.app = null;
    }
    this.entityViews.clear();
    this.entityPool.length = 0;
    this._dotViews = [];
    this.ringViews = [];
  }
}

/**
 * @function drawTypeIcon
 * @param {PIXI.Graphics} g - Graphics to draw into
 * @param {string} type - RPSLS type
 * @param {number} x - Center X
 * @param {number} y - Center Y
 * @param {number} s - Scale factor
 * @description Traces a refined, recognizable vector glyph for each RPSLS
 * type as path data only (stroke/fill is applied by the caller):
 *   rock: faceted boulder | paper: sheet with fold + text lines |
 *   scissors: crossed blades with pivot + handle rings |
 *   lizard: gecko with 4 legs and curled tail | spock: parted-finger salute
 */
function drawTypeIcon(g, type, x, y, s = 1) {
  const px = (vx) => x + vx * s;
  const py = (vy) => y + vy * s;

  switch (type) {
    case "rock": {
      // Boulder outline...
      g.moveTo(px(-17), py(-4));
      g.lineTo(px(-10), py(-14));
      g.lineTo(px(2), py(-17));
      g.lineTo(px(13), py(-11));
      g.lineTo(px(17), py(0));
      g.lineTo(px(12), py(12));
      g.lineTo(px(-2), py(16));
      g.lineTo(px(-13), py(9));
      g.closePath();
      // ...with facet lines for a chiseled look
      g.moveTo(px(-10), py(-14));
      g.lineTo(px(-3), py(-3));
      g.lineTo(px(13), py(-11));
      g.moveTo(px(-3), py(-3));
      g.lineTo(px(-2), py(16));
      g.moveTo(px(-3), py(-3));
      g.lineTo(px(-13), py(9));
      break;
    }
    case "paper": {
      // Sheet outline with folded top-right corner...
      g.moveTo(px(-12), py(-17));
      g.lineTo(px(6), py(-17));
      g.lineTo(px(14), py(-9));
      g.lineTo(px(14), py(17));
      g.lineTo(px(-12), py(17));
      g.closePath();
      // ...the fold itself...
      g.moveTo(px(6), py(-17));
      g.lineTo(px(6), py(-9));
      g.lineTo(px(14), py(-9));
      // ...and a few text lines
      g.moveTo(px(-7), py(-2));
      g.lineTo(px(9), py(-2));
      g.moveTo(px(-7), py(3));
      g.lineTo(px(9), py(3));
      g.moveTo(px(-7), py(8));
      g.lineTo(px(4), py(8));
      break;
    }
    case "scissors": {
      // Two blades crossing at a pivot screw...
      g.moveTo(px(-14), py(-14));
      g.lineTo(px(2), py(2));
      g.moveTo(px(14), py(-14));
      g.lineTo(px(2), py(2));
      g.circle(px(2), py(2), 2 * s);
      // ...short handles ending in finger rings
      g.moveTo(px(2), py(2));
      g.lineTo(px(8), py(12));
      g.moveTo(px(2), py(2));
      g.lineTo(px(-8), py(12));
      g.circle(px(11), py(16), 4.5 * s);
      g.circle(px(-11), py(16), 4.5 * s);
      break;
    }
    case "lizard": {
      // Head...
      g.circle(px(13), py(-7), 4 * s);
      // ...arched body flowing into a curled tail...
      g.moveTo(px(10), py(-4));
      g.quadraticCurveTo(px(0), py(-9), px(-6), py(-2));
      g.quadraticCurveTo(px(-12), py(4), px(-16), py(10));
      g.quadraticCurveTo(px(-20), py(16), px(-14), py(16));
      g.quadraticCurveTo(px(-9), py(16), px(-13), py(12));
      // ...four bent legs
      g.moveTo(px(3), py(-4));
      g.lineTo(px(7), py(4));
      g.moveTo(px(3), py(-4));
      g.lineTo(px(-1), py(5));
      g.moveTo(px(-7), py(0));
      g.lineTo(px(-3), py(8));
      g.moveTo(px(-7), py(0));
      g.lineTo(px(-11), py(8));
      break;
    }
    case "spock": {
      // Palm...
      g.moveTo(px(-10), py(2));
      g.lineTo(px(-10), py(13));
      g.lineTo(px(10), py(13));
      g.lineTo(px(10), py(2));
      // ...four splayed fingers in two parted pairs (the "V")...
      g.moveTo(px(-8), py(2));
      g.lineTo(px(-11), py(-14));
      g.moveTo(px(-4), py(2));
      g.lineTo(px(-5), py(-17));
      g.moveTo(px(4), py(2));
      g.lineTo(px(5), py(-17));
      g.moveTo(px(8), py(2));
      g.lineTo(px(11), py(-14));
      // ...and the thumb
      g.moveTo(px(-10), py(6));
      g.lineTo(px(-17), py(-3));
      break;
    }
  }
}

/**
 * @function pixiGroupColor
 * @param {number} groupId - Group identifier
 * @returns {number} Numeric RGB color for Pixi tinting
 */
function pixiGroupColor(groupId) {
  return hslToNumber((groupId * 137) % 360, 80, 50);
}

/**
 * @function hslToNumber
 * @param {number} h - Hue (0-360)
 * @param {number} s - Saturation percentage
 * @param {number} l - Lightness percentage
 * @returns {number} Numeric RGB value (0xRRGGBB)
 */
function hslToNumber(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const r = Math.round(f(0) * 255);
  const g = Math.round(f(8) * 255);
  const b = Math.round(f(4) * 255);
  return (r << 16) | (g << 8) | b;
}

/**
 * @function cssColorToNumber
 * @param {string} cssColor - CSS color string ("hsl(...)", "#rgb", ...)
 * @returns {number} Numeric RGB value (0xRRGGBB)
 */
function cssColorToNumber(cssColor) {
  if (cssColor.startsWith("hsl")) {
    const match = cssColor.match(/hsl\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%\s*\)/);
    if (match) {
      return hslToNumber(
        parseFloat(match[1]),
        parseFloat(match[2]),
        parseFloat(match[3]),
      );
    }
    return 0xffffff;
  }
  if (cssColor.startsWith("#")) {
    return parseInt(cssColor.slice(1), 16);
  }
  return 0xffffff;
}
export { PixiRenderer };
