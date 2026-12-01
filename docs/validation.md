# Validation and regression checklist

This document records evidence and a repeatable manual checklist; it is not a claim of a new test run.

## Evidence at the 0.5.6 milestone

- Asset delivery: avatar report 23/23; Tiled delivery report preserved in its package.
- Phase 05F: reported Node arm64 Mac grid build 2.9 ms; straight routes 0.01–0.07 ms; representative obstacle routes 0.8–2.9 ms; long route 15 ms. Grid 256×192, 32,922 walkable and 16,230 blocked cells. Algorithm checks are not phone performance measurements.
- Phase 05G: reported reproduction and correction of pointer focus regression; 152 checked wall samples corrected where a straight nearby path exists. npm run check and npm run build passed according to implementation report.
- CI: [05G workflow](https://github.com/linalopes/betakit-instrucional/actions/runs/46717172068), build and deploy verified successful.
- Owner desktop testing: avatar creation, keyboard, destination movement, rooms and transitions tested; focus problem reported and subsequently corrected in simulated browser checks.
- Owner physical iPhone testing before 05G correction: no significant mobile issues reported. Individual scenarios were not separately recorded. Physical testing and dedicated pinch tests were not repeated after 05G.

## Checklist for future spatial releases

- [ ] npm run check and npm run build; verify both GitHub Actions jobs after release.
- [ ] Cover → avatar editor → map; verify saved configuration and default fallback on fresh session.
- [ ] Skin/hair/clothing swatches, bald and overalls hidden selections, glasses, rotate, randomize and walking preview.
- [ ] Technical preview, native pixel rendering, spawn facing and foot anchor.
- [ ] WASD/arrows, diagonal normalization, key release, collision sliding, doorway and world bounds.
- [ ] Click/tap routes around furniture, blocked destination, route replacement, keyboard override and avatar-tap cancellation.
- [ ] Overview direct entry, walking room entry/exit, Copa polygon, all eight spawns, garden overview.
- [ ] Map overview return preserves position; same room does not immediately refocus.
- [ ] Wheel, drag, pinch, zoom buttons; no unintended destination from gestures.
- [ ] Pointer focus handoff after camera controls; keyboard controls remain tabbable with visible focus.
- [ ] Portrait blocks movement; landscape restores one canvas and current spatial state.
- [ ] Blur/hidden document cancels movement; reduced motion; no stale route after resume.
- [ ] Verify desktop browser and physical iPhone landscape, including pinch and orientation.
- [ ] Verify production base-path asset requests and review known limitations.

Record commit, date, device/browser, viewport, input method, expected/observed outcome and failure reproduction. Mark untested scenarios explicitly. Do not treat viewport simulation as physical-device testing.
