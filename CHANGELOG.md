# Changelog

## Unreleased — Documentation maintenance

- Consolidated onboarding, asset maintenance, operations, validation and release handover documentation for the 0.5.6 spatial milestone.
- Corrected stale descriptions of implemented navigation. No application code, artwork, dependencies or version changes.

## 0.5.6 — Spatial experience refinement

- Restored keyboard walking after a pointer uses the camera controls, without removing those controls from the tab order.
- Kept a blocked tap on the avatar’s side of a wall when a straight path to that side exists.

## 0.5.5 — Tap to walk

- Added destination walking from a click or a single-finger tap, around the existing collision rectangles.
- Kept direct room entry in the overview, and kept keyboard movement as the override.

## 0.5.4 — Room entry and camera framing

- Framed indoor rooms from the Room Zones layer, including the Copa / Cozinha polygon, while walking.
- Added direct room entry from a click or tap, and a return to the overview that keeps the avatar in place.

## 0.5.3 — Avatar movement and collisions

- Placed the participant's avatar in the makerspace at the default spawn.
- Added keyboard walking, foot collisions, and camera following while zoomed in.

## 0.5.2 — Avatar customization

- Added the participant avatar editor at `/avatar/`, between the cover and the makerspace.
- Stored the chosen option identifiers in a versioned session record for the next phase.

## 0.5.1 — Orientation notice artwork

- Replaced the portrait makerspace notice with the supplied phone, arrow, and avatar animation.
- Kept the landscape return path and the existing map interaction block.

## 0.5.0 — Avatar composition engine

- Prepared the supplied avatar sprites for the browser without changing the source artwork.
- Composed and recoloured avatars from the manifest and palette contract.
- Added a technical preview at `/avatar-preview/` for directions, idle, and the walking cycle.

## 0.4.1 — Landscape makerspace and terminology

- Asked portrait visitors on `/map/` to rotate the device, without recreating the map.
- Renamed the cover action to “entrar no makerspace”.
- Recorded the official names for the physical kit, the instructional book, the makerspace, the avatar, and the participante.

## 0.4.0 — Camera, viewport and zoom

- Separated the browser viewport from the makerspace world and fitted the whole map on entry.
- Added wheel, pinch, and drag navigation, plus zoom-in, zoom-out, and fit controls.
- Kept the minimum zoom at the fitted view and the maximum at four times that zoom.

## 0.3.1 — Deployment and map frame

- Published the static site with GitHub Actions to https://linalopes.github.io/betakit-instrucional/.
- Served local and production URLs from the Astro base path `/betakit-instrucional`.
- Painted the viewport around the fitted makerspace map with the brand purple token.

## 0.3.0 — Entry Cover

- Turned `/` into the instructional cover: wordmark, title, tagline, and one action.
- Linked “entrar no ateliê” to the spatial preview at `/map/`.

## 0.2.0 — Existing Tiled Map Integration

- Prepared the supplied `makerspace.tmj` for Phaser 4.2.1 by embedding its external tilesets at build time.
- Rendered the map at `/map/`, fitting it to the viewport and omitting technical object overlays.
- Kept the editable Tiled files in `design/tiled/production/` separate from generated `public/maps/` assets.

## 0.1.0 — Project Foundation

- Selected Node.js 26.14.0 LTS and npm as the development environment.
- Installed Astro 7.4.13 with static output, the official Svelte integration, TypeScript in strict mode, and Phaser 4.2.1.
- Created the initial repository structure, including `design/tiled/production/` for the existing Tiled project.
- Translated Manual de Identidade Visual V1 into centralized CSS tokens and technical documentation.
- Self-hosted Virgil, Montserrat, and Montserrat Alternates under the SIL Open Font License.
- Added the minimal Astro entry point used to verify the static build.
