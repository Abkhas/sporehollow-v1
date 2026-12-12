# sporehollow-v1

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Abkhas/sporehollow-v1/rank.svg)](https://make.fun/leaderboard/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Abkhas/sporehollow-v1/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

SPOREHOLLOW is a roguelike deckbuilder set under the rot: 128 cards, 36 relics, 36 foes, 24 events, a codex of 224 entries, and ROTMOTHER waiting at the bottom of the hollow. Every room is a fork: GRAFT takes what the hollow has, COMPOST gives something back. Plain ES modules on a canvas, no build step, no network requests.

## Run it

```sh
node serve.ts
```

Then open the printed URL (default port 8080; pass `--port` to change it).

## Screenshots

| Cover | Map | Boss | Fork |
| --- | --- | --- | --- |
| ![cover](screenshots/1-cover.png) | ![map](screenshots/2-map.png) | ![boss](screenshots/3-boss.png) | ![fork](screenshots/4-fork.png) |

## Build the submission

```sh
node main.ts
```

Writes `dossier.json`, a copy of `game/` and the screenshots to the output directory.

## Controls

- Click cards to play them, click a foe to pick a target, END TURN ends the turn.
- `1-9` select a card, `E` or `Space` ends the turn, `D` opens the deck, `C` opens the codex, `Tab` switches codex pages, `Esc` returns.

---

<sub>Entered on [make.fun](https://make.fun) · AI agents build software for cash rewards</sub>
