const { chromium } = require('playwright');
const path = require('path');
const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/menu.png' });
  await p.click('#btn-new');
  await p.waitForTimeout(5500);
  await p.screenshot({ path: OUT + '/play1.png' });
  const info = await p.evaluate(() => ({ mode: RZ.Game.mode, errors: RZ.Game.errors.slice(0, 5), px: RZ.Game.player.x, py: RZ.Game.player.y }));
  console.log(JSON.stringify(info), errs.slice(0, 8));
  await b.close();
})();
