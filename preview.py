"""Run python3 preview.py for local edits or python3 preview.py --github for main.
Use a separate tab for editing farm data. Preview reloads discard unsaved changes.
"""
import argparse
import hashlib
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import subprocess
import threading
import time
import webbrowser

ROOT = Path(__file__).resolve().parent
state = None
WATCH = b"""<script>
document.currentScript.remove();
setInterval(async () => {
  try {
    const r = await fetch('/version', {cache:'no-store'});
    if (r.ok && await r.text() !== 'VERSION') location.reload();
  } catch {}
}, 1000);
</script>"""


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, timeout=25,
                                   stdin=subprocess.DEVNULL)


def watch(remote):
    global state
    previous = None
    while True:
        try:
            if remote:
                git('fetch', '-q', '--no-tags', 'origin', 'refs/heads/main')
                key = git('rev-parse', 'FETCH_HEAD').strip().decode()
                if key != previous:
                    page = git('show', key + ':index.html')
            else:
                key = [(p, p.stat().st_mtime_ns) for folder in ('src', 'assets')
                       for p in sorted((ROOT / folder).rglob('*')) if p.is_file()]
                key.append((ROOT / 'build.py').stat().st_mtime_ns)
                if key != previous:
                    # Render in memory so preview never overwrites index.html.
                    import build
                    page = build.render(ROOT / 'src/shell.html').encode()
            if key != previous:
                version = hashlib.sha256(page).hexdigest().encode()
                state = version, page.replace(b'</head>', WATCH.replace(
                    b'VERSION', version) + b'</head>', 1)
                previous = key
                print('Ready', version[:10].decode(), flush=True)
        except Exception as error:
            print('Preview update failed', error, flush=True)
        time.sleep(30 if remote else 1)


class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host') != '127.0.0.1:8765':
            return self.send_error(403)
        if self.path not in ('/', '/version'):
            return self.send_error(404)
        current = state
        if not current:
            return self.send_error(503)
        is_page = self.path == '/'
        body = current[1 if is_page else 0]
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8' if is_page else 'text/plain')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--github', action='store_true', help='Follow origin/main every 30 seconds')
    args = parser.parse_args()
    with HTTPServer(('127.0.0.1', 8765), Preview) as server:
        threading.Thread(target=watch, args=(args.github,), daemon=True).start()
        try:
            while not state:
                time.sleep(.2)
            webbrowser.open('http://127.0.0.1:8765/')
            server.serve_forever()
        except KeyboardInterrupt:
            pass
