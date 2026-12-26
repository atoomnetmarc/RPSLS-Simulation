# RPSLS Simulation

## What is this?

A simulation based on Rock-Paper-Scissors-Lizard-Spock (RPSLS). Animated entities 🪨📄✂️🦎🖖 flock together, compete, and convert each other by the classic game rules. The group behavior you see is emergent.

## What you'll see

- **Entities** moving and bouncing with flocking behavior
- **Collisions** where winners convert losers to their type
- **Groups** forming, splitting, and competing
- **Real-time graph** showing how the populations change over time
- **Colorful effects** - sparks, trails, and glowing entities

## How to run

**Online:** Visit [atoomnetmarc.github.io/RPSLS-Simulation](https://atoomnetmarc.github.io/RPSLS-Simulation/)

**Local:**

1. Start a web server in the project directory: run `npm start`, or `python3 -m http.server`.
2. Open the address that the server shows in a modern browser. The simulation starts automatically.

Opening `index.html` directly does not work, because browsers only load ES modules through a web server. You do not need build tools. The browser loads PixiJS from a CDN, so the PixiJS engine needs an internet connection.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) - Technical implementation details
- [Visualization](docs/VISUALIZATION.md) - UI, graph, and visual effects
- [Configuration](docs/CONFIGURATION.md) - Customization options

## RPSLS Rules

| Entity      | Beats            |
| ----------- | ---------------- |
| 🪨 Rock     | Scissors, Lizard |
| 📄 Paper    | Rock, Spock      |
| ✂️ Scissors | Paper, Lizard    |
| 🦎 Lizard   | Paper, Spock     |
| 🖖 Spock    | Scissors, Rock   |

## Made with

This animation is made by Vibe-Coding with these AIs:

- [Quasar Alpha](https://openrouter.ai/openrouter/quasar-alpha)
- [Sonoma Dusk Alpha](https://openrouter.ai/openrouter/sonoma-dusk-alpha)
- [Pony Alpha](https://openrouter.ai/openrouter/pony-alpha)
- [Ox Alpha](https://openrouter.ai/stealth/ox-alpha)

## License

Apache 2.0 License - see [LICENSE](LICENSE)
