// Full scripted playthrough through the real game code (enemy kills disabled so the bot can teleport).
const { chromium } = require('playwright');
const path = require('path');
const SHOTS = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [], log = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(800);
  await p.addScriptTag({ content: `
    window.T = {
      frames: n => new Promise(r => { let i = 0; const f = () => (++i >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }),
      find(kind, id) { const w = RZ.Game.world;
        if (kind === 'item') return w.items.find(o => o.id === id); if (kind === 'doc') return w.docs.find(o => o.id === id);
        if (kind === 'note') return w.notes.find(o => o.id === id); if (kind === 'door') return w.doors.find(o => o.id === id);
        if (kind === 'locker') return w.lockers.find(o => o.id === id); if (kind === 'book') return w.books.find(o => o.id === id);
        return w.props.find(o => o.id === id); },
      rect(kind, o) { if (kind === 'door') return o.dir === 'v' ? [o.x, o.y, 1, o.span] : [o.x, o.y, o.span, 1]; if (kind === 'book') return [o.x, o.y, o.right ? 2 : 1, 1]; return [o.x, o.y, o.w || 1, o.h || 1]; },
      stand(kind, o) { const G = RZ.Game, w = G.world, [x, y, ww, hh] = this.rect(kind, o); let best = null, bd = 9;
        for (let cy = Math.floor(y) - 2; cy <= y + hh + 2; cy++) for (let cx = Math.floor(x) - 2; cx <= x + ww + 2; cx++) {
          if (w.solidCell(cx, cy, false) || w.blockedCircle(cx + .5, cy + .5, .28, false)) continue;
          const d = w.rectDist(cx + .5, cy + .5, x, y, ww, hh); if (d < bd && d <= 0.95) { bd = d; best = [cx + .5, cy + .5]; } }
        if (!best) return false; G.player.x = best[0]; G.player.y = best[1]; G.player.vx = G.player.vy = 0; G.player.face = Math.atan2(y + hh / 2 - best[1], x + ww / 2 - best[0]); return true; },
      async use(kind, id) { const G = RZ.Game, o = this.find(kind, id); if (!o) return 'MISSING ' + kind + ' ' + id;
        if (!this.stand(kind, o)) return 'NOSTAND ' + kind + ' ' + id; await this.frames(3);
        const tg = G.interactTarget, shadow = !(tg && tg.o === o);
        G.interact({ kind: kind === 'prop' ? 'prop' : kind, o }); return shadow ? ('SHADOWED by ' + (tg ? tg.kind + ':' + (tg.o.id || tg.o.note || tg.o.t) : 'none')) : 'ok'; },
      state() { const G = RZ.Game; return { mode: G.mode, level: G.state.level, flags: Object.keys(G.state.flags), keys: G.state.keys, ev: G.state.evidence.length, fuses: G.state.fuses, shards: G.state.shards, errors: G.errors.slice(0, 3) }; }
    };` });
  const ev = (f, a) => p.evaluate(f, a);
  const step = async (label, kind, id) => { const r = await ev(([k, i]) => T.use(k, i), [kind, id]); if (r !== 'ok') log.push((r.startsWith('SHADOWED') ? 'WARN ' : 'FAIL ') + label + ': ' + r); return r; };
  const readerClose = async () => { await p.waitForTimeout(80); await ev(() => { if (RZ.Game.mode === 'reader') RZ.UI.closeReader(); }); };
  const waitLevel = async n => { await p.waitForFunction(n => RZ.Game.mode === 'play' && RZ.Game.state.level === n, n, { timeout: 15000 }); };
  const expect = async (label, f) => { const v = await ev(f); if (!v) log.push('FAIL expect: ' + label); else log.push('ok: ' + label); };
  const keypad = async code => { for (const d of code) await p.click('#puz-body .keypad button:text-is("' + d + '")'); };

  await p.click('#btn-new'); await waitLevel(0);
  await ev(() => { RZ.Game.kill = () => { }; });
  await p.screenshot({ path: SHOTS + '/L1_start.png' });
  /* ===== L1 ===== */
  await step('L1 locked door shows locked', 'door', 'sec'); await expect('L1 code puzzle opened', () => RZ.Game.mode === 'puzzle'); await p.click('#btn-puz-close');
  await expect('L1 puzzle cancel returns to play', () => RZ.Game.mode === 'play' && !RZ.Game.state.solved.sec);
  await step('L1 board', 'note', 'board'); await readerClose(); await step('L1 ledger', 'note', 'ledger'); await readerClose();
  await step('L1 memo', 'doc', 'd_memo'); await readerClose(); await step('L1 log', 'doc', 'd_log'); await readerClose();
  await step('L1 sec door', 'door', 'sec'); await keypad('4720'); await p.waitForTimeout(700); await keypad('4721'); await p.waitForTimeout(1000);
  await expect('L1 code door opens after correct code only', () => RZ.Game.world.doors.find(d => d.id === 'sec').open);
  await step('L1 maint door locked w/o key', 'door', 'maint'); await expect('L1 maint stays locked', () => !RZ.Game.world.doors.find(d => d.id === 'maint').open);
  await step('L1 key', 'item', 'k_blue'); await step('L1 maint door', 'door', 'maint'); await expect('L1 maint opened with key', () => RZ.Game.world.doors.find(d => d.id === 'maint').open);
  await step('L1 lobby door locked w/o power', 'door', 'lobby'); await expect('L1 lobby locked', () => !RZ.Game.world.doors.find(d => d.id === 'lobby').open);
  await step('L1 lever', 'prop', 'power_lever'); await expect('L1 power on', () => RZ.Game.world.flag('power'));
  await step('L1 lobby door', 'door', 'lobby'); await step('L1 d_nila_msg', 'doc', 'd_nila_msg'); await readerClose();
  await step('L1 battery', 'item', 'b1_1'); await expect('L1 spare batteries', () => RZ.Game.state.spare === 2);
  await step('L1 save point', 'prop', 'sv4_16'); await expect('save written', () => !!localStorage.getItem('rz_save_v1'));
  await ev(() => RZ.Game.player.x = 40.5); 
  await step('L1 elevator', 'prop', 'elev'); await waitLevel(1);
  /* ===== L2 ===== */
  await ev(() => { RZ.Game.kill = () => { }; }); await p.screenshot({ path: SHOTS + '/L2_start.png' });
  await ev(() => { RZ.Game.player.x = 15.5; RZ.Game.player.y = 16.5; }); await p.waitForTimeout(300);
  await expect('L2 enemy activated + seal', () => RZ.Game.enemies[0].active && RZ.Game.world.solidCell(13, 16, false));
  await ev(() => { RZ.Game.enemies.forEach(e => { e.x = 45; e.y = 12; }); });
  await step('L2 locker in', 'locker', 'lk_h1'); await expect('L2 hidden', () => RZ.Game.player.hidden); await ev(() => RZ.Game.interact({ kind: 'locker', o: RZ.Game.player.locker })); await expect('L2 left locker', () => !RZ.Game.player.hidden);
  await step('L2 poster', 'note', 'poster'); await readerClose(); await step('L2 calib', 'doc', 'd_calib'); await readerClose();
  await step('L2 key', 'item', 'k_green'); await step('L2 labA', 'door', 'labA'); await step('L2 report', 'doc', 'd_report'); await readerClose();
  await step('L2 sw term', 'prop', 'sw_term');
  await p.click('.sw >> nth=0'); await p.click('#puz-body .btn'); await p.waitForTimeout(300); await expect('L2 wrong switches rejected', () => !RZ.Game.state.solved.sw_term);
  await p.click('.sw >> nth=0'); await p.click('.sw >> nth=1'); await p.click('.sw >> nth=2'); await p.click('#puz-body .btn'); await p.waitForTimeout(1000);
  await expect('L2 fuse #1 from switches', () => RZ.Game.state.fuses === 1);
  await step('L2 sym term', 'prop', 'sym_term'); const sy = '#puz-body .sym-btn';
  await p.click(sy + ' >> nth=1'); await p.click(sy + ' >> nth=1'); await p.click(sy + ' >> nth=1'); await p.click(sy + ' >> nth=1'); await p.waitForTimeout(800);
  await expect('L2 wrong symbols rejected', () => !RZ.Game.state.solved.sym_term);
  for (const i of [0, 1, 2, 3]) await p.click(sy + ' >> nth=' + i); await p.waitForTimeout(1000);
  await expect('L2 fuse #2 from symbols', () => RZ.Game.state.fuses === 2);
  await step('L2 server locked', 'door', 'server'); await expect('L2 server locked w/o power', () => !RZ.Game.world.doors.find(d => d.id === 'server').open);
  await step('L2 fusebox', 'prop', 'fusebox'); await expect('L2 power on', () => RZ.Game.world.flag('power'));
  await step('L2 server door', 'door', 'server'); await step('L2 subject', 'doc', 'd_subject'); await readerClose();
  await step('L2 lift', 'prop', 'lift'); await waitLevel(2);
  /* ===== L3 ===== */
  await ev(() => { RZ.Game.kill = () => { }; }); await p.screenshot({ path: SHOTS + '/L3_start.png' });
  await ev(() => { RZ.Game.player.x = 12.5; RZ.Game.player.y = 17.5; }); await p.waitForTimeout(300); await ev(() => { RZ.Game.enemies.forEach(e => { e.x = 38; e.y = 22; }); });
  for (const n of ['photo1', 'photo3', 'photo2']) { await step('L3 ' + n, 'note', n); await readerClose(); }
  await step('L3 photo note', 'doc', 'd_photo_note'); await readerClose(); await step('L3 book hint', 'doc', 'd_book_hint'); await readerClose();
  await step('L3 wrong book', 'book', 'bk_a'); await expect('L3 secret still closed', () => !RZ.Game.state.flags.secret);
  await step('L3 right book', 'book', 'bk_b'); await expect('L3 secret opened', () => RZ.Game.state.flags.secret && !RZ.Game.world.solidCell(34, 11, false));
  await step('L3 nila file', 'doc', 'd_nila_file'); await readerClose();
  await step('L3 vault', 'door', 'vault'); await keypad('123'); await p.waitForTimeout(700); await keypad('381'); await p.waitForTimeout(1000);
  await expect('L3 vault open', () => RZ.Game.world.doors.find(d => d.id === 'vault').open);
  await step('L3 red key', 'item', 'k_red'); await step('L3 minutes', 'doc', 'd_minutes'); await readerClose();
  await step('L3 restr', 'door', 'restr'); await expect('L3 restr open w/ key', () => RZ.Game.world.doors.find(d => d.id === 'restr').open);
  await step('L3 stairs', 'prop', 'stairs'); await waitLevel(3);
  /* ===== L4 ===== */
  await ev(() => { RZ.Game.kill = () => { }; }); await p.screenshot({ path: SHOTS + '/L4_start.png' });
  await ev(() => { RZ.Game.player.x = 5.5; RZ.Game.player.y = 17.5; }); await p.waitForTimeout(300); await ev(() => { RZ.Game.enemies.forEach(e => { e.x = 30; e.y = 18; }); });
  await step('L4 chart', 'doc', 'd_valve'); await readerClose(); await step('L4 engineer', 'doc', 'd_engineer'); await readerClose();
  await step('L4 wrong order', 'prop', 'v_red'); await expect('L4 wrong valve resets', () => RZ.Game.state.valve.seq.length === 0 && !RZ.Game.state.flags.steam_off);
  for (const v of ['v_green', 'v_blue', 'v_yellow', 'v_red']) await step('L4 ' + v, 'prop', v);
  await expect('L4 steam off + door open', () => RZ.Game.state.flags.steam_off && RZ.Game.world.doors.find(d => d.id === 'steam').open);
  await step('L4 gen doc', 'doc', 'd_gen'); await readerClose();
  await step('L4 elevator no power', 'prop', 'elev'); await expect('L4 elevator refuses w/o generator', () => RZ.Game.state.level === 3);
  await ev(() => { const G = RZ.Game, o = T.find('prop', 'gen'); T.stand('prop', o); return T.frames(3); }); await p.keyboard.down('KeyE'); await p.waitForTimeout(5600); await p.keyboard.up('KeyE'); await p.waitForTimeout(200);
  await expect('L4 generator running after hold', () => RZ.Game.state.flags.gen_on);
  await ev(() => { RZ.Game.enemies.forEach(e => { e.active = false; }); });
  await step('L4 elevator', 'prop', 'elev'); await waitLevel(4);
  /* ===== L5 ===== */
  await ev(() => { RZ.Game.kill = () => { }; }); await p.screenshot({ path: SHOTS + '/L5_start.png' }); await p.waitForTimeout(500);
  await expect('L5 gates active', () => RZ.Game.state.flags.gates);
  await ev(() => { RZ.Game.enemies.forEach(e => { e.x = 30; e.y = 25; e.active = false; }); });
  await step('L5 sym5', 'prop', 'sym5'); for (const i of [0, 1, 2, 3]) await p.click(sy + ' >> nth=' + i); await p.waitForTimeout(1000);
  await step('L5 south shard', 'item', 'sh_s'); await step('L5 east shard', 'item', 'sh_e');
  await expect('L5 three shards -> core flag', () => RZ.Game.state.shards === 3 && RZ.Game.state.flags.shards3);
  await step('L5 core door', 'door', 'core'); await step('L5 core log', 'doc', 'd_core'); await readerClose(); await step('L5 rahm', 'doc', 'd_rahm'); await readerClose();
  // endings
  const endings = [['escape', 0, 'نیلا را بردار'], ['liberation', 8, 'رشته'], ['replace', 8, 'جای نیلا']];
  for (const [key, evN, label] of endings) {
    await ev(([n]) => { const G = RZ.Game; G.state.evidence = Object.keys(RZ.Story.docs).filter(k => RZ.Story.docs[k].ev).slice(0, n); if (G.mode !== 'play') G.mode = 'play'; }, [evN]);
    await step('L5 final', 'prop', 'final'); await expect('choice screen for ' + key, () => RZ.UI.open === 'choice');
    if (key === 'escape') { await expect('liberation disabled w/o evidence', () => document.querySelectorAll('#choice-btns button')[1].disabled); }
    else { await expect('liberation enabled w/ evidence', () => !document.querySelectorAll('#choice-btns button')[1].disabled); }
    await p.click('#choice-btns button:has-text("' + label + '")'); await p.waitForTimeout(1800);
    await p.waitForFunction(() => RZ.UI.open === 'ending', null, { timeout: 8000 });
    await ev(k => { window.__k = k; }, key);
    await p.waitForTimeout(key === 'liberation' ? 9000 : 2500); await p.screenshot({ path: SHOTS + '/ending_' + key + '.png' });
    await p.waitForFunction(() => getComputedStyle(document.getElementById('btn-end-menu')).display !== 'none', null, { timeout: 30000 });
    await expect('ending recorded ' + key, () => !!RZ.Game.meta.endings[window.__k]);
    await p.click('#btn-end-menu'); await p.waitForTimeout(500);
    await expect('back at menu', () => RZ.Game.mode === 'menu');
    if (key !== 'replace') { await ev(() => RZ.Game.startChapter(4)); await waitLevel(4); await ev(() => { RZ.Game.kill = () => { }; RZ.Game.enemies.forEach(e => { e.active = false; }); RZ.Game.state.flags.shards3 = true; const d = RZ.Game.world.doors.find(d => d.id === 'core'); d.open = true; d.pass = true; RZ.Game.world.bump(); }); }
  }
  await expect('all 3 endings recorded', () => Object.keys(RZ.Game.meta.endings).length === 3);
  console.log(log.join('\n')); console.log('PAGE ERRORS:', JSON.stringify(errs.concat(await ev(() => RZ.Game.errors)).slice(0, 8)));
  console.log(log.some(l => l.startsWith('FAIL')) ? 'RESULT: FAILURES' : 'RESULT: PLAYTHROUGH PASS');
  await b.close();
})().catch(e => { console.error('TEST CRASH', e.message); process.exit(1); });
