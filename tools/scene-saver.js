/* Serves the game on http://localhost:8138 and saves scenes that tools/export-worlds.js sends back.
   node tools/scene-saver.js     (local use only: listens on 127.0.0.1, writes only inside native/assets/worlds) */
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..'), out = path.join(root, 'native/assets/worlds'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg' };
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST' && u.pathname === '/save') {
    const w = u.searchParams.get('w') || '', f = u.searchParams.get('f') || ''; if (!/^[a-z0-9_-]{1,40}$/.test(w) || !/^[a-z0-9_.-]{1,40}$/.test(f) || f.includes('..')) { r.writeHead(400); return r.end('bad name'); }
    const parts = []; q.on('data', d => parts.push(d)); q.on('end', () => { let b = Buffer.concat(parts); fs.mkdirSync(path.join(out, w), { recursive: true }); if (f.endsWith('.bin')) b = zlib.gzipSync(b, { level: 9 }); fs.writeFileSync(path.join(out, w, f), b); r.end(String(b.length)); }); return;
  }
  const p = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); if (!p.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); });
}).listen(8138, '127.0.0.1', () => console.log('http://localhost:8138'));
