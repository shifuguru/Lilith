# LILITH

Browser-based isometric dark-fantasy action adventure. Phaser 3 · TypeScript · Vite · WebGL.

> Milestone 1 — foundation only: placeholder art, one test chamber.

## Run locally

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173 (also exposed on LAN for phone/iPad testing)
```

Other scripts: `npm run build` (typecheck + production build), `npm run preview`, `npm test`.

**Controls:** WASD / arrow keys (8 directions). Touch: drag on the left side of the screen (floating stick, snapped to 8 directions).

## Structure

```
src/
  main.ts            Phaser game config (WebGL, RESIZE scaling)
  core/              config, 8-way direction helpers, touch stick, placeholder textures
  iso/projection.ts  grid <-> screen projection (64x32 tiles) and depth key
  world/             level data (ASCII layout) and grid collision
  entities/player.ts Lilith: input -> grid movement, collision, sprite/depth sync
  scenes/            Boot (texture gen), Game (world + camera), UI (HUD + touch overlay)
public/              PWA manifest and icon
```

Entities live in **grid space** (fractional tiles); `gridToScreen` projects them. Depth = `gx + gy` of the feet/base point. Collision is axis-separated square-vs-tile with wall sliding. Camera zoom scales with viewport height so desktop, iPhone and iPad show a similar area.

## Limitations / outstanding

- All art is generated placeholder graphics; no animation or painted assets.
- Single flat-height level; no elevation or multi-tile objects (depth sort uses one point per object).
- No service worker yet (manifest only); PNG icons for iOS home screen not yet provided.
- Canvas renders at CSS resolution (no devicePixelRatio scaling); may look soft on retina.
- Touch input verified by code review only, not on a physical device.
- No audio, combat, UI, saving or story content.
