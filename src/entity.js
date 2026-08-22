import { CONFIG } from "./config.js";

/**
 * @class Entity
 * @description Pure-logic RPSLS entity. Knows nothing about rendering;
 * renderers read its public state (x, y, type, groupId, age, maxAge, trail).
 */
class Entity {
  constructor(x, y, vx, vy, type, groupId) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.type = type;
    this.groupId = groupId;
    this.age = 0;
    this.maxAge = CONFIG.MAX_AGE_SECONDS * CONFIG.FPS;
    this.lastDamageFrame = -Infinity;
    this.trail = [];
  }

  /**
   * @method update
   * @param {Simulation} sim - The owning simulation (provides world bounds)
   */
  update(sim) {
    const worldWidth = sim.width;
    const worldHeight = sim.height;

    this.x = Math.max(
      CONFIG.ENTITY_RADIUS,
      Math.min(worldWidth - CONFIG.ENTITY_RADIUS, this.x + this.vx),
    );
    this.y = Math.max(
      CONFIG.ENTITY_RADIUS,
      Math.min(worldHeight - CONFIG.ENTITY_RADIUS, this.y + this.vy),
    );

    if (this.x < CONFIG.EDGE_MARGIN)
      this.vx = Math.min(this.vx + CONFIG.EDGE_FORCE, CONFIG.MAX_SPEED);
    else if (this.x > worldWidth - CONFIG.EDGE_MARGIN)
      this.vx = Math.max(this.vx - CONFIG.EDGE_FORCE, -CONFIG.MAX_SPEED);
    if (this.y < CONFIG.EDGE_MARGIN)
      this.vy = Math.min(this.vy + CONFIG.EDGE_FORCE, CONFIG.MAX_SPEED);
    else if (this.y > worldHeight - CONFIG.EDGE_MARGIN)
      this.vy = Math.max(this.vy - CONFIG.EDGE_FORCE, -CONFIG.MAX_SPEED);

    this.x = Math.max(
      CONFIG.ENTITY_RADIUS,
      Math.min(worldWidth - CONFIG.ENTITY_RADIUS, this.x),
    );
    this.y = Math.max(
      CONFIG.ENTITY_RADIUS,
      Math.min(worldHeight - CONFIG.ENTITY_RADIUS, this.y),
    );

    let speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    speed = Math.max(0, speed);

    if (speed < CONFIG.TARGET_SPEED) {
      const scale = 1 + CONFIG.SPEED_ADJUST_FACTOR;
      this.vx = Math.max(
        -CONFIG.MAX_SPEED,
        Math.min(CONFIG.MAX_SPEED, this.vx * scale),
      );
      this.vy = Math.max(
        -CONFIG.MAX_SPEED,
        Math.min(CONFIG.MAX_SPEED, this.vy * scale),
      );
    } else if (speed > CONFIG.MAX_SPEED) {
      const scale = CONFIG.MAX_SPEED / speed;
      this.vx = Math.max(
        -CONFIG.MAX_SPEED,
        Math.min(CONFIG.MAX_SPEED, this.vx * scale),
      );
      this.vy = Math.max(
        -CONFIG.MAX_SPEED,
        Math.min(CONFIG.MAX_SPEED, this.vy * scale),
      );
    }

    this.age = Math.max(0, Math.min(this.age + 1, this.maxAge));

    this.updateTrail();
  }

  updateTrail() {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > CONFIG.TRAIL_LENGTH) {
      this.trail.pop();
    }
  }

  resetAge() {
    this.age = 0;
  }

  isDead() {
    return this.age >= this.maxAge;
  }
}
export { Entity };
