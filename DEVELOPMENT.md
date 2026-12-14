# Editing the planner

Run `python3 build.py` after edits. Open index.html directly in Chrome and check Overview, Cameras, Walk outside, Go inside, Farm care and Save copy. Commit the regenerated index.html with source changes.

- src/shell.html assembles the page. Embedded files use @@path@@ placeholders.
- src/planner.html contains the 3D scene, terrain, building data, 2D editor and bundled dependencies.
- src/workspace.js handles the workspace and care view.
- src/map.js, stills.js and drone.js handle camera placement and image galleries.
- assets contains the aerial, camera stills, reference photos and drone views. The builder embeds them as base64 and escapes the planner for the embedded document.

The build requires only Python 3. No server or GitHub Pages deployment is needed. Browser-local changes are separate from the tracked initial state.
