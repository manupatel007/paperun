# Paperun 1.4.1 — Neighbourhood Voices

Extract the ZIP and open `index.html` in a browser. No installation, server or internet connection is required. Use WebGL 2 with hardware acceleration for animated residents, pedestrians and 3D traffic. The Canvas fallback uses simpler scenery and still shows dialogue.

The question mark on the main menu opens six voice previews. Meera and Lata use original recordings for regular deliveries (happy), perfect throws (amazed), and misses (sad), regardless of the type of house. Their reaction bubbles show the mood, not a transcript. Raman still uses a scripted caption and, where available, a local Hindi or English speech voice. No online speech service is used.

Tap the centre of a green ring or press Space to throw. Up and Down aim high or low. Press M for the route map and P or Escape to pause. Three perfect deliveries in a row unlock double points.

## Rebuilding from source

From the source repository root, run `npm ci` and `npm run build` to rebuild the Three.js bundle, original GLB and `shanti-assets.js`. Build inputs are in `assets/` in the repository and are not required to play the packaged game.

`reactions.js` contains the edited audio for offline playback. Rebuilding it is separate: `python assets/prepare-reactions.py <original-studio-zip>` requires NumPy and the original six takes. Edit points are specific to those recordings. The recorder's `mad` label maps to `sad` for this pack.

`models.mjs` authors the Shanti Nagar models using Three.js geometry tools. The gate patterns, nameplates, street details and animation are original to Paperun. The offline asset bundle embeds those models and the following Poly Haven photographs and normal maps. No external asset account, key or runtime request is required.

## Material sources

Poly Haven publishes its assets under [CC0](https://polyhaven.com/license). The inputs here use the 1K JPG diffuse and OpenGL normal maps, resized and recompressed as JPG for the game. Source pages and credits:

- [Asphalt 02](https://polyhaven.com/a/asphalt_02) — Rob Tuytel
- [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) — Charlotte Baglioni
- [Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) — Charlotte Baglioni
- [Red Brick](https://polyhaven.com/a/red_brick) — Rob Tuytel
- [Wood Table 001](https://polyhaven.com/a/wood_table_001) — Dimitrios Savva and Rico Cilliers

Three.js is included under the MIT license; see `THREE-LICENSE.txt`. Check the event's rules on third-party materials before submission.
