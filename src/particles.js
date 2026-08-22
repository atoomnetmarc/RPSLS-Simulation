import { CONFIG } from "./config.js";

/**
 * @class Particle
 * @description Pure-logic particle for visual effects. Position, velocity,
 * color, size and lifespan only — rendering is done by the active renderer.
 */
class Particle {
  constructor(x, y, vx, vy, color, size, life, type = "spark") {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = Math.max(0.5, size);
    this.life = life;
    this.maxLife = life;
    this.type = type;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    if (this.type === "spark" || this.type === "explosion") {
      this.vy += CONFIG.PARTICLE_GRAVITY;
    }

    this.vx *= CONFIG.PARTICLE_FRICTION;
    this.vy *= CONFIG.PARTICLE_FRICTION;

    this.life--;
  }

  isDead() {
    return this.life <= 0;
  }
}

/**
 * @class ParticleManager
 * @description Manages all effect particles (pure logic, no rendering).
 */
class ParticleManager {
  constructor() {
    this.particles = [];
    this.maxParticles = CONFIG.PARTICLE_LIMIT;
  }

  spawnCollisionSparks(x, y, color1, color2) {
    const count = CONFIG.COLLISION_SPARK_COUNT;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 2 + Math.random() * 2;
      const color = Math.random() > 0.5 ? color1 : color2;
      const size = 2 + Math.random() * 2;
      const life = 20 + Math.floor(Math.random() * 10);

      this.addParticle(
        new Particle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          color,
          size,
          life,
          "spark",
        ),
      );
    }
  }

  spawnConversionRing(x, y, fromColor, toColor) {
    const ringCount = 8;
    for (let i = 0; i < ringCount; i++) {
      const angle = (Math.PI * 2 * i) / ringCount;
      const speed = CONFIG.CONVERSION_RING_SPEED;
      const life = 25;
      const color = i % 2 === 0 ? fromColor : toColor;

      this.addParticle(
        new Particle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          color,
          3,
          life,
          "ring",
        ),
      );
    }

    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 2;
      const color = Math.random() > 0.5 ? fromColor : toColor;

      this.addParticle(
        new Particle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          color,
          2,
          20,
          "spark",
        ),
      );
    }
  }

  spawnDeathEffect(x, y, color) {
    const count = CONFIG.DEATH_PARTICLE_COUNT;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 20 + Math.random() * 30;
      const startX = x + Math.cos(angle) * distance;
      const startY = y + Math.sin(angle) * distance;

      const speed = 1 + Math.random() * 2;
      const life = 30 + Math.floor(Math.random() * 15);
      const size = 3 + Math.random() * 2;

      this.addParticle(
        new Particle(
          startX,
          startY,
          -Math.cos(angle) * speed,
          -Math.sin(angle) * speed,
          color,
          size,
          life,
          "explosion",
        ),
      );
    }
  }

  spawnSpawnEffect(x, y, color) {
    const count = CONFIG.SPAWN_PARTICLE_COUNT;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 2 + Math.random() * 2;
      const life = 20 + Math.floor(Math.random() * 10);
      const size = 2 + Math.random() * 2;

      this.addParticle(
        new Particle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          color,
          size,
          life,
          "spark",
        ),
      );
    }
  }

  addParticle(particle) {
    if (this.particles.length < this.maxParticles) {
      this.particles.push(particle);
    }
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (this.particles[i].isDead()) {
        this.particles.splice(i, 1);
      }
    }
  }

  clear() {
    this.particles = [];
  }
}
export { Particle, ParticleManager };
