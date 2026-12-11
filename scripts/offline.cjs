// Serves dist/ under /play/rope-cut-puzzle/ and checks the game loads, plays and reloads offline.
// Usage: node scripts/offline.cjs <playwright-folder>
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(process.argv[2])] }));
const BASE = '/play/rope-cut-puzzle/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (!u.startsWith(BASE)) { r.writeHead(404); return r.end(); }
  let f = path.join('dist', u.slice(BASE.length) || 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join('dist', 'index.html');
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(5455, async () => {
  const b = await chromium.launch({ args: ['--mute-audio'] });
  const ctx = await b.newContext({ viewport: { width: 375, height: 740 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:5455' + BASE);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForTimeout(1500);
  await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(800);
  const title = await p.title();
  await p.click('#play'); await p.waitForTimeout(500);
  const ok = await p.evaluate(() => !!window.__snip.world && window.__snip.running);
  console.log(JSON.stringify({ offlineTitle: title, levelRunning: ok, scrollW: await p.evaluate(() => document.documentElement.scrollWidth) }), 'errors:', errs);
  await b.close(); srv.close();
});
