# Sticks to Stars Classic

The very first version of Sticks to Stars (v0.01), rebuilt in today's game. It keeps the art, interface, music, ambience and polish of the full game, but has only the original content:

- **22 technologies**, from Fire to Life support.
- **17 resources**: sticks, stones, fiber, food, knowledge, wood, clay, bricks, ore, metal, coal, steel, crude oil, fuel, plastic, chips and rocket parts.
- **The original jobs and buildings.** Gatherers, foragers and thinkers start the colony. Smelters, steelworkers, refiners, chip engineers and rocket builders finish it.
- **The original goal:** send a colony ship to Mars.

There is no cold, rot, disease, tool wear or power grid to manage. You start alone; every level brings one more person.

## Play

Download the latest installer from the **Actions** tab. Open the newest green "Build" run and download `sticks-to-stars-classic-windows` under Artifacts.

Windows SmartScreen may warn about an unknown publisher. Choose "More info", then "Run anyway".

Classic keeps its own saves, separate from the full game.

## Develop

Needs Node 22. For the desktop app you also need Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```sh
npm install
npm run dev          # the game in a browser
npm test             # data checks and a full playthrough to the Mars colony ship
npm run tauri build  # build the Windows installer
```

This repository started from Sticks to Stars v0.329. The Classic content set lives in `src/data/classic.ts`, and `src/core/mode.ts` switches it on.
