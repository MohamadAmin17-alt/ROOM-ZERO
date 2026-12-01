// Verifies that each level can be completed in logical order, that nothing needed is unreachable,
// and that enemy patrol points are valid. Runs inside the real game code via Playwright.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(800);
  const res = await p.evaluate(() => {
    const out = [], RZ_ = window.RZ; const fa = s => s.replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
    const fail = m => out.push('FAIL: ' + m), ok = m => out.push('ok: ' + m);
    function mkWorld(i, st) { return new RZ_.World(RZ_.Levels[i], st || Object.assign({ level: i, flags: {}, keys: {}, collected: {}, solved: {}, doorsOpen: {}, zones: {}, tiles: [], removed: [], read: [], evidence: [] })); }
    function region(w, sx, sy) {
      const seen = new Set(), q = [[Math.floor(sx), Math.floor(sy)]]; seen.add(q[0][1] * w.w + q[0][0]);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (let i = 0; i < q.length; i++) { const [cx, cy] = q[i];
        for (const d of dirs) { const nx = cx + d[0], ny = cy + d[1]; if (w.solidCell(nx, ny, false)) continue;
          if (d[0] && d[1] && (w.solidCell(cx + d[0], cy, false) || w.solidCell(cx, cy + d[1], false))) continue;
          const k = ny * w.w + nx; if (seen.has(k)) continue; seen.add(k); q.push([nx, ny]); } }
      return seen;
    }
    function reach(w, reg, x, y, ww, hh, range) {
      for (const k of reg) { const cx = (k % w.w) + 0.5, cy = Math.floor(k / w.w) + 0.5; if (w.rectDist(cx, cy, x, y, ww || 1, hh || 1) <= (range || 1.05)) return true; } return false;
    }
    const door = (w, id) => w.doors.find(d => d.id === id);
    const prop = (w, id) => w.props.find(d => d.id === id);
    function need(w, reg, label, x, y, ww, hh, range) { if (reach(w, reg, x, y, ww, hh, range || 1.05)) ok(label); else fail(label + ' UNREACHABLE'); }
    function openD(w, id) { const d = door(w, id); d.open = true; d.pass = true; w.bump(); }
    function R0(w, lvl) { const s = RZ_.Levels[lvl].start; return region(w, s.x, s.y); }

    /* ---------- L1 ---------- */
    { const w = mkWorld(0); let reg = R0(w, 0);
      need(w, reg, 'L1 board note', 22, 10); need(w, reg, 'L1 ledger note', 10, 13); need(w, reg, 'L1 sec door', 13, 3, 1, 2);
      if (fa(RZ_.Story.notes.board.text).indexOf('47') < 0 || fa(RZ_.Story.notes.ledger.text).indexOf('21') < 0 || door(w, 'sec').code !== '4721') fail('L1 code clues mismatch'); else ok('L1 code 4721 = 47 + 21');
      openD(w, 'sec'); reg = R0(w, 0);
      need(w, reg, 'L1 blue key', 7, 6); need(w, reg, 'L1 maint door', 36, 3, 1, 2);
      openD(w, 'maint'); reg = R0(w, 0); need(w, reg, 'L1 lever', 40, 3);
      need(w, reg, 'L1 lobby door', 30, 15, 1, 2); openD(w, 'lobby'); reg = R0(w, 0); need(w, reg, 'L1 elevator', 41, 15, 1, 2);
      for (const l of w.lockers) need(w, reg, 'L1 locker ' + l.id, l.x, l.y);
      for (const d of w.docs) need(w, reg, 'L1 doc ' + d.id, d.x, d.y); for (const it of w.items) need(w, reg, 'L1 item ' + it.id, it.x, it.y); }
    /* ---------- L2 ---------- */
    { const st = { level: 1, flags: {}, keys: {}, collected: {}, solved: {}, doorsOpen: {}, zones: {}, tiles: [[13, 16, 0, null], [13, 17, 0, null], [12, 16, 0, null], [12, 17, 0, null]], removed: [], read: [], evidence: [] };
      const w = mkWorld(1, st); const hub = { x: 19.5, y: 20.5 }; let reg = region(w, hub.x, hub.y);
      need(w, reg, 'L2 poster note', 15, 11); need(w, reg, 'L2 calib doc', 31, 14); need(w, reg, 'L2 green key', 36, 19); need(w, reg, 'L2 sym terminal', 24, 29); need(w, reg, 'L2 fusebox', 24, 13);
      need(w, reg, 'L2 labA door', 18, 9, 3, 1);
      const sw = prop(w, 'sw_term').puzzle; if (sw.pattern.join('') !== '0110') fail('L2 switch pattern'); else ok('L2 switch pattern matches calibration sheet (off,on,on,off)');
      const sy = prop(w, 'sym_term').puzzle.seq.join(','); if (sy !== 'dia,tri,cir,sq' || RZ_.Story.notes.poster.sym.replace(/\s+/g, '') !== '◆▲●■') fail('L2 symbol mismatch'); else ok('L2 symbols match wall painting');
      openD(w, 'labA'); reg = region(w, hub.x, hub.y); need(w, reg, 'L2 sw terminal', 24, 3);
      openD(w, 'server'); reg = region(w, hub.x, hub.y); need(w, reg, 'L2 lift', 48, 15, 1, 2);
      for (const l of w.lockers) need(w, reg, 'L2 locker ' + l.id, l.x, l.y); for (const d of w.docs) need(w, reg, 'L2 doc ' + d.id, d.x, d.y); for (const it of w.items) need(w, reg, 'L2 item ' + it.id, it.x, it.y);
      // start room sealed after entering hub (intended)
      const sealed = region(w, 5.5, 16.5); if (sealed.has(20 * w.w + 19)) fail('L2 seal not effective'); else ok('L2 arrival area sealed behind player'); }
    /* ---------- L3 ---------- */
    { const w = mkWorld(2); let reg = R0(w, 2);
      need(w, reg, 'L3 photo1', 14, 2); need(w, reg, 'L3 photo3', 14, 33); need(w, reg, 'L3 photo2', 38, 12); need(w, reg, 'L3 photo note', 18, 15);
      need(w, reg, 'L3 book hint doc', 22, 19); need(w, reg, 'L3 book_b', 34, 12, 2, 1, 1.2); need(w, reg, 'L3 vault door', 40, 17, 1, 2);
      const ph = [RZ_.Story.notes.photo3, RZ_.Story.notes.photo1, RZ_.Story.notes.photo2].map(n => (fa(n.text).match(/«(\d)»/) || [])[1]).join('');
      const yrs = [RZ_.Story.notes.photo3.title, RZ_.Story.notes.photo1.title, RZ_.Story.notes.photo2.title]; 
      if (ph !== door(w, 'vault').code) fail('L3 vault code mismatch ' + ph); else ok('L3 vault code ' + ph + ' (oldest to newest photo years: ' + yrs.map(t => fa(t).match(/\d{4}/)[0]).join('<') + ')');
      // secret room
      for (const [x, y] of [[34, 10], [35, 10], [34, 11], [35, 11]]) w.setTile(x, y, 1, 1); w.removeProp('secret_shelf'); w.rebuildBlocks(); reg = R0(w, 2);
      need(w, reg, 'L3 secret nila file', 34, 6); need(w, reg, 'L3 secret battery', 37, 9);
      openD(w, 'vault'); reg = R0(w, 2); need(w, reg, 'L3 red key', 45, 15); need(w, reg, 'L3 restr door', 34, 24, 2, 1);
      openD(w, 'restr'); reg = R0(w, 2); need(w, reg, 'L3 stairs', 38, 28, 2, 2);
      for (const l of w.lockers) need(w, reg, 'L3 locker ' + l.id, l.x, l.y); for (const d of w.docs) need(w, reg, 'L3 doc ' + d.id, d.x, d.y); for (const it of w.items) need(w, reg, 'L3 item ' + it.id, it.x, it.y); }
    /* ---------- L4 ---------- */
    { const w = mkWorld(3); let reg = R0(w, 3);
      for (const id of ['v_green', 'v_blue', 'v_yellow', 'v_red']) { const v = prop(w, id); need(w, reg, 'L4 valve ' + v.vname, v.x, v.y); }
      need(w, reg, 'L4 valve chart', 15, 31); need(w, reg, 'L4 steam door', 34, 16, 1, 2);
      if (RZ_.Story.docs.d_valve.text.replace(/\s/g, '').indexOf('سبز—آبی—زرد—قرمز') < 0) fail('L4 valve order mismatch'); else ok('L4 valve order matches chart');
      openD(w, 'steam'); reg = R0(w, 3); need(w, reg, 'L4 generator', 39, 15, 3, 3); need(w, reg, 'L4 elevator', 45, 16, 1, 2);
      for (const l of w.lockers) need(w, reg, 'L4 locker ' + l.id, l.x, l.y); for (const d of w.docs) need(w, reg, 'L4 doc ' + d.id, d.x, d.y); for (const it of w.items) need(w, reg, 'L4 item ' + it.id, it.x, it.y); }
    /* ---------- L5 (gates alternate) ---------- */
    { for (const closed of [0, 1]) {
        const w = mkWorld(4); w.gates.forEach(gt => { gt.closed = gt.group === closed; }); w.bump(); const reg = R0(w, 4);
        need(w, reg, 'L5[g' + closed + '] terminal sym5', 24, 3); need(w, reg, 'L5[g' + closed + '] south shard', 24, 30); need(w, reg, 'L5[g' + closed + '] east shard', 37, 18);
        need(w, reg, 'L5[g' + closed + '] core door', 17, 16, 1, 2); }
      const w = mkWorld(4); openD(w, 'core'); const reg = R0(w, 4); need(w, reg, 'L5 final terminal', 25, 20); need(w, reg, 'L5 core log', 19, 12);
      for (const l of w.lockers) need(w, reg, 'L5 locker ' + l.id, l.x, l.y); for (const d of w.docs) need(w, reg, 'L5 doc ' + d.id, d.x, d.y); for (const it of w.items) need(w, reg, 'L5 item ' + it.id, it.x, it.y); }
    /* ---------- evidence totals ---------- */
    { const ev = Object.keys(RZ_.Story.docs).filter(k => RZ_.Story.docs[k].ev); if (ev.length !== RZ_.Story.evidenceTotal) fail('evidence count ' + ev.length); else ok('evidence docs = ' + ev.length);
      const placed = []; RZ_.Levels.forEach((L, i) => L.objects.forEach(o => { if (o.k === 'doc') placed.push(o.id); })); ev.forEach(id => { if (placed.indexOf(id) < 0) fail('evidence doc not placed: ' + id); }); ok('all evidence docs are placed in levels'); }
    /* ---------- enemy patrol validity ---------- */
    RZ_.Levels.forEach((L, i) => { const w = mkWorld(i); L.enemies.forEach(e => { e.patrol.forEach((q, k) => { if (w.solidCell(q[0], q[1], true)) fail('L' + (i + 1) + ' patrol point ' + k + ' (' + q + ') blocked'); }); }); ok('L' + (i + 1) + ' patrol points checked'); });
    return out;
  });
  res.forEach(l => console.log(l));
  console.log(res.some(l => l.startsWith('FAIL')) ? 'RESULT: FAILURES' : 'RESULT: ALL PASS');
  await b.close();
})();
