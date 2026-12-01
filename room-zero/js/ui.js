(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};
  const U = RZ.U, S = RZ.Story;
  const $ = id => document.getElementById(id);
  const SCREENS = ['menu', 'chapters', 'settings', 'help', 'pause', 'reader', 'journal', 'puzzle', 'choice', 'title', 'dead', 'ending'];
  const SYM = { dia: '◆', tri: '▲', cir: '●', sq: '■' };
  const KEYCOL = { blue: '#3a7bd5', green: '#3fb86a', red: '#d54a3a' };
  const KEYFA = { blue: 'آبی', green: 'سبز', red: 'قرمز' };

  const UI = RZ.UI = {
    G: null, open: null, prev: 'menu', subT: 0, toastT: 0, endRaf: 0, endTimers: [],

    init(G) {
      this.G = G;
      const on = (id, fn) => $(id).addEventListener('click', () => { G.audioStart(); RZ.Audio.play('click', 0.7); fn(); });
      on('btn-new', () => G.newGame());
      on('btn-continue', () => G.continueGame());
      on('btn-chapters', () => { this.buildChapters(); this.show('chapters'); });
      on('btn-settings', () => { this.prev = 'menu'; this.show('settings'); });
      on('btn-help', () => { this.prev = 'menu'; this.show('help'); });
      on('btn-resume', () => G.resume());
      on('btn-journal', () => this.openJournal(true));
      on('btn-pause-settings', () => { this.prev = 'pause'; this.show('settings'); });
      on('btn-save-now', () => G.manualSave());
      on('btn-quit', () => G.toMenu());
      on('btn-retry', () => G.retry());
      on('btn-dead-menu', () => G.toMenu());
      on('btn-journal-close', () => this.closeJournal());
      on('btn-puz-close', () => this.closePuzzle(false));
      on('btn-end-menu', () => G.toMenu());
      on('btn-reset-save', () => { if (g.confirm('همه‌ی ذخیره‌ها و پایان‌های ثبت‌شده پاک شود؟')) { G.clearAll(); this.refreshMenu(); this.toast('پاک شد'); } });
      document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { RZ.Audio.play('click', 0.7); this.show(this.prev === 'pause' && G.mode === 'pause' ? 'pause' : 'menu'); }));
      // settings
      const set = G.settings;
      const bind = (id, key, fmt) => { const el = $(id), out = el.parentNode.querySelector('output'); el.value = set[key]; if (out) out.textContent = U.toFa(el.value); el.addEventListener('input', () => { set[key] = +el.value; if (out) out.textContent = U.toFa(el.value); G.applySettings(); }); };
      bind('set-master', 'master'); bind('set-music', 'music'); bind('set-sfx', 'sfx'); bind('set-bright', 'bright');
      const chk = (id, key) => { const el = $(id); el.checked = !!set[key]; el.addEventListener('change', () => { set[key] = el.checked; G.applySettings(); }); };
      chk('set-mouse', 'mouse'); chk('set-shake', 'shake'); chk('set-dust', 'dust'); chk('set-hints', 'hints');
      // keyboard in overlays
      g.addEventListener('keydown', e => { if (G.mode === 'reader' && (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter')) { this.closeReader(); e.preventDefault(); } });
      this.refreshMenu();
    },

    show(name) {
      SCREENS.forEach(s => $('scr-' + s).classList.toggle('hidden', s !== name));
      this.open = name;
    },
    hideAll() { SCREENS.forEach(s => $('scr-' + s).classList.add('hidden')); this.open = null; },
    hud(on) { $('hud').classList.toggle('hidden', !on); },

    refreshMenu() {
      const G = this.G, has = !!G.hasSave();
      $('btn-continue').disabled = !has; $('btn-continue').style.display = has ? '' : 'none';
      const n = Object.keys(G.meta.endings || {}).length;
      document.querySelector('#scr-menu .foot').textContent = n ? ('پایان‌های دیده‌شده: ' + U.toFa(n) + ' از ۳') : 'برای شروع، سر و صدا را کم کن؛ او می‌شنود.';
      $('btn-chapters').style.display = (G.meta.maxLevel > 0) ? '' : 'none';
    },

    buildChapters() {
      const G = this.G, list = $('chapter-list'); list.innerHTML = '';
      S.chapters.forEach((c, i) => {
        const ok = i <= (G.meta.maxLevel || 0);
        const b = document.createElement('button'); b.className = 'btn chap'; b.disabled = !ok;
        b.innerHTML = '<span>' + c.num + ' — ' + c.name + '</span><small>' + (ok ? 'باز شده' : 'قفل') + '</small>';
        b.addEventListener('click', () => { G.audioStart(); G.startChapter(i); });
        list.appendChild(b);
      });
    },

    /* ---------- HUD ---------- */
    updateHud(G) {
      const s = G.state;
      $('hud-chapter').textContent = 'CHAPTER ' + (s.level + 1) + ' — ' + G.world.def.name;
      const ob = G.objectiveText(); if ($('hud-obj').textContent !== ob) $('hud-obj').textContent = ob;
      $('hud-ev-n').textContent = s.evidence.length + '/' + S.evidenceTotal;
      const b = Math.max(0, Math.round(s.bat));
      $('hud-bat-fill').style.width = b + '%'; $('hud-bat-fill').style.background = b < 20 ? '#e23a46' : (b < 45 ? '#e8b35a' : '#9ad66b');
      $('bat-ico-fill').setAttribute('width', (11 * b / 100).toFixed(1)); $('hud-bat-txt').textContent = b + '%';
      $('hud-spare').textContent = '×' + s.spare;
      $('hud-stam-fill').style.width = G.player.stamina + '%';
      $('hud-stam-fill').style.background = G.player.tired ? '#e23a46' : '#6aa8d8';
      // alert
      let aw = 0, chase = false; for (const e of G.enemies) if (e.active) { aw = Math.max(aw, e.aware); if (e.state === 'chase') chase = true; }
      const al = $('hud-alert'); al.classList.toggle('on', aw > 0.04 || chase); al.classList.toggle('red', chase || aw > 0.7);
      $('hud-alert-fill').style.width = (chase ? 100 : aw * 100) + '%';
      // keys
      let k = ''; for (const key in s.keys) if (s.keys[key]) k += '<span class="keyico"><i style="background:' + KEYCOL[key] + '"></i>' + KEYFA[key] + '</span>';
      if (s.fuses > 0) k += '<span class="keyico"><i style="background:#e8b35a"></i>فیوز ×' + s.fuses + '</span>';
      if (s.fuseIn > 0 && !G.world.flag('power')) k += '<span class="keyico"><i style="background:#888"></i>فیوز نصب‌شده ' + s.fuseIn + '/2</span>';
      if (s.shards > 0) k += '<span class="keyico"><i style="background:#7ff0ff"></i>حافظه ' + s.shards + '/3</span>';
      if ($('hud-keys').innerHTML !== k) $('hud-keys').innerHTML = k;
    },
    prompt(txt) { const p = $('hud-prompt'); if (txt) { if (p.textContent !== txt) p.textContent = txt; p.classList.add('on'); } else p.classList.remove('on'); },
    sub(txt, dur) { const e = $('hud-sub'); e.textContent = txt; e.classList.add('on'); this.subT = dur || 4; },
    toast(txt, dur) { const e = $('hud-toast'); e.textContent = txt; e.classList.add('on'); this.toastT = dur || 2.4; },
    tick(dt) {
      if (this.subT > 0 && (this.subT -= dt) <= 0) $('hud-sub').classList.remove('on');
      if (this.toastT > 0 && (this.toastT -= dt) <= 0) $('hud-toast').classList.remove('on');
    },
    hold(p) { const h = $('hud-hold'); if (p == null) { h.classList.remove('on'); return; } h.classList.add('on'); h.firstElementChild.style.width = (p * 100) + '%'; },
    flash(color) { const f = $('flash'); f.style.background = color || '#a00'; f.style.transition = 'none'; f.style.opacity = '0.75'; requestAnimationFrame(() => { f.style.transition = 'opacity .7s'; f.style.opacity = '0'; }); },
    fade(on, ms) { const f = $('fade'); f.style.transition = 'opacity ' + (ms || 800) + 'ms'; f.classList.toggle('on', on); },

    /* ---------- reader / journal ---------- */
    openReader(item, tag) {
      $('reader-tag').textContent = tag || '';
      $('reader-title').textContent = item.title;
      let html = '', box = $('reader-text'); box.textContent = item.text;
      if (item.sym) { const s = document.createElement('div'); s.className = 'big-sym'; s.textContent = item.sym; box.appendChild(s); if (item.after) { const a = document.createElement('div'); a.textContent = item.after; box.appendChild(a); } }
      this.show('reader');
    },
    closeReader() { this.hideAll(); this.G.closeOverlay(); },
    openJournal(fromPause) {
      const G = this.G, s = G.state, list = $('journal-list'); list.innerHTML = '';
      const ids = s.read.filter(id => S.docs[id] || (S.notes[id] && S.notes[id].journal !== false && ['ledger', 'board', 'poster', 'photo1', 'photo2', 'photo3', 'lab_sign', 'cctv'].indexOf(id) >= 0));
      $('journal-count').textContent = '(' + S.evidenceTotal + ' / ' + U.toFa(s.evidence.length) + ' مدرک کلیدی)';
      const view = $('journal-view'); view.innerHTML = '<p class="note">یک مورد را انتخاب کن.</p>';
      if (!ids.length) list.innerHTML = '<p class="note">هنوز چیزی پیدا نکرده‌ای.</p>';
      ids.forEach(id => {
        const d = S.docs[id] || S.notes[id], b = document.createElement('button'); b.className = 'jitem';
        b.innerHTML = (d.ev ? '<span class="star">★</span> ' : '') + d.title;
        b.addEventListener('click', () => { list.querySelectorAll('.jitem').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); view.textContent = d.title + '\n\n' + d.text + (d.sym ? '\n\n' + d.sym + '\n' + (d.after || '') : ''); });
        list.appendChild(b);
      });
      this.jFromPause = !!fromPause; this.show('journal'); G.onJournal(true);
    },
    closeJournal() { this.G.onJournal(false); },

    /* ---------- puzzles ---------- */
    openPuzzle(puz, cb) {
      this.puzCb = cb; const body = $('puz-body'); body.innerHTML = ''; $('puz-msg').textContent = ''; $('puz-title').textContent = puz.title; $('puz-hint').textContent = puz.hint || '';
      const msg = t => { $('puz-msg').textContent = t; };
      if (puz.type === 'code') {
        let cur = ''; const disp = document.createElement('div'); disp.className = 'codeview'; body.appendChild(disp);
        const paint = () => { disp.textContent = (cur + '_ _ _ _ _ _').split(' ').join('').slice(0, puz.code.length).split('').join(' '); };
        const pad = document.createElement('div'); pad.className = 'keypad'; body.appendChild(pad);
        const press = d => {
          if (cur.length >= puz.code.length) return; cur += d; RZ.Audio.play('key'); paint();
          if (cur.length === puz.code.length) {
            if (cur === puz.code) { disp.classList.add('good'); RZ.Audio.play('keyOk'); setTimeout(() => this.closePuzzle(true), 600); }
            else { disp.classList.add('bad'); RZ.Audio.play('keyBad'); msg('رمز اشتباه است.'); this.G.puzzleFail(); setTimeout(() => { cur = ''; disp.classList.remove('bad'); paint(); }, 500); }
          }
        };
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'C'].forEach(k => {
          const b = document.createElement('button'); b.textContent = k;
          b.addEventListener('click', () => { if (k === '⌫') { cur = cur.slice(0, -1); RZ.Audio.play('key'); paint(); } else if (k === 'C') { cur = ''; RZ.Audio.play('key'); paint(); } else press(k); }); pad.appendChild(b);
        });
        paint();
        this._puzKey = e => { if (/^Digit\d$/.test(e.code)) press(e.code.slice(5)); else if (/^Numpad\d$/.test(e.code)) press(e.code.slice(6)); else if (e.code === 'Backspace') { cur = cur.slice(0, -1); paint(); } };
      } else if (puz.type === 'switches') {
        const st = new Array(puz.n).fill(0), row = document.createElement('div'); row.className = 'switches'; body.appendChild(row);
        st.forEach((v, i) => { const sw = document.createElement('div'); sw.className = 'sw'; sw.innerHTML = '<span>' + (i + 1) + '</span>'; sw.addEventListener('click', () => { st[i] ^= 1; sw.classList.toggle('on', !!st[i]); RZ.Audio.play('lever', 0.8); }); row.appendChild(sw); });
        const ok = document.createElement('button'); ok.className = 'btn small'; ok.textContent = 'تأیید'; ok.style.margin = '14px auto 0'; ok.style.display = 'block';
        ok.addEventListener('click', () => { if (st.every((v, i) => v === puz.pattern[i])) { RZ.Audio.play('keyOk'); msg('کابینت باز شد.'); setTimeout(() => this.closePuzzle(true), 700); } else { RZ.Audio.play('keyBad'); msg('ترکیب اشتباه است.'); this.G.puzzleFail(); } });
        body.appendChild(ok); this._puzKey = null;
      } else if (puz.type === 'symbols') {
        const seq = puz.seq; let cur = []; const disp = document.createElement('div'); disp.className = 'codeview'; body.appendChild(disp);
        const paint = () => { disp.textContent = seq.map((x, i) => cur[i] ? SYM[cur[i]] : '_').join(' '); };
        const row = document.createElement('div'); row.className = 'syms'; body.appendChild(row);
        Object.keys(SYM).forEach(k => {
          const b = document.createElement('button'); b.className = 'sym-btn'; b.textContent = SYM[k];
          b.addEventListener('click', () => {
            if (cur.length >= seq.length) return; cur.push(k); RZ.Audio.play('key'); paint();
            if (cur.length === seq.length) {
              if (cur.every((x, i) => x === seq[i])) { disp.classList.add('good'); RZ.Audio.play('keyOk'); setTimeout(() => this.closePuzzle(true), 700); }
              else { disp.classList.add('bad'); RZ.Audio.play('keyBad'); msg('الگو اشتباه است.'); this.G.puzzleFail(); setTimeout(() => { cur = []; disp.classList.remove('bad'); paint(); }, 600); }
            }
          }); row.appendChild(b);
        });
        const clr = document.createElement('button'); clr.className = 'btn small'; clr.textContent = 'پاک کردن'; clr.style.margin = '0 auto'; clr.style.display = 'block'; clr.addEventListener('click', () => { cur = []; paint(); }); body.appendChild(clr);
        paint(); this._puzKey = null;
      }
      this._puzEsc = e => { if (e.code === 'Escape') { this.closePuzzle(false); e.preventDefault(); } else if (this._puzKey) this._puzKey(e); };
      g.addEventListener('keydown', this._puzEsc);
      this.show('puzzle');
    },
    closePuzzle(ok) {
      if (this._puzEsc) { g.removeEventListener('keydown', this._puzEsc); this._puzEsc = null; }
      this.hideAll(); const cb = this.puzCb; this.puzCb = null; this.G.closeOverlay(); if (cb) cb(!!ok);
    },

    /* ---------- title card / choice / dead ---------- */
    titleCard(idx, done) {
      const c = S.chapters[idx]; $('title-num').textContent = c.num; $('title-name').textContent = c.name; $('title-sub').textContent = c.sub;
      this.hud(false); this.show('title');
      const tc = $('scr-title'); tc.style.opacity = 0; tc.style.transition = 'opacity 1s'; requestAnimationFrame(() => { tc.style.opacity = 1; });
      setTimeout(() => { tc.style.opacity = 0; }, 3000);
      setTimeout(() => { this.hideAll(); done(); }, 4000);
    },
    choice(title, text, options) {
      $('choice-title').textContent = title; $('choice-text').textContent = text;
      const box = $('choice-btns'); box.innerHTML = '';
      options.forEach(o => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = o.label; if (o.disabled) { b.disabled = true; b.title = o.reason || ''; b.textContent += '  (' + (o.reason || 'قفل') + ')'; } b.addEventListener('click', () => { RZ.Audio.play('click'); o.fn(); }); box.appendChild(b); });
      this.show('choice');
    },
    dead(text) { $('dead-text').textContent = text; this.show('dead'); },

    /* ---------- endings ---------- */
    ending(key, G) {
      const E = S.endings[key], cv = $('end-canvas'), c = cv.getContext('2d');
      this.hud(false); this.show('ending'); $('btn-end-menu').style.display = 'none';
      cv.width = g.innerWidth; cv.height = g.innerHeight;
      $('end-kicker').textContent = E.kicker; $('end-title').textContent = E.title; $('end-text').textContent = '';
      const stars = []; for (let i = 0; i < 120; i++) stars.push({ x: Math.random(), y: Math.random(), s: Math.random() * 2 + 0.5, v: Math.random() * 0.5 + 0.1 });
      const t0 = performance.now(); cancelAnimationFrame(this.endRaf);
      const draw = () => {
        const t = (performance.now() - t0) / 1000, W = cv.width, H = cv.height;
        if (E.theme === 'dawn') { const k = Math.min(1, t / 14); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgb(' + (10 + k * 60 | 0) + ',' + (14 + k * 80 | 0) + ',' + (30 + k * 120 | 0) + ')'); gr.addColorStop(1, 'rgb(' + (30 + k * 220 | 0) + ',' + (20 + k * 130 | 0) + ',' + (30 + k * 60 | 0) + ')'); c.fillStyle = gr; c.fillRect(0, 0, W, H); const sg = c.createRadialGradient(W / 2, H * (1.05 - k * 0.3), 0, W / 2, H * (1.05 - k * 0.3), H * 0.6); sg.addColorStop(0, 'rgba(255,220,150,' + (0.9 * k) + ')'); sg.addColorStop(1, 'rgba(255,150,80,0)'); c.fillStyle = sg; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(8,8,12,.95)'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, H * 0.85 - Math.sin(x * 0.01) * 20 - Math.sin(x * 0.037) * 10); c.lineTo(W, H); c.fill(); }
        else if (E.theme === 'dark') { c.fillStyle = '#050102'; c.fillRect(0, 0, W, H); const p = 0.5 + 0.5 * Math.sin(t * 1.3); const gr = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * 0.7); gr.addColorStop(0, 'rgba(60,200,255,' + (0.25 + p * 0.2) + ')'); gr.addColorStop(0.5, 'rgba(120,10,30,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(180,30,50,.25)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(W / 2, H / 2); c.bezierCurveTo(W / 2 + Math.cos(i + t * .2) * 300, H / 2 + Math.sin(i * 2) * 200, W / 2 + Math.cos(i * 3) * 500, H / 2 + Math.sin(i + t * .1) * 400, W / 2 + Math.cos(i) * 900, H / 2 + Math.sin(i) * 700); c.stroke(); } }
        else { c.fillStyle = '#04070b'; c.fillRect(0, 0, W, H); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(80,110,160,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); stars.forEach(s => { c.fillStyle = 'rgba(210,225,255,' + s.v + ')'; c.fillRect(((s.x * W + t * 20 * s.v) % W), ((s.y * H + t * 30 * s.v) % H), s.s, s.s); }); }
        this.endRaf = requestAnimationFrame(draw);
      };
      draw();
      // sound + typewriter
      RZ.Audio.setTheme('end'); RZ.Audio.play('endHit'); RZ.Audio.duck(false);
      const box = $('end-text'); let delay = 1800; this.endTimers.forEach(clearTimeout); this.endTimers = [];
      E.lines.forEach(line => {
        this.endTimers.push(setTimeout(() => { const p = document.createElement('div'); p.textContent = line; p.style.opacity = 0; p.style.transition = 'opacity 1.6s'; box.appendChild(p); requestAnimationFrame(() => { p.style.opacity = 1; }); }, delay));
        delay += 3600;
      });
      this.endTimers.push(setTimeout(() => { const p = document.createElement('div'); p.style.marginTop = '24px'; p.style.color = '#8d887c'; p.style.fontSize = '15px'; p.textContent = 'مدارک کشف‌شده: ' + U.toFa(G.state.evidence.length) + ' از ' + U.toFa(S.evidenceTotal) + ' — پایان‌های دیده‌شده: ' + U.toFa(Object.keys(G.meta.endings).length) + ' از ۳'; box.appendChild(p); $('btn-end-menu').style.display = ''; }, delay + 800));
    },
    stopEnding() { cancelAnimationFrame(this.endRaf); this.endTimers.forEach(clearTimeout); this.endTimers = []; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
