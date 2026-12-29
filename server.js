/* Greenden local server (no dependencies).  Run:  node server.js   then open http://localhost:3000
   Serves the website and prints every contact message / newsletter signup / order in THIS terminal.
   Everything is also saved to data/messages.jsonl */
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000, ROOT = __dirname, DATA = path.join(ROOT, 'data');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.json': 'application/json' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const G = '\x1b[32m', B = '\x1b[1m', Y = '\x1b[33m', R = '\x1b[0m';
const TITLES = { contact: 'NEW CONTACT MESSAGE', newsletter: 'NEW NEWSLETTER SIGN-UP', order: 'NEW ORDER' };

function show(type, d) {
  const title = TITLES[type] || 'NEW SUBMISSION';
  const line = '='.repeat(60);
  console.log('\n' + G + line + R + '\n' + B + G + '  ' + title + R + '   ' + Y + new Date().toLocaleString() + R + '\n' + G + line + R);
  Object.keys(d).forEach(k => {
    let v = Array.isArray(d[k]) ? d[k].join(', ') : d[k];
    if (v === '' || v == null) return;
    console.log('  ' + (k.charAt(0).toUpperCase() + k.slice(1)).padEnd(10) + ': ' + v);
  });
  console.log(G + line + R);
}

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  if (req.method === 'POST' && url === '/api/message') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 65536) req.destroy(); });
    req.on('end', () => {
      try {
        const j = JSON.parse(body); const type = String(j.type || 'contact').slice(0, 20); const d = j.data && typeof j.data === 'object' ? j.data : {};
        show(type, d);
        fs.mkdirSync(DATA, { recursive: true });
        fs.appendFileSync(path.join(DATA, 'messages.jsonl'), JSON.stringify({ type, receivedAt: new Date().toISOString(), data: d }) + '\n');
        res.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, CORS)); res.end('{"ok":true}');
      } catch (e) { res.writeHead(400, CORS); res.end('{"ok":false}'); }
    });
    return;
  }
  let f = path.normalize(path.join(ROOT, url === '/' ? 'index.html' : url));
  if (!f.startsWith(ROOT) || f.startsWith(DATA)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const range = req.headers.range, type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream';
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range); const st = m[1] ? +m[1] : 0, en = m[2] ? +m[2] : s.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${st}-${en}/${s.size}`, 'Content-Length': en - st + 1 });
      return fs.createReadStream(f, { start: st, end: en }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': s.size, 'Accept-Ranges': 'bytes' }); fs.createReadStream(f).pipe(res);
  });
}).listen(PORT, () => {
  console.log(B + G + '\n  Greenden server running' + R + '  ->  http://localhost:' + PORT);
  console.log('  Contact messages, sign-ups and orders will appear here. Press Ctrl+C to stop.\n');
});
