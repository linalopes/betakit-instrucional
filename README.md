# beta kit — um livro instrucional habitável

beta kit is a modular creative electronics kit for light, sound, movement, and accessible materials, particularly cardboard. This repository is the interactive instructional environment for Brazilian teachers: a habitable instructional book organized as a virtual makerspace.

Official brand name: **beta kit**

Official tagline: **CIRCUITOS PARA CONSTRUIR IDEIAS**

Project subtitle: **um livro instrucional habitável**

## Current phase

02 — Existing Tiled Map Integration.

The supplied makerspace renders at `/map/`. Product interface, avatar movement, and editorial content are not part of this phase.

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
| `npm run dev` | Prepare the map, then start the Astro development server |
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

`src/pages/index.astro` is a technical entry point used to confirm that the project runs. It is not a product interface.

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

The development preview is `/map/`. It fits the whole map in the viewport. Tile layers render in file order. Text objects render as the yellow signage seen in `preview.png`. Collision rectangles, interaction zones, room zones, and spawn points stay in the runtime data and are not drawn.

Limitations:

- Label glyphs use the `sans-serif` family named in the map. The browser font does not exactly match the Tiled preview raster.
- The yellow plaque, 2px ink outline, and 3px hard shadow are the preview’s label treatment. Tiled stores the text box and layer color, not the outline or shadow.
- The viewer does not pan, zoom, or draw editor overlays.

## Language

User-facing content is Brazilian Portuguese (`pt-BR`). Source code, technical identifiers, technical documentation, and Git commit messages are English.

## Documentation

- [Vision](docs/vision.md)
- [Architecture](docs/architecture.md)
- [Design system](docs/design-system.md)
- [Roadmap](docs/roadmap.md)
- [Agent instructions](AGENTS.md)
