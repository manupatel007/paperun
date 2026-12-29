# Paperun

Open **`index.html`** in a browser to play (no server required). Gameplay and rebuild details: [assets/README.md](assets/README.md).

## Folders

```
index.html          start here
css/                styles
js/                 game code (plain scripts, load order in index.html)
  vendor/           built 3D bundles — see js/vendor/README.md
assets/             art for the game: UI images, textures, 3D source, audio tooling
  img/              bike, hand, logo (SVG)
build/              one-file input used to build three.min.js
voice-studio/       record neighbour voice reactions (open voice-studio/index.html)
```

## Develop

```bash
npm ci
npm run build   # refresh js/vendor/three.min.js and js/vendor/shanti-assets.js
```