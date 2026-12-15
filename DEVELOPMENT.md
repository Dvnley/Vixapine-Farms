# Editing the planner

Run `python3 build.py` after edits. Open index.html directly in Chrome and check Overview, Cameras, Walk outside, Go inside, Farm care and Save copy. Commit the regenerated index.html with source changes.

- src/shell.html assembles the page. Embedded files use @@path@@ placeholders.
- src/planner.html contains the 3D scene, terrain, building data, 2D editor and bundled dependencies.
- src/workspace.js handles the workspace and care view.
- src/map.js, stills.js and drone.js handle camera placement and image galleries.
- assets contains the aerial, camera stills, reference photos and drone views. The builder embeds them as base64 and escapes the planner for the embedded document.

The build requires only Python 3. No server or GitHub Pages deployment is needed. Browser-local changes are separate from the tracked initial state.

## Dashboard copy

`python3 build.py` also writes `dist/farm3d.html` and `dist/planner.html`. These are the Map tab of the shared Vixapine Farms dashboard on claude.ai, which loads `farm3d.html` in a frame.

- src/embed.html is the shell for that copy. It has no Farm care view and no Save copy, because the dashboard keeps the shared care records.
- src/embed.js loads planner.html by address instead of srcdoc. src/embed-after.js sends "Report a problem" from a camera still to the dashboard's problem form.
- Dashboard pages can't fetch data: URLs, so the planner decodes the embedded aerial itself.
- Upload both dist files to the dashboard after a change. Camera pins and labels moved there save in that browser only.
