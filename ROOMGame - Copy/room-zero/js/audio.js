(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};

  const THEMES = {
    menu:     { root: 55.0,  scale: [0, 3, 7, 10, 12, 15, 19] },
    lobby:    { root: 55.0,  scale: [0, 3, 7, 10, 12, 14, 17] },
    lab:      { root: 61.74, scale: [0, 2, 7, 9, 12, 14, 19] },
    archive:  { root: 46.25, scale: [0, 3, 5, 7, 10, 12, 15] },
    basement: { root: 41.2,  scale: [0, 1, 5, 7, 12, 13, 17] },
    zero:     { root: 36.71, scale: [0, 1, 6, 7, 12, 13, 18] },
    end:      { root: 55.0,  scale: [0, 4, 7, 11, 12, 16, 19] }
  };

  const A = RZ.Audio = {
    ctx: null, ok: false, vol: { master: 0.8, music: 0.6, sfx: 0.8 },
    theme: 'menu', intensity: 0, fear: 0, padT: 1, ambT: 6, beatT: 0, hbT: 0, ducked: false,

    init() {
      if (this.ctx) return;
      const AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return;
      try {
        const c = this.ctx = new AC();
        this.master = c.createGain(); this.master.connect(c.destination);
        this.musicBus = c.createGain(); this.sfxBus = c.createGain();
        this.musicBus.connect(this.master); this.sfxBus.connect(this.master);
        this.verb = c.createConvolver(); this.verb.buffer = this._impulse(3.2, 2.4);
        this.verbOut = c.createGain(); this.verbOut.gain.value = 0.55;
        this.verb.connect(this.verbOut); this.verbOut.connect(this.master);
        this.noiseBuf = this._noise(2);
        this._buildMusic();
        this.ok = true;
        this.applyVol();
      } catch (e) { console.warn('Audio init failed', e); this.ok = false; }
    },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    setVol(v) { Object.assign(this.vol, v); this.applyVol(); },
    applyVol() {
      if (!this.ok) return;
      const t = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.vol.master, t, 0.05);
      this.musicBus.gain.setTargetAtTime(this.vol.music * (this.ducked ? 0.35 : 1) * 0.9, t, 0.15);
      this.sfxBus.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
    },
    duck(on) { this.ducked = on; this.applyVol(); },

    _impulse(sec, decay) {
      const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
      }
      return b;
    },
    _noise(sec) {
      const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return b;
    },

    /* ---------- primitives ---------- */
    tone(o) {
      if (!this.ok) return;
      const c = this.ctx, t = c.currentTime + (o.delay || 0), dur = o.dur || 0.2;
      const osc = c.createOscillator(), gn = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + dur);
      const v = Math.max(0.0002, (o.vol || 0.2) * (o.scale == null ? 1 : o.scale));
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.01));
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let n = osc;
      if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); n = f; }
      n.connect(gn); gn.connect(o.dest || this.sfxBus);
      if (o.verb) gn.connect(this.verb);
      osc.start(t); osc.stop(t + dur + 0.05);
    },
    noise(o) {
      if (!this.ok) return;
      const c = this.ctx, t = c.currentTime + (o.delay || 0), dur = o.dur || 0.2;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = o.ft || 'bandpass';
      f.frequency.setValueAtTime(o.f || 800, t);
      if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + dur);
      f.Q.value = o.q || 1;
      const gn = c.createGain(), v = Math.max(0.0002, (o.vol || 0.2) * (o.scale == null ? 1 : o.scale));
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.01));
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(gn); gn.connect(o.dest || this.sfxBus);
      if (o.verb) gn.connect(this.verb);
      s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    },

    /* ---------- sfx catalogue ---------- */
    play(name, scale) {
      if (!this.ok) return;
      const s = scale == null ? 1 : scale;
      if (s <= 0.01) return;
      const fn = this.S[name]; if (fn) fn.call(this, s);
    },
    S: {
      step(s) { this.noise({ f: 260 + Math.random() * 120, q: 0.8, dur: 0.09, vol: 0.16, scale: s, ft: 'lowpass' }); this.tone({ f: 90, f2: 55, dur: 0.08, vol: 0.12, scale: s }); },
      stepMetal(s) { this.noise({ f: 1800 + Math.random() * 400, q: 3, dur: 0.07, vol: 0.12, scale: s }); this.tone({ f: 140, f2: 80, dur: 0.08, vol: 0.1, scale: s }); },
      stepWood(s) { this.noise({ f: 520, q: 2, dur: 0.07, vol: 0.14, scale: s }); this.tone({ f: 110, f2: 70, dur: 0.07, vol: 0.12, scale: s }); },
      stepSoft(s) { this.noise({ f: 180, q: 0.7, dur: 0.1, vol: 0.14, scale: s, ft: 'lowpass' }); },
      door(s) { this.noise({ f: 300, f2: 1100, q: 4, dur: 0.55, vol: 0.14, scale: s, a: 0.1 }); this.tone({ f: 70, f2: 48, dur: 0.18, vol: 0.2, scale: s, delay: 0.5 }); },
      doorClose(s) { this.noise({ f: 900, f2: 280, q: 3, dur: 0.35, vol: 0.12, scale: s }); this.tone({ f: 80, f2: 40, dur: 0.22, vol: 0.28, scale: s, delay: 0.3, lp: 400 }); },
      locked(s) { this.tone({ f: 130, dur: 0.12, type: 'square', vol: 0.12, lp: 500, scale: s }); this.tone({ f: 110, dur: 0.16, type: 'square', vol: 0.12, lp: 500, delay: 0.14, scale: s }); },
      pickup(s) { this.tone({ f: 660, dur: 0.18, vol: 0.14, scale: s, verb: true }); this.tone({ f: 990, dur: 0.3, vol: 0.12, delay: 0.09, scale: s, verb: true }); },
      doc(s) { this.noise({ f: 3200, q: 1, dur: 0.25, vol: 0.1, scale: s, ft: 'highpass' }); this.tone({ f: 420, dur: 0.25, vol: 0.08, scale: s, delay: 0.05 }); },
      click(s) { this.noise({ f: 2400, q: 6, dur: 0.03, vol: 0.2, scale: s }); },
      flash(s) { this.noise({ f: 3000, q: 8, dur: 0.025, vol: 0.18, scale: s }); this.tone({ f: 220, dur: 0.04, type: 'square', vol: 0.05, scale: s }); },
      key(s) { this.tone({ f: 880, dur: 0.08, type: 'square', vol: 0.06, lp: 2400, scale: s }); },
      keyOk(s) { [660, 880, 1320].forEach((f, i) => this.tone({ f, dur: 0.22, vol: 0.12, delay: i * 0.1, scale: s, verb: true })); },
      keyBad(s) { this.tone({ f: 160, f2: 110, dur: 0.4, type: 'sawtooth', vol: 0.14, lp: 700, scale: s }); },
      battery(s) { this.tone({ f: 300, f2: 600, dur: 0.18, type: 'triangle', vol: 0.14, scale: s }); this.noise({ f: 1500, q: 2, dur: 0.1, vol: 0.12, scale: s, delay: 0.15 }); },
      hide(s) { this.noise({ f: 400, q: 1, dur: 0.3, vol: 0.14, scale: s, ft: 'lowpass' }); this.tone({ f: 70, dur: 0.15, vol: 0.18, scale: s, delay: 0.2 }); },
      thud(s) { this.tone({ f: 70, f2: 30, dur: 0.5, vol: 0.5, scale: s, lp: 300 }); this.noise({ f: 200, q: 1, dur: 0.4, vol: 0.3, scale: s, ft: 'lowpass' }); },
      slam(s) { this.tone({ f: 60, f2: 25, dur: 0.9, vol: 0.7, scale: s, lp: 260, verb: true }); this.noise({ f: 800, f2: 120, q: 1, dur: 0.7, vol: 0.35, scale: s, verb: true }); },
      rumble(s) { this.noise({ f: 70, q: 1, dur: 2.4, vol: 0.55, scale: s, ft: 'lowpass', a: 0.5 }); this.tone({ f: 38, f2: 30, dur: 2.4, vol: 0.4, scale: s, a: 0.6 }); },
      creak(s) { this.noise({ f: 380 + Math.random() * 300, f2: 700 + Math.random() * 600, q: 18, dur: 1.2, vol: 0.12, scale: s, a: 0.3, verb: true }); },
      whisper(s) { this.noise({ f: 2400, f2: 4200, q: 3, dur: 1.6, vol: 0.05, scale: s, a: 0.6, verb: true }); this.noise({ f: 1500, f2: 900, q: 2, dur: 1.4, vol: 0.04, scale: s, a: 0.5, delay: 0.3, verb: true }); },
      growl(s) {
        this.tone({ f: 62, f2: 40, dur: 1.6, type: 'sawtooth', vol: 0.4, lp: 340, scale: s, a: 0.2, verb: true });
        this.tone({ f: 71, f2: 46, dur: 1.5, type: 'sawtooth', vol: 0.3, lp: 300, scale: s, a: 0.25 });
        this.noise({ f: 300, f2: 120, q: 2, dur: 1.4, vol: 0.2, scale: s, a: 0.2 });
      },
      alert(s) { this.tone({ f: 900, f2: 300, dur: 0.7, type: 'sawtooth', vol: 0.3, lp: 1400, scale: s, verb: true }); this.tone({ f: 70, dur: 0.6, vol: 0.5, scale: s, lp: 200 }); },
      scare(s) {
        this.noise({ f: 1500, q: 0.5, dur: 0.9, vol: 0.7, scale: s, a: 0.005, ft: 'highpass' });
        this.tone({ f: 120, f2: 40, dur: 1.2, type: 'sawtooth', vol: 0.6, scale: s, a: 0.005, lp: 900 });
        this.tone({ f: 1760, f2: 1200, dur: 0.8, type: 'square', vol: 0.18, scale: s, a: 0.005 });
      },
      enemyStep(s) { this.tone({ f: 55, f2: 35, dur: 0.22, vol: 0.55, scale: s, lp: 220 }); this.noise({ f: 160, q: 1, dur: 0.18, vol: 0.3, scale: s, ft: 'lowpass' }); },
      electric(s) { for (let i = 0; i < 4; i++) this.noise({ f: 2500 + Math.random() * 3000, q: 4, dur: 0.05, vol: 0.12, scale: s, delay: i * 0.05 + Math.random() * 0.04 }); },
      steam(s) { this.noise({ f: 5000, f2: 2500, q: 1, dur: 1.2, vol: 0.18, scale: s, ft: 'highpass', a: 0.1 }); },
      valve(s) { this.noise({ f: 500, q: 8, dur: 0.5, vol: 0.14, scale: s }); this.tone({ f: 130, f2: 100, dur: 0.4, type: 'triangle', vol: 0.15, scale: s }); },
      generator(s) { this.tone({ f: 40, f2: 80, dur: 2.4, type: 'sawtooth', vol: 0.4, scale: s, lp: 240, a: 0.5 }); this.noise({ f: 200, f2: 400, q: 1, dur: 2.2, vol: 0.25, scale: s, a: 0.5 }); },
      power(s) { this.tone({ f: 50, f2: 220, dur: 1.4, type: 'sawtooth', vol: 0.3, scale: s, lp: 900, a: 0.3, verb: true }); this.S.electric.call(this, s); },
      lever(s) { this.tone({ f: 200, f2: 90, dur: 0.18, type: 'square', vol: 0.14, lp: 600, scale: s }); this.noise({ f: 900, q: 2, dur: 0.12, vol: 0.14, scale: s, delay: 0.1 }); },
      heart(s) { this.tone({ f: 58, f2: 40, dur: 0.16, vol: 0.55, scale: s, lp: 160 }); this.tone({ f: 52, f2: 36, dur: 0.18, vol: 0.4, scale: s, lp: 150, delay: 0.17 }); },
      save(s) { [523, 659, 784].forEach((f, i) => this.tone({ f, dur: 0.5, vol: 0.09, delay: i * 0.12, scale: s, verb: true })); },
      shift(s) { this.noise({ f: 120, f2: 60, q: 1, dur: 1.4, vol: 0.5, scale: s, ft: 'lowpass', a: 0.2 }); this.tone({ f: 45, f2: 28, dur: 1.4, vol: 0.4, scale: s }); },
      choice(s) { this.tone({ f: 220, dur: 1.5, vol: 0.12, scale: s, verb: true }); this.tone({ f: 330, dur: 1.8, vol: 0.1, scale: s, verb: true, delay: 0.1 }); },
      endHit(s) { this.tone({ f: 110, dur: 4, vol: 0.2, scale: s, a: 1.2, verb: true }); this.tone({ f: 165, dur: 4.5, vol: 0.14, scale: s, a: 1.5, verb: true }); this.tone({ f: 277, dur: 5, vol: 0.1, scale: s, a: 1.8, verb: true }); }
    },

    /* ---------- music ---------- */
    _buildMusic() {
      const c = this.ctx;
      this.drone = c.createGain(); this.drone.gain.value = 0.0;
      this.dLP = c.createBiquadFilter(); this.dLP.type = 'lowpass'; this.dLP.frequency.value = 170; this.dLP.Q.value = 3;
      this.o1 = c.createOscillator(); this.o1.type = 'sawtooth';
      this.o2 = c.createOscillator(); this.o2.type = 'sawtooth';
      this.o3 = c.createOscillator(); this.o3.type = 'sine';
      this.o1.frequency.value = 55; this.o2.frequency.value = 55.3; this.o3.frequency.value = 27.5;
      this.o1.connect(this.dLP); this.o2.connect(this.dLP); this.dLP.connect(this.drone); this.o3.connect(this.drone);
      this.drone.connect(this.musicBus); this.drone.connect(this.verb);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 70;
      lfo.connect(lg); lg.connect(this.dLP.frequency);
      this.tens = c.createGain(); this.tens.gain.value = 0;
      this.t1 = c.createOscillator(); this.t1.type = 'sawtooth'; this.t2 = c.createOscillator(); this.t2.type = 'sawtooth';
      this.tLP = c.createBiquadFilter(); this.tLP.type = 'lowpass'; this.tLP.frequency.value = 800;
      this.t1.connect(this.tLP); this.t2.connect(this.tLP); this.tLP.connect(this.tens); this.tens.connect(this.musicBus);
      [this.o1, this.o2, this.o3, lfo, this.t1, this.t2].forEach(o => o.start());
      this.setTheme('menu', true);
    },
    setTheme(name, instant) {
      this.theme = name;
      if (!this.ok) return;
      const th = THEMES[name] || THEMES.lobby, t = this.ctx.currentTime, k = instant ? 0.01 : 2.5;
      this.o1.frequency.setTargetAtTime(th.root, t, k); this.o2.frequency.setTargetAtTime(th.root * 1.006, t, k);
      this.o3.frequency.setTargetAtTime(th.root / 2, t, k);
      this.t1.frequency.setTargetAtTime(th.root * 4, t, k); this.t2.frequency.setTargetAtTime(th.root * 4 * 1.414, t, k);
      this.drone.gain.setTargetAtTime(name === 'end' ? 0.05 : 0.14, t, 1.5);
    },
    setFear(f) { this.fear = f; },
    setIntensity(i) { this.intensity = i; },
    stopMusic() { if (this.ok) this.drone.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); if (this.ok) this.tens.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); },

    update(dt, playing) {
      if (!this.ok) return;
      const t = this.ctx.currentTime, th = THEMES[this.theme] || THEMES.lobby;
      const it = this.intensity;
      this.tens.gain.setTargetAtTime(playing ? it * it * 0.11 : 0, t, 0.3);
      this.tLP.frequency.setTargetAtTime(500 + it * 1800, t, 0.3);
      this.dLP.Q.value = 3 + it * 8;
      // pads
      this.padT -= dt;
      if (this.padT <= 0) {
        this.padT = 3.5 + Math.random() * 4.5 - it * 2;
        const deg = th.scale[Math.floor(Math.random() * th.scale.length)];
        const f = th.root * 4 * Math.pow(2, deg / 12);
        this.tone({ f, dur: 6, a: 2.2, vol: 0.05, type: 'sine', dest: this.musicBus, verb: true });
        this.tone({ f: f * 1.5, dur: 5, a: 2.6, vol: 0.025, type: 'triangle', dest: this.musicBus, verb: true, lp: 1200 });
        if (Math.random() < 0.35) this.tone({ f: f * 2, dur: 3.5, a: 0.04, vol: 0.03, type: 'sine', dest: this.musicBus, verb: true, delay: 1.2 + Math.random() });
      }
      if (!playing) return;
      // ambient events
      this.ambT -= dt;
      if (this.ambT <= 0) {
        this.ambT = 6 + Math.random() * 11;
        const r = Math.random();
        this.play(r < 0.45 ? 'creak' : (r < 0.75 ? 'whisper' : 'thud'), 0.5 + Math.random() * 0.4);
      }
      // tension pulse
      if (it > 0.3) {
        this.beatT -= dt;
        if (this.beatT <= 0) {
          this.beatT = 0.95 - it * 0.5;
          this.tone({ f: th.root * 1.5, f2: th.root * 0.9, dur: 0.3, vol: 0.28 * it, type: 'sine', dest: this.musicBus, lp: 220 });
        }
      }
      // heartbeat
      if (this.fear > 0.3) {
        this.hbT -= dt;
        if (this.hbT <= 0) { this.hbT = 1.1 - this.fear * 0.7; this.play('heart', 0.4 + this.fear * 0.7); }
      } else this.hbT = 0;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
