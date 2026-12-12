# Cinder Archive

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=cinder-archive)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ryocookie/cinder-archive/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=cinder-archive#leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ryocookie/cinder-archive/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=cinder-archive#leaderboard)

A roguelike deckbuilder set in a candle-lit haunted archive. You are the
night archivist, climbing ten floors of whispering shelves with a satchel
of cards. Ink moths, dust wraiths, tome golems and worse nest between the
stacks — every enemy telegraphs its next move, so each turn is a small
puzzle of damage, Block and timing. Choose your path room by room across a
branching map: battles, elites, rest nooks, a moth merchant, strange
events and forgotten strongboxes. Win cards, relics and gold, upgrade what
matters, and burn your way up to the Ashen Archivist, who fights in two
phases and summons help when the pages start to smoulder.

## How to play

- **Goal:** climb the map and defeat the Ashen Archivist on the top floor.
- **Combat:** each turn you draw 5 cards and get 3 Energy. Click a card to
  play it; attack cards then ask for a target — click an enemy. The badge
  above each enemy shows its intent (attack damage, Block, buff or debuff).
  Block absorbs damage and mostly falls away at the end of your turn.
  Poison ticks each turn, Vulnerable makes hits land harder, Weak softens
  them, Strength adds damage.
- **Keyboard:** `1`–`9` select/play cards, `Space` or `E` ends the turn
  (or confirms a target), `←` `→` move focus, `Enter` confirms, `Esc`
  cancels targeting, `M` mutes.
- **After a victory:** pick 1 of 3 cards (or skip). Elites also drop a
  relic. Rest rooms heal you or upgrade a card; the shop sells cards, a
  relic, and card removal.
- **Content:** 25 cards (attacks, skills, powers across three rarities,
  every one upgradable), 10 enemy types plus elites and a two-phase boss,
  9 relics with real mechanical effects, and a seeded branching map.
- Add `?seed=N` to the URL to replay the same climb.

## How to run

Play it locally (Node 22.18 or later, no build step):

```sh
node serve.ts
```

then open <http://localhost:8080> in desktop Chrome. The game is plain
static files under `game/` and plays offline with no network requests.

Build the make.fun dossier the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

Retake the screenshots (Playwright + Chromium):

```sh
node tools/shots.mjs          # the four entry screenshots
node tools/shots.mjs --play   # play-test: real input + full autopilot runs
```

## Source layout

- `game/src/config.js` — field size, palette, card geometry, run tuning
- `game/src/random.js` — seeded RNG for reproducible climbs
- `game/src/cards.js` — 25 card definitions, the starter deck, 9 relics
- `game/src/enemies.js` — 10 enemy types, elites, the two-phase boss
- `game/src/map.js` — branching climb-map generation
- `game/src/combat.js` — turn-based card combat: energy, Block, statuses, intents
- `game/src/run.js` — run state, rooms, rewards, shop, events, autopilot
- `game/src/art.js` — every creature and icon, drawn with canvas paths
- `game/src/render.js` — layout (shared with input) and all screens
- `game/src/input.js` — mouse and keyboard play
- `game/src/audio.js` — small synthesised WebAudio effects
- `game/src/shots.js` — the `?shot=` screenshot scenes
- `game/src/main.js` — boot, the loop, combat resolution timing

---

Entered in [Make the best roguelike deckbuilder game](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=cinder-archive) on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=cinder-archive).
