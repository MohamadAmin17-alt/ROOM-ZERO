(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};

  /* ---------- Level builder ---------- */
  const SOLID = { desk: 1, counter: 1, couch: 1, shelf: 1, crate: 1, machine: 1, tank: 1, rack: 1, gurney: 1, boiler: 1, generator: 1,
    vending: 1, table: 1, plant: 1, pipe: 1, locker: 1, terminal: 1, fusebox: 1, elevator: 1, valve: 1, lever: 1, save: 1, core: 1, stairs: 1, lift: 1 };
  const OPAQUE = { shelf: 1, locker: 1, boiler: 1, rack: 1, machine: 1, tank: 0 };

  function Builder(w, h, theme) {
    this.w = w; this.h = h; this.theme = theme;
    this.g = []; this.st = [];
    for (let y = 0; y < h; y++) { this.g.push(new Array(w).fill(0)); this.st.push(new Array(w).fill(0)); }
    this.objs = []; this.enemies = [];
  }
  const STYLES = ['tile', 'carpet', 'metal', 'concrete', 'wood', 'zero'];
  Builder.prototype = {
    room(x, y, w, h, style) {
      const s = Math.max(0, STYLES.indexOf(style || 'tile'));
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { this.g[j][i] = 1; this.st[j][i] = s; }
      return this;
    },
    add(o) { this.objs.push(o); return this; },
    save(x, y) { return this.add({ k: 'prop', t: 'save', id: 'sv' + x + '_' + y, x, y, w: 1, h: 1, solid: true, savepoint: true }); },
    prop(t, x, y, w, h, o) {
      return this.add(Object.assign({ k: 'prop', t, x, y, w: w || 1, h: h || 1, solid: !!SOLID[t], opaque: !!OPAQUE[t] }, o || {}));
    },
    decal(t, x, y, w, h, o) { return this.add(Object.assign({ k: 'decal', t, x, y, w: w || 1, h: h || 1 }, o || {})); },
    light(x, y, r, color, o) { return this.add(Object.assign({ k: 'light', x, y, r, color: color || '#ffd9a0', flick: 0 }, o || {})); },
    door(id, x, y, span, dir, opts) { return this.add(Object.assign({ k: 'door', id, x, y, span, dir }, opts || {})); },
    item(t, id, x, y, o) { return this.add(Object.assign({ k: 'item', t, id, x, y }, o || {})); },
    doc(id, x, y, o) { return this.add(Object.assign({ k: 'doc', id, x, y }, o || {})); },
    note(id, x, y, t, o) { return this.add(Object.assign({ k: 'note', id, note: id, x, y, t: t || 'board', w: 1, h: 1, solid: false }, o || {})); },
    locker(x, y, id) { return this.add({ k: 'locker', t: 'locker', id: id || ('lk' + x + '_' + y), x, y, w: 1, h: 1, solid: true, opaque: true }); },
    zone(id, x, y, w, h, doList, o) { return this.add(Object.assign({ k: 'zone', id, x, y, w, h, do: doList }, o || {})); },
    enemy(o) { this.enemies.push(o); return this; },
    finish(def) {
      return Object.assign({ w: this.w, h: this.h, theme: this.theme, grid: this.g, style: this.st, objects: this.objs, enemies: this.enemies }, def);
    }
  };

  const L = RZ.Levels = [];

  /* =====================================================
     LEVEL 1 — LOBBY
  ===================================================== */
  (function () {
    const b = new Builder(46, 30, 'lobby');
    b.room(2, 10, 12, 12, 'carpet').room(14, 15, 6, 2, 'carpet').room(20, 10, 10, 12, 'tile')
      .room(24, 5, 2, 5, 'tile').room(14, 3, 22, 2, 'tile')
      .room(6, 2, 7, 6, 'concrete').room(13, 3, 1, 2, 'tile')
      .room(37, 2, 6, 6, 'concrete').room(36, 3, 1, 2, 'concrete')
      .room(7, 22, 2, 2, 'tile').room(4, 24, 8, 5, 'tile')
      .room(30, 15, 4, 2, 'tile').room(34, 12, 8, 9, 'metal');

    // entrance
    b.decal('entrance', 2, 14, 1, 4);
    b.light(2.6, 16, 6, '#8aa6d8', { id: 'moon', offFlag: 'slam', flick: 0.05 });
    // hall
    b.prop('counter', 5, 13, 5, 1).prop('couch', 8, 19, 3, 1).prop('table', 6, 19, 1, 1)
      .prop('plant', 3, 11).prop('plant', 12, 11).prop('plant', 3, 20).prop('plant', 12, 20)
      .prop('chair', 3, 12, 1, 1, { solid: false });
    b.decal('rug', 5, 15, 5, 3).decal('papers', 7, 17, 2, 1).decal('stain', 10, 16, 2, 2);
    b.doc('d_memo', 3, 12);
    b.doc('d_log', 7, 13);
    b.note('ledger', 10, 13, 'note');
    b.light(7, 15, 6.5, '#ffcf9a', { flick: 0.35 }).light(12, 12, 4, '#ffcf9a', { flick: 0.5 });
    b.save(4, 16);
    b.light(16.5, 15.5, 5, '#c9d6e8', { flick: 0.2 });
    // waiting room
    b.note('board', 22, 10, 'board');
    for (let x = 21; x <= 28; x += 2) b.prop('chair', x, 13, 1, 1, { solid: false });
    for (let x = 21; x <= 28; x += 2) b.prop('chair', x, 18, 1, 1, { solid: false });
    b.prop('vending', 28, 10).prop('plant', 29, 21).prop('plant', 20, 21).prop('table', 24, 15, 2, 1);
    b.decal('stain', 22, 16, 2, 2).decal('papers', 26, 19, 2, 1).decal('crack', 21, 11, 2, 2);
    b.light(25, 15, 7, '#d8e8ff', { flick: 0.25 }).light(25, 7, 4, '#d8e8ff', { flick: 0.4 });
    // security corridor & office
    b.light(18, 4, 5, '#c9d6e8', { flick: 0.6 }).light(30, 4, 5, '#c9d6e8', { flick: 0.3 });
    b.door('sec', 13, 3, 2, 'v', { code: '4721', msg: 'قفل عددی' });
    b.prop('desk', 8, 3, 3, 1).prop('table', 7, 6, 1, 1).prop('machine', 11, 5, 1, 2, { t: 'machine' });
    b.note('cctv', 6, 5, 'terminal', { solid: true });
    b.doc('d_guard', 9, 3);
    b.item('key', 'k_blue', 7, 6, { color: '#3a7bd5', key: 'blue', label: 'کارت آبی' });
    b.item('battery', 'b1_1', 11, 7);
    b.save(6, 3);
    b.light(9, 4, 5.5, '#ffe2a8', { flick: 0.5 });
    b.decal('papers', 9, 5, 2, 1);
    // maintenance
    b.door('maint', 36, 3, 2, 'v', { key: 'blue', msg: 'قفل با کارت آبی' });
    b.prop('machine', 38, 5, 2, 1).prop('pipe', 41, 3, 1, 4).prop('crate', 38, 7);
    b.prop('lever', 40, 3, 1, 1, { id: 'power_lever', lever: true });
    b.light(40, 5, 5, '#e9b36a', { flick: 0.5, id: 'maint_l' });
    b.decal('stain', 38, 3, 2, 2).decal('crack', 40, 6, 2, 2);
    // restroom
    b.light(8, 26, 5, '#bfe6e0', { flick: 0.8 });
    b.prop('plant', 4, 24).prop('table', 5, 26, 1, 1).doc('d_nila_msg', 5, 26);
    b.item('battery', 'b1_2', 10, 27);
    b.decal('blood', 8, 27, 2, 1).decal('stain', 4, 27, 2, 1);
    // elevator lobby
    b.door('lobby', 30, 15, 2, 'v', { flag: 'power', msg: 'در برقی است؛ برق قطع است.' });
    b.prop('elevator', 41, 15, 1, 2, { id: 'elev', exit: true, needs: 'power' });
    b.light(40, 16, 5, '#ff4040', { flick: 0.15, id: 'elev_l', needs: 'power' });
    b.light(37, 14, 4, '#8aa6d8', { flick: 0.4, needs: 'power' });
    b.decal('rug', 36, 14, 4, 5).decal('crack', 35, 18, 2, 2);
    b.prop('plant', 35, 13).prop('plant', 35, 19);

    // zones & events
    b.zone('z_tip1', 3, 14, 4, 4, [{ a: 'tip', s: 'start1', t: 6 }, { a: 'tipLater', s: 'start2', t: 6, d: 7 }], { once: true });
    b.zone('z_slam', 8, 10, 6, 12, [{ a: 'flag', f: 'slam' }, { a: 'sfx', n: 'slam' }, { a: 'shake', t: 0.8 }, { a: 'flicker', t: 2.2 },
      { a: 'tip', s: 'slam', t: 3.2 }, { a: 'tipLater', s: 'slam2', t: 4, d: 3.4 }, { a: 'obj', s: 'دنبال راهی برای ادامه بگرد.' }], { once: true });
    b.zone('z_ap', 35, 12, 7, 9, [{ a: 'apparition', x: 40.5, y: 19.2, t: 4, s: 'ap1' }, { a: 'sfx', n: 'growl', v: 0.6 }, { a: 'flicker', t: 1.6 }], { once: true, needs: 'power' });

    L.push(b.finish({
      name: 'لابی', music: 'lobby', dark: 0.955, start: { x: 4.5, y: 14.5, a: 0 }, surface: 'soft',
      objective: 'در ورودی بسته شد. راهی به آسانسور پیدا کن.',
      objectives: [
        { when: { flag: 'slam' }, s: 'رمز اتاق امنیت را پیدا کن (سالن انتظار و پشت پیشخوان).' },
        { when: { solved: 'sec' }, s: 'کارت آبی را بردار و اتاق تعمیرات را باز کن.' },
        { when: { has: 'key:blue' }, s: 'اتاق تعمیرات (شرق راهروی امنیت) را باز کن و برق را وصل کن.' },
        { when: { flag: 'power' }, s: 'به آسانسور برو.' }
      ],
      ambient: 'moths'
    }));
  })();

  /* =====================================================
     LEVEL 2 — LABORATORIES
  ===================================================== */
  (function () {
    const b = new Builder(50, 34, 'lab');
    b.room(2, 13, 7, 8, 'metal').room(9, 16, 5, 2, 'metal').room(14, 11, 11, 12, 'tile')
      .room(18, 8, 3, 3, 'tile').room(13, 2, 13, 6, 'tile')
      .room(18, 23, 3, 3, 'tile').room(13, 26, 13, 6, 'tile')
      .room(25, 15, 4, 2, 'tile').room(29, 11, 9, 10, 'concrete')
      .room(38, 15, 3, 2, 'metal').room(41, 10, 8, 12, 'metal');

    // arrival
    b.prop('elevator', 2, 16, 1, 2, { solid: true });
    b.light(5, 16, 5, '#7fd6e6', { flick: 0.45 }).light(11.5, 17, 4, '#7fd6e6', { flick: 0.7 });
    b.decal('crack', 4, 14, 2, 2).decal('stain', 3, 19, 2, 1);
    // hub
    b.light(19, 16.5, 7.5, '#cfeaf2', { flick: 0.35 }).light(15, 12, 4, '#a8e0ee', { flick: 0.6 }).light(23.5, 21, 4, '#a8e0ee', { flick: 0.5 });
    b.prop('table', 17, 15, 3, 2, {}).prop('machine', 20, 12, 2, 1).prop('plant', 15, 21).prop('crate', 22, 18).prop('crate', 23, 18);
    b.prop('fusebox', 24, 13, 1, 1, { id: 'fusebox', needs: 2 });
    b.note('poster', 15, 11, 'poster', { journal: true });
    b.locker(14, 12, 'lk_h1').locker(23, 22, 'lk_h2').locker(14, 22, 'lk_h3');
    b.decal('blood', 18, 19, 3, 2).decal('papers', 16, 18, 2, 1).decal('stain', 21, 14, 2, 2);
    b.save(24, 20);
    // lab A (north) — keycard door
    b.door('labA', 18, 9, 3, 'h', { key: 'green', msg: 'قفل با کارت سبز' });
    b.light(19.5, 4, 6.5, '#b8e8f2', { flick: 0.5 }).light(15, 6, 3.5, '#8fd6e6', { flick: 0.7 }).light(24, 3, 3, '#8fd6e6', { flick: 0.8 });
    b.prop('tank', 14, 3, 2, 2).prop('tank', 23, 5, 2, 2).prop('table', 17, 5, 3, 1).prop('machine', 21, 3, 1, 1);
    b.prop('terminal', 24, 3, 1, 1, { id: 'sw_term', puzzle: { type: 'switches', n: 4, pattern: [0, 1, 1, 0], title: 'کابینت سرد', hint: 'کلیدها را طبق برگه‌ی کالیبراسیون تنظیم کن.' },
      onSolve: [{ a: 'give', item: 'fuse', s: 'یک فیوز از کابینت بیرون افتاد.' }, { a: 'sfx', n: 'power' }] });
    b.doc('d_report', 18, 5);
    b.item('battery', 'b2_1', 14, 7);
    b.decal('papers', 20, 6, 2, 1).decal('crack', 15, 3, 2, 2);
    b.locker(25, 2, 'lk_a1');
    // lab B (south) — symbol terminal
    b.light(19.5, 29, 6.5, '#c0f0f0', { flick: 0.5 }).light(24, 27, 3.5, '#7fd6e6', { flick: 0.7 }).light(14.5, 30.5, 3, '#7fd6e6', { flick: 0.8 });
    b.prop('gurney', 15, 27, 2, 1).prop('gurney', 15, 30, 2, 1).prop('machine', 20, 28, 2, 1).prop('table', 17, 29, 2, 1);
    b.prop('terminal', 24, 29, 1, 1, { id: 'sym_term', puzzle: { type: 'symbols', seq: ['dia', 'tri', 'cir', 'sq'], title: 'مهار هسته‌ی تغذیه', hint: 'نمادها را به همان ترتیبی که در نقاشی دیوار دیدی بزن.' },
      onSolve: [{ a: 'give', item: 'fuse', s: 'پنل باز شد؛ فیوز دوم در دسترس است.' }, { a: 'sfx', n: 'power' }] });
    b.doc('d_subject', 22, 30);
    b.item('battery', 'b2_2', 14, 31);
    b.locker(25, 27, 'lk_b1');
    b.decal('blood', 17, 28, 2, 3).decal('stain', 21, 30, 2, 1);
    // lab C (east)
    b.light(33, 16, 6.5, '#e0d4a8', { flick: 0.6 }).light(30, 12, 3, '#e0d4a8', { flick: 0.8 });
    b.prop('crate', 30, 19).prop('crate', 31, 19).prop('crate', 36, 12).prop('shelf', 33, 11, 3, 1).prop('machine', 35, 18, 2, 1).prop('table', 31, 14, 1, 2);
    b.doc('d_calib', 31, 14);
    b.item('key', 'k_green', 36, 19, { color: '#3fb86a', key: 'green', label: 'کارت سبز' });
    b.item('battery', 'b2_3', 37, 12);
    b.locker(29, 11, 'lk_c1');
    b.note('lab_sign', 29, 17, 'board');
    b.decal('papers', 33, 15, 2, 2).decal('blood', 32, 18, 2, 1);
    // server
    b.door('server', 38, 15, 2, 'v', { flag: 'power', msg: 'قفل برقی؛ برق ندارد.' });
    b.prop('rack', 42, 11, 1, 4).prop('rack', 44, 11, 1, 4).prop('rack', 46, 11, 1, 4).prop('rack', 42, 17, 1, 4).prop('rack', 44, 17, 1, 4).prop('rack', 46, 17, 1, 4);
    b.light(45, 16.5, 6, '#4fe0ff', { flick: 0.2, needs: 'power' }).light(47.5, 13, 3.5, '#4fe0ff', { flick: 0.3, needs: 'power' });
    b.prop('lift', 48, 15, 1, 2, { id: 'lift', exit: true });
    b.save(41, 12);
    b.decal('crack', 41, 18, 2, 2);

    // zones
    b.zone('z_seal', 14, 14, 3, 5, [{ a: 'tile', x: 13, y: 16, c: 0 }, { a: 'tile', x: 13, y: 17, c: 0 }, { a: 'tile', x: 12, y: 16, c: 0 }, { a: 'tile', x: 12, y: 17, c: 0 },
      { a: 'sfx', n: 'shift' }, { a: 'shake', t: 1.2 }, { a: 'tip', s: 'sealed', t: 4 }, { a: 'enemy', on: true }, { a: 'sfx', n: 'growl', v: 0.45 }, { a: 'tipLater', s: 'enemy1', t: 5, d: 4.6 },
      { a: 'tipLater', s: 'enemy2', t: 5, d: 10.5 }, { a: 'obj', s: 'دو فیوز پیدا کن و جعبه‌فیوز سالن مرکزی را کامل کن.' }], { once: true });
    b.zone('z_lights', 24, 14, 4, 4, [{ a: 'flicker', t: 1.2 }], { once: true });

    b.enemy({ id: 'w', x: 34.5, y: 16.5, active: false, speed: 1.55, chase: 3.45, sight: 1, hearing: 1,
      patrol: [[20, 17], [19, 24], [19, 29], [19, 24], [20, 17], [27, 16], [33, 14], [27, 16], [20, 17], [19, 9], [20, 5], [19, 9]] });

    L.push(b.finish({
      name: 'آزمایشگاه‌ها', music: 'lab', dark: 0.95, start: { x: 5.5, y: 16.5, a: 0 }, surface: 'metal',
      objective: 'مسیر برگشت را پیدا کن... یا راهی به جلو.',
      objectives: [
        { when: { flag: 'enemy_on' }, s: 'دو فیوز پیدا کن و جعبه‌فیوز سالن مرکزی را کامل کن.' },
        { when: { has: 'key:green' }, s: 'آزمایشگاه شمالی را با کارت سبز باز کن.' },
        { when: { flag: 'power' }, s: 'برق آمد؛ به اتاق سرور برو و از آسانسور باربری پایین برو.' }
      ],
      ambient: 'sparks'
    }));
  })();

  /* =====================================================
     LEVEL 3 — ARCHIVE
  ===================================================== */
  (function () {
    const b = new Builder(52, 36, 'archive');
    b.room(2, 14, 8, 8, 'wood').room(10, 17, 4, 2, 'wood').room(14, 12, 12, 12, 'wood')
      .room(14, 2, 12, 8, 'wood').room(18, 10, 4, 2, 'wood')
      .room(14, 26, 12, 8, 'wood').room(18, 24, 4, 2, 'wood')
      .room(26, 17, 4, 2, 'wood').room(30, 12, 10, 12, 'carpet')
      .room(40, 17, 2, 2, 'concrete').room(42, 14, 7, 8, 'concrete')
      .room(34, 24, 2, 2, 'concrete').room(30, 26, 10, 6, 'concrete')
      .room(32, 5, 6, 5, 'carpet');

    // entry
    b.prop('stairs', 2, 17, 1, 2, { solid: true });
    b.light(5, 17.5, 5, '#ffcf8a', { flick: 0.5 }).light(11.5, 18, 3.5, '#ffcf8a', { flick: 0.7 });
    b.prop('table', 5, 15, 2, 1).prop('plant', 3, 15).prop('plant', 8, 20).decal('papers', 5, 19, 2, 1);
    b.prop('crate', 7, 17);
    // reading hall
    b.light(19.5, 17.5, 8, '#ffd9a0', { flick: 0.45 }).light(15, 13, 4, '#ffcf8a', { flick: 0.7 }).light(24, 22, 4, '#ffcf8a', { flick: 0.7 });
    b.prop('table', 17, 15, 3, 2).prop('table', 21, 19, 3, 2).prop('chair', 16, 15, 1, 1, { solid: false }).prop('chair', 20, 16, 1, 1, { solid: false });
    b.prop('shelf', 14, 14, 1, 3).prop('shelf', 25, 14, 1, 3);
    b.doc('d_photo_note', 18, 15);
    b.doc('d_book_hint', 22, 19);
    b.locker(15, 12, 'lk_r1').locker(24, 23, 'lk_r2').locker(14, 23, 'lk_r3');
    b.decal('rug', 17, 17, 6, 3).decal('papers', 22, 14, 2, 1).decal('stain', 16, 21, 2, 2);
    b.save(25, 20);
    // north stacks (serpentine)
    b.light(19.5, 8.5, 5, '#ffcf8a', { flick: 0.6 }).light(23, 3.5, 4.5, '#ffcf8a', { flick: 0.75 }).light(15.5, 3.5, 4, '#ffcf8a', { flick: 0.8 });
    for (let x = 14; x <= 21; x++) b.prop('shelf', x, 4, 1, 1);
    for (let x = 18; x <= 25; x++) b.prop('shelf', x, 7, 1, 1);
    b.note('photo1', 14, 2, 'photo');
    b.item('battery', 'b3_1', 25, 2);
    b.locker(22, 5, 'lk_n1');
    b.decal('papers', 15, 6, 2, 1);
    // south stacks
    b.light(19.5, 28, 5, '#ffcf8a', { flick: 0.6 }).light(23.5, 31.5, 4.5, '#ffcf8a', { flick: 0.75 }).light(15.5, 31, 4, '#ffcf8a', { flick: 0.8 });
    for (let x = 14; x <= 21; x++) b.prop('shelf', x, 29, 1, 1);
    for (let x = 18; x <= 25; x++) b.prop('shelf', x, 32, 1, 1);
    // south: row y=29 blocks x14..21; opening x22..25. row y=32 blocks x18..25; opening x14..17
    b.note('photo3', 14, 33, 'photo');
    b.item('battery', 'b3_2', 25, 30);
    b.locker(24, 27, 'lk_s1');
    b.decal('stain', 16, 31, 2, 1);
    // east corridor + director's office
    b.light(28, 17.5, 3.5, '#ffcf8a', { flick: 0.8 });
    b.light(35, 17.5, 7, '#ffd9a0', { flick: 0.4 }).light(38, 22, 3.5, '#ff9a6a', { flick: 0.7 });
    b.prop('desk', 33, 16, 3, 2).prop('couch', 31, 21, 3, 1).prop('plant', 31, 13).prop('plant', 39, 22);
    b.note('photo2', 38, 12, 'photo');
    b.prop('shelf', 33, 12, 1, 1).prop('shelf', 34, 12, 2, 1, { id: 'secret_shelf' }).prop('shelf', 36, 12, 1, 1);
    b.add({ k: 'book', id: 'bk_a', note: 'book_a', x: 33, y: 12, wrong: true });
    b.add({ k: 'book', id: 'bk_b', note: 'book_b', x: 34, y: 12, right: true });
    b.add({ k: 'book', id: 'bk_c', note: 'book_c', x: 36, y: 12, wrong: true });
    b.locker(31, 23, 'lk_d1');
    b.decal('rug', 32, 18, 6, 4).decal('blood', 36, 20, 2, 2).decal('papers', 34, 15, 2, 1);
    // hidden room (secret)
    b.light(35, 7.5, 5, '#ff9a6a', { flick: 0.4 });
    b.prop('table', 33, 6, 2, 1);
    b.doc('d_nila_file', 34, 6);
    b.item('battery', 'b3_3', 37, 9);
    b.save(36, 5);
    // vault
    b.door('vault', 40, 17, 2, 'v', { code: '381', msg: 'گاوصندوق — قفل سه‌رقمی' });
    b.light(45, 17.5, 5, '#e0e8ff', { flick: 0.3 });
    b.prop('crate', 43, 15).prop('crate', 47, 20).prop('table', 45, 15, 2, 1);
    b.item('key', 'k_red', 45, 15, { color: '#d54a3a', key: 'red', label: 'کارت قرمز' });
    b.doc('d_minutes', 46, 20);
    // restricted stairs
    b.door('restr', 34, 24, 2, 'h', { key: 'red', msg: 'قفل با کارت قرمز', s: 'stairsLocked' });
    b.light(35, 28.5, 5.5, '#ff5a4a', { flick: 0.3 });
    b.prop('stairs', 38, 28, 2, 2, { solid: true, id: 'stairs', exit: true });
    b.prop('crate', 31, 27).prop('crate', 31, 30);
    b.decal('crack', 33, 28, 3, 2);

    // events
    b.zone('z_arch_enemy', 11, 16, 3, 4, [{ a: 'enemy', on: true }, { a: 'sfx', n: 'growl', v: 0.4 }, { a: 'tip', s: 'enemy1', t: 4 }, { a: 'obj', s: 'سه قاب عکس را پیدا کن تا رمز گاوصندوق مدیر را بسازی.' }], { once: true });

    b.enemy({ id: 'w', x: 34.5, y: 19.5, active: false, speed: 1.6, chase: 3.55, sight: 0.85, hearing: 1.45,
      patrol: [[19, 17], [27, 17], [34, 18], [38, 14], [34, 18], [27, 17], [19, 17], [19, 10], [23, 3], [19, 10], [19, 17], [19, 25], [23, 30], [19, 25]] });

    L.push(b.finish({
      name: 'آرشیو', music: 'archive', dark: 0.955, start: { x: 4.5, y: 17.5, a: 0 }, surface: 'wood',
      objective: 'آرشیو را بگرد. دنبال عکس‌ها و گاوصندوق مدیر باش.',
      objectives: [
        { when: { solved: 'vault' }, s: 'کارت قرمز را بردار و دری را که با آن باز می‌شود پیدا کن.' },
        { when: { has: 'key:red' }, s: 'در پله‌های زیرزمین (جنوب دفتر مدیر) را با کارت قرمز باز کن.' }
      ],
      ambient: 'dust'
    }));
  })();

  /* =====================================================
     LEVEL 4 — UTILITIES (BASEMENT)
  ===================================================== */
  (function () {
    const b = new Builder(52, 36, 'basement');
    b.room(2, 15, 6, 6, 'concrete').room(8, 17, 6, 2, 'concrete').room(14, 12, 8, 12, 'concrete')
      .room(16, 10, 3, 2, 'concrete').room(14, 2, 10, 8, 'concrete')
      .room(18, 24, 3, 2, 'concrete').room(14, 26, 10, 7, 'concrete')
      .room(22, 16, 2, 2, 'concrete').room(24, 12, 10, 10, 'concrete')
      .room(34, 16, 2, 2, 'metal').room(36, 12, 10, 10, 'metal');

    // stairs arrival
    b.prop('stairs', 2, 17, 1, 2, { solid: true });
    b.light(5, 18, 4.5, '#ff6a50', { flick: 0.6 }).light(11, 18, 3.5, '#ff6a50', { flick: 0.7 });
    b.prop('pipe', 4, 15, 4, 1).prop('crate', 6, 20).decal('stain', 3, 19, 3, 1);
    // junction
    b.light(18, 17.5, 7, '#ffb08a', { flick: 0.5 }).light(15, 13, 3.5, '#ff6a50', { flick: 0.7 }).light(21, 22, 3.5, '#ff6a50', { flick: 0.7 });
    b.prop('pipe', 14, 14, 1, 3).prop('crate', 20, 13).prop('crate', 20, 14).prop('machine', 17, 22, 2, 1);
    b.prop('valve', 21, 19, 1, 1, { id: 'v_yellow', color: '#e6c53a', vname: 'yellow' });
    b.locker(15, 12, 'lk_j1').locker(20, 22, 'lk_j2');
    b.decal('blood', 17, 17, 3, 2).decal('crack', 15, 20, 2, 2);
    b.save(14, 19);
    // pump room (N)
    b.light(19, 5.5, 6, '#ffb08a', { flick: 0.5 }).light(15, 3, 3.5, '#ff6a50', { flick: 0.8 }).light(23, 8, 3.5, '#ff6a50', { flick: 0.8 });
    b.prop('boiler', 17, 4, 3, 2).prop('pipe', 21, 3, 1, 4).prop('crate', 14, 8).prop('table', 22, 2, 2, 1);
    b.prop('valve', 23, 7, 1, 1, { id: 'v_green', color: '#3fb86a', vname: 'green' });
    b.doc('d_engineer', 23, 2);
    b.item('battery', 'b4_1', 14, 3);
    b.locker(14, 5, 'lk_p1');
    b.decal('stain', 16, 8, 3, 1).decal('papers', 18, 7, 2, 1);
    // storage (S)
    b.light(19, 29, 6, '#ffb08a', { flick: 0.5 }).light(15, 31.5, 3.5, '#ff6a50', { flick: 0.8 }).light(23, 27, 3.5, '#ff6a50', { flick: 0.8 });
    b.prop('shelf', 14, 29, 4, 1).prop('shelf', 20, 31, 4, 1).prop('crate', 22, 28).prop('crate', 14, 27);
    b.prop('valve', 23, 32, 1, 1, { id: 'v_blue', color: '#4aa0e6', vname: 'blue' });
    b.doc('d_valve', 15, 31);
    b.item('battery', 'b4_2', 17, 27);
    b.locker(23, 26, 'lk_s1');
    b.decal('stain', 18, 30, 2, 2);
    // boiler room
    b.light(29, 16.5, 7, '#ffb08a', { flick: 0.5 }).light(25, 13, 3.5, '#ff6a50', { flick: 0.8 }).light(32, 20, 3.5, '#ff6a50', { flick: 0.8 });
    b.prop('boiler', 26, 14, 3, 3).prop('boiler', 30, 19, 3, 2).prop('pipe', 31, 12, 1, 4).prop('crate', 25, 20);
    b.prop('valve', 33, 14, 1, 1, { id: 'v_red', color: '#e23a46', vname: 'red' });
    b.doc('d_gen', 25, 12);
    b.item('battery', 'b4_3', 33, 21);
    b.locker(25, 21, 'lk_b1');
    b.decal('blood', 28, 18, 2, 2).decal('crack', 30, 16, 2, 2);
    // steam door + generator room
    b.door('steam', 34, 16, 2, 'v', { flag: 'steam_off', msg: 'بخار داغ راه را بسته است.' });
    b.light(41, 16.5, 6.5, '#9fd0ff', { flick: 0.3 }).light(37.5, 13, 3, '#9fd0ff', { flick: 0.6 });
    b.prop('generator', 39, 15, 3, 3, { id: 'gen', needs: 'steam_off' });
    b.prop('rack', 37, 12, 2, 1).prop('crate', 43, 20).prop('pipe', 44, 12, 1, 4);
    b.prop('elevator', 45, 16, 1, 2, { id: 'elev', exit: true, needs: 'gen_on' });
    b.light(44.2, 17, 4, '#ff4040', { needs: 'gen_on', flick: 0.2 });
    b.locker(37, 13, 'lk_g1').locker(37, 20, 'lk_g2');
    b.save(43, 13);
    b.decal('crack', 40, 19, 2, 2);

    // events
    b.zone('z_basement', 3, 16, 4, 4, [{ a: 'enemy', on: true }, { a: 'sfx', n: 'growl', v: 0.5 }, { a: 'obj', s: 'بخار را خاموش کن: چهار شیر و یک نمودار را پیدا کن.' },
      { a: 'tip', s: 'enemy1', t: 4 }], { once: true });

    b.enemy({ id: 'w', x: 30.5, y: 16.5, active: false, speed: 1.9, chase: 3.8, sight: 1, hearing: 1.2,
      patrol: [[18, 17], [18, 21], [18, 28], [18, 21], [18, 17], [18, 11], [16, 6], [18, 11], [18, 17], [27, 17], [31, 17], [27, 17]] });

    L.push(b.finish({
      name: 'تأسیسات', music: 'basement', dark: 0.96, start: { x: 4.5, y: 17.5, a: 0 }, surface: 'concrete',
      objective: 'بخار راه را بسته است. دنبال نمودار لوله‌کشی و شیرها بگرد.',
      objectives: [
        { when: { flag: 'steam_off' }, s: 'اتاق ژنراتور را باز کردی. ژنراتور را روشن کن و از آسانسور بگریز.' },
        { when: { flag: 'gen_on' }, s: 'آسانسور برق دارد. فرار کن!' }
      ],
      ambient: 'steam'
    }));
  })();

  /* =====================================================
     LEVEL 5 — ROOM ZERO
  ===================================================== */
  (function () {
    const b = new Builder(46, 34, 'zero');
    b.room(2, 13, 8, 8, 'zero').room(10, 16, 4, 2, 'zero')
      .room(14, 7, 18, 3, 'zero').room(14, 24, 18, 3, 'zero').room(14, 10, 3, 14, 'zero').room(29, 10, 3, 14, 'zero')
      .room(18, 11, 10, 12, 'zero').room(17, 16, 1, 2, 'zero')
      .room(20, 2, 8, 4, 'zero').room(22, 6, 3, 1, 'zero')
      .room(34, 14, 6, 8, 'zero').room(32, 17, 2, 2, 'zero')
      .room(20, 28, 8, 4, 'zero').room(22, 27, 3, 1, 'zero');

    // arrival
    b.light(5.5, 17, 5.5, '#b0102a', { flick: 0.4 }).light(12, 17, 3.5, '#b0102a', { flick: 0.7 });
    b.decal('veins', 2, 13, 8, 8).decal('veins', 10, 16, 4, 2);
    b.save(3, 14);
    // ring lights
    b.light(15.5, 8.5, 4.5, '#8a1030', { flick: 0.7 }).light(23, 8.5, 5, '#8a1030', { flick: 0.6 }).light(30.5, 8.5, 4.5, '#8a1030', { flick: 0.7 })
      .light(15.5, 25.5, 4.5, '#8a1030', { flick: 0.7 }).light(23, 25.5, 5, '#8a1030', { flick: 0.6 }).light(30.5, 25.5, 4.5, '#8a1030', { flick: 0.7 })
      .light(15.5, 17, 4.5, '#8a1030', { flick: 0.7 }).light(30.5, 17, 4.5, '#8a1030', { flick: 0.7 })
      .light(15.5, 12, 3, '#8a1030', { flick: 0.8 }).light(30.5, 22, 3, '#8a1030', { flick: 0.8 });
    b.decal('veins', 14, 7, 18, 3).decal('veins', 14, 24, 18, 3).decal('veins', 14, 10, 3, 14).decal('veins', 29, 10, 3, 14);
    b.decal('blood', 22, 8, 3, 1).decal('blood', 15, 20, 1, 3).decal('blood', 30, 12, 1, 3).decal('blood', 24, 25, 2, 1);
    // gates (shifting walls)
    b.add({ k: 'gate', id: 'g1', group: 0, cells: [[26, 7], [26, 8], [26, 9]] });
    b.add({ k: 'gate', id: 'g2', group: 1, cells: [[26, 24], [26, 25], [26, 26]] });
    // north alcove (symbols)
    b.light(24, 3.5, 5.5, '#c01840', { flick: 0.5 });
    b.prop('terminal', 24, 3, 1, 1, { id: 'sym5', puzzle: { type: 'symbols', seq: ['dia', 'tri', 'cir', 'sq'], title: 'الگوی آغاز', hint: 'همان نقشی که در آزمایشگاه دیدی؛ در دفترچه‌ی مدارک هم ثبت شده.' },
      onSolve: [{ a: 'shard', s: 'shardGot' }] });
    b.note('shard_n', 21, 3, 'plinth');
    // east alcove (plain shard behind gates)
    b.light(37, 18, 5, '#c01840', { flick: 0.5 });
    b.item('shard', 'sh_e', 37, 18);
    b.prop('crate', 38, 15).decal('veins', 34, 14, 6, 8);
    // south alcove
    b.light(24, 30, 5.5, '#c01840', { flick: 0.5 });
    b.item('shard', 'sh_s', 24, 30);
    b.doc('d_rahm', 21, 29);
    b.item('battery', 'b5_1', 27, 31);
    b.locker(21, 31, 'lk_z1');
    // lockers on ring
    b.locker(14, 11, 'lk_r1').locker(31, 23, 'lk_r2').locker(14, 23, 'lk_r3').locker(31, 11, 'lk_r4');
    b.item('battery', 'b5_2', 15, 8);
    b.item('battery', 'b5_3', 30, 25);
    // core chamber
    b.door('core', 17, 16, 2, 'v', { flag: 'shards3', msg: 'سه تکه‌ی حافظه لازم است.' });
    b.light(23, 17, 8, '#38d8ff', { flick: 0.15 });
    b.prop('core', 22, 15, 2, 3, { id: 'core' });
    b.doc('d_core', 19, 12);
    b.prop('terminal', 25, 20, 1, 1, { id: 'final', final: true });
    b.decal('veins', 18, 11, 10, 12);
    b.save(19, 21);

    b.zone('z_zero', 3, 15, 4, 4, [{ a: 'enemy', on: true }, { a: 'sfx', n: 'growl', v: 0.55 }, { a: 'obj', s: 'سه تکه‌ی حافظه را جمع کن. دیوارها جابه‌جا می‌شوند.' },
      { a: 'tip', s: 'shift', t: 4 }, { a: 'gates', on: true }], { once: true });

    b.enemy({ id: 'w', x: 30.5, y: 15.5, active: false, speed: 2.0, chase: 4.0, sight: 1.1, hearing: 1.3,
      patrol: [[30, 9], [24, 8], [15, 8], [15, 17], [15, 25], [24, 25], [30, 25], [30, 17], [30, 9], [23, 5], [30, 9]] });

    L.push(b.finish({
      name: 'طبقه سیزدهم', music: 'zero', dark: 0.965, start: { x: 4.5, y: 16.5, a: 0 }, surface: 'soft',
      objective: 'طبقه سیزدهم. نیلا این‌جاست.',
      objectives: [
        { when: { flag: 'shards3' }, s: 'در هسته باز شد. نزد نیلا برو.' }
      ],
      gatePeriod: 17, ambient: 'embers'
    }));
  })();

})(typeof window !== 'undefined' ? window : globalThis);
