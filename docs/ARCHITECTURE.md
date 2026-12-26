# Architecture

How the RPSLS Simulation works inside.

## Core Simulation

### Entities

Each entity has the following properties:

- **Position & Velocity** - Continuous motion with physics
- **Type** - Rock 🪨, Paper 📄, Scissors ✂️, Lizard 🦎, or Spock 🖖
- **Age** - An entity dies when its age reaches `CONFIG.MAX_AGE_SECONDS` (60s)
- **Health** - The part of the lifespan that is left (0-1), shown as a health bar
- **Group ID** - For flocking and visual coloring

### Movement & Physics

- Entities move continuously and never leave the world
- Soft forces push entities away from the boundaries
- Entities slower than `CONFIG.TARGET_SPEED` accelerate by 2% per frame. `CONFIG.MAX_SPEED` limits the speed.

### Collision Detection

- Hitbox-based: `CONFIG.HITBOX_RADIUS` is 64% of the entity radius
- Overlapping entities of the same type are pushed apart
- Velocity stays within its limits

### Interaction System

When two entities collide:

1. The RPSLS rules decide the winner.
2. If the winner's group can absorb the prey's health, that health is spread over the group and the prey dies.
3. Otherwise the prey converts to the winner's type and joins the winner's group.

### Group Dynamics

- A group has at most 7 members and splits when it gets larger
- Groups of the same type merge when they collide (≤7 total)
- Members of a group flock together: alignment, attraction, repulsion
- Members of a group balance their health
- The HSL color of a group is based on its `groupId`

### Lifespan & Replacement

- Entities age every frame. Absorbing prey makes the members of a group younger.
- A new random entity replaces each dead one
- When entities of the same type but of different groups collide, both lose 10% of their maximum health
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
- **Responsive:** JavaScript-based viewport detection and CSS media queries. PixiJS uses devicePixelRatio for high-DPI.

## Simulation / Rendering Separation

The game logic lives in the `Simulation` class in [`src/simulation.js`](../src/simulation.js). It is completely headless: no DOM, no canvas, no renderer references. It has its own world dimensions (`width` and `height`) and can run in plain Node.js.

All renderers share one interface. You can switch between them at runtime with the engine dropdown:

| Renderer | File | Technology |
|---|---|---|
| Canvas 2D | `src/renderers/canvas2d.js` | HTML5 Canvas 2D |
| PixiJS | `src/renderers/pixi.js` | WebGL/WebGPU via PixiJS v8 (`ParticleContainer`, pooled sprites) |
| None | `src/renderers/null.js` | Shows plain HTML statistics, draws nothing - proves the core is renderer-independent |

```
Renderer interface: init() / render(sim) / resize(w, h) / destroy()
```

Switching engines replaces only the active renderer. PixiJS stays in memory and is only detached, so there is never a second WebGL context. The `Simulation` instance stays untouched, so the game continues exactly where it left off.

## Module Layout

All source files are native ES modules (no bundler required):

- `src/config.js` - CONFIG (some values are computed from base constants), COLORS, TYPES, SYMBOLS, beats, groupColor
- `src/particles.js` - Particle, ParticleManager (pure logic effects)
- `src/entity.js` - Entity (pure logic)
- `src/spatial-hash.js` - SpatialHash uniform grid for fast neighbor queries
- `src/simulation.js` - Simulation (pure logic; uses the spatial hash each frame)
- `src/renderers/canvas2d.js` - Canvas 2D renderer
- `src/renderers/pixi.js` - PixiJS WebGL renderer
- `src/renderers/null.js` - Null renderer (headless mode)
- `src/ui.js` - Stats panel + oscilloscope graph overlays (Canvas 2D, shared by all engines)
- `src/main.js` - Bootstrap, main loop, EngineManager (live engine switching)

## Canvas Management

1. **Simulation** - Main entity rendering via active renderer. It lies below the graph and the stats: the PixiJS container has z-index 0 and the Canvas 2D canvas is not positioned.
2. **Graph** - Oscilloscope-style population chart (z-index 1)
3. **Stats** - Real-time statistics panel (z-index 1)

## Rendering Pipeline

1. `simulation.step()` - Physics, collisions, group dynamics (zero rendering). At 1× speed it runs once per animation frame.
2. `renderer.render(sim)` - Active renderer draws entities, links, particles
3. `ui.update(sim)` - Stats panel + graph overlays (Canvas 2D), each finished with a semi-transparent darkening (ND filter)

## Performance

- **Frame Rate:** The loop follows the refresh rate of the display. The simulation counts 60 steps as one second (`CONFIG.FPS`). The graph and the stats panel update every frame.
- **Collision Detection:** A spatial hash grid limits the distance checks to nearby entities
- **Memory:** Automatic history pruning (1-minute sliding window)
- **High-DPI:** PixiJS scales with devicePixelRatio for Retina/4K displays

## Error Handling

- UI functions use try-catch
- Guards catch empty history, division by zero, and invalid contexts
- If PixiJS fails at startup, Canvas 2D takes over
- An unknown saved engine name falls back to PixiJS
- Values are clamped so they never become negative

## Browser Compatibility

- **Desktop:** Chrome 80+, Firefox 75+, Safari 13+, Edge 80+
- **Mobile:** iOS Safari 13+, Chrome Mobile 80+, Firefox Mobile 75+
- **Requirements:** ES6+ JavaScript, HTML5 Canvas 2D
