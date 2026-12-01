const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(400); await p.click('#btn-new');
  await p.waitForFunction(() => RZ.Game.mode === 'play', null, { timeout: 12000 });
  const r = await p.evaluate(async () => { const A = RZ.Audio, names = Object.keys(A.S), bad = [];
    for (const n of names) { try { A.play(n, 1); } catch (e) { bad.push(n + ':' + e.message); } }
    for (const t of ['menu', 'lobby', 'lab', 'archive', 'basement', 'zero', 'end']) { try { A.setTheme(t); A.setIntensity(1); A.setFear(1); for (let i = 0; i < 50; i++) A.update(0.1, true); } catch (e) { bad.push('theme ' + t + ':' + e.message); } }
    return { ok: A.ok, state: A.ctx && A.ctx.state, count: names.length, bad }; });
  console.log(JSON.stringify(r), JSON.stringify(errs)); await b.close();
})();
