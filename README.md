# Gobblewood — Hide, Then Run

![Turkey Run Game](https://make.fun/badge/turkey-run-game-01.svg)
![Rank](https://make.fun/badge/turkey-run-game-01/junod1908/turkey-run-game-01/rank.svg)
![Reward](https://make.fun/badge/turkey-run-game-01/junod1908/turkey-run-game-01/reward.svg)

[Turkey Run Game — make.fun bounty](https://make.fun/bounty/turkey-run-game-01)

A top-down stealth-escape game. Thanksgiving is coming and you are the
dinner — a turkey fleeing the farm across 5 stages (farmyard, barn,
kitchen, woods edge, woods gate). Hide in haystacks, bushes and corn rows
until your stealth meter fills, toss corn decoys to lure the farmer away,
dash past his lantern cone, dodge the glowing oven and his thrown carving
knives, and reach the woods gate. The farmer patrols, chases, searches and
corners you; get caught three times and dinner is served.

## How to play

- **WASD / arrows** — move
- **SHIFT** — dash (short burst, 1.2s cooldown)
- **H** — hide when standing in hay / bush / corn rows (fills the stealth meter; a full meter is +100 and the farmer loses your trail)
- **E** — toss a corn decoy toward the mouse (lures the farmer, 3 per stage)
- **M** — mute, **R** — restart from an end screen

HUD shows score, distance to the woods gate, lives (3), corn left and dash
readiness. A "SPOTTED!" meter fills while the farmer's lantern cone is on
you; a full meter means he is chasing.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network: every file the game loads lives under `game/` (plain ES modules,
canvas 2D, WebAudio synth for sound).

## Screenshots

Deterministic scenes, frozen from a fresh world with seed 1:
`?shot=start|play|hide|end&seed=1` — title, kitchen chase (cover),
hide moment, caught end screen.
