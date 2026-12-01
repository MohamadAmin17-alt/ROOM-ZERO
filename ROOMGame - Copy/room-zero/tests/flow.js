const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + path.resolve(__dirname, '../index.html'); const res = [];
  const ok = (c, m) => res.push((c ? 'ok: ' : 'FAIL: ') + m);
  await p.goto(url); await p.waitForTimeout(600);
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('btn-continue')).display === 'none'), 'no Continue button without a save');
  await p.click('#btn-new'); await p.waitForFunction(() => RZ.Game.mode === 'play', null, { timeout: 12000 });
  // real keyboard movement
  const pos = () => p.evaluate(() => [RZ.Game.player.x, RZ.Game.player.y]);
  const p0 = await pos(); await p.keyboard.down('KeyD'); await p.waitForTimeout(700); await p.keyboard.up('KeyD'); const p1 = await pos();
  ok(p1[0] - p0[0] > 0.8, 'D moves player right (' + (p1[0] - p0[0]).toFixed(2) + ' tiles in 0.7s walking)');
  await p.keyboard.down('KeyW'); await p.waitForTimeout(3500); await p.keyboard.up('KeyW'); const p2 = await pos();
  ok(p2[1] > 10.2, 'wall stops player moving north (y=' + p2[1].toFixed(2) + ')');
  await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyA'); await p.waitForTimeout(500); const sM = await p.evaluate(() => RZ.Game.player.running); await p.keyboard.up('KeyA'); await p.keyboard.up('ShiftLeft');
  ok(sM, 'Shift+move = running');
  await p.keyboard.press('KeyF'); await p.waitForTimeout(100); ok(await p.evaluate(() => RZ.Game.state.flashOn), 'F turns flashlight on');
  const b0 = await p.evaluate(() => RZ.Game.state.bat); await p.waitForTimeout(2000); const b1 = await p.evaluate(() => RZ.Game.state.bat); ok(b1 < b0, 'battery drains while on (' + b0.toFixed(1) + ' -> ' + b1.toFixed(1) + ')');
  await p.evaluate(() => { RZ.Game.state.bat = 10; }); await p.keyboard.press('KeyR'); await p.waitForTimeout(100); ok(await p.evaluate(() => RZ.Game.state.bat > 99 && RZ.Game.state.spare === 0), 'R swaps in spare battery');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(await p.evaluate(() => RZ.Game.mode === 'pause' && RZ.UI.open === 'pause'), 'Esc pauses');
  const tpos = await pos(); await p.keyboard.down('KeyD'); await p.waitForTimeout(400); await p.keyboard.up('KeyD'); const tp2 = await pos(); ok(Math.abs(tp2[0] - tpos[0]) < 0.01, 'world frozen while paused');
  await p.click('#btn-pause-settings'); await p.fill('#set-master', '30'); await p.dispatchEvent('#set-master', 'input'); await p.click('#scr-settings [data-back]'); ok(await p.evaluate(() => RZ.UI.open === 'pause'), 'settings returns to pause menu');
  await p.click('#btn-journal'); ok(await p.evaluate(() => RZ.UI.open === 'journal'), 'journal opens from pause'); await p.click('#btn-journal-close'); ok(await p.evaluate(() => RZ.UI.open === 'pause'), 'journal closes back to pause');
  await p.click('#btn-save-now'); ok(await p.evaluate(() => !!localStorage.getItem('rz_save_v1')), 'manual save writes localStorage');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(await p.evaluate(() => RZ.Game.mode === 'play'), 'Esc resumes');
  // continue after reload
  const savedPos = await pos(); await p.evaluate(() => RZ.Game.state.keys.blue = true); await p.evaluate(() => { RZ.Game.pause(); RZ.Game.manualSave(); });
  await p.reload(); await p.waitForTimeout(700);
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('btn-continue')).display !== 'none'), 'Continue button appears with save');
  ok(await p.evaluate(() => RZ.Game.settings.master === 30), 'settings persisted across reload');
  await p.click('#btn-continue'); await p.waitForFunction(() => RZ.Game.mode === 'play', null, { timeout: 8000 });
  const rp = await pos(); ok(Math.abs(rp[0] - savedPos[0]) < 0.05 && Math.abs(rp[1] - savedPos[1]) < 0.05, 'position restored');
  ok(await p.evaluate(() => RZ.Game.state.keys.blue === true && RZ.Game.state.level === 0), 'inventory restored');
  // performance in the most expensive level (5)
  await p.evaluate(() => RZ.Game.startChapter(0)); await p.waitForFunction(() => RZ.Game.mode === 'play', null, { timeout: 12000 });
  await p.evaluate(() => { RZ.Game.state.flashOn = true; RZ.Game.state.level = 3; RZ.Game.startLevel(3, { title: false }); }); await p.waitForFunction(() => RZ.Game.mode === 'play', null, { timeout: 8000 });
  const fps = await p.evaluate(() => new Promise(r => { let n = 0, t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 3000) r(n / 3); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  res.push('info: headless software-rendered fps in L4 with flashlight on = ' + fps.toFixed(1));
  res.forEach(l => console.log(l)); console.log('PAGE ERRORS:', JSON.stringify(errs.concat(await p.evaluate(() => RZ.Game.errors))));
  console.log(res.some(l => l.startsWith('FAIL')) ? 'RESULT: FAILURES' : 'RESULT: FLOW PASS'); await b.close();
})();
