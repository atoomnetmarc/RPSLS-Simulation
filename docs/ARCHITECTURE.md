# Architecture

Technical implementation details of the RPSLS Simulation.

## Core Simulation

### Entities

Each entity has the following properties:

- **Position & Velocity** - Continuous motion with physics
- **Type** - Rock 🪨, Paper 📄, Scissors ✂️, Lizard 🦎, or Spock 🖖
- **Age** - Entities live up to `CONFIG.MAX_AGE_SECONDS` (60s)
- **Health** - 0-1 range with visual health bars
- **Group ID** - For flocking and visual coloring

### Movement & Physics

- Continuous motion with edge bouncing
- Soft boundary forces
- Speed clamping between `CONFIG.TARGET_SPEED` and `CONFIG.MAX_SPEED`

### Collision Detection

- Hitbox-based (`CONFIG.HITBOX_RADIUS = 64%` entity radius)
- Separation correction on collision
- Velocity bounds checking

### Interaction System

When two entities collide:

1. Check RPSLS rules to determine winner
2. If winner's group can absorb health → distribute prey's health, prey dies
3. Otherwise → prey converts to winner's type and joins winner's group

### Group Dynamics

- Groups limited to 7 members (split when exceeded)
- Merging for same-type collisions (≤7 total)
- Intra-group flocking: alignment, attraction, repulsion
- Health balancing within groups
- HSL coloring by groupId for visual distinction

### Lifespan & Replacement

- Entities age up to `CONFIG.MAX_AGE_SECONDS` (60s)
- Dead entities replaced with new random spawns
- Damage cooldown: `CONFIG.DAMAGE_COOLDOWN_FRAMES` (2s)

## Entity Lifecycle

```mermaid
stateDiagram
    [*] --> Alive
    Alive --> Dead : Age >= maxAge
    Alive --> Dead : Absorbed by group
    Dead --> Removed : Replaced with new entity
```

## Interaction Flow

```mermaid
sequenceDiagram
    participant E1 as Entity 1 (Hunter)
    participant E2 as Entity 2 (Prey)

    E1->>E2: Collide
    alt E1 beats E2
        alt Group can absorb prey's health
            E1->>Group: Distribute prey's health
            E2->>E2: Dies
        else Group cannot absorb prey's health
            E2->>E2: Change type to E1's type
            E2->>E2: Join E1's group
        end
    else E2 beats E1
        alt Group can absorb hunter's health
            E2->>Group: Distribute hunter's health
            E1->>E1: Dies
        else Group cannot absorb hunter's health
            E1->>E1: Change type to E2's type
            E1->>E1: Join E2's group
        end
    else Tie
        Note over E1,E2: No change
    end
```

## Technical Stack

- **Frontend:** HTML5 Canvas 2D + PixiJS v8 (WebGL/WebGPU), vanilla JavaScript (ES6+)
- **Architecture:** Headless simulation core with pluggable renderers
- **Responsive:** JavaScript-based viewport detection with devicePixelRatio for high-DPI

## Simulation / Rendering Separation

The game logic lives in [`src/simulation.js`](../src/simulation.js) as the
`Simulation` class — completely headless: no DOM, no canvas, no renderer
references. It owns its own world dimensions and can run in plain Node.js.

Renderers implement a common interface and are hot-swappable at runtime via the
engine dropdown:

| Renderer | File | Technology |
|---|---|---|
| Canvas 2D | `src/renderers/canvas2d.js` | HTML5 Canvas 2D |
| PixiJS | `src/renderers/pixi.js` | WebGL/WebGPU via PixiJS v8 (`ParticleContainer`, pooled sprites) |
| None | `src/renderers/null.js` | Draws nothing — proves the core is renderer-independent |

```
Renderer interface: init() / render(sim) / resize(w, h) / destroy()
```

Switching engines destroys only the active renderer; the `Simulation`
instance is untouched, so the game continues exactly where it left off.

## Module Layout

All source files are native ES modules (no bundler required):

- `src/config.js` - CONFIG (derived values computed from base constants), COLORS, TYPES, SYMBOLS, beats, groupColor
- `src/particles.js` - Particle, ParticleManager (pure logic effects)
- `src/entity.js` - Entity (pure logic)
- `src/spatial-hash.js` - SpatialHash uniform grid for O(n) neighbor queries
- `src/simulation.js` - Simulation (pure logic; uses the spatial hash each frame)
- `src/renderers/canvas2d.js` - Canvas 2D renderer
- `src/renderers/pixi.js` - PixiJS WebGL renderer
- `src/renderers/null.js` - Null renderer (headless mode)
- `src/ui.js` - Stats panel + oscilloscope graph overlays (Canvas 2D, shared by all engines)
- `src/main.js` - Bootstrap, main loop, EngineManager (live engine switching)

## Canvas Management

1. **Simulation** - Main entity rendering via active renderer (z-index 3)
2. **Graph** - Oscilloscope-style population chart (z-index 2)
3. **Stats** - Real-time statistics panel (z-index 2)

## Rendering Pipeline

1. `simulation.step()` - Physics, collisions, group dynamics (60 FPS, zero rendering)
2. `renderer.render(sim)` - Active renderer draws entities, links, particles
3. `ui.update(sim)` - Stats panel + graph overlays (Canvas 2D)
4. ND-filter Overlay - Semi-transparent darkening applied last

## Performance

- **Frame Rate:** 60 FPS simulation, 4 FPS UI updates
- **Collision Detection:** O(n²) with early exits
- **Memory:** Automatic history pruning (1-minute sliding window)
- **High-DPI:** devicePixelRatio scaling for Retina/4K displays

## Error Handling

- Try-catch in UI functions
- Guards for empty history, division by zero, invalid contexts
- Input validation with bounds checking
- Non-negative clamps and safe division

## Browser Compatibility

- **Desktop:** Chrome 80+, Firefox 75+, Safari 13+, Edge 80+
- **Mobile:** iOS Safari 13+, Chrome Mobile 80+, Firefox Mobile 75+
- **Requirements:** ES6+ JavaScript, HTML5 Canvas 2D
