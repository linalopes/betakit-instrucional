# Architecture

beta kit keeps three production workflows independent.

## Spatial design

Maps, tilesets, furniture, architectural elements, and spatial artwork are produced outside the application in Tiled Map Editor. The project owner supplies those files. Software work must not generate or redesign spatial assets.

The reserved source directory is `design/tiled/production/`.

Tiled is the source of truth for spatial design. Original `.tiled-project`, `.tmj`, `.tsj`, and referenced `.png` files stay editable. Relative asset references must be preserved. Future runtime conversion must not overwrite those sources. Map dimensions, room coordinates, and object metadata must be read from the supplied files rather than hardcoded.

Official Tiled documentation: https://doc.mapeditor.org/en/stable/

No Tiled project is included in Phase 01. Integration belongs to a later phase.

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
| Astro application shell | Installed. Static output. One technical entry page at `src/pages/index.astro`. |
| Svelte interface | Official integration installed. No interface components yet. |
| Phaser spatial engine | Installed as a dependency. Not imported, initialized, or used. |
| TypeScript | Strict mode, through `astro/tsconfigs/strict`. |
| Tiled spatial assets | Directory reserved. No maps, tilesets, or artwork. |
| Brand tokens | `src/styles/tokens.css`, `typography.css`, and `global.css`. |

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

## What is intentionally absent

There is no component library, router UI, map compiler, Phaser scene, content collection, persistence layer, authentication, backend, or deployment configuration. Those are separate phases and need their own prompts.
