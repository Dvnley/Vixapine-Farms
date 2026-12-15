"""Run python3 build.py to regenerate the standalone app and the dashboard copy."""
import base64
import re
from pathlib import Path

root = Path(__file__).resolve().parent

def include(match, escape=True):
    path = root / match[1]
    if path.parent.name == 'assets':
        return base64.b64encode(path.read_bytes()).decode()
    data = render(path, escape)
    return data.replace('<', '~LT~') if escape and path.name == 'planner.html' else data

def render(path, escape=True):
    return re.sub(r'@@(src/[^@]+|assets/[^@]+)@@', lambda m: include(m, escape), path.read_text())

def embed():
    """Files for the Map tab of the shared dashboard: farm3d.html loads planner.html."""
    out = root / 'dist'
    out.mkdir(exist_ok=True)
    (out / 'farm3d.html').write_text(render(root / 'src/embed.html'))
    (out / 'planner.html').write_text(render(root / 'src/planner.html', escape=False))

if __name__ == "__main__":
    (root / 'index.html').write_text(render(root / 'src/shell.html'))
    embed()
