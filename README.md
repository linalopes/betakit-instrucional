# beta kit — um livro instrucional habitável

beta kit is a modular creative electronics kit for light, sound, movement, and accessible materials, particularly cardboard. This repository is the interactive instructional environment for Brazilian teachers: a habitable instructional book organized as a virtual makerspace.

Official brand name: **beta kit**

Official tagline: **CIRCUITOS PARA CONSTRUIR IDEIAS**

Project subtitle: **um livro instrucional habitável**

## Current phase

01 — Project Foundation.

The application shell, brand tokens, and technical documentation are in place. Product interface, spatial rendering, and editorial content are not part of this phase. Later phases start only from a separate implementation prompt, after review.

## Technology stack

Installed:

| Package | Version | Role |
|---|---|---|
| Astro | 7.4.13 | Static application framework |
| @astrojs/svelte | 9.1.6 | Official Svelte integration |
| Svelte | 5.59.2 | Interactive interface components |
| TypeScript | 6.0.3 | Strict type checking |
| Phaser | 4.2.1 | 2D spatial engine dependency, not imported or initialized |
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
```

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies from `package-lock.json` |
| `npm run dev` | Start the Astro development server |
| `npm run build` | Build the static site into `dist/` |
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
│   └── assets/
│       ├── brand/
│       └── fonts/
├── src/
│   ├── pages/
│   │   └── index.astro
│   ├── layouts/
│   ├── components/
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

## Tiled project

Spatial design is produced in Tiled Map Editor and supplied by the project owner. Place the existing Tiled project in:

```text
design/tiled/production/
```

Include the native Tiled project and its referenced files:

- `.tiled-project`
- `.tmj`
- `.tsj`
- `.png`

Keep those files editable. Preserve their relative asset references. Do not replace them with generated runtime files. Official Tiled documentation: https://doc.mapeditor.org/en/stable/

## Language

User-facing content is Brazilian Portuguese (`pt-BR`). Source code, technical identifiers, technical documentation, and Git commit messages are English.

## Documentation

- [Vision](docs/vision.md)
- [Architecture](docs/architecture.md)
- [Design system](docs/design-system.md)
- [Roadmap](docs/roadmap.md)
- [Agent instructions](AGENTS.md)
