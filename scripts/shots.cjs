// Dev screenshots. Usage: node scripts/shots.cjs <playwright-folder> <url> <level-ids...>
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(process.argv[2])] }));
(async () => {
  const url = process.argv[3];
  const ids = process.argv.slice(4);
  const b = await chromium.launch({ args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 420, height: 860 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(800);
  await p.screenshot({ path: 'test-shots/menu.png' });
  for (const id of ids) {
    await p.evaluate(id => { const s = window.__snip; s.start(s.levels.findIndex(l => l.id === id)); }, id);
    await p.waitForTimeout(700);
    await p.screenshot({ path: `test-shots/${id}.png` });
  }
  console.log('errors:', errs);
  await b.close();
})();
