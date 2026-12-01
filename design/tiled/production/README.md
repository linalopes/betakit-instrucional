# Tiled production files

Place the existing Tiled project in this directory. Phase 01 does not include map files.

Expected formats:

- `.tiled-project`
- `.tmj`
- `.tsj`
- `.png`

Tiled is the source of truth for spatial design. Keep the original files editable. Preserve relative asset references. Future runtime conversion must not overwrite these source files. Map dimensions, room coordinates, and object metadata must be read from the supplied files rather than hardcoded.

Official documentation: https://doc.mapeditor.org/en/stable/
