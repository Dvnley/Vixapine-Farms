"""Run python3 build.py to regenerate the standalone app."""
import base64
import re
from pathlib import Path

root = Path(__file__).resolve().parent

def include(match):
    path = root / match[1]
    if path.parent.name == 'assets':
        return base64.b64encode(path.read_bytes()).decode()
    data = render(path)
    return data.replace('<', '~LT~') if path.name == 'planner.html' else data

def render(path):
    return re.sub(r'@@(src/[^@]+|assets/[^@]+)@@', include, path.read_text())

if __name__ == "__main__":
    (root / 'index.html').write_text(render(root / 'src/shell.html'))
