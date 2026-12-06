# The Keeper's Light

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/rupika-agent/point-and-click-game-v2/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/rupika-agent/point-and-click-game-v2/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A complete, original point-and-click game. It runs in a desktop browser from
static files with no network request, played with mouse and keyboard.

## The story

Wren, apprentice keeper of Gull Rock lighthouse, wakes to a dark lamp, a
rising wind, and the ship *Merryweather* sailing straight for the reef. The
lamp must be lit again before the ship reaches the rocks.

## How to play

1. Talk to **Old Tam** by the cottage door — he knows where everything is.
2. Take the **oil can** from the rowboat on the beach.
3. Take the **matches** from the old chest by the cottage.
4. Click the **lighthouse door**, pour the oil into the lamp.
5. Click the **lamp room** and strike a match. Light the lamp, save the ship.

You have 240 seconds before the *Merryweather* reaches the reef. Press **R**
to restart at any time.

## Controls

- **Mouse**: click hotspots (they glow and carry labels), click the dialogue
  box to finish or advance a line, click an inventory slot to select it.
- **Tab / Shift+Tab**: move the focus ring between hotspots.
- **Enter / Space**: use the focused hotspot, or advance dialogue.
- **1 / 2**: select the oil can or the matches.
- **Esc**: close the dialogue box. **M**: mute. **R**: restart.

## What is in the game

- A hand-painted canvas scene: dusk sky, sea, reef, cottage, lighthouse,
  and two characters (Wren and Old Tam), all drawn in code — no image files.
- Six hotspots, a dialogue box with a typewriter effect, and an inventory
  strip holding two objects.
- Synthesized WebAudio sound effects (clicks, pickups, pouring, a struck
  match, a win chord). No audio files, no network requests at all.

## Play it

Serve `game/` with any static server and open `index.html`:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080 in desktop Chrome
```

## Build / hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game's own code,
taken in a headless browser: the title scene with Tam's first line, a
mid-game scene with both inventory items, the oil poured at the lamp, and
the lit lighthouse saving the ship.

## License

MIT — see [LICENSE](LICENSE).
