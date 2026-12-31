# Sleighmate, Waterloo, Wallace, the Nile, the Red Planet, Ragnarök and Emberhold: 3D chess in seven worlds

Play Santa against the Grinch on a gingerbread board in the snow, Napoleon against Wellington on a campaign map at Waterloo, William Wallace against Edward Longshanks on a carved stone board at Stirling Bridge, Cleopatra's Egypt against the Rome of Caesar on a painted stone board beside the Nile, the robots of a base on Mars against visitors from another star, Odin against Loki on an island in a fjord on the last night of the world, or the last kingdom against an orc warband on islands floating in the sky. It runs in the browser, works offline, and is one HTML file of about 2 MB.

## Play

Download `index.html` and open it in a browser. There is nothing to install. Choose Christmas, Waterloo, Scotland, Egypt, Robots, Vikings or Orcs on the start screen. Add `#christmas`, `#waterloo`, `#scotland`, `#egypt`, `#mars`, `#vikings` or `#orcs` to the address to open one directly.

## The pieces

| Piece | Santa's side | The Grinch's side |
| --- | --- | --- |
| King | Santa | The Grinch |
| Queen | Mrs. Claus, in Christmas lights | His queen, in Christmas lights |
| Knight | Reindeer | Max the dog |
| Bishop | Elves | Elves |
| Rook | Chimneys | Chimneys |
| Pawn | Presents | Presents |

| Piece | The French | The British |
| --- | --- | --- |
| King | Napoleon | Wellington |
| Queen | Empress Joséphine | The Duchess of Richmond |
| Knight | Cuirassier | Scots Grey |
| Bishop | Eagle bearer | Ensign |
| Rook | Cannon | Cannon |
| Pawn | Line infantry | Redcoats |

| Piece | The Scots | The English |
| --- | --- | --- |
| King | William Wallace, half his face painted blue | Edward Longshanks |
| Queen | Isabella of Buchan | Margaret of France |
| Knight | Hill rider on a pony | Knight in full mail |
| Bishop | Piper | Longbowman |
| Rook | Schiltron, a ring of spears | Trebuchet |
| Pawn | Clansmen | Men-at-arms |

| Piece | The Egyptians | The Romans |
| --- | --- | --- |
| King | Pharaoh | Julius Caesar |
| Queen | Cleopatra | Livia |
| Knight | War chariot | Horseman of the legion |
| Bishop | Priest of Anubis | Eagle bearer |
| Rook | A sphinx that wakes when it moves | Siege tower |
| Pawn | Spearmen | Legionaries |

| Piece | The robots | The aliens |
| --- | --- | --- |
| King | Prime, first robot of the base | The Overlord, with a brain to match |
| Queen | Nova | The Hive Queen |
| Knight | Lancer on a galloping machine | Rider on a beast of the hive |
| Bishop | Oracle, with satellites | Seer, with floating crystals |
| Rook | Titan, a walking fortress | Flying saucer |
| Pawn | Iso, the robot of RoboMind, in many colours | Visitors of every shape and colour |

| Piece | Odin's side | Loki's side |
| --- | --- | --- |
| King | Odin, with his spear and a raven | Loki, in broken chains |
| Queen | Freyja, in her falcon cloak | Hel, half living and half dead |
| Knight | Sleipnir, the horse with eight legs | Fenrir the wolf |
| Bishop | Valkyries | Dead seeresses |
| Rook | Longships | Ghost ships |
| Pawn | Vikings | Draugr, the walking dead |

| Piece | The kingdom | The warband |
| --- | --- | --- |
| King | King Rowan | Warlord Brugg |
| Queen | Archmage, circled by crystals | Bone witch, circled by skulls |
| Knight | Gryphon | War boar |
| Bishop | Elf rangers | Goblin bombers |
| Rook | Storm towers | War towers |
| Pawn | Swordsmen | Orc raiders |

## Features

- Full chess rules, including castling, en passant and promotion
- Every piece fires, throws or signals as it moves, and fights for a second before a capture
- Waiting pieces have small habits of their own: soldiers salute, horses paw the ground, presents peek out
- Round the Christmas board: igloos, waving snowmen, campfires, and Santa's sleigh waiting with two reindeer
- In Waterloo a drum major and five drummer boys march up beside the board now and then, play, and march off
- In Scotland the castle stands above the Forth and its narrow bridge, with standing stones, heather, Highland cattle and an eagle overhead; pipers and drummers march up beside the board. It is the Scotland of history in 1297, not of any film
- In Egypt the sun goes down behind the pyramids, barges and a Roman galley pass on the Nile, and the great sphinx beside the board sometimes opens its eyes; the band plays the Song of Seikilos, the oldest complete song that has survived
- On Mars the domes of the base stand across from the hive, a rocket waits, saucers and drones cross a sky with two moons, and green light hangs over the aliens
- Check is hard to miss: the king's square beats red with a wall of light round it, a red arrow comes from every attacker, and a message stays until the king is safe
- In Ragnarök the world serpent swims round the island, valkyries fly past under the northern lights, a burning ship drifts on the fjord, and lightning strikes when a king is in check
- In Emberhold a dragon circles the floating islands and sometimes sweeps past the board breathing fire, and gryphons or rocket goblins fly by
- The runes round the Ragnarök board and the glowing cracks in the Emberhold board show whose move it is
- A Bases button shows or hides the round disc under every piece
- Four difficulty levels, or two players on one screen
- Hints, undo, keyboard play, and a saved game you can carry on later
- Sounds generated in the browser, with no audio files

## Build from source

Needs Node.js 22 or later.

```
npm install
npm run build
npm test
```

The build bundles `src/` into `index.html`. The chess engine is in `src/engine.js`, and `src/themes.js` holds everything that differs between the seven games. The fights are in `src/fight.js`. The characters are in `src/pieces.js`, `src/war-pieces.js`, `src/scots-pieces.js`, `src/nile-pieces.js`, `src/mars-pieces.js`, `src/norse-pieces.js` and `src/orcs-pieces.js`. The people, engines, landscape and tunes of Scotland are shared with The Hidden Hand and lie in `../scots/`, those of Egypt and Rome in `../egypt/`, those of Mars in `../robots/`.

`tools/film.mjs` films one battle frame by frame with its own sounds, and `tools/film-cut.mjs` joins the five into a one-minute film (they need Chrome, playwright-core and ffmpeg).

## Credits

Made with [three.js](https://threejs.org) and the Sansita, Sansita Swashed, Bodoni Moda, Libre Caslon Text, Metamorphous, Alegreya, Uncial Antiqua, Cinzel, Chakra Petch, Grenze and Grenze Gotisch fonts. Their licences are in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt). Built with Claude Code.

This is a free, fan-made project. It is not affiliated with or endorsed by Dr. Seuss Enterprises, which owns the Grinch and Max. The characters and places of Emberhold were made up for this game.
