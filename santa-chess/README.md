# Santa vs the Grinch: 3D Christmas chess

A 3D chess game on a gingerbread board in the snow. It runs in the browser, works offline, and is one HTML file under 1 MB.

## Play

Download `index.html` and open it in a browser. There is nothing to install.

## The pieces

| Piece | Santa's side | The Grinch's side |
| --- | --- | --- |
| King | Santa | The Grinch |
| Queen | Mrs. Claus, in Christmas lights | His queen, in Christmas lights |
| Knight | Reindeer | Max the dog |
| Bishop | Elves | Elves |
| Rook | Chimneys | Chimneys |
| Pawn | Presents | Presents |

## Features

- Full chess rules, including castling, en passant and promotion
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

The build bundles `src/` into `index.html`. The chess engine is in `src/engine.js`, and the characters are in `src/pieces.js`.

## Credits

Made with [three.js](https://threejs.org) and the Sansita and Sansita Swashed fonts. Their licences are in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt). Built with Claude Code.

This is a free, fan-made project. It is not affiliated with or endorsed by Dr. Seuss Enterprises, which owns the Grinch and Max.
