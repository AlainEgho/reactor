# F35 – Urban Air Combat

A fictional 3D arcade flight game through a large, living city. Four missions, three aircraft, one file that works without a network.

## Play

Open `index.html` with a double-click, in a current Chrome, Edge, Firefox or Safari. Nothing has to be installed. Progress, scores and settings are kept in the browser.

| | Desktop | Touch | Gamepad |
|---|---|---|---|
| Left, right | A D or arrows | stick | left stick |
| Climb, dive | E Q, or the mouse | stick | left stick |
| Faster, slower | W S or arrows | Boost, Slow | Y, LB |
| Light bolts (unlimited) | Space or left click | round button | RT |
| Missile (2.6 s to reload) | R | Missile | RB |
| Boost | Shift or right click | Boost | A or LT |
| Flares (unlimited) | F or middle click | Flare | X |
| Roll, orbs pass by | A A or D D, or X | Roll | B |
| Camera: chase, close, cockpit, cinematic | C | camera button | Back |
| Pause | Esc or P | pause button | Start |
| Mute | M | settings | |

If you would rather climb with W and S, swap the pairs in Settings. Settings also has: picture quality, calm camera, time of day, separate volumes, mouse steering, inverted climb, flight assist, automatic fire and the side of the touch stick.

## Missions

1. **City Flight** – from the bay through the avenues to the airport.
2. **The Rival** – a crimson aircraft hunts you, and fights one last duel over the river.
3. **Sky Inferno** – a furnace district by night: smoke, steel, gusts and pillars of fire.
4. **Final Horizon** – a storm over a neon city, and the Core in the middle of it.

Each mission unlocks the next. Flying through the middle of a ring repairs the hull. Targets, close passes, gaps and rolls build a chain that multiplies points up to eight times; a hit breaks it. After a crash you go on from the last checkpoint or start again. Honours unlock paint in the Garage.

Everything that is fired flies in a straight line: bolts, orbs and the missile, which follows nobody and hits everything within 42 m of where it goes off. Nothing in the game models real weapons, guidance or targeting.

## Change it

```
npm install        # three.js, esbuild and the font, from the npm registry
npm run build      # src/ -> index.html
npm test           # the rules, without a picture
npm run test:ui    # every button and key, in a real Chrome (needs playwright-core)
npm run test:full  # the computer flies all four missions in real time, about 8 minutes
```

| File | What it does |
|---|---|
| `levels.js` | the missions: way, buildings on it, light, weather, challenges |
| `route.js`, `city.js` | the winding way and the city around it, built from a seed |
| `flight.js`, `run.js`, `rival.js` | flying, collisions, scoring, the rival. No drawing in here |
| `main.js` | the one loop, the states, and what each event looks and sounds like |
| `camera.js`, `input.js`, `hud.js`, `menu.js`, `save.js`, `sound.js` | as named. All sound is synthesised |
| `jet.js`, `cockpit.js`, `things.js`, `distant.js` | aircraft, cockpit, targets, far traffic |
| `facade.js`, `cityview.js`, `ground.js`, `traffic.js`, `ads.js` | drawing the city, a few blocks per frame |
| `sky.js`, `air.js`, `look.js`, `stage.js`, `fx.js`, `particles.js`, `kit.js` | light, haze, picture quality, explosions |

The renderer (`sky.js`, `air.js`, `particles.js`, `kit.js`, part of `look.js` and `stage.js`) started from Golden Gate Rush in `../golden-rush`, which was not changed.

Third-party work is listed in `THIRD-PARTY-LICENSES.txt`.
