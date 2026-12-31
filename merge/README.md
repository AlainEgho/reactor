# Twotown

Join two. Build a world. A small, calm game: put two things of the same kind together and they become something bigger, until a castle stands on an island in the sky.

**Play:** open `index.html` in a browser. It is one file and needs no network.

- Tap the red button for a box. Boxes come by themselves, up to twenty, also while the page is closed. Hold the button to open several.
- Drag one thing onto another just like it. A tent and a tent make a hut; the eighth home is the wonder of the island.
- Three kinds grow on every island: homes (8 steps), garden (6) and friends (6). Each step has its own model.
- Clouds cover part of the land. Each shows what it is waiting for, and lifts when you have made it.
- Visitors ask for a picture with things you have built. **Take picture** photographs them where they stand; the pictures stay in the **Album**. They pay in coins and now and then leave a star, which lifts anything by one step.
- **Secrets:** some things belong together. Put them side by side (a sheep next to the tulips) and something happens. Each island has eight; the album gives a hint for each. Friends that stay side by side bring in a few coins.
- **Gifts** cross the sky, by balloon, sleigh, flying carpet or saucer. Tap one before it is gone (or press G).
- **Rain** (snow at the North Pole, stardust on Mars) makes small green things come up by themselves. The rainbow after it doubles the coins of every join for 40 seconds.
- **Picture of the whole island**, in the album, makes a picture to save or send.
- **Workshop** spends the coins on quicker boxes, better boxes and lucky joins. Drag a thing down to sell it.
- Four islands: Green Valley (the castle), the North Pole (the ice palace), the Nile (the Great Pyramid) and Mars (Star City). The next one opens when the wonder of the last one stands. Day and night pass on all of them.
- Nobody can lose, there is no clock, and nothing is for sale for real money.
- Keyboard: arrow keys choose a square, Enter picks up and puts down, B opens a box.
- The game saves itself in the browser.

## Building

`npm install`, then `node build.mjs` writes `index.html`. `npm test` checks the rules and lets a robot play whole islands.

| File | |
|---|---|
| `src/game.js` | the rules, without any drawing |
| `src/secrets.js` | what belongs together, with the hints and stories |
| `src/valley.js`, `src/north.js`, `src/lands.js` | the models of the islands |
| `src/worlds.js` | names, people, colours and light of each island |
| `src/world.js` | sky, island, clouds, walkers, weather, day and night |
| `src/carriers.js` | what brings the gifts |
| `src/sound.js` | all sounds and the music, made by the browser |
| `src/main.js` | screen, fingers, visitors, album |

Some models borrow parts from `../egypt`, `../robots` and `../scots`. Everything is drawn and sounded by code; the only outside parts are three.js and two fonts, see `THIRD-PARTY-LICENSES.txt`.
