# Vixapine Farms

[Download the farm app](https://github.com/Dvnley/Vixapine-Farms/raw/refs/heads/main/index.html) while signed in. Open the downloaded index.html in Chrome. The 3D overview runs offline.

- Drag to orbit and scroll to zoom. Select a landmark to focus.
- Choose a building and use Go inside, or use Walk outside and move with WASD.
- Cameras shows five selectable pins with saved stills. Live feeds are pending.
- Farm care records stay in the browser. Opening a new copy may use separate storage.

Building locations and interiors are approximate. Keep this repository private. Keep camera credentials and personal care records out of Git.

See [development instructions](DEVELOPMENT.md) for source files and the offline build.

## Live preview on a Mac

With Python 3 installed, run the following in Terminal from the project folder.

- `python3 preview.py` opens a browser and refreshes after local saves in src or assets. Restart after changing build.py.
- `python3 preview.py --github` follows the built index.html on main every 30 seconds. Requires an authenticated Git clone with origin pointing to this repo. A downloaded ZIP only supports local mode.

Keep Terminal running. Press Control-C to stop. The preview uses http://127.0.0.1:8765/ on this computer only. Save any work before changes arrive because refresh resets the view and unsaved edits. Both modes share browser storage at this address.
