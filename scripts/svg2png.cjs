// Renders test-shots/maps/*.svg into one contact-sheet PNG. Usage: node scripts/svg2png.cjs <playwright-folder> [ids...]
const path = require('path'), fs = require('fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(process.argv[2])] }));
(async () => {
  const ids = process.argv.slice(3);
  const files = ids.length ? ids.map(i => `${i}.svg`) : fs.readdirSync('test-shots/maps');
  const b = await chromium.launch({ args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 480 * Math.min(files.length, 4), height: 800 * Math.ceil(files.length / 4) } });
  await p.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;width:${480 * Math.min(files.length, 4)}px">${files.map(f => fs.readFileSync('test-shots/maps/' + f, 'utf8')).join('')}</body>`);
  await p.screenshot({ path: 'test-shots/maps.png' });
  await b.close();
})();
