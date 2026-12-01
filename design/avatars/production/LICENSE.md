# Licensing & provenance — beta kit avatars v1

**Status: license to be decided by the beta kit project owners.**
No open-source licence has been assigned to these assets. Until the owners choose one,
treat the assets as all rights reserved for the beta kit project.

## Origin

* All sprites in this package are original work, created for beta kit. Every pixel is drawn by the procedural generator in `source/generator/` at native 32×48 resolution.
* No sprites, tiles, palettes or images from Gather.town, Stardew Valley or any other game or asset pack were copied, traced or embedded. The Gather.town reference covered only the general approach: big-headed, top-down 3/4 paper-doll avatars.
* Colours come from the beta kit Visual Identity Manual V1 and the colour tables in the Phase 05A brief.

## Tools and dependencies

| Item | Use | Licence |
|---|---|---|
| Python 3 | runs the generator | PSF |
| Pillow | PNG/GIF writing | MIT-CMU (HPND) |
| Inter (font) | labels in `previews/` only | SIL OFL 1.1 |
| DejaVu Sans Mono (font) | labels in `previews/` only | Bitstream Vera / public domain |

The production sprites under `sprites/` contain no text and no third-party material.

## Third-party content in previews

`previews/map-scale-comparison.png` and `previews/map-scale-full-native.png` use the
beta kit makerspace map (`design/tiled/production/preview.png`, repository
`linalopes/betakit-instrucional`). The map belongs to the beta kit project and was
not modified. The avatars were only placed on top of a copy.

## Known restrictions

* The preview boards are for review only. Do not use them as production assets.
* Before choosing a redistribution licence, the owners should check that their preferred licence suits the font use in the previews. Fonts are not bundled, only rendered as pixels.
