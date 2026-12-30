# The Hidden Hand

Two hidden armies meet in Normandy in 1944, at sunrise: the Allies and the Germans, or any two of seven. Neither side knows who stands where. Find the enemy's flag before they find yours.

**Play:** open `index.html` in a browser. It is one file and needs no network.

- Against the computer (easy, medium, hard) or a friend on the same device. When the device changes hands, every piece goes back under its cloak.
- **Seven armies** (1944): Allies, Germans, Japanese, Russians, Arabs, Turks and Armenians. Tap a flag in the row *Your army* or *Against* on the start screen. The name in front of a row opens the hall with the commanders; there, tap a card: its flag waves, its commander stands in front of it and its band plays a few bars. Each has its own men, commanders, tank, car, aeroplanes, flag, marks, music and alarm call in its own language. The first side wears blue bands and the second red ones, whoever they are. The rules are the same for all (`src/armies.js`: who they are; `src/guests.js`: how they look; `src/muster.js`: the choosing).
- Place all forty pieces yourself: pick a kind in the tray and tap squares, or drag it onto the field. **Fill** places whoever is left, **Last army** brings back the line-up from your previous game, and dragging a piece back to the tray takes it off again.
- On a phone the armies' name tags with the piece counts are left out, the special weapons are small, and Hint, Turn, Ranks, View, Sound, Music and Menu wait behind one **Settings** button.
- The loader (`src/loader/`) comes first in the page, with its own picture for each war, so it shows before the fonts and the game have arrived.
- **War**, at the top of the start screen (and under **View**), chooses Waterloo (1815), Scotland (1297), Egypt (30 BC), Robots (Mars, 2150) or World War II (1944).
- **Robots** is Mars in the year 2150: Prime, Nova and the machines of the first base, with the robot of RoboMind among them, against visitors from another star with their overlord, hive queen and beasts. Plasma guns and living cannons stand beside the board, which is a steel table with lights; shuttles and saucers fly over, meteors fall, a giant robot walks past, and the ground shows Mars with its real mountains and valleys. The ponds are full of slime. The trap of the robots is a mine on legs, that of the aliens a plant that swallows whoever steps on it.
- **Egypt** is the Nile at sunset: Cleopatra, her son the young pharaoh, war chariots, Nubian archers and a servant of the crocodile god against Julius Caesar, Agrippa, a gladiator, masked horsemen and the legion. Catapults and great crossbows stand beside the board, look-outs throw the sun with their mirrors, fire pots and burning arrows fly over, a sphinx and a temple watch, and the ground shows the way from Rome to the Nile. The trap of the Egyptians is a jar full of asps, that of the Romans is stakes, iron thorns and fire.
- **Scotland** is Stirling Bridge: William Wallace, Andrew Moray and their clansmen against Edward Longshanks, the Earl of Surrey and theirs. Trebuchets and great crossbows stand beside the board, runners blow horns from log towers, arrows and burning stones fly over, a column crosses the bridge under the castle, and the ground shows Scotland with its towns. The mine is a fire trap of pitch barrels and stakes. It is the Scotland of history, not of any film.
- The page comes back with the other war and every other choice as it was; it is remembered.
- **View** holds how the field looks, and is remembered: the ground (the general's map table to begin with, or a flat battlefield with faintly scratched squares, or the same field as hilly terrain with height lines; the hills change nothing in the rules), the blue and red stands and dots (none, or shown), who the pieces look at (you or the enemy), whether the camera goes in close for fights, whether there are planes and guns, and which armies you see: 1944, or Waterloo. Changing the armies keeps your game.
- Every fight is played out on the board, seen from above. Choose **Close up** under View to have the camera go in for it; a tap speeds it up.
- The war goes on around the board. Two howitzers and a cannon on each side, with their crews, load and fire; when a piece is beaten, the guns of the winners answer. Transports drop soldiers, crates and now and then a jeep by parachute; bombers and dive bombers come over in between. It is only for show: everything comes down beside the squares or in a pond, and no piece is ever lost to it.
- **The winner gets a show.** Night falls, the loser's flags come down, and the landmark of the winning army rises behind the field: Victory of Ararat for the Armenians, of the Eiffel Tower for the French, of the Statue of Liberty for the Allies, and so on for all fifteen armies. Fireworks go up in its colours, and one of them draws its emblem. A tap brings the result at once. With reduced motion the landmark simply stands there (`src/landmarks.js`: what rises; `src/triumph.js`: the show).
- **Time** and **Weather**, on the start screen and under **View**. Time is Live (a day of five minutes, from sunrise to a night with moon and stars), or it stays Night or Day. With live weather, about once a minute it turns to sun, cloud, mist, rain or a thunderstorm; off, the sky stays clear. In the classic game neither changes the rules.
- **Losses show beside the board** (1944). When an army has lost a quarter of its men, an enemy aeroplane bombs its first cannon; at half, the next one; at three quarters, artillery brings down both its outposts, which catch nobody any more, and its last cannon. The ruins burn for the rest of the game (`src/ruin.js`). On an upright screen guns and outposts stand behind their own army.
- The ground under the squares shows Europe, in shades of the earth: coasts, great rivers and mountains, north away from the Allies. It has no borders, since those of today are not those of 1944 or 1815.
- A watchtower stands on each corner. Its light wanders over the enemy's men: two thin laser lines while the sun is up, on either side of what it sees, and a searchlight after dark. It never looks at its own, and whoever moves while the light is on him sets off the alarm: the guard shouts, the siren goes and a gun answers. In the classic game it is only for show. The light picks men by where they stand, never by who they are. **Planes, guns, alarms** under View switches it all off.
- Now and then a band strikes up, on one side and then the other. The guests play Sakura Sakura, Kalinka, the Volga Boatmen, Mozart's Rondo alla Turca and tunes written for this game in the manner of each country, on koto, balalaika, oud, zurna and duduk, all made by the browser. The Americans and the Germans play Yankee Doodle, Battle Hymn of the Republic, Garryowen and The Girl I Left Behind Me; Der Hohenfriedberger, Die Wacht am Rhein, Ich hatt' einen Kameraden and Muss i denn. The game plays them itself, note by note. **Music** switches them off, or starts one straight away.
- The game saves itself. **Carry on** on the start screen picks it up again.
- Keyboard: arrow keys choose a square, Enter picks up and puts down, Delete takes a piece off while you place your army, Escape lets go.

## Rules

Forty pieces a side on a ten by ten field with two ponds. The start screen has a choice for them: **Usual** keeps them where they always lie, **Random** puts them anywhere along the two middle rows, touching (then they are one long lake) or apart, on a different map every game. Both armies always face the same water. Pieces move one square forwards, backwards or sideways.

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

### Special weapons

The start screen offers two sets of rules: **Classic**, as above, and **Special weapons**. With special weapons each side has three, for one use each, and using one takes the turn.

| 1944 | Waterloo | Scotland | Egypt | Robots | What it does | Where |
|---|---|---|---|---|---|---|
| Radar | Spyglass | Falcon | Horus, the falcon | Scan drone | reveals who one enemy is, for the rest of the game; of a mine or the flag it says only that it does not move | any hidden enemy |
| Tomahawk | Rocket | Trebuchet | Ballista | Nova shot | destroys it | a colonel or major (tank or jeep in 1944, horseman, charioteer, rider, champion or breaker in the other wars) that is already known |
| Smoke | Smoke | Smoke | Sandstorm | Dust storm | hides one of your men again, and lets him change places unseen with a hidden neighbour | a man of yours the enemy knows; an eye marks them |

In this game live weather and the watchtowers count too, as long as they are switched on:

- **Mist:** nobody sees who moves. No boot is left behind, and a scout can run without giving himself away.
- **Mud**, after heavy rain: a tank or jeep that has just moved rests for a turn, and scouts get no further than three squares.
- **Lasers and searchlights** (1944; in 1297 and 30 BC polished shields and fires, in 2150 beams of light): whoever moves while an enemy light is on him is recognised for the enemy's next turn. After it he is under his cloak again, unless he ran or fought.

The computer plays only from what its side can see. It never looks under your cloaks.

## Build

```
npm install
npm run build   # writes index.html
npm test        # rules and computer player
```

`src/engine.js` holds the rules, `ai.js` the computer player, `figures.js` the pieces, `battle.js` the fights, `world.js` the battlefield, `board.js` the table and ponds, `field.js` the open ground, `main.js` the game itself. For 30 BC look in the files that end in `30` with `egypt.js` (the map) and `../egypt/`, for 2150 in the files that end in `21` with `mars.js` (the map) and `../robots/`, and for 1297 in the files that end in `97` (`figures97.js`, `battle97.js`, `world97.js`, `sides97.js` and so on), `scotland.js` (the map) and `../scots/`, which the chess game uses too. `figures44.js`, `battle44.js` and `world44.js` hold what is different in 1944, `air.js` the aeroplanes, `drop.js` the parachutes, `front.js` the guns and their crews, `boom.js` the explosions, `songs.js` the songs, `europe.js` the map, `hills.js` the hills, `weather.js` and `light.js` the weather and the hour, `outpost.js` the watchtowers, `specials.js` the special weapons, and `era.js` says which war it is.

The map is made with [Natural Earth](https://www.naturalearthdata.com), which is in the public domain. Made with [three.js](https://threejs.org). Licences are in `THIRD-PARTY-LICENSES.txt`.
