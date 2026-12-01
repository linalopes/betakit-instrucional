# Architecture

beta kit keeps three production workflows independent.

## Spatial design

Maps, tilesets, furniture, architectural elements, and spatial artwork are produced outside the application in Tiled Map Editor. The project owner supplies those files. Software work must not generate or redesign spatial assets.

The reserved source directory is `design/tiled/production/`.

Tiled is the source of truth for spatial design. Original `.tiled-project`, `.tmj`, `.tsj`, and referenced `.png` files stay editable. Relative asset references must be preserved. Future runtime conversion must not overwrite those sources. Map dimensions, room coordinates, and object metadata must be read from the supplied files rather than hardcoded.

Official Tiled documentation: https://doc.mapeditor.org/en/stable/

The supplied project is `design/tiled/production/`. Phaser 4.2.1 cannot load its external `.tsj` tilesets. `scripts/prepare-map.mjs` embeds those tilesets into `public/maps/` at development and build time. It does not modify the Tiled sources. `npm run prepare-map` regenerates the runtime files after a Tiled edit.

## Avatar assets

Avatar artwork is supplied in `design/avatars/production/`. The manifest and palette files are the contract for options, layer order, palette ramps, and animation. `scripts/prepare-avatars.mjs` copies the manifest, palette, and referenced spritesheets to `public/avatars/`. `src/avatar/` loads that runtime copy, replaces palette colours by exact RGB match, and composites a transparent spritesheet. The technical route `/avatar-preview/` exercises that engine. The participant editor is `/avatar/`. It does not place an avatar in the makerspace.

### Avatar session handoff

Phase 05D can read the configuration chosen in `/avatar/`. The editor writes it to `sessionStorage` when the participant activates “entrar no makerspace”. The key is `betakit.avatar.session.v1`.

```json
{
  "version": 1,
  "config": {
    "skin": "skin-03",
    "hair": "short",
    "hairColor": "hair-dark-brown",
    "top": "tshirt",
    "topColor": "clothing-purple",
    "bottom": "trousers",
    "bottomColor": "bottoms-denim",
    "shoes": "sneakers",
    "shoeColor": "ink",
    "glasses": "none"
  }
}
```

`version` is `1`. `config` contains only the current manifest’s option identifiers, including a bottom selection hidden by overalls and a hair colour hidden by “Sem cabelo”. The record does not contain image data, spritesheets, or canvas contents. `readAvatarSession` checks the version, the category keys, and the palette ramps. A missing or invalid record falls back to `defaultAvatar`. Storage failures are ignored. The editor restores a valid record when the participant returns, and it does not skip itself. The makerspace does not read this record yet.

## Editorial content

Educational content will be authored primarily in Markdown. Content production stays independent of application programming and spatial design. Astro Content Collections will be introduced when the editorial architecture is implemented. They are not installed now.

## Software engineering

The application integrates the spatial environment, editorial content, user interface, and personal learning tools. Software engineering does not redefine the brand, write pedagogical content, or redesign the makerspace.

## Principles

- Static-first architecture.
- Single-user experience.
- Local-first data storage.
- Modular and maintainable code.
- Progressive implementation.
- Minimal dependencies.
- Accessible interfaces.
- No unnecessary infrastructure.
- No premature abstractions.

User-facing content is Brazilian Portuguese (`pt-BR`). Source code and technical documentation are English. Styling uses plain CSS and the centralized tokens in `src/styles/tokens.css`.

## Installed foundation

| Concern | Status |
|---|---|
| Astro application shell | Installed. Static output. `/` is the entry cover. `/avatar/` is the customization editor. `/map/` is the spatial view. |
| Svelte interface | `MapViewer.svelte` mounts the map and the three camera buttons in the browser. |
| Phaser spatial engine | Phaser 4.2.1 renders the prepared map in `src/map/createMakerspaceGame.ts`. The canvas uses `Scale.RESIZE`. The camera fits, zooms, and pans the world. Touch input is enabled explicitly. It is created only in the browser. |
| TypeScript | Strict mode, through `astro/tsconfigs/strict`. |
| Tiled spatial assets | Source in `design/tiled/production/`. Runtime copy in generated `public/maps/`. |
| Avatar assets | Source in `design/avatars/production/`. Runtime copy in generated `public/avatars/`. Composition in `src/avatar/`. |
| Brand tokens | `src/styles/tokens.css`, `typography.css`, and `global.css`. The space outside the map uses the brand purple token. |

Astro configuration lives in `astro.config.mjs`. Svelte preprocessing lives in `svelte.config.js`.

## Planned, not installed

| Concern | Planned technology |
|---|---|
| Markdown editorial content | Astro Content Collections |
| Learning state | Application state in a later phase |
| Local persistence | IndexedDB and Dexie.js |
| Interactive tools | Excalidraw for the whiteboard and personal creative tools |
| Unit testing | Vitest |
| Browser testing | Playwright |
| Offline access | Service workers and PWA tooling |
| Optional synchronization | Google Drive API |

These are boundaries for later work. Phase 01 does not add packages, modules, or abstractions for them.

## Current boundaries

The map viewer draws visible tile layers in source order and text objects from object layers. Collision rectangles, interaction zones, room zones, and spawn points remain in the runtime JSON and are not drawn. The camera can fit, zoom, and pan. Its minimum zoom is the fitted view and its maximum is four times that zoom. Avatar composition is available at `/avatar-preview/` and in the participant editor at `/avatar/`. The editor keeps the chosen options in `sessionStorage` under `betakit.avatar.session.v1`. The makerspace does not render an avatar, follow one, or test collisions. There is no content collection, permanent profile store, or authentication. Deployment is the GitHub Pages workflow in `.github/workflows/deploy.yml`.
