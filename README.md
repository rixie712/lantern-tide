# lantern-tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/rixie712/lantern-tide/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/rixie712/lantern-tide/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

🏮 **Lantern Tide** — a complete night-pier fishing game for the desktop
browser. One night (18:00–03:00), three fishing spots, three baits and ten
original species that change with spot, bait and hour: the rarest fish only
bite after midnight, in deep water, on the right bait.

- 🎣 Charge-and-release casting: far casts reach deep, heavy fish
- 👀 Read the bite: nibbles lie and scare the fish if you strike, the real
  bite flashes **!** — a fast hook is a Perfect Hook worth +25%
- 💪 Tension fight: hold to reel, ease off in the yellow, red snaps the line;
  fish surge and leap, stamina and reel progress always on screen
- 📒 A catch log that counts every fish and totals what the night was worth
- 🛒 A pier shop: bait packs, a pro rod (wider green zone), a swift reel
- 🐟 10 species drawn procedurally, each with its own shape, pattern and glow
- 🌙 Dusk-to-midnight sky, moon glitter, lantern light, synthesized sound —
  plain static files, no network, fully offline

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

Hold `SPACE` (or mouse) to charge a cast, release to throw. Press `SPACE`
on the bite, then hold/release to keep line tension in the green.
Keys `1`–`3` change spot, `Q` changes bait, `L` opens the log, `S` the shop.
Everything is also clickable.

## Source layout

- `game/src/fish-species.js` — spots, baits, the 10 species, weighted picks
- `game/src/fish-art.js` — procedural fish drawing per species
- `game/src/scene-renderer.js` — sky, sea cutaway, pier, angler, rod, line
- `game/src/fishing-game.js` — the cast → bite → fight → catch state machine
- `game/src/hud-and-panels.js` — HUD, meters, catch card, log + shop, summary
- `game/src/audio-synth.js` — WebAudio sound effects, no audio files
- `game/src/main.js` — boot, input, render loop, screenshot scenes

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
