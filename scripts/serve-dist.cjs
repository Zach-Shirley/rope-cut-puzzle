// Serves dist/ under /play/rope-cut-puzzle/ on port 5456 (for local checks of the hub-style build).
const path = require('path'), fs = require('fs'), http = require('http');
const BASE = '/play/rope-cut-puzzle/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (!u.startsWith(BASE)) { r.writeHead(404); return r.end(); }
  let f = path.join('dist', u.slice(BASE.length) || 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join('dist', 'index.html');
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(5456, () => console.log('serving http://127.0.0.1:5456' + BASE));
