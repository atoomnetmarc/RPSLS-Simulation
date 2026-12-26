# Configuration

These settings customize the RPSLS Simulation. You find them in [`src/config.js`](../src/config.js), in the `CONFIG` and `COLORS` objects. Reload the page after a change.

`src/config.js` contains more settings than this page describes, for example for forces and particles.

## Simulation Physics

| Setting                  | Default | Description                                       |
| ------------------------ | ------- | ------------------------------------------------- |
| `FPS`                    | 60      | Simulation steps that count as one second         |
| `ENTITY_RADIUS`          | 30      | Size of each entity                               |
| `TARGET_SPEED`           | 2       | Slower entities accelerate to this speed (`INITIAL_SPEED`) |
| `MAX_SPEED`              | 2.4     | Maximum movement speed (`INITIAL_SPEED * 1.2`)    |
| `MAX_AGE_SECONDS`        | 60      | Entity lifespan                                   |
| `HITBOX_RADIUS`          | 19.2    | Collision detection radius (64% of `ENTITY_RADIUS`) |
| `DAMAGE_COOLDOWN_FRAMES` | 120     | Frames between damage (2s at 60 FPS)              |
| `MAX_ATTRACT_DIST`       | 192     | Maximum distance for group attraction (10 × `HITBOX_RADIUS`) |

## Group Dynamics

| Setting          | Default | Description                             |
| ---------------- | ------- | --------------------------------------- |
| `MAX_GROUP_SIZE` | 7       | Maximum entities per group before split |

## UI Settings

| Setting                 | Default | Description                              |
| ----------------------- | ------- | ---------------------------------------- |
| `TIME_WINDOW_SECONDS`   | 60      | Graph history window                     |

## Graph Settings

| Setting               | Default | Description            |
| --------------------- | ------- | ---------------------- |
| `GRAPH_DEFAULT_MAX_Y` | 30      | Lowest Y-axis maximum  |
| `GRAPH_GLOW_BLUR`     | 6       | Glow effect intensity  |

## Responsive Design

| Setting                       | Default | Description                         |
| ----------------------------- | ------- | ----------------------------------- |
| `MOBILE_BREAKPOINT`           | 768     | Pixel width for mobile layout       |
| `VERY_SMALL_BREAKPOINT`       | 480     | Pixel width for very small screens  |
| `GRAPH_MOBILE_HEIGHT_PCT`     | 0.25    | Graph height on mobile (25%)        |
| `GRAPH_VERY_SMALL_HEIGHT_PCT` | 0.20    | Graph height on small screens (20%) |
| `STATS_MOBILE_WIDTH_PCT`      | 0.9     | Stats width on mobile (90%)         |

On mobile, `style.css` sets the size at which the graph and the stats appear. The percentages set the canvas resolution.

### Font & Icon Sizes

These sizes apply to the graph.

| Setting                | Default | Description                     |
| ---------------------- | ------- | ------------------------------- |
| `FONT_DESKTOP_SIZE`    | 10      | Label size on desktop           |
| `FONT_MOBILE_SIZE`     | 12      | Label size on mobile            |
| `FONT_VERY_SMALL_SIZE` | 10      | Label size on very small screens |
| `ICON_DESKTOP_SIZE`    | 16      | Icon size on desktop            |
| `ICON_MOBILE_SIZE`     | 18      | Icon size on mobile             |
| `ICON_VERY_SMALL_SIZE` | 14      | Icon size on very small screens |

## Visual Effects

| Setting          | Default | Description                 |
| ---------------- | ------- | --------------------------- |
| `PARTICLE_LIMIT` | 300     | Maximum particles on screen |

## Z-Index Layers

The layers are not in `CONFIG`. You find the `z-index` values in `style.css`, see [Layering System](VISUALIZATION.md#layering-system).

## Colors (`COLORS` object)

### Graph Line Colors

```javascript
GRAPH_LINE_COLORS: {
  rock: "#808080",     // Gray
  paper: "#ffffff",    // White
  scissors: "#ff0000", // Red
  lizard: "#00ff00",   // Green
  spock: "#ffff00",    // Yellow
}
```

### Health Bar Colors

These colors apply to the Canvas 2D engine. The PixiJS engine has its own values in `src/renderers/pixi.js`.

| Setting             | Color  | Usage         |
| ------------------- | ------ | ------------- |
| `HEALTH_BAR_GREEN`  | Green  | >50% health   |
| `HEALTH_BAR_YELLOW` | Yellow | >25-50% health |
| `HEALTH_BAR_RED`    | Red    | ≤25% health   |

### UI Colors

| Setting           | Default           | Description              |
| ----------------- | ----------------- | ------------------------ |
| `AXIS_COLOR`      | `#00ff00`         | Graph axis color (green) |
| `ND_FILTER_COLOR` | `rgba(0, 0, 0, 0.4)` | UI overlay darkening  |

## Customization Tips

Change these values in the `CONFIG` object in `src/config.js`.

### Change Entity Speed

```javascript
TARGET_SPEED: 3, // Faster cruising speed
MAX_SPEED: 4, // Faster maximum speed
```

### Longer Entity Lifespan

```javascript
MAX_AGE_SECONDS: 120, // 2 minutes
```

### Larger Groups

```javascript
MAX_GROUP_SIZE: 10, // Allow bigger groups
```

### Different Graph Time Window

```javascript
TIME_WINDOW_SECONDS: 120, // 2 minute history
```

The label under the graph is fixed text in `src/ui.js` and stays "1 min window".

### Adjust Visual Glow

```javascript
GRAPH_GLOW_BLUR: 10, // More intense glow
```

## Development Tips

- Try out values in real time in the console of the browser DevTools: `(await import("/src/config.js")).CONFIG.MAX_SPEED = 4`. The path assumes that the server root is the project directory.
- Test the responsive behavior on a mobile device or in browser emulation
- Check the console for warnings if something goes wrong
- Use the frame count to debug timing. The render engine "None" shows it.
