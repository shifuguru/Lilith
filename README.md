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

**Controls:** WASD / arrow keys (8 directions); E / Space / Enter to interact, 1-9 to choose, Esc to close. Touch: drag on the left side of the screen (floating stick); tap the glowing prompt (bottom-right) to interact and tap choices in the dialogue panel.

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
  identity/          four hidden affinities (First Woman, Exile, Survivor, Unfallen), conditions, localStorage persistence
  interaction/       dialogue graph/runner, interactables, InteractionController
  ui/                interaction prompt + dialogue panel (touch-sized)
  world/responses.ts, markers.ts  identity-driven light responses, in-world interaction markers
  scenes/            Boot (texture gen), Game (world + camera), UI (HUD + touch overlay)
public/              PWA manifest and icon
```

Entities live in **grid space** (fractional tiles); `gridToScreen` projects them. Depth = `gx + gy` of the feet/base point. Collision is axis-separated square-vs-tile with wall sliding. Camera zoom scales with viewport height so desktop, iPhone and iPad show a similar area.

## Identity & interaction (Milestone 4)

`lilith` (`identity/index.ts`) tracks four independent affinities (0-100, never shown to the player) that overlap freely; none is a class. Choices apply effects and flags; content queries bands (`faint`/`strong`/`deep`) through data-driven `Condition`s. State autosaves to `localStorage` (`lilith.identity.v1`). Five discoveries in the basin are authored in `world/areas/basinInteractions.ts` (add new ones there); revisits and some options vary by identity, and the obelisk and pool lights respond to strong Unfallen / First Woman. Tests: `identity/identity.test.ts`, `interaction/interaction.test.ts`.

## Deployment (GitHub Pages)

Pages workflow: `.github/workflows/deploy.yml` (type-check, test, build, publish `dist/` on push to `main`). `vite.config.ts` sets `base: '/Lilith/'` and the manifest uses relative paths, so the site is served from `https://shifuguru.github.io/Lilith/`. One-time setup: Settings > Pages > Source = "GitHub Actions". Note that `npm run dev` also serves under `/Lilith/`.

## Limitations / outstanding

- Art is generated procedurally at boot (canvas 2D, no external files); trees and rocks are somewhat stylised, and ground painting (~1-2 s) is synchronous at boot.
- Lilith is the Milestone 1 placeholder, small relative to the new props.
- `core/audio.ts` provides hooks only (`zoneChange`, `footstep`); no sound is played.
- Water and the rim are solid; no elevation. Props are single-point depth sorted (long walls use 1-tile segments).
- No service worker; canvas renders at CSS resolution (soft on retina).
- Touch input and iPhone/iPad performance are unverified on physical devices (only headless software WebGL, ~12 fps at 800x450).
- Only five interactions; no factions, NPCs, quests or branching campaign. Touch interaction verified only in a desktop browser emulation.
- No combat, enemies or inventory.
