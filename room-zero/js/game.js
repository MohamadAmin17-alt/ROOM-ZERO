(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};
  const U = RZ.U, S = RZ.Story, In = RZ.Input, A = RZ.Audio, UI = RZ.UI, R = RZ.Render;
  const KEYFA = { blue: 'کارت آبی', green: 'کارت سبز', red: 'کارت قرمز' };
  const VALVE_ORDER = ['green', 'blue', 'yellow', 'red'];
  const VALVE_FA = { green: 'سبز', blue: 'آبی', yellow: 'زرد', red: 'قرمز' };
  const SAVE_KEY = 'rz_save_v1', META_KEY = 'rz_meta_v1', SET_KEY = 'rz_settings_v1';

  function lsGet(k) { try { return JSON.parse(g.localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { g.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function lsDel(k) { try { g.localStorage.removeItem(k); } catch (e) { } }

  function newState() {
    return { level: 0, flags: {}, keys: {}, fuses: 0, fuseIn: 0, spare: 0, bat: 100, shards: 0, evidence: [], read: [], collected: {}, solved: {},
      doorsOpen: {}, zones: {}, tiles: [], removed: [], obj: '', px: null, py: null, pa: 0, time: 0, deaths: 0, flashOn: false, valve: { seq: [], done: {} } };
  }

  const G = RZ.Game = {
    mode: 'boot', state: newState(), world: null, player: null, enemies: [], settings: null, meta: null,
    str: S.subs, timers: [], flickerT: 0, glitchT: 0, fear: 0, blackout: false, apparition: null, frozen: false,
    hold: null, checkpoint: null, deadT: 0, last: 0, warnedLow: false, objT: 0, errors: [], render: R, ui: UI, bgT: 0, interactTarget: null,
    stepCount: 0,

    /* ============ boot ============ */
    init() {
      const cv = document.getElementById('game');
      this.settings = Object.assign({ master: 80, music: 60, sfx: 80, bright: 50, mouse: true, shake: true, dust: true, hints: true }, lsGet(SET_KEY) || {});
      this.meta = Object.assign({ maxLevel: 0, chapterStart: {}, endings: {} }, lsGet(META_KEY) || {});
      this.player = new RZ.Player();
      In.init(cv); R.init(cv); UI.init(this);
      g.addEventListener('error', e => { this.errors.push(String(e.message)); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.onBlur(); });
      this.applySettings();
      this.toMenu(true);
      this.last = performance.now();
      const loop = ts => {
        const dt = Math.min(0.05, Math.max(0.0001, (ts - this.last) / 1000)); this.last = ts;
        try { this.frame(dt); } catch (e) { console.error(e); this.errors.push(String(e && e.stack || e)); }
        In.endFrame(); g.requestAnimationFrame(loop);
      };
      g.requestAnimationFrame(loop);
    },
    audioStart() { A.init(); A.resume(); this.applySettings(); },
    applySettings() {
      const s = this.settings; A.setVol({ master: s.master / 100, music: s.music / 100, sfx: s.sfx / 100 }); lsSet(SET_KEY, s);
    },
    onBlur() { if (this.mode === 'play') this.pause(); },

    /* ============ persistence ============ */
    hasSave() { return !!lsGet(SAVE_KEY); },
    saveMeta() { lsSet(META_KEY, this.meta); },
    clearAll() { lsDel(SAVE_KEY); lsDel(META_KEY); this.meta = { maxLevel: 0, chapterStart: {}, endings: {} }; this.checkpoint = null; },
    makeSnapshot() {
      const s = this.state; s.px = this.player.x; s.py = this.player.y; s.pa = this.player.face;
      return JSON.stringify(s);
    },
    saveCheckpoint(persist) {
      this.checkpoint = this.makeSnapshot();
      if (persist) { lsSet(SAVE_KEY, { v: 1, state: JSON.parse(this.checkpoint) }); }
    },
    manualSave() {
      if (this.mode !== 'pause') return;
      if (this.player.hidden) { UI.toast('در کمد نمی‌شود ذخیره کرد'); return; }
      this.saveCheckpoint(true); UI.toast('بازی ذخیره شد'); A.play('save');
    },

    /* ============ flow ============ */
    newGame() {
      UI.stopEnding(); this.state = newState(); this.state.flashOn = false; this.state.spare = 1;
      this.meta.chapterStart = {}; this.startLevel(0, { title: true });
    },
    continueGame() {
      const sv = lsGet(SAVE_KEY); if (!sv) return;
      UI.stopEnding(); this.state = Object.assign(newState(), sv.state); this.startLevel(this.state.level, { pos: true, title: false });
    },
    startChapter(i) {
      UI.stopEnding(); const snap = this.meta.chapterStart[i];
      if (i === 0 || !snap) { this.state = newState(); this.state.spare = 1; }
      else this.state = Object.assign(newState(), JSON.parse(snap));
      this.state.level = i; this.state.px = null; this.startLevel(i, { title: true });
    },
    retry() {
      UI.stopEnding();
      this.state = Object.assign(newState(), JSON.parse(this.checkpoint || this.meta.chapterStart[this.state.level] || JSON.stringify(newState())));
      this.state.deaths = (this.state.deaths || 0) + 1;
      this.startLevel(this.state.level, { pos: true, title: false, fadeIn: true });
    },
    pause() { if (this.mode !== 'play') return; this.mode = 'pause'; UI.show('pause'); A.duck(true); A.play('click', 0.6); In.clear(); },
    resume() { if (this.mode !== 'pause') return; this.mode = 'play'; UI.hideAll(); A.duck(false); In.clear(); },
    closeOverlay() { if (this.mode === 'reader' || this.mode === 'puzzle' || this.mode === 'journal') { this.mode = 'play'; In.clear(); } },
    onJournal(open) {
      if (open) { this.modeBefore = this.mode; this.mode = 'journal'; }
      else { this.mode = this.modeBefore || 'play'; if (this.mode === 'pause') UI.show('pause'); else UI.hideAll(); In.clear(); }
    },
    toMenu(first) {
      UI.stopEnding(); this.mode = 'menu'; UI.hud(false); UI.hideAll(); UI.show('menu'); UI.refreshMenu(); A.duck(false);
      // menu backdrop: atmospheric view of the lobby (not a playable session)
      const st = newState(); st.flashOn = true; this.state = st;
      this.world = new RZ.World(RZ.Levels[0], st); this.enemies = []; this.apparition = null;
      R.setWorld(this.world); this.player.place(9.5, 17.5, -0.5); R.snapCamera(this.player); R.cam.x += 140;
      this.fear = 0; this.timers = []; this.flickerT = 0; this.blackout = false;
      if (A.ok) { A.setTheme('menu'); A.setIntensity(0); A.setFear(0); }
    },

    startLevel(i, o) {
      o = o || {}; const s = this.state; s.level = i;
      if (!RZ.Levels[i]) { console.error('no level', i); return; }
      this.timers = []; this.flickerT = 0; this.blackout = false; this.apparition = null; this.hold = null; this.frozen = false; this.fear = 0; this.glitchT = 0;
      if (!o.pos) { s.flags = {}; s.keys = {}; s.fuses = 0; s.fuseIn = 0; s.shards = 0; s.collected = {}; s.solved = {}; s.doorsOpen = {}; s.zones = {}; s.tiles = []; s.removed = []; s.obj = ''; s.valve = { seq: [], done: {} }; }
      const def = RZ.Levels[i];
      this.world = new RZ.World(def, s);
      this.world.onGate = gt => { if (this.mode === 'play') { this.sfxAt('shift', (gt.cells[1][0] + 0.5), (gt.cells[1][1] + 0.5), 22, 0.8); if (R.shake < 0.3) R.shake = 0.35; } };
      this.enemies = def.enemies.map(e => new RZ.Enemy(e));
      if (s.flags.enemy_on) this.enemies.forEach(e => { e.active = true; e.spawnFade = 1; });
      const p = this.player;
      if (o.pos && s.px != null) p.place(s.px, s.py, s.pa); else p.place(def.start.x, def.start.y, def.start.a);
      p.stamina = 100; p.tired = false;
      R.setWorld(this.world); R.snapCamera(p);
      const tint = { lobby: [0.9, 0.95, 1.15], lab: [0.7, 1.0, 1.15], archive: [1.15, 0.95, 0.8], basement: [1.2, 0.85, 0.75], zero: [1.3, 0.7, 0.8] }[def.theme] || [1, 1, 1];
      R.ambTint = tint;
      UI.hideAll(); UI.hud(false); this.mode = 'loading';
      A.setTheme(def.music); A.setIntensity(0); A.setFear(0);
      if (i > (this.meta.maxLevel || 0)) this.meta.maxLevel = i;
      const begin = () => {
        if (!o.pos) { if (i > 0 || true) { this.meta.chapterStart[i] = this.makeSnapshot(); this.saveMeta(); } this.saveCheckpoint(true); }
        else if (!this.checkpoint) this.checkpoint = this.makeSnapshot();
        UI.hud(true); this.mode = 'play'; In.clear(); UI.fade(false, 900); A.duck(false); this.objT = 0;
      };
      if (o.title) { UI.fade(false, 10); UI.titleCard(i, begin); } else { UI.fade(true, 10); setTimeout(begin, 60); }
    },
    nextLevel() {
      if (this.mode !== 'play') return; this.mode = 'loading'; UI.hold(null); A.play('shift');
      UI.fade(true, 900);
      setTimeout(() => {
        const s = this.state; s.level += 1;
        if (s.level >= RZ.Levels.length) { s.level = RZ.Levels.length - 1; return; }
        this.startLevel(s.level, { title: true });
      }, 1000);
    },

    /* ============ per-frame ============ */
    frame(dt) {
      if (this.mode === 'play') this.update(dt);
      else if (this.mode === 'menu') this.menuUpdate(dt);
      else if (this.mode === 'dead') this.deadUpdate(dt);
      else if (this.mode === 'pause' || this.mode === 'reader' || this.mode === 'puzzle' || this.mode === 'journal') this.idleUpdate(dt);
      if (this.world && this.mode !== 'boot') { R.draw(this, this.mode === 'play' || this.mode === 'dead' ? dt : dt * 0.0); }
      if (A.ok) A.update(dt, this.mode === 'play');
      UI.tick(dt);
    },
    menuUpdate(dt) {
      this.bgT += dt; const p = this.player;
      p.face = -0.5 + Math.sin(this.bgT * 0.25) * 0.8; this.state.bat = 100; this.state.flashOn = true;
      this.world.update(dt, []); R.cam.x += Math.sin(this.bgT * 0.1) * 6 * dt; R.shake = 0;
      this.glitchT = 0; this.fear = 0;
    },
    idleUpdate(dt) { UI.tick(0); if (this.mode === 'pause' && In.pressed('pause')) this.resume(); if (this.mode === 'journal' && (In.pressed('journal') || In.pressed('pause'))) UI.closeJournal(); },
    deadUpdate(dt) {
      this.deadT += dt; this.world.update(dt, []); this.glitchT = Math.max(0, this.glitchT - dt);
      if (this.deadT > 1.6 && UI.open !== 'dead') { UI.dead(U.pick(S.deaths)); A.duck(true); }
    },

    update(dt) {
      const s = this.state, w = this.world, p = this.player; s.time += dt;
      // global keys
      if (In.pressed('pause')) { this.pause(); return; }
      if (In.pressed('journal')) { UI.openJournal(false); return; }
      this.flickerT = Math.max(0, this.flickerT - dt); this.glitchT = Math.max(0, this.glitchT - dt);
      // timers
      for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.d -= dt; if (t.d <= 0) { this.timers.splice(i, 1); t.fn(); } }
      if (this.apparition) { this.apparition.t -= dt; if (this.apparition.t <= 0) this.apparition = null; }

      p.update(dt, this);
      w.update(dt, [p].concat(this.enemies.filter(e => e.active)));
      for (const e of this.enemies) e.update(dt, this);
      if (this.mode !== 'play') return;
      this.checkZones();
      this.updateInteract(dt);
      this.updateAudioState(dt);
      this.objT -= dt; UI.updateHud(this);
    },

    updateAudioState(dt) {
      let it = 0, fear = 0;
      for (const e of this.enemies) {
        if (!e.active) continue;
        const d = Math.hypot(e.x - this.player.x, e.y - this.player.y), los = this.world.los(e.x, e.y, this.player.x, this.player.y);
        if (e.state === 'chase') { it = 1; fear = Math.max(fear, 0.55 + 0.45 * (1 - Math.min(1, d / 10))); }
        else { it = Math.max(it, e.aware * 0.8, (1 - Math.min(1, d / 14)) * (los ? 0.5 : 0.25)); fear = Math.max(fear, (1 - Math.min(1, d / 6)) * (los ? 0.6 : 0.25), e.aware * 0.5); }
      }
      if (this.player.hidden) fear = Math.max(fear * 0.8, it > 0.5 ? 0.5 : 0);
      this.fear += (fear - this.fear) * Math.min(1, dt * 3);
      A.setIntensity(it); A.setFear(this.fear);
    },

    /* ============ zones / actions ============ */
    checkZones() {
      const w = this.world, s = this.state, p = this.player;
      for (const z of w.zones) {
        if (!z.w || (z.once && s.zones[z.id])) continue;
        if (z.needs && !w.flag(z.needs)) continue;
        if (p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) { if (z.once) s.zones[z.id] = true; this.runActions(z.do); }
      }
    },
    runActions(list) {
      const s = this.state, w = this.world;
      for (const a of list) {
        switch (a.a) {
          case 'tip': this.sub(this.str[a.s] || a.s, a.t); break;
          case 'tipLater': this.timers.push({ d: a.d || 1, fn: () => { if (this.mode === 'play') this.sub(this.str[a.s] || a.s, a.t); } }); break;
          case 'flag': s.flags[a.f] = true; break;
          case 'sfx': A.play(a.n, a.v); break;
          case 'shake': R.shake = Math.max(R.shake, a.t || 0.6); break;
          case 'flicker': this.flickerT = Math.max(this.flickerT, a.t || 1); break;
          case 'obj': s.obj = a.s; break;
          case 'tile': w.setTile(a.x, a.y, a.c, null); s.tiles.push([a.x, a.y, a.c, null]); break;
          case 'enemy': if (a.on) { s.flags.enemy_on = true; this.enemies.forEach(e => e.activate(this)); } break;
          case 'gates': s.flags.gates = true; break;
          case 'apparition': this.apparition = { x: a.x, y: a.y, t: a.t || 3 }; if (a.s) this.sub(this.str[a.s], 3); break;
          case 'give': if (a.item === 'fuse') { s.fuses++; } this.toast(a.s || 'آیتم دریافت شد'); A.play('pickup'); break;
          case 'shard': this.addShard(); break;
        }
      }
      if (w.def.theme && this.mode === 'play') this.saveSoft();
    },
    saveSoft() { /* in-memory checkpoint only changes at save points */ },
    addShard() {
      const s = this.state; s.shards++; A.play('pickup'); this.sub(this.str.shardGot + ' (' + U.toFa(s.shards) + '/۳)', 3);
      if (s.shards >= 3 && !s.flags.shards3) { s.flags.shards3 = true; A.play('power'); R.shake = 0.7; this.flickerT = 2; this.timers.push({ d: 2.2, fn: () => this.sub('در هسته باز شد.', 3.5) }); }
    },

    /* ============ interaction ============ */
    labelFor(t) {
      const o = t.o, s = this.state, w = this.world;
      switch (t.kind) {
        case 'door': if (o.key) return s.keys[o.key] ? 'E — باز کردن در' : 'E — در قفل است (' + KEYFA[o.key] + ')'; if (o.code) return o.open ? '' : (s.solved[o.id] ? 'E — باز کردن در' : 'E — قفل عددی'); if (o.flag) return w.flag(o.flag) ? 'E — باز کردن در' : 'E — در قفل است'; return 'E — باز کردن در';
        case 'item': return 'E — برداشتن ' + (o.t === 'key' ? o.label : (o.t === 'battery' ? 'باتری' : 'تکه‌ی حافظه'));
        case 'doc': return 'E — خواندن';
        case 'note': return 'E — بررسی';
        case 'locker': return o.occupied ? 'E — بیرون آمدن' : 'E — پنهان شدن در کمد';
        case 'book': { const nm = (S.notes[o.note].text.match(/«(.*?)»/) || [])[1] || 'کتاب'; return 'E — بیرون کشیدن «' + nm + '»'; }
        case 'prop':
          if (o.lever) return w.flag('power') ? '' : 'E — کشیدن اهرم برق';
          if (o.savepoint) return 'E — ذخیره‌ی بازی';
          if (o.id === 'fusebox') return w.flag('power') ? '' : 'E — جعبه‌فیوز';
          if (o.puzzle) return s.solved[o.id] ? '' : 'E — استفاده از پایانه';
          if (o.vname) return (s.flags.steam_off || s.valve.done[o.vname]) ? '' : 'E — چرخاندن شیر ' + VALVE_FA[o.vname];
          if (o.id === 'gen') return s.flags.gen_on ? '' : 'E — نگه‌دار تا ژنراتور روشن شود';
          if (o.exit) return 'E — استفاده';
          if (o.final) return 'E — پایانه‌ی مرکزی';
      }
      return '';
    },
    updateInteract(dt) {
      const p = this.player, w = this.world; let t = null;
      if (p.hidden) t = { kind: 'locker', o: p.locker }; else t = w.findInteract(p);
      this.interactTarget = t;
      // hold action (generator)
      if (this.hold) {
        if (In.down('use') && t && t.o === this.hold.o) {
          this.hold.t += dt; UI.hold(this.hold.t / this.hold.need); this.hold.n -= dt;
          if (this.hold.n <= 0) { this.hold.n = 0.5; this.noise(p.x, p.y, 16); }
          if (this.hold.t >= this.hold.need) { const h = this.hold; this.hold = null; UI.hold(null); this.finishHold(h); }
        } else { this.hold = null; UI.hold(null); this.sub('رها کردی؛ ژنراتور خاموش شد.', 2); }
        UI.prompt(''); return;
      }
      const label = t ? this.labelFor(t) : '';
      UI.prompt(label ? label : '');
      if (t && label && In.pressed('use')) this.interact(t);
      else if (t && !label && In.pressed('use')) { /* already done */ }
    },
    interact(t) {
      const o = t.o, s = this.state, w = this.world, p = this.player;
      switch (t.kind) {
        case 'door': this.useDoor(o); break;
        case 'item': this.pickup(o); break;
        case 'doc': this.readDoc(o.id); break;
        case 'note': this.readNote(o.note); break;
        case 'locker': this.useLocker(o); break;
        case 'book': this.useBook(o); break;
        case 'prop': this.useProp(o); break;
      }
    },
    openDoor(d, quiet) {
      d.open = true; this.state.doorsOpen[d.id] = true; this.world.bump();
      if (!quiet) { A.play('door'); this.noise(d.x + (d.dir === 'v' ? 0.5 : d.span / 2), d.y + (d.dir === 'v' ? d.span / 2 : 0.5), 5.5); }
    },
    useDoor(d) {
      const s = this.state, w = this.world;
      if (d.key) { if (s.keys[d.key]) { this.toast(KEYFA[d.key] + ' استفاده شد'); this.openDoor(d); } else { A.play('locked'); this.toast(d.msg || 'قفل است'); if (d.s) this.sub(this.str[d.s], 3); } return; }
      if (d.code) {
        if (s.solved[d.id]) { this.openDoor(d); return; }
        this.mode = 'puzzle'; UI.openPuzzle({ type: 'code', code: d.code, title: d.msg || 'قفل عددی', hint: 'رمز چهار رقمی را از سرنخ‌ها پیدا کن.'.replace('چهار', U.toFa(d.code.length)) }, ok => { if (ok) { s.solved[d.id] = true; this.openDoor(d); } });
        return;
      }
      if (d.flag) { if (w.flag(d.flag)) this.openDoor(d); else { A.play('locked'); this.toast(d.msg || 'قفل است'); } return; }
      this.openDoor(d);
    },
    pickup(it) {
      const s = this.state;
      if (it.t === 'key') { s.keys[it.key] = true; this.toast(it.label + ' برداشته شد'); }
      else if (it.t === 'battery') { s.spare++; this.toast('باتری یدک برداشته شد (R برای تعویض)'); }
      else if (it.t === 'shard') { this.addShard(); }
      s.collected[it.id] = true; const i = this.world.items.indexOf(it); if (i >= 0) this.world.items.splice(i, 1);
      if (it.t !== 'shard') A.play('pickup'); this.noise(it.x + 0.5, it.y + 0.5, 1.8);
    },
    swapBattery() {
      const s = this.state, p = this.player;
      if (p.reload > 0) return;
      if (s.spare <= 0) { this.sub(this.str.nobat, 2.5); A.play('click', 0.5); return; }
      if (s.bat > 85) { this.toast('باتری هنوز پر است'); return; }
      s.spare--; s.bat = 100; p.reload = 1.1; A.play('battery'); this.toast('باتری عوض شد'); this.noise(p.x, p.y, 2.2);
    },
    readDoc(id) {
      const s = this.state, d = S.docs[id]; if (!d) return;
      let fresh = false;
      if (s.read.indexOf(id) < 0) { s.read.push(id); fresh = true; }
      if (d.ev && s.evidence.indexOf(id) < 0) { s.evidence.push(id); this.toast('مدرک کلیدی ثبت شد (' + U.toFa(s.evidence.length) + '/' + U.toFa(S.evidenceTotal) + ')', 3); }
      A.play('doc'); this.mode = 'reader'; UI.openReader(d, d.ev ? 'مدرک کلیدی' : 'سند');
    },
    readNote(id) {
      const s = this.state, n = S.notes[id]; if (!n) return;
      if (s.read.indexOf(id) < 0) s.read.push(id);
      A.play('doc'); this.mode = 'reader'; UI.openReader(n, 'یادداشت');
    },
    useLocker(l) {
      const p = this.player;
      if (p.hidden) { p.hidden = false; l.occupied = false; p.x = l.exit.x; p.y = l.exit.y; A.play('hide', 0.8); this.noise(p.x, p.y, 1.5); return; }
      if (l.occupied) return;
      p.hidden = true; p.locker = l; l.occupied = true; p.x = l.x + 0.5; p.y = l.y + 0.5; p.vx = p.vy = 0;
      p.face = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][l.face] || 0;
      A.play('hide'); this.noise(p.x, p.y, 1.4);
      for (const e of this.enemies) e.onPlayerHide(this, l);
    },
    useBook(b) {
      const s = this.state, w = this.world, n = S.notes[b.note];
      if (b.right) {
        if (s.flags.secret) return;
        s.flags.secret = true; w.removeProp('secret_shelf');
        for (const [x, y] of [[34, 10], [35, 10], [34, 11], [35, 11]]) { w.setTile(x, y, 1, 1); s.tiles.push([x, y, 1, 1]); }
        w.rebuildBlocks(); A.play('door'); A.play('rumble', 0.4); R.shake = 0.6; this.noise(34.5, 12.5, 7); this.sub('قفسه‌ی پشت کتاب‌ها کنار رفت. راهی به اتاقی پنهان.', 4);
      } else {
        A.play('thud', 0.9); R.shake = 0.5; this.noise(b.x + 0.5, b.y + 0.5, 13); this.sub(n.text, 3.5);
      }
    },
    useProp(o) {
      const s = this.state, w = this.world, p = this.player;
      if (o.lever) {
        if (w.flag('power')) return; s.flags.power = true; A.play('lever'); A.play('power'); R.shake = 0.5; this.flickerT = 1.8; this.noise(p.x, p.y, 6);
        this.sub(this.str.power1, 3.5); this.timers.push({ d: 4, fn: () => { if (this.mode === 'play') this.sub('آسانسور برق دارد.', 3); } }); return;
      }
      if (o.savepoint) { this.saveCheckpoint(true); A.play('save'); this.toast('بازی ذخیره شد'); return; }
      if (o.id === 'fusebox') {
        if (s.fuses > 0) { s.fuseIn += s.fuses; s.fuses = 0; A.play('click'); A.play('electric'); this.sub(this.str.fuseIn, 2.5); }
        if (s.fuseIn >= o.needs) { s.flags.power = true; A.play('power'); R.shake = 0.6; this.flickerT = 2; this.timers.push({ d: 2.5, fn: () => { if (this.mode === 'play') this.sub('برق آمد. قفل‌های برقی باز شدند.', 3.5); } }); this.noise(p.x, p.y, 8); this.obj('به اتاق سرور برو و از آسانسور باربری پایین برو.'); }
        else if (s.fuses === 0 && s.fuseIn < o.needs) this.sub(this.str.fuseNeed + ' (' + U.toFa(s.fuseIn) + '/' + U.toFa(o.needs) + ')', 3.5);
        return;
      }
      if (o.puzzle) {
        if (s.solved[o.id]) return;
        this.mode = 'puzzle';
        UI.openPuzzle(o.puzzle, ok => { if (ok) { s.solved[o.id] = true; if (o.onSolve) this.runActions(o.onSolve); } });
        return;
      }
      if (o.vname) { this.useValve(o); return; }
      if (o.id === 'gen') {
        if (!s.flags.steam_off) { A.play('locked'); this.toast('هنوز بخار راه را بسته است'); return; }
        this.hold = { o, t: 0, need: 5, n: 0, kind: 'gen' }; A.play('generator'); this.noise(p.x, p.y, 16); R.shake = Math.max(R.shake, 0.3); return;
      }
      if (o.exit) {
        if (o.needs && !w.flag(o.needs)) { A.play('locked'); this.toast(o.needs === 'gen_on' ? 'آسانسور برق ندارد. ژنراتور را روشن کن.' : 'برق ندارد.'); return; }
        this.nextLevel(); return;
      }
      if (o.final) { this.finalChoice(); }
    },
    useValve(o) {
      const s = this.state, v = s.valve; if (s.flags.steam_off || v.done[o.vname]) return;
      const need = VALVE_ORDER[v.seq.length];
      if (o.vname === need) {
        v.seq.push(o.vname); v.done[o.vname] = true; A.play('valve'); this.noise(o.x + 0.5, o.y + 0.5, 5);
        this.toast('شیر ' + VALVE_FA[o.vname] + ' بسته شد (' + U.toFa(v.seq.length) + '/۴)');
        if (v.seq.length >= 4) {
          s.flags.steam_off = true; A.play('steam'); A.play('power', 0.6); R.shake = 0.5; this.sub('بخار قطع شد. در اتاق ژنراتور باز شد.', 4);
          const d = this.world.doors.find(q => q.id === 'steam'); if (d) this.openDoor(d, true);
        }
      } else {
        v.seq = []; v.done = {}; A.play('steam'); A.play('rumble', 0.7); R.shake = 0.9; this.flickerT = 1; this.noise(this.player.x, this.player.y, 17, true);
        this.sub('ترتیب اشتباه بود! فشار بالا رفت و همه‌ی شیرها باز شدند. او صدا را شنید.', 4);
      }
      this.valveDone = v.done;
    },
    finishHold(h) {
      const s = this.state, p = this.player;
      if (h.kind === 'gen') {
        s.flags.gen_on = true; A.play('power'); R.shake = 0.8; this.flickerT = 2;
        this.sub('ژنراتور روشن شد. صدایش تا همه‌ی طبقه‌ها پیچید. فرار کن!', 4);
        for (const e of this.enemies) { if (!e.active) e.activate(this); e.investigate = { x: p.x, y: p.y }; e.hear(this, p.x, p.y, 60, true); }
      }
    },
    puzzleFail() { this.noise(this.player.x, this.player.y, 6); R.shake = Math.max(R.shake, 0.25); },

    /* ============ final choice / endings ============ */
    finalChoice() {
      const s = this.state, enough = s.evidence.length >= S.evidenceNeeded;
      this.mode = 'puzzle'; A.play('choice'); A.duck(true);
      UI.choice('هسته‌ی سراب', 'نیلا درون محفظه است؛ زنده، اما به ساختمان بسته شده. ساختمان منتظر توست. هر چه فهمیده‌ای، همین‌جا معلوم می‌شود.\n\nمدارک کشف‌شده: ' + U.toFa(s.evidence.length) + ' از ' + U.toFa(S.evidenceTotal), [
        { label: 'نیلا را بردار و فرار کن', fn: () => this.endGame('escape') },
        { label: 'رشته‌ی اتصال را قطع کن', disabled: !enough, reason: 'حداقل ' + U.toFa(S.evidenceNeeded) + ' مدرک لازم است', fn: () => this.endGame('liberation') },
        { label: 'جای نیلا بمان', fn: () => this.endGame('replace') }
      ]);
    },
    endGame(key) {
      this.mode = 'ending'; this.meta.endings[key] = true; this.saveMeta(); this.state.flags.ended = key;
      UI.fade(true, 1200); A.stopMusic();
      setTimeout(() => { UI.hideAll(); UI.ending(key, this); UI.fade(false, 800); }, 1300);
    },

    /* ============ death ============ */
    kill(reason) {
      if (this.mode !== 'play') return; this.mode = 'dead'; this.deadT = 0; UI.hud(false); UI.prompt(''); UI.hold(null); this.hold = null;
      A.play('scare'); A.play('thud'); R.shake = 1.3; this.glitchT = 1.5; UI.flash('#a00');
      const e = this.enemies.find(q => q.active); if (e && reason !== 'locker') e.face = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      this.player.hidden = false; if (this.player.locker) { this.player.locker.occupied = false; this.player.locker = null; }
      A.setIntensity(1); A.setFear(1);
    },

    /* ============ noise / sound helpers ============ */
    noise(x, y, r, strong) { for (const e of this.enemies) e.hear(this, x, y, r, strong); },
    footstep(x, y, vol, nz) {
      const surf = this.world.def.surface || 'soft';
      A.play({ soft: 'stepSoft', metal: 'stepMetal', wood: 'stepWood', concrete: 'step' }[surf] || 'step', vol);
      this.noise(x, y, nz);
    },
    sfx(n, v) { A.play(n, v); },
    sfxAt(n, x, y, maxd, v) {
      const p = this.player, d = Math.hypot(x - p.x, y - p.y); if (d > maxd) return;
      let sc = Math.pow(1 - d / maxd, 1.2) * (v == null ? 1 : v); if (!this.world.los(x, y, p.x, p.y)) sc *= 0.55;
      A.play(n, sc);
    },
    onChase(e) { this.glitchT = 0.9; R.shake = Math.max(R.shake, 0.4); this.hint('enemy1', true); },
    onLoseTrack() { },
    sub(t, d) { if (t) UI.sub(t, d); },
    hint(k) { if (this.settings.hints) UI.toast(this.str[k] || k, 2); },
    toast(t, d) { UI.toast(t, d); },
    obj(t) { this.state.obj = t; },

    objectiveText() {
      const s = this.state, w = this.world, def = w.def; let txt = s.obj || def.objective;
      for (const o of def.objectives || []) {
        const c = o.when; let ok = true;
        if (c.flag) ok = ok && !!s.flags[c.flag];
        if (c.solved) ok = ok && !!s.solved[c.solved];
        if (c.has) { const [k, v] = c.has.split(':'); ok = ok && !!s.keys[v]; }
        if (ok) txt = o.s;
      }
      return txt;
    }
  };

  g.addEventListener('DOMContentLoaded', () => G.init());
})(typeof window !== 'undefined' ? window : globalThis);
