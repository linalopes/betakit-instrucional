# beta kit — um livro instrucional habitável

beta kit is a modular creative electronics kit for light, sound, movement, and accessible materials, particularly cardboard. This repository is the interactive instructional environment for Brazilian teachers: a habitable instructional book organized as a virtual makerspace.

Official brand name: **beta kit**

Official tagline: **CIRCUITOS PARA CONSTRUIR IDEIAS**

Project subtitle: **um livro instrucional habitável**

## Current phase

05G — Spatial Experience Refinement.

`/` is the instructional entry cover. The cover opens `/avatar/`, and that editor opens `/map/`. The published site is [https://linalopes.github.io/betakit-instrucional/](https://linalopes.github.io/betakit-instrucional/).

## Technology stack

Installed:

| Package | Version | Role |
|---|---|---|
| Astro | 7.4.13 | Static application framework |
| @astrojs/svelte | 9.1.6 | Official Svelte integration |
| Svelte | 5.59.2 | Interactive interface components |
| TypeScript | 6.0.3 | Strict type checking |
| Phaser | 4.2.1 | 2D map viewer. Initialized only in the browser at `/map/` |
| @astrojs/check | 0.9.12 | Astro and TypeScript checks |

Astro is configured for static output. Styling is plain CSS with custom properties. The project does not use SvelteKit, React, Tailwind CSS, or a third-party UI kit.

Planned for later phases, and not installed:

- Astro Content Collections
- IndexedDB and Dexie.js
- Excalidraw
- Vitest
- Playwright
- Service workers and PWA tooling
- Google Drive API

Exact dependency trees are pinned in `package-lock.json`.

## Node.js

Development uses Node.js 26.14.0 LTS, recorded in `.nvmrc`, with npm 11.21.3. npm is the only package manager.

Astro requires Node.js `>=22.23.4`. This project standardizes on the current Active LTS rather than an older 22.x install.

```sh
node -v
npm -v
```

## Commands

```sh
npm install
npm run dev
npm run build
npm run preview
npm run check
npm run prepare-map
```

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies from `package-lock.json` |
| `npm run prepare-map` | Regenerate runtime map assets from the Tiled source |
| `npm run dev` | Prepare the map, then start the Astro development server at `http://localhost:4321/betakit-instrucional/` |
| `npm run build` | Prepare the map, then build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run check` | Run Astro and TypeScript checks |
| `npm run astro` | Pass through to the Astro CLI |

## Repository structure

```text
betakit-instrucional/
├── design/
│   └── tiled/
│       └── production/
├── docs/
│   ├── vision.md
│   ├── architecture.md
│   ├── design-system.md
│   └── roadmap.md
├── public/
│   ├── assets/
│   │   ├── brand/
│   │   └── fonts/
│   └── maps/                generated, not committed
├── scripts/
│   └── prepare-map.mjs
├── src/
│   ├── pages/
│   │   ├── index.astro
│   │   └── map/index.astro
│   ├── layouts/
│   ├── components/
│   ├── map/
│   └── styles/
│       ├── tokens.css
│       ├── typography.css
│       └── global.css
├── AGENTS.md
├── README.md
├── CHANGELOG.md
├── package.json
├── package-lock.json
├── astro.config.mjs
├── svelte.config.js
├── tsconfig.json
├── .nvmrc
└── .gitignore
```

`svelte.config.js` is required by the Astro Svelte integration. `.vscode/` contains the editor settings created by the Astro scaffold.

`src/pages/index.astro` is the instructional entry cover. `/map/` is the spatial preview. Both paths are served under the configured base.

## Deployment

GitHub Actions publishes the static build to GitHub Pages:

[https://linalopes.github.io/betakit-instrucional/](https://linalopes.github.io/betakit-instrucional/)

The workflow is `.github/workflows/deploy.yml`. It follows the [Astro GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/). It runs on every push to `main` and can be started manually with `workflow_dispatch`. The job installs from `package-lock.json` with `npm ci`, uses the Node.js version in `.nvmrc`, runs `npm run check`, runs `npm run build` (including Tiled map preparation), and deploys `dist/`.

`astro.config.mjs` sets `site` to `https://linalopes.github.io` and `base` to `/betakit-instrucional`. Astro uses that base in local development and in the production build. `src/lib/publicUrl.ts` is the only application helper that prefixes `import.meta.env.BASE_URL`. The generated map manifest keeps URLs relative to `public/maps/manifest.json`, so the same files resolve locally and on GitHub Pages. Vite prefixes the font URLs in `src/styles/typography.css` with the same base. The editable Tiled sources are not rewritten for deployment.

The repository Pages source is GitHub Actions: [Pages settings](https://github.com/linalopes/betakit-instrucional/settings/pages).

## Tiled map

The editable Tiled project is the spatial source of truth:

```text
design/tiled/production/
```

It contains `beta-kit.tiled-project`, `makerspace.tmj`, external `.tsj` tilesets, and their PNG images. Do not rename those files or rewrite their relative references. Official Tiled documentation: https://doc.mapeditor.org/en/stable/

Phaser 4.2.1 does not load external `.tsj` tilesets. `scripts/prepare-map.mjs` reads the map, embeds the tilesets, checks image dimensions and tile references, and writes runtime files to `public/maps/`. That directory is generated. The script never writes back into `design/tiled/production/`.

`npm run dev` and `npm run build` run the preparation step first. After editing the map in Tiled, run:

```sh
npm run prepare-map
```

The development preview is `/map/` under the site base. The viewport fills the browser and the Phaser camera fits the whole map in the center. The space outside the map uses the brand purple token. Tile layers render in file order. Text objects render as the yellow signage seen in `preview.png`. Collision rectangles, interaction zones, room zones, and spawn points stay in the runtime data and are not drawn.

The camera can zoom and pan. The fitted view is the minimum zoom. Manual zoom reaches four times that fitted zoom (`MAX_ZOOM_FACTOR` in `src/map/createMakerspaceGame.ts`). A framed room may use a closer zoom when its bounds need it, and manual zoom can then go four times past that room frame. Desktop uses the wheel and drag. Touch uses one finger to pan and two fingers to pinch. Three buttons sit at the bottom-right: Aproximar, Afastar, and Enquadrar mapa. At the fitted zoom the camera stays on the whole map while the avatar walks. Zooming in follows the avatar until the participant pans, pinches, or uses the wheel. Walking again, with the keyboard or toward a new destination, resumes that follow. Enquadrar mapa returns to the overview and leaves the avatar where it is.

The makerspace route is landscape. A portrait viewport shows a rotation notice and blocks the map controls. Returning to landscape removes the notice and keeps the previous camera position and relative zoom when the bounds allow. The entry cover stays usable in both orientations. This landscape rule is for the spatial makerspace, not automatically for future editorial pages.

The cover action is “entrar no makerspace” and opens `/avatar/`. The brand and physical product are beta kit. The digital product is um livro instrucional habitável. The virtual environment is the makerspace. A character is an avatar. A learning participant is a participante.

Limitations:

- Label glyphs use the `sans-serif` family named in the map. The browser font does not exactly match the Tiled preview raster.
- The yellow plaque, 2px ink outline, and 3px hard shadow are the preview’s label treatment. Tiled stores the text box and layer color, not the outline or shadow.
- The avatar draws above floors and furniture. Only the Foreground tile layer can cover it. Furniture that should hide the character needs to live on that layer.
- A click or tap on a walkable floor walks the avatar there. In the overview, an indoor room or its plaque still enters that room directly. A drag, pinch, or right-click does not start a walk.
- The garden stays in the overview. Walking into it does not frame those outdoor zones.
- After a pointer activates Aproximar, Afastar, Enquadrar mapa, or mapa geral, focus returns to the map and the keyboard can walk again. Keyboard activation leaves focus on the control.
- A blocked tap prefers a nearby point the avatar can reach in a straight line, so it does not step through a wall onto the other side.
- The project owner tested the published makerspace on a physical iPhone and reported no significant mobile usability problems. This phase did not repeat that physical test. Portrait blocking in this phase was checked by changing the browser viewport.
- The entrance plaque still reads “Entrada beta kit” in the Tiled source. The desired text is “entrada do makerspace”. The source was not changed in this phase.

## Avatars

Source artwork lives in `design/avatars/production/`. That directory is the asset contract: `manifest.json`, `palette.json`, and the PNG spritesheets. `scripts/prepare-avatars.mjs` checks the contract and copies only those runtime files to `public/avatars/`. It does not copy the generators, the OpenRaster file, the presentation boards, or the validation reports. `npm run dev` and `npm run build` run this step after the Tiled preparation. After replacing the asset package, run:

```sh
npm run prepare-avatars
```

`public/avatars/` is generated. Do not edit it by hand.

`src/avatar/` composes a configuration from the manifest. It recolours each layer with an exact RGB palette swap, then stacks the layers in manifest order. The walk cycle is four frames at the manifest frame rate, 8 frames per second and a 500 ms loop in this package. Left-facing frames are used as supplied.

The participant editor is `/avatar/` under the site base. It uses the same composition functions as the technical workbench. Colour choices come from the palette `ramp.base` values. “Sem cabelo” hides the hair colours and keeps the previous colour. Overalls hide the bottom controls and keep the previous bottom selection. The primary action, “entrar no makerspace”, writes the option identifiers to `sessionStorage` key `betakit.avatar.session.v1` and opens `/map/`. The record is version `1` and contains no image data.

`/map/` reads that record. A missing or invalid record uses the manifest default. The composed sheet is registered once as a Phaser spritesheet, using the manifest frame size, anchor, and animations. The avatar stands on the Spawn Points object whose `default` property is true. Its feet use the manifest anchor. A 14 by 8 pixel footprint, centered on those feet, blocks against the Collisions rectangles and the world edge. Arrow keys and WASD walk at 96 world pixels per second. Diagonal movement uses the same speed, and horizontal input chooses the facing direction. The walking cycle plays only while the avatar actually moves. Portrait, a blurred window, and a hidden document clear the held keys.

The map opens in overview. Walking into an indoor Room Zones object frames that room. Walking out to the garden or an unclassified area returns to the overview. In the overview, a click or tap on an indoor floor or its yellow plaque fades through the brand purple, places the avatar on that room’s spawn, and frames the room. Inside a framed room, a click or tap on the floor walks the avatar to that point, including through a doorway. “mapa geral”, Escape, and Enquadrar mapa restore the overview, leave the avatar in place, and cancel a walk that was in progress. Returning to the overview while still inside a room does not immediately frame that same room again. The garden zones share the room id `jardim` and stay in the overview.

A primary click or single-finger tap chooses the destination. The avatar keeps the 96 pixel walking speed and the same footprint collisions. A movement key, a tap on the avatar, portrait orientation, or leaving the page cancels the walk and does not resume it. A pointer press on the camera controls returns focus to the map, so the same keys work again immediately. The contract is described in `docs/architecture.md`.

The technical workbench remains `/avatar-preview/`. It is not linked from the cover, the editor, or the makerspace. A later asset package can replace `design/avatars/production/` when it keeps the same manifest and palette contract. The sprites keep the licence recorded in `design/avatars/production/LICENSE.md`. No new licence is assigned here.

## Language

User-facing content is Brazilian Portuguese (`pt-BR`). Source code, technical identifiers, technical documentation, and Git commit messages are English.

## Documentation

- [Vision](docs/vision.md)
- [Architecture](docs/architecture.md)
- [Design system](docs/design-system.md)
- [Roadmap](docs/roadmap.md)
- [Agent instructions](AGENTS.md)
