import { CONFIG, TYPES, beats, groupColor } from "./config.js";
import { ParticleManager } from "./particles.js";
import { Entity } from "./entity.js";
import { SpatialHash } from "./spatial-hash.js";

/**
 * @class Simulation
 * @description The complete headless simulation: entities, flocking,
 * collisions, RPSLS interactions, effect particles and statistics.
 * Completely independent of any rendering technology.
 */
class Simulation {
  /**
   * @constructor
   * @param {number} width - World width in pixels
   * @param {number} height - World height in pixels
   */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.entities = [];
    this.particleManager = new ParticleManager();
    this.frameCount = 0;
    this.nextGroupId = 1;
    this.typeHistory = {};
    for (const type of TYPES) {
      this.typeHistory[type] = [];
    }
    this.initEntities();
  }

  /** @returns {number} Current simulation time in seconds */
  get currentTime() {
    return this.frameCount / CONFIG.FPS;
  }

  /**
   * @method resize
   * @param {number} width - New world width
   * @param {number} height - New world height
   */
  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  initEntities() {
    this.entities = [];
    for (let i = 0; i < CONFIG.INITIAL_ENTITY_COUNT; i++) {
      const entity = this.spawnEntity();
      this.entities.push(entity);
      this.particleManager.spawnSpawnEffect(
        entity.x,
        entity.y,
        groupColor(entity.groupId),
      );
    }
  }

  spawnEntity() {
    const x =
      Math.random() * (this.width - 2 * CONFIG.ENTITY_RADIUS) +
      CONFIG.ENTITY_RADIUS;
    const y =
      Math.random() * (this.height - 2 * CONFIG.ENTITY_RADIUS) +
      CONFIG.ENTITY_RADIUS;
    const angle = Math.random() * 2 * Math.PI;
    const vx = Math.cos(angle) * CONFIG.INITIAL_SPEED;
    const vy = Math.sin(angle) * CONFIG.INITIAL_SPEED;
    const type = TYPES[Math.floor(Math.random() * TYPES.length)];

    const groupCounts = {};
    for (const e of this.entities) {
      if (e.type === type) {
        groupCounts[e.groupId] = (groupCounts[e.groupId] || 0) + 1;
      }
    }
    let groupId = null;
    for (const gid in groupCounts) {
      if (groupCounts[gid] < CONFIG.MIN_GROUP_SIZE_FOR_SPAWN) {
        groupId = parseInt(gid);
        break;
      }
    }
    if (groupId === null) {
      groupId = this.nextGroupId++;
    }

    return new Entity(x, y, vx, vy, type, groupId);
  }

  /**
   * @method step
   * @description Advances the simulation by exactly one frame.
   */
   step() {
     this.frameCount++;
     this.handleGroupSplitting();
     this.updatePositions();
 
     // Rebuild the spatial grid once per frame; all neighbor queries below
     // (flocking, collisions, health redistribution) reuse it.
     this.grid = new SpatialHash(CONFIG.MAX_ATTRACT_DIST);
     for (const entity of this.entities) {
       this.grid.insert(entity);
     }
 
     this.applyAlignmentAndAttraction();
     this.resolveCollisions();
     this.redistributeHealth();
     this.particleManager.update();
   }

  handleGroupSplitting() {
    const groupSizes = {};
    for (const e of this.entities) {
      if (!groupSizes[e.groupId]) groupSizes[e.groupId] = [];
      groupSizes[e.groupId].push(e);
    }
    for (const gid in groupSizes) {
      const group = groupSizes[gid];
      if (group.length > CONFIG.MAX_GROUP_SIZE) {
        const half = Math.ceil(group.length / 2);
        const newGroupId = this.nextGroupId++;
        for (let i = 0; i < half; i++) {
          group[i].groupId = newGroupId;
        }
      }
    }
  }

  updatePositions() {
    for (const entity of this.entities) {
      entity.update(this);
    }
  }

  applyAlignmentAndAttraction() {
    const entities = this.entities;
    for (let i = 0; i < entities.length; i++) {
      const e1 = entities[i];
     const neighbors = this.grid.queryCircle(e1.x, e1.y, CONFIG.ALIGN_RADIUS);

      let avgVx = 0;
      let avgVy = 0;
      let neighborCount = 0;

     for (const e2 of neighbors) {
       if (e1 === e2) continue;
        if (e1.type !== e2.type) continue;

        const dx = e1.x - e2.x;
        const dy = e1.y - e2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (e1.groupId === e2.groupId) {
          if (dist < CONFIG.ALIGN_RADIUS) {
            avgVx += e2.vx;
            avgVy += e2.vy;
            neighborCount++;
          }
        } else {
          if (dist < CONFIG.MAX_ATTRACT_DIST) {
            const nx = dx / dist;
            const ny = dy / dist;
            e1.vx += nx * CONFIG.ATTRACTION_FORCE;
            e1.vy += ny * CONFIG.ATTRACTION_FORCE;
          }
        }
      }

      if (neighborCount > 0) {
        avgVx /= neighborCount;
        avgVy /= neighborCount;

        e1.vx += (avgVx - e1.vx) * CONFIG.ALIGN_FACTOR;
        e1.vy += (avgVy - e1.vy) * CONFIG.ALIGN_FACTOR;
      }
    }
  }

  applyForceToEntity(entity, nx, ny, force) {
    entity.vx = Math.max(
      -CONFIG.MAX_SPEED,
      Math.min(CONFIG.MAX_SPEED, entity.vx + nx * force),
    );
    entity.vy = Math.max(
      -CONFIG.MAX_SPEED,
      Math.min(CONFIG.MAX_SPEED, entity.vy + ny * force),
    );
  }

  handleSameGroupForces(e1, e2, dist, nx, ny) {
    if (dist > 2 * CONFIG.HITBOX_RADIUS * 1.2 && dist < CONFIG.MAX_ATTRACT_DIST) {
      this.applyForceToEntity(e1, -nx, -ny, CONFIG.SAME_TYPE_ATTRACTION);
      this.applyForceToEntity(e2, nx, ny, CONFIG.SAME_TYPE_ATTRACTION);
    } else if (dist < 2 * CONFIG.HITBOX_RADIUS * 1.2) {
      this.applyForceToEntity(e1, nx, ny, CONFIG.REPULSION_FORCE);
      this.applyForceToEntity(e2, -nx, -ny, CONFIG.REPULSION_FORCE);
    }
  }

  handleDifferentGroupForces(e1, e2, dist, nx, ny) {
    if (dist < CONFIG.MAX_ATTRACT_DIST) {
      this.applyForceToEntity(e1, nx, ny, CONFIG.ATTRACTION_FORCE);
      this.applyForceToEntity(e2, -nx, -ny, CONFIG.ATTRACTION_FORCE);
    }
  }

  resolveOverlap(e1, e2, dist, nx, ny) {
    const minDist = 2 * CONFIG.HITBOX_RADIUS;
    if (dist < minDist) {
      const overlap = Math.min(minDist - dist, minDist * 0.5);
      const correctionX = (nx * overlap) / 2;
      const correctionY = (ny * overlap) / 2;
      e1.x = Math.max(
        CONFIG.ENTITY_RADIUS,
        Math.min(this.width - CONFIG.ENTITY_RADIUS, e1.x + correctionX),
      );
      e1.y = Math.max(
        CONFIG.ENTITY_RADIUS,
        Math.min(this.height - CONFIG.ENTITY_RADIUS, e1.y + correctionY),
      );
      e2.x = Math.max(
        CONFIG.ENTITY_RADIUS,
        Math.min(this.width - CONFIG.ENTITY_RADIUS, e2.x - correctionX),
      );
      e2.y = Math.max(
        CONFIG.ENTITY_RADIUS,
        Math.min(this.height - CONFIG.ENTITY_RADIUS, e2.y - correctionY),
      );
    }
  }

  handleSameTypeCollision(e1, e2) {
    if (e1.groupId !== e2.groupId) {
      if (
        this.frameCount > e1.lastDamageFrame + CONFIG.DAMAGE_COOLDOWN_FRAMES &&
        this.frameCount > e2.lastDamageFrame + CONFIG.DAMAGE_COOLDOWN_FRAMES
      ) {
        const damage = Math.min(
          e1.maxAge * CONFIG.DAMAGE_PERCENT,
          e1.maxAge * CONFIG.MAX_DAMAGE_PERCENT,
        );
        e1.age = Math.min(e1.maxAge, e1.age + damage);
        e2.age = Math.min(e2.maxAge, e2.age + damage);
        e1.lastDamageFrame = this.frameCount;
        e2.lastDamageFrame = this.frameCount;
      }

      const group1Size = Math.max(
        0,
        this.entities.filter((e) => e.type === e1.type && e.groupId === e1.groupId)
          .length,
      );
      const group2Size = Math.max(
        0,
        this.entities.filter((e) => e.type === e2.type && e.groupId === e2.groupId)
          .length,
      );
      if (group1Size + group2Size <= CONFIG.MAX_GROUP_SIZE) {
        const oldGroupId = e2.groupId;
        const newGroupId = e1.groupId;
        for (const ent of this.entities) {
          if (ent.type === e1.type && ent.groupId === oldGroupId) {
            ent.groupId = newGroupId;
          }
        }
      }
    }
  }

  replaceDeadEntities() {
    for (let i = 0; i < this.entities.length; i++) {
      if (this.entities[i].isDead()) {
        const deadEntity = this.entities[i];
        this.particleManager.spawnDeathEffect(
          deadEntity.x,
          deadEntity.y,
          groupColor(deadEntity.groupId),
        );

        const newEntity = this.spawnEntity();
        this.particleManager.spawnSpawnEffect(
          newEntity.x,
          newEntity.y,
          groupColor(newEntity.groupId),
        );
        this.entities[i] = newEntity;
      }
    }
  }

  resolveCollisions() {
    const entities = this.entities;
    const indexByEntity = new Map(entities.map((e, idx) => [e, idx]));
    for (let i = 0; i < entities.length; i++) {
      const e1 = entities[i];
      // Query radius covers the largest interaction distance; each unordered
      // pair is processed exactly once via the index check below.
      const candidates = this.grid.queryCircle(
        e1.x,
        e1.y,
        CONFIG.MAX_ATTRACT_DIST,
      );
      for (const e2 of candidates) {
        if (indexByEntity.get(e2) <= i) continue;

        const dx = e1.x - e2.x;
        const dy = e1.y - e2.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        dist = Math.max(dist, 0.001);

       if (dist > CONFIG.MAX_ATTRACT_DIST) continue;

       const nx = dx / dist;
       const ny = dy / dist;

       if (e1.type === e2.type) {
         if (e1.groupId === e2.groupId) {
           this.handleSameGroupForces(e1, e2, dist, nx, ny);
         } else {
           this.handleDifferentGroupForces(e1, e2, dist, nx, ny);
         }

         this.resolveOverlap(e1, e2, dist, nx, ny);

         if (dist < 2 * CONFIG.HITBOX_RADIUS) {
           this.handleSameTypeCollision(e1, e2);
         }
       }

       if (dist < 2 * CONFIG.HITBOX_RADIUS) {
         this.handleInteraction(e1, e2);
       }
     }
    }

    this.replaceDeadEntities();
  }

  redistributeHealth() {
    for (let i = 0; i < this.entities.length; i++) {
      const e1 = this.entities[i];
     const neighbors = this.grid.queryCircle(e1.x, e1.y, CONFIG.ALIGN_RADIUS);
      let sumAge = 0;
      let count = 0;

     for (const e2 of neighbors) {
       if (e1 === e2) continue;

        if (e1.type !== e2.type) continue;
        if (e1.groupId !== e2.groupId) continue;

        const dx = e1.x - e2.x;
        const dy = e1.y - e2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < CONFIG.ALIGN_RADIUS) {
          sumAge += e2.age;
          count++;
        }
      }

      if (count > 0) {
        const avgAge = sumAge / count;
        e1.age += (avgAge - e1.age) * CONFIG.REDISTRIBUTION_FACTOR;
      }
    }
  }

  processHunterPreyInteraction(hunter, prey, hunterColor, preyColor, collisionX, collisionY) {
    this.particleManager.spawnCollisionSparks(
      collisionX,
      collisionY,
      hunterColor,
      preyColor,
    );

    const preyHealth = (prey.maxAge - prey.age) / prey.maxAge;

    const groupMembers = this.entities.filter(
      (ent) => ent.groupId === hunter.groupId && ent.type === hunter.type,
    );

    let groupTotalHealth = 0;
    for (const member of groupMembers) {
      groupTotalHealth += (member.maxAge - member.age) / member.maxAge;
    }

    const maxGroupHealth = groupMembers.length;

    if (groupTotalHealth + preyHealth <= maxGroupHealth) {
      const totalHealthGain = prey.maxAge - prey.age;
      const healthPerMember = totalHealthGain / groupMembers.length;

      for (const member of groupMembers) {
        member.age -= healthPerMember;
        if (member.age < 0) member.age = 0;
      }

      this.particleManager.spawnDeathEffect(prey.x, prey.y, preyColor);

      prey.age = prey.maxAge;
    } else {
      const oldColor = groupColor(prey.groupId);

      prey.type = hunter.type;
      prey.groupId = hunter.groupId;

      this.particleManager.spawnConversionRing(prey.x, prey.y, oldColor, hunterColor);
    }
  }

  handleInteraction(e1, e2) {
    const color1 = groupColor(e1.groupId);
    const color2 = groupColor(e2.groupId);
    const collisionX = (e1.x + e2.x) / 2;
    const collisionY = (e1.y + e2.y) / 2;

    if (beats[e1.type].includes(e2.type)) {
      this.processHunterPreyInteraction(e1, e2, color1, color2, collisionX, collisionY);
    } else if (beats[e2.type].includes(e1.type)) {
      this.processHunterPreyInteraction(e2, e1, color2, color1, collisionX, collisionY);
    }
  }

  /**
   * @method computeStats
   * @returns {Object} Statistics object with count and average health per type
   */
  computeStats() {
    const stats = {};
    for (const type of TYPES) {
      stats[type] = {
        count: 0,
        totalHealth: 0,
        avgHealth: 0,
      };
    }

    for (const entity of this.entities) {
      if (!entity || entity.age < 0 || entity.maxAge <= 0) continue;
      const health = Math.max(
        0,
        Math.min(1, (entity.maxAge - entity.age) / entity.maxAge),
      );
      stats[entity.type].count = Math.max(0, stats[entity.type].count + 1);
      stats[entity.type].totalHealth = Math.max(
        0,
        stats[entity.type].totalHealth + health,
      );
    }

    for (const type of TYPES) {
      if (stats[type].count > 0) {
        stats[type].avgHealth = Math.max(
          0,
          Math.min(1, stats[type].totalHealth / stats[type].count),
        );
      } else {
        stats[type].avgHealth = 0;
      }
    }

    return stats;
  }

  /**
   * @method updateGraphHistory
   * @param {Object} stats - Statistics from computeStats()
   * @description Updates the sliding-window time series used by the graph.
   */
  updateGraphHistory(stats) {
    const currentTime = this.currentTime;
    if (!stats || currentTime < 0) return;

    for (const type of TYPES) {
      const adjustedCount = Math.max(
        0,
        stats[type].count * stats[type].avgHealth,
      );

      this.typeHistory[type].push({
        time: currentTime,
        value: adjustedCount,
      });

      while (
        this.typeHistory[type].length > 0 &&
        currentTime - this.typeHistory[type][0].time > CONFIG.TIME_WINDOW_SECONDS
      ) {
        this.typeHistory[type].shift();
      }
    }
  }
}
export { Simulation };
