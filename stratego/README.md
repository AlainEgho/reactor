# The Hidden Hand

Two hidden armies meet in Normandy in 1944, at sunrise. Neither side knows who stands where. Find the enemy's flag before they find yours.

**Play:** open `index.html` in a browser. It is one file and needs no network.

- Against the computer (easy, medium, hard) or a friend on the same device. When the device changes hands, every piece goes back under its cloak.
- Place all forty pieces yourself: pick a kind in the tray and tap squares, or drag it onto the field. **Fill** places whoever is left, **Last army** brings back the line-up from your previous game, and dragging a piece back to the tray takes it off again.
- **View** holds how the field looks, and is remembered: the ground (a battlefield with faintly scratched squares, or the general's map table), the blue and red stands and dots (none, or shown), who the pieces look at (you or the enemy), whether the camera goes in close for fights, whether there are planes and guns, and which armies you see: 1944, or Waterloo. Changing the armies keeps your game.
- Every fight is played out close up. Tap to speed it up, or choose **From above** under View.
- The war goes on around the board. Two howitzers and a cannon on each side, with their crews, load and fire; when a piece is beaten, the guns of the winners answer. Transports drop soldiers, crates and now and then a jeep by parachute; bombers and dive bombers come over in between. It is only for show: everything comes down beside the squares or in a pond, and no piece is ever lost to it.
- The game saves itself. **Carry on** on the start screen picks it up again.
- Keyboard: arrow keys choose a square, Enter picks up and puts down, Delete takes a piece off while you place your army, Escape lets go.

## Rules

Forty pieces a side on a ten by ten field with two ponds. Pieces move one square forwards, backwards or sideways.

| Rank | Piece | In each army | |
|---|---|---|---|
| 10 | Marshal | 1 | falls to a spy who attacks him |
| 9 | General | 1 | |
| 8 | Colonel | 2 | |
| 7 | Major | 3 | |
| 6 | Captain | 4 | |
| 5 | Lieutenant | 4 | |
| 4 | Sergeant | 4 | |
| 3 | Engineer | 5 | clears mines |
| 2 | Scout | 8 | runs any distance in a straight line |
| 1 | Spy | 1 | beats the marshal, only when attacking |
| | Mine | 6 | never moves, blows up everyone but an engineer |
| | Flag | 1 | never moves |

- The higher rank wins a fight, and equal ranks both fall. Pieces that have fought, and scouts that have driven far, stay revealed.
- A boot on a cloaked piece means it has moved.
- You win by taking the flag, or when the other side has nobody left who can move.
- A piece may not go back and forth between the same two squares more than three turns running. After 300 turns without a fight the game is a draw.

The computer plays only from what its side can see. It never looks under your cloaks.

## Build

```
npm install
npm run build   # writes index.html
npm test        # rules and computer player
```

`src/engine.js` holds the rules, `ai.js` the computer player, `figures.js` the pieces, `battle.js` the fights, `world.js` the battlefield, `board.js` the table and ponds, `field.js` the open ground, `main.js` the game itself. `figures44.js`, `battle44.js` and `world44.js` hold what is different in 1944, `air.js` the aeroplanes, `drop.js` the parachutes, `front.js` the guns and their crews, `boom.js` the explosions, and `era.js` says which war it is.

Made with [three.js](https://threejs.org). Licences are in `THIRD-PARTY-LICENSES.txt`.
