# Ember Isle — Survive the Night

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/alucardjajang-droid/survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/alucardjajang-droid/survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A 2D canvas survival game built for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200). You wake alone on a small island: gather wood, stone and berries by day, build a campfire and a shelter, eat to stay alive — and when night falls, the wolves come out.

## How to play

- **WASD / arrow keys** — move
- **E or mouse click** — gather: chop trees, mine rocks, pick berries
- **Click near a wolf** — swing your axe
- **1** — build a campfire (5 wood + 3 stone). Wolves keep their distance from its light, and it warms you at night.
- **2** — build a shelter (10 wood + 5 stone). Press **E** beside it at night to sleep till dawn and heal.
- **3** — eat berries (+25 hunger)
- **P** — pause, **R** — restart after game over

Survive as many days as you can. Hunger drains constantly; starving drains health. Eating, daylight and campfire warmth restore you. Each dawn survived is +100 score, each wolf driven off +25.

## The game

- A living island: day/night cycle with dawn and dusk, drifting clouds, rain, a beach, trees, rocks, berry bushes, flowers and shells.
- A threat that changes with the light: wolves stalk the island at night and circle your campfire instead of charging through it.
- Choices that spend one resource to save another: wood and stone become fire and shelter, berries become health.
- Synthesised WebAudio sounds (chop, pickup, craft, howl, hurt) — no media files, no network.
- Deterministic: a seeded RNG drives the island, the weather and the wolves. `?seed=` picks the island; `?shot=start|play|end&seed=1` renders deterministic title, mid-game and game-over states for screenshots.

## Run it

Serve `game/` with any static server and open `index.html` in a desktop browser:

```sh
python3 -m http.server 8080 --directory game
```

## Layout

- `game/index.html` — the page
- `game/src/main.js` — bootstrap and game loop
- `game/src/game.js` — state, days, gathering, crafting, wolves, score
- `game/src/world.js` — island generation (seeded)
- `game/src/entities.js` — the survivor and the wolves
- `game/src/render.js` — canvas drawing, light, HUD, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sounds
- `game/src/rng.js` — seeded RNG
- `game/src/shots.js` — deterministic screenshot states
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
