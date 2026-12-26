# Visualization

This page describes the UI, the graph, and the visual effects of the RPSLS Simulation.

## Render Engines

Choose the engine in the top bar. The browser remembers your choice.

- **PixiJS Neon (WebGL):** The default. Neon vector icons on a dark purple background, with the graph and the statistics panel.
- **Canvas 2D:** Emoji entities, with the graph and the statistics panel.
- **None (HTML stats):** No entities and no graph, only a table with statistics.

The top bar also has a play/pause button and a speed selector (0.5× to 4×).

## Real-time Statistics Panel

### Position

- **Desktop:** Top-right corner, below the top bar
- **Mobile:** Bottom-center

### Content

- Current count for each entity type
- Average health percentage with emoji symbols
- Updates every frame. The table of the engine "None" updates every 15 frames.

### Health Visualization

Each entity has a health bar. Its length and color show the health:

- **Green:** >50% health
- **Yellow:** >25-50% health
- **Red:** ≤25% health

## Oscilloscope-style Graph

### Position

- **Desktop:** Top-left corner, below the top bar
- **Mobile:** Below the top bar, 90% of the screen width

### Features

- Population trends over 60-second window
- Glowing traces with blur effect
- Current value icons at trace heights
- Minimal green axes
- "1 min window" time label

### Trace Colors

| Entity      | Color  | Hex       |
| ----------- | ------ | --------- |
| 🪨 Rock     | Gray   | `#808080` |
| 📄 Paper    | White  | `#ffffff` |
| ✂️ Scissors | Red    | `#ff0000` |
| 🦎 Lizard   | Green  | `#00ff00` |
| 🖖 Spock    | Yellow | `#ffff00` |

### Data

- **Metric:** Adjusted count (count × average health)
- **Update Rate:** Every frame
- **Y-scale:** From 0 to the highest value in the window, but at least to 30 (`CONFIG.GRAPH_DEFAULT_MAX_Y`)

## Visual Effects

### Particle System

- `CONFIG.PARTICLE_LIMIT = 300` limits the number of particles, which protects performance

### Collision Sparks

- Colorful spark particles fly outward on collision
- Each spark gets the group color of one of the two entities

### Conversion Rings

- A ring expands when prey converts to the hunter's type
- The ring particles alternate between the original and the new group color

### Death Effects

- Particles implode toward the center
- Makes the disappearance dramatic

### Spawn Effects

- Particles burst outward
- Announces a new entity

### Motion Trails

- Fading trail behind each moving entity
- The last 5 positions (`CONFIG.TRAIL_LENGTH`), getting smaller and more transparent with age
- PixiJS adds motion blur, which makes the trail longer
- Uses group colors

### Group Connection Lines

- Lines like tractor beams connect entities of the same group
- Lines appear between minimum and maximum attraction distance
- Fixed opacity: 0.6 in Canvas 2D, 0.7 in PixiJS
- Lines get thinner as the distance grows
- Drawn behind the entities

## Layering System

| Layer                | Z-Index | Content                        |
| -------------------- | ------- | ------------------------------ |
| Top bar              | 6       | Play/pause, speed, engine      |
| Source Link          | 4       | GitHub link                    |
| HTML stats           | 2       | Table of the engine "None"     |
| UI                   | 1       | Graph, stats                   |
| PixiJS               | 0       | Main entities                  |
| Canvas 2D            | -       | Main entities                  |

`style.css` gives the Canvas 2D canvas z-index 3, but this has no effect because the canvas is not positioned.

## ND-Filter Overlay

- **Effect:** Semi-transparent darkening `rgba(0, 0, 0, 0.4)`
- **Purpose:** Makes the UI stand out less
- **Applied to:** Graph and stats panel

## High-DPI Support

- The PixiJS canvas uses devicePixelRatio, which keeps the image sharp on Retina/4K displays
- The Canvas 2D canvas, the graph, and the stats use CSS pixels. The browser scales them up.

## Responsive Design

### Breakpoints

- **Mobile:** 768px (`CONFIG.MOBILE_BREAKPOINT`)
- **Very Small:** 480px (`CONFIG.VERY_SMALL_BREAKPOINT`)

### Mobile Adaptations

- The graph is 90% of the screen width and 15% of the height (25% in landscape)
- The stats are 80% of the screen width and 15% of the height (12% in landscape)
- `style.css` sets these sizes. The percentages in `CONFIG` set the canvas resolution.
- Scaled fonts and icons
- Repositioned UI elements

## Color Scheme

### Entity Groups

- HSL-based rainbow colors
- Color determined by group ID
- Used for all visual effects. PixiJS shifts the hue of halos, trails, and links slowly over time.

### Health Bars

- Green, yellow, or red, without a gradient
- Based on remaining health ratio

### UI Elements

- Monochrome with green accents
- Oscilloscope aesthetic
