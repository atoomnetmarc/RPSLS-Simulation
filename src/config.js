/**
 * @file config.js
 * @description Central configuration, game constants and shared helpers.
 * Derived values are computed from their base values so there is a single
 * source of truth (e.g. changing ENTITY_RADIUS updates everything).
 */

/** Base entity radius in pixels. Determines the hitbox, radii and rendering sizes. */
export const ENTITY_RADIUS = 30;

/** Base movement speed in pixels/frame. MAX_SPEED is derived from it. */
export const INITIAL_SPEED = 2;

/**
 * @constant CONFIG
 * @description Central configuration object for simulation parameters.
 */
export const CONFIG = {
  // Simulation constants - Entity behavior and physics parameters
  ENTITY_RADIUS,
  HITBOX_RADIUS: ENTITY_RADIUS * 0.64,
  INITIAL_ENTITY_COUNT: 30,
  MAX_AGE_SECONDS: 60,
  FPS: 60,
  DAMAGE_COOLDOWN_FRAMES: 120,
  INITIAL_SPEED,
  MAX_SPEED: INITIAL_SPEED * 1.2,
  TARGET_SPEED: INITIAL_SPEED,
  SPEED_ADJUST_FACTOR: 0.02,
  MAX_ATTRACT_DIST: 10 * (ENTITY_RADIUS * 0.64),
  ALIGN_RADIUS: 10 * (ENTITY_RADIUS * 0.64),
  ALIGN_FACTOR: 0.05,
  EDGE_MARGIN: 100,
  EDGE_FORCE: 0.05,

  // UI and visualization settings
  TIME_WINDOW_SECONDS: 60,
  GRAPH_DEFAULT_MAX_Y: 30,
  GRAPH_GLOW_BLUR: 6,

  // Responsive breakpoints and percentages
  MOBILE_BREAKPOINT: 768,
  VERY_SMALL_BREAKPOINT: 480,
  GRAPH_MOBILE_HEIGHT_PCT: 0.25,
  GRAPH_VERY_SMALL_HEIGHT_PCT: 0.2,
  GRAPH_DESKTOP_HEIGHT_PCT: 0.33,
  STATS_MOBILE_HEIGHT_PCT: 0.25,
  STATS_MOBILE_WIDTH_PCT: 0.9,
  GRAPH_MOBILE_WIDTH_PCT: 0.95,
  ICON_DESKTOP_SIZE: 16,
  ICON_MOBILE_SIZE: 18,
  ICON_VERY_SMALL_SIZE: 14,
  FONT_DESKTOP_SIZE: 10,
  FONT_MOBILE_SIZE: 12,
  FONT_VERY_SMALL_SIZE: 10,

  // Visual Effects - Particle system settings
  PARTICLE_LIMIT: 300,
  TRAIL_LENGTH: 5,
  COLLISION_SPARK_COUNT: 7,
  CONVERSION_RING_SPEED: 2.5,
  DEATH_PARTICLE_COUNT: 11,
  SPAWN_PARTICLE_COUNT: 9,
  PARTICLE_GRAVITY: 0.015,
  PARTICLE_FRICTION: 0.97,

  // Group behavior
  MAX_GROUP_SIZE: 7,
  MIN_GROUP_SIZE_FOR_SPAWN: 7,

  // Physics forces
  ATTRACTION_FORCE: 0.005,
  SAME_TYPE_ATTRACTION: 0.01,
  REPULSION_FORCE: 0.08,
  DAMAGE_PERCENT: 0.1,
  MAX_DAMAGE_PERCENT: 0.5,
  REDISTRIBUTION_FACTOR: 0.05,
};

/**
 * @constant COLORS
 * @description Centralized color configuration for UI elements.
 */
export const COLORS = {
  GRAPH_LINE_COLORS: {
    rock: "#808080",
    paper: "#ffffff",
    scissors: "#ff0000",
    lizard: "#00ff00",
    spock: "#ffff00",
  },
  AXIS_COLOR: "#00ff00",
  ND_FILTER_COLOR: "rgba(0, 0, 0, 0.4)",
  HEALTH_BAR_BACKGROUND: "rgba(255,255,255,0.5)",
  HEALTH_BAR_GREEN: "rgba(0,255,0,0.5)",
  HEALTH_BAR_YELLOW: "rgba(255,255,0,0.5)",
  HEALTH_BAR_RED: "rgba(255,0,0,0.5)",
  STATS_TEXT: "white",
  STATS_TITLE: "white",
};

export const TYPES = ["rock", "paper", "scissors", "lizard", "spock"];

export const SYMBOLS = {
  rock: "🪨",
  paper: "📄",
  scissors: "✂️",
  lizard: "🦎",
  spock: "🖖",
};

export const beats = {
  rock: ["scissors", "lizard"],
  paper: ["rock", "spock"],
  scissors: ["paper", "lizard"],
  lizard: ["paper", "spock"],
  spock: ["scissors", "rock"],
};

/**
 * @function groupColor
 * @param {number} groupId - Group identifier
 * @returns {string} CSS HSL color string for the group
 * @description Deterministic group color based on golden-angle hue distribution.
 */
export function groupColor(groupId) {
  const hue = (groupId * 137) % 360;
  return `hsl(${hue}, 80%, 50%)`;
}
