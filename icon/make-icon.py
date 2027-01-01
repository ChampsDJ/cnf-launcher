# Writes src-tauri/icons/icon.ico from icon.html, drawn by a Chromium browser. Run: python make-icon.py <browser.exe> [folder for the pictures]
import base64, json, os, re, struct, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__))
browser = sys.argv[1]
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
    page = subprocess.run([browser, '--headless', '--disable-gpu', '--user-data-dir=' + t, '--virtual-time-budget=5000', '--dump-dom', 'file:///' + here.replace('\\', '/') + '/icon.html'], capture_output=True, text=True, encoding='utf8', timeout=60).stdout
pics = [(int(n), base64.b64decode(b)) for n, b in json.loads(re.search(r'<pre>(.*?)</pre>', page, re.S)[1])]
pics.sort(key=lambda p: p[0] != 64)  # the window takes the first one
at, head, body = 6 + 16 * len(pics), b'', b''
for n, p in pics:
    head += struct.pack('<4B2H2I', n % 256, n % 256, 0, 0, 1, 32, len(p), at + len(body)); body += p
open(os.path.join(here, '..', 'src-tauri', 'icons', 'icon.ico'), 'wb').write(struct.pack('<3H', 0, 1, len(pics)) + head + body)
if len(sys.argv) > 2:
    for n, p in pics: open(os.path.join(sys.argv[2], 'icon%d.png' % n), 'wb').write(p)
print('icon.ico:', [n for n, _ in pics])
