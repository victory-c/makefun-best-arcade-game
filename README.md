# makefun-best-arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/victory-c/makefun-best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/victory-c/makefun-best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

KILN / Orbit Salvage is an original one-pilot magnetic salvage arcade. Orbit a hungry furnace, hold to collect up to five shards, then release to fire your load into the core. Larger loads multiply their own value, but slow your ship and build dangerous heat. Keep banking to chain up to ×8. Graze cinders for points, shoot through them with your delivery, and dash through danger. Every 22 seconds the furnace gets nastier.

Original procedural canvas art, synthesized sound effects and a minimal evolving electronic score. No engine, downloads, build step, tracking, payments or external game assets. Desktop keyboard and mouse; keyboard-only controls also work.

## Run it

```sh
node serve.ts
# Open http://127.0.0.1:8080 in desktop Chrome.
# Node.js 22.18+; no package install required.
```

## Controls

- Mouse: steer around the furnace. A/D or Left/Right: keyboard orbit.
- Hold left click or J: attract nearby mint and amber scrap.
- Release: launch cargo into the core. A five-shard load cools you completely.
- W/S or Up/Down: adjust orbit radius.
- Space: shielded dash and coolant; three-second recharge.
- P / Escape: pause. M: sound toggle. Enter: start / instant restart.
- Losing focus pauses the shift. Best score is stored locally when storage is available.

## Risk and scoring

Mint shards start at 100 points; amber at 180. Each shard is worth its base value × the number of shards in the load × your current chain. Deliver within six seconds to maintain the chain. Carrying cargo increases heat; 100° costs a hull point and the cargo. Cinder collisions also cost hull. Three hull points per shift. Cinder grazes award 25 × chain, and delivery shots can destroy cinders for 75.

## Artifact protocol

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
node --test tests/*.test.mjs
```

`main.ts` resolves files relative to itself, copies `game/` and `screenshots/`, then calls the kit's unchanged `vendor/makefun-game.ts` to produce a deterministic `dossier.json`. It requires only the Node standard library and writes only to the output directory. Game sources are split by simulation, arena rendering, dashboard, screens, controls, audio and the fixed-step loop. Browser automation tools are development-only, not runtime dependencies.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dsps50bd&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
