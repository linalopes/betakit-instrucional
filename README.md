# beta kit — um livro instrucional habitável

beta kit is a modular creative electronics kit for light, sound, movement, and accessible materials, particularly cardboard. This repository is the interactive instructional environment for Brazilian teachers: a habitable instructional book organized as a virtual makerspace.

**CIRCUITOS PARA CONSTRUIR IDEIAS**

## Status

Application version **0.5.6** — initial spatial infrastructure complete (phases 01–05G). Educational content and object interactions are not implemented. See [project handover](docs/handover.md) and [roadmap](docs/roadmap.md).

[Open the published application](https://linalopes.github.io/betakit-instrucional/)

## Quick start

Use the Node version pinned in `.nvmrc` (26.14.0) and npm. The package engine requirement and dependency versions are defined in `package.json`; resolved dependencies are pinned in `package-lock.json`.

```sh
nvm use
npm ci
npm run dev
```

Open http://localhost:4321/betakit-instrucional/. If using another port, follow the Astro terminal output.

| Command | Purpose |
|---|---|
| npm ci | Install locked dependencies |
| npm run dev | Prepare map and avatar assets and start Astro |
| npm run check | Astro and TypeScript checks |
| npm run build | Prepare both asset packages and build dist/ |
| npm run preview | Serve the production build |
| npm run prepare-map | Regenerate runtime map assets |
| npm run prepare-avatars | Regenerate runtime avatar assets |
| npm run astro | Astro CLI |

Astro static output, Svelte, strict TypeScript, Phaser and plain CSS are the installed foundation. No React, SvelteKit, Tailwind or backend is required.

## Routes

| Route (relative to site base) | Purpose |
|---|---|
| / | Instructional cover |
| /avatar/ | Participant avatar customization |
| /map/ | Landscape makerspace |
| /avatar-preview/ | Unlinked technical avatar workbench |

The cover and editor work in both orientations. The map supports WASD, arrow keys, click/tap walking, direct room entry from overview, drag, wheel and pinch zoom. The selected avatar is carried in sessionStorage; no permanent profile or learning state exists.

## Repository map

```text
design/
  tiled/production/         editable spatial source
  avatars/production/       sprite package and source
  motion/orientation/       orientation artwork and source
docs/                       maintained project documentation
public/
  assets/                   fonts, reserved brand asset directory
  maps/                     generated, not committed
  avatars/                  generated, not committed
scripts/
  prepare-map.mjs
  prepare-avatars.mjs
src/
  avatar/                   composition, validation, session, loading
  map/                      Phaser, movement, rooms, pathfinding
  components/               Svelte UI
  lib/publicUrl.ts          base-aware runtime URLs
  pages/                    Astro routes
  styles/                   tokens, typography, global and cover CSS
.github/workflows/deploy.yml
AGENTS.md
CHANGELOG.md
```

## Documentation

Start with the [documentation index](docs/README.md).

- [Vision](docs/vision.md): purpose and audience.
- [Architecture](docs/architecture.md): implementation and runtime contracts.
- [Design system](docs/design-system.md): brand rules.
- [Asset maintenance](docs/asset-maintenance.md): Tiled, avatars and orientation.
- [Operations](docs/operations.md): development, deployment and troubleshooting.
- [Validation](docs/validation.md): regression checklist and evidence limits.
- [Handover](docs/handover.md): release baseline, decisions and open issues.
- [Roadmap](docs/roadmap.md): approved phase boundaries.
- [Changelog](CHANGELOG.md): release history.
- [Agent instructions](AGENTS.md): scope and engineering rules.

GitHub Actions publishes the static site on pushes to main. The application base is /betakit-instrucional. See the operations guide before changing deployment or asset paths.

User-facing content is Brazilian Portuguese (pt-BR). Code, technical documentation and commit messages are English.
