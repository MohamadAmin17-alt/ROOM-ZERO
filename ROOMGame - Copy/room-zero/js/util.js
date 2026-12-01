(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};

  const U = RZ.U = {
    TS: 48,
    clamp: (v, a, b) => (v < a ? a : (v > b ? b : v)),
    lerp: (a, b, t) => a + (b - a) * t,
    dist: (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by),
    rand: (a, b) => a + Math.random() * (b - a),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    angDiff(a, b) {
      let d = (b - a) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return d;
    },
    rng(seed) {
      let s = (seed | 0) || 1;
      return function () {
        s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
        return ((s >>> 0) % 1000003) / 1000003;
      };
    },
    toFa(n) { return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]); },
    mk(w, h) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c;
    }
  };

  const MAP = {
    left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
    run: ['ShiftLeft', 'ShiftRight'], crouch: ['KeyC'],
    flash: ['KeyF'], use: ['KeyE', 'Space', 'Enter'], reload: ['KeyR'],
    pause: ['Escape', 'KeyP'], journal: ['Tab', 'KeyJ']
  };
  const BLOCK = { Space: 1, Tab: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };

  const Input = RZ.Input = {
    keys: {}, hit: {}, enabled: true,
    mouse: { x: 0, y: 0, moved: -99, t: 0 },
    init(canvas) {
      g.addEventListener('keydown', e => {
        if (BLOCK[e.code]) e.preventDefault();
        if (!e.repeat) this.hit[e.code] = true;
        this.keys[e.code] = true;
      });
      g.addEventListener('keyup', e => { this.keys[e.code] = false; });
      g.addEventListener('blur', () => { this.keys = {}; if (RZ.Game && RZ.Game.onBlur) RZ.Game.onBlur(); });
      canvas.addEventListener('mousemove', e => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top;
        this.mouse.moved = performance.now() / 1000;
      });
    },
    down(a) { const l = MAP[a]; for (let i = 0; i < l.length; i++) if (this.keys[l[i]]) return true; return false; },
    pressed(a) { const l = MAP[a]; for (let i = 0; i < l.length; i++) if (this.hit[l[i]]) return true; return false; },
    endFrame() { this.hit = {}; },
    clear() { this.keys = {}; this.hit = {}; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
