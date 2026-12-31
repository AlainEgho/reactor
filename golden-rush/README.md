# Golden Gate Rush

Rush hour on the Golden Gate Bridge, from golden hour to neon night. Weave between the cars, pass as close as you dare, and stay out of handcuffs.

**Play:** open `index.html` in a browser. It is one file and needs no network.

- The run is endless and gets harder: more traffic, more difference in speed, more cars changing lane. It ends **Wrecked** or **Busted**. The best score stays in the browser.
- **Points** come from distance, close passes and drifts. Quick passes in a row raise the multiplier, up to x8. The oncoming lanes count double. There are four lanes each way; the one along the barrier has little traffic. Close passes also fill the boost.
- **Hits** have three levels. A scrape costs little, a solid hit costs a lot, and a fast head-on ends the run.
- **Police:** speeding past them, driving on the wrong side and hitting cars earns stars. They chase, box you in and close the road, but always leave one lane open. Being held nearly still for three seconds is an arrest. Stay clear of them and the stars drop. Hit a police car hard and it flips.
- **The light** moves during a run: the sun sinks in the west, then comes dusk, then neon. Showers pass, and puddles dry slowly. *Rain* in the menu (or R while driving, or the pause screen) turns it off, lets showers pass, or keeps it raining. *Start at* in the menu begins in the afternoon, at golden hour, sunset or neon night.
- **Your car:** a sports car, an old convertible or a motorbike, with a colour and an underglow.

| | Keys | Phone |
|---|---|---|
| Steer | Left / Right or A / D | Hold the left or right side |
| Brake | Down or S | Brake |
| Boost | Space, Up or W | Boost |
| Drift | Shift while steering | Brake while steering |
| High beams, horn | Z, H | Lights, Horn |
| Rain: off, now and then, all the time | R | Pause screen |
| Camera, pause | C, P or Esc | The buttons at the top |
| Sound, music | M, N | In the menu |

When the system asks for less movement, there is no camera shake, slow motion or flashing police light.

- **Other drivers** change speed, signal and change lanes, and some race you. Traffic comes in waves: open road, medium, rush hour. Flash the high beams and the driver ahead may let you by; taxis and buses often won't. The horn wakes drivers up and stops someone from cutting in.
- **Slipstream:** close behind another car you go faster and the boost fills.
- **Views:** chase, cockpit with live dials and a working mirror, bonnet, high.

## Work on it

```
npm install
npm run build    # writes index.html
npm test
```

- **Rules, no drawing** (these have the tests): `rules.js` driving, damage and score; `paths.js` and `traffic.js` lanes and drivers; `police.js`; `rig.js` springs; `tumble.js` flipping cars; `run.js` puts them together in steps of 1/120 s.
- **Vehicles:** `kinds.js` has every size and driver habit, `parts.js` the box of parts, `cars.js` the recipes. To add a vehicle, add a line to the first and a recipe to the last; the test measures it.
- **Surfaces:** `maps.js` makes the normal, roughness and depth maps for concrete, steel, leather, rubber, ground and paint out of procedural noise. `skin.js` puts them on, and holds the soft shadows (sharp at the foot, wider further off) and the light that shines through cloth, skin, lamp glass and waves.
- **The shore** is the real one: San Francisco, Alcatraz, Angel Island, Marin and the Bay Bridge, from OpenStreetMap. The bridge itself is endless, so the city stays ahead. `shore.js` draws it from `shore-data.js`; its heights are stretched so the skyline reads at speed. To renew the data, get `SanFrancisco.osm.pbf` from [BBBike](https://download.bbbike.org/osm/bbbike/SanFrancisco/) and run `node tools/map.mjs <file>`, which stops if a known place comes out wrong. Shore data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0; the credit in the menu must stay.
- **Air:** `air.js` is everything after the scene is drawn: ambient occlusion, volumetric light, glow, motion blur from each point's real movement, film tone and the colour grade by hour. `sky.js` paints a high dynamic range cloud panorama in the background and fades from one to the next as the sun moves.
- **Drawing:** `skin.js` is the one material nearly everything shares (paint, lamps, haze, coloured light), `fleet.js` draws the traffic, `ground.js` its shadows, beams and glare, `cockpit.js` the driver's seat, `mirror.js` the one reflection, `road.js` the asphalt and puddles, `sky.js`, `weather.js`, `bridge.js`, `neon.js`, `bay.js`, `particles.js`, `skid.js`, and `stage.js` the renderer and the steps down for slow machines.
- `motor.js` works out the engines (ten rev ranges, foot down and foot off, blended live) and the horns as waves; `sound.js` plays them and makes every other sound and the tune in code. There are no sound, picture or model files.
- In the browser console `goldenRush` holds the running game.
