// Browser smoke test: swipe-cut on 1-1, win screen, saved progress, 375px layout.
// Usage: node scripts/smoke.cjs <playwright-folder> <url>
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(process.argv[2])] }));
(async () => {
  const url = process.argv[3];
  const b = await chromium.launch({ args: ['--mute-audio'] });
  const errs = [];
  for (const vp of [{ width: 1280, height: 800 }, { width: 375, height: 740 }]) {
    const p = await b.newPage({ viewport: vp, hasTouch: vp.width < 500 });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
    await p.click('#play'); await p.waitForTimeout(600);
    // swipe horizontally across the middle of the rope
    const pt = await p.evaluate(() => { const w = window.__snip.world; const r = w.ropes[0]; const m = r.pts[Math.floor(r.pts.length / 2)]; return m; });
    const box = await p.evaluate(() => ({ ox: 0 }));
    const toScreen = await p.evaluate(({ x, y }) => { const c = document.querySelector('canvas'); return null; }, pt);
    const scr = await p.evaluate(({ x, y }) => {
      // mirror Renderer.toWorld inverse using the hook
      const W = 480, H = 800, vw = innerWidth, vh = innerHeight, top = 58, bot = 8;
      const s = Math.min(vw / W, (vh - top - bot) / H); const ox = (vw - W * s) / 2, oy = top + (vh - top - bot - H * s) / 2;
      return { x: ox + x * s, y: oy + y * s, s };
    }, pt);
    await p.mouse.move(scr.x - 60, scr.y); await p.mouse.down();
    for (let i = 0; i <= 10; i++) await p.mouse.move(scr.x - 60 + i * 12, scr.y + i);
    await p.mouse.up();
    await p.waitForTimeout(2500);
    const end = await p.evaluate(() => ({ endShown: !document.getElementById('end').hidden, title: document.getElementById('end-title').textContent, save: localStorage.getItem('rope-cut-puzzle.v1'), sw: document.documentElement.scrollWidth, iw: innerWidth }));
    console.log(vp.width, JSON.stringify(end));
    await p.screenshot({ path: `test-shots/smoke-${vp.width}.png` });
    await p.click('#end-levels'); await p.waitForTimeout(400);
    await p.screenshot({ path: `test-shots/levels-${vp.width}.png` });
    await p.close();
  }
  console.log('errors:', errs);
  await b.close();
})();
