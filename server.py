"""Greenden local server (Python alternative to server.js).  Run:  python server.py   then open http://localhost:3000
Prints every contact message / newsletter signup / order in this terminal and saves them to data/messages.jsonl"""
import json, os, sys, datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(ROOT, 'data')
PORT = int(os.environ.get('PORT', 3000))
TITLES = {'contact': 'NEW CONTACT MESSAGE', 'newsletter': 'NEW NEWSLETTER SIGN-UP', 'order': 'NEW ORDER'}
G, B, Y, R = '\033[32m', '\033[1m', '\033[33m', '\033[0m'

def show(t, d):
    line = '=' * 60
    print('\n%s%s%s\n%s%s  %s%s   %s%s%s\n%s%s%s' % (G, line, R, B, G, TITLES.get(t, 'NEW SUBMISSION'), R, Y, datetime.datetime.now().strftime('%d/%m/%Y %H:%M:%S'), R, G, line, R))
    for k, v in d.items():
        if isinstance(v, list): v = ', '.join(map(str, v))
        if v in ('', None): continue
        print('  %-10s: %s' % (k.capitalize(), v))
    print(G + line + R, flush=True)

class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS'); self.send_header('Access-Control-Allow-Headers', 'Content-Type')
    def do_OPTIONS(self): self.send_response(204); self.cors(); self.end_headers()
    def do_GET(self):
        if self.path.split('?')[0].startswith('/data'): self.send_error(403); return
        super().do_GET()
    def do_POST(self):
        if self.path.split('?')[0] != '/api/message': self.send_error(404); return
        try:
            n = int(self.headers.get('Content-Length', 0))
            if n > 65536: raise ValueError
            j = json.loads(self.rfile.read(n).decode('utf-8'))
            t = str(j.get('type', 'contact'))[:20]; d = j.get('data') if isinstance(j.get('data'), dict) else {}
            show(t, d); os.makedirs(DATA, exist_ok=True)
            with open(os.path.join(DATA, 'messages.jsonl'), 'a', encoding='utf-8') as f:
                f.write(json.dumps({'type': t, 'receivedAt': datetime.datetime.now().isoformat(), 'data': d}, ensure_ascii=False) + '\n')
            self.send_response(200); self.cors(); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(b'{"ok":true}')
        except Exception:
            self.send_response(400); self.cors(); self.end_headers(); self.wfile.write(b'{"ok":false}')
    def log_message(self, *a): pass

print('\n  Greenden server running  ->  http://localhost:%d\n  Contact messages, sign-ups and orders will appear here. Ctrl+C to stop.\n' % PORT, flush=True)
ThreadingHTTPServer(('', PORT), H).serve_forever()
