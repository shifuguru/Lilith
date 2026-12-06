# LILITH

Browser-based isometric dark-fantasy action adventure. Phaser 3 · TypeScript · Vite · WebGL.

> Milestone 2 — The Primordial World: one explorable desert basin (Sunken Sanctum, Broken Gate, Ribcage of the Rejected, Petrified Grove, oasis) with procedurally painted art and atmosphere. Lilith is still the Milestone 1 placeholder.

## Run locally

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173/Lilith/ (also exposed on LAN for phone/iPad testing)
```

Other scripts: `npm run build` (typecheck + production build), `npm run preview`, `npm test`.

**Controls:** WASD / arrow keys (8 directions). Touch: drag on the left side of the screen (floating stick, snapped to 8 directions).

## Structure

```
src/
  main.ts            Phaser game config (WebGL, RESIZE scaling)
  core/              config, 8-way direction helpers, touch stick, placeholder textures
  iso/projection.ts  grid <-> screen projection (64x32 tiles) and depth key
  world/             level + collision (tiles and prop-footprint rects), prop registry, Environment
  world/areas/       data-driven area definitions (primordialBasin.ts); add new areas here
  art/               procedural canvas painters: ground, props (stone/flora/bones), fx textures
  fx/atmosphere.ts   dust, mist, cloud shadows, pulsing glows, water glints
  entities/player.ts Lilith: input -> grid movement, collision, sprite/depth sync
  scenes/            Boot (texture gen), Game (world + camera), UI (HUD + touch overlay)
public/              PWA manifest and icon
```

Entities live in **grid space** (fractional tiles); `gridToScreen` projects them. Depth = `gx + gy` of the feet/base point. Collision is axis-separated square-vs-tile with wall sliding. Camera zoom scales with viewport height so desktop, iPhone and iPad show a similar area.

## Deployment (GitHub Pages)

Pages workflow: `.github/workflows/deploy.yml` (type-check, test, build, publish `dist/` on push to `main`). `vite.config.ts` sets `base: '/Lilith/'` and the manifest uses relative paths, so the site is served from `https://shifuguru.github.io/Lilith/`. One-time setup: Settings > Pages > Source = "GitHub Actions". Note that `npm run dev` also serves under `/Lilith/`.

## Limitations / outstanding

- Art is generated procedurally at boot (canvas 2D, no external files); trees and rocks are somewhat stylised, and ground painting (~1-2 s) is synchronous at boot.
- Lilith is the Milestone 1 placeholder, small relative to the new props.
- `core/audio.ts` provides hooks only (`zoneChange`, `footstep`); no sound is played.
- Water and the rim are solid; no elevation. Props are single-point depth sorted (long walls use 1-tile segments).
- No service worker; canvas renders at CSS resolution (soft on retina).
- Touch input and iPhone/iPad performance are unverified on physical devices (only headless software WebGL, ~12 fps at 800x450).
- No combat, enemies, inventory, quests or dialogue.
