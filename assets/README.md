# Paperun 1.7.0 — Street Surprises & Trick Shots

Extract the ZIP and open `index.html` in a browser. No installation, server or internet connection is required. Use WebGL 2 with hardware acceleration for animated residents, pedestrians and 3D traffic. The Canvas fallback uses simpler scenery and still shows dialogue.

The question mark on the main menu opens all 12 voice previews. Meera, Raman, Lata and Arjun each have three original recordings: regular deliveries (happy), perfect throws (amazed), and misses (sad). They apply at both gates and balconies. Reaction bubbles show the mood, not a transcript. The game uses no speech synthesis or online voice service.

Tap the centre of a green ring or press Space to throw. Up and Down aim high or low. Press M for the route map and P or Escape to pause. Three perfect deliveries in a row unlock double points.

For a skill throw, swipe or drag upward from anywhere on the street. A short stroke skims low; a longer stroke adds height. Steer left or right and flick faster for more reach and spin. When the dotted path looks right, release. Return to your starting point to cancel. On a keyboard, hold X to charge a shot and release to throw; Escape cancels. The bike slows briefly while aiming but does not stop.

Five homes marked with diamonds have optional requests. Match the gold marker and release on “Locked!” for a 250-point bonus. Other successful skill throws earn 50 extra points. Bonuses are added after the Rush multiplier. Normal deliveries still score as before.

Three different street events appear each run. The lightning cue tells you what to try. A successful challenge adds 150 points, or 500 for a perfect throw. An ordinary delivery still counts even if you skip the challenge.

- Passing auto: lob the paper over the roof to the balcony.
- Laundry day: skim the balcony rail under the clothesline.
- Garden hose: aim high to keep the newspaper dry.
- Dog chase: hit the green window despite Biscuit’s burst of speed.
- Crosswind: make a skill throw against the gust. The arrow shows wind direction; steer the other way. Keyboard throws compensate partially.

Perfect challenges, perfect special requests and your first Morning Rush can trigger a slow-motion chase camera. Up to three close-ups play per run. Tap or press Space to skip a close-up, or enable reduced motion on your device to disable them. Scoring is the same either way.

## Rebuilding from source

From the repository root, run `npm ci` and `npm run build` to rebuild `js/vendor/three.min.js`, the generated `assets/street.glb`, and `js/vendor/shanti-assets.js`. Game source lives in `js/`; UI images in `assets/img/`; build tooling in `build/` and this folder.

`js/reactions.js` contains the edited audio for offline playback. Rebuilding it is separate: `python assets/prepare-reactions.py <original-studio-zip>` requires NumPy and the combined 12-take studio export. Edit points are specific to those recordings. The recorder's `mad` label maps to `sad` for this pack. Record new takes with `voice-studio/index.html`.

`models.mjs` authors the Shanti Nagar models using Three.js geometry tools. The gate patterns, nameplates, street details and animation are original to Paperun. The offline asset bundle embeds those models and the following Poly Haven photographs and normal maps. No external asset account, key or runtime request is required.

## Material sources

Poly Haven publishes its assets under [CC0](https://polyhaven.com/license). The inputs here use the 1K JPG diffuse and OpenGL normal maps, resized and recompressed as JPG for the game. Source pages and credits:

- [Asphalt 02](https://polyhaven.com/a/asphalt_02) — Rob Tuytel
- [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) — Charlotte Baglioni
- [Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) — Charlotte Baglioni
- [Red Brick](https://polyhaven.com/a/red_brick) — Rob Tuytel
- [Wood Table 001](https://polyhaven.com/a/wood_table_001) — Dimitrios Savva and Rico Cilliers

Three.js is included under the MIT license; see `js/vendor/THREE-LICENSE.txt`. Check the event's rules on third-party materials before submission.
