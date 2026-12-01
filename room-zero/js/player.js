(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};
  const U = RZ.U, In = RZ.Input;

  function Player() {
    this.x = 0; this.y = 0; this.face = 0; this.r = 0.28;
    this.stamina = 100; this.tired = false; this.regenT = 0;
    this.hidden = false; this.locker = null;
    this.crouch = false; this.running = false; this.moving = false; this.speed = 0;
    this.walk = 0; this.stepDist = 0; this.bob = 0; this.vx = 0; this.vy = 0;
    this.reload = 0; this.hold = 0; this.moveAng = 0; this.lean = 0;
  }

  Player.prototype = {
    place(x, y, a) { this.x = x; this.y = y; this.face = a || 0; this.moveAng = this.face; this.hidden = false; this.locker = null; this.vx = this.vy = 0; },

    update(dt, G) {
      const w = G.world, s = G.state, set = G.settings;
      this.reload = Math.max(0, this.reload - dt);
      if (this.hidden) { this.moving = false; this.speed = 0; this.running = false; this.stamina = Math.min(100, this.stamina + 20 * dt); this.updateFlash(dt, G); return; }
      let mx = (In.down('right') ? 1 : 0) - (In.down('left') ? 1 : 0), my = (In.down('down') ? 1 : 0) - (In.down('up') ? 1 : 0);
      const len = Math.hypot(mx, my); if (len > 0) { mx /= len; my /= len; }
      this.crouch = In.down('crouch');
      this.moving = len > 0 && !G.frozen;
      const wantRun = In.down('run') && !this.crouch && this.moving;
      if (this.tired && this.stamina > 28) this.tired = false;
      this.running = wantRun && !this.tired && this.stamina > 0;
      if (this.running) { this.stamina -= 22 * dt; this.regenT = 0.7; if (this.stamina <= 0) { this.stamina = 0; this.tired = true; this.running = false; } }
      else { this.regenT -= dt; if (this.regenT <= 0) this.stamina = Math.min(100, this.stamina + (this.moving ? 12 : 22) * dt); }
      let sp = this.crouch ? 1.15 : (this.running ? 3.6 : 2.3);
      if (this.reload > 0) sp *= 0.7;
      if (G.frozen) sp = 0;
      // smooth velocity
      const k = Math.min(1, dt * 12);
      this.vx = U.lerp(this.vx, mx * sp, k); this.vy = U.lerp(this.vy, my * sp, k);
      const before = { x: this.x, y: this.y };
      w.move(this, this.vx * dt, this.vy * dt, this.r, false);
      const moved = Math.hypot(this.x - before.x, this.y - before.y);
      this.speed = moved / Math.max(dt, 1e-4);
      if (this.moving && moved > 0.0005) {
        this.walk += moved * 7.5; this.stepDist += moved;
        this.moveAng = Math.atan2(this.vy, this.vx);
        const th = this.running ? 0.62 : (this.crouch ? 0.8 : 0.72);
        if (this.stepDist > th) {
          this.stepDist = 0;
          const nz = this.crouch ? 1.3 : (this.running ? 8.5 : 3.6);
          G.footstep(this.x, this.y, this.crouch ? 0.3 : (this.running ? 1 : 0.62), nz);
        }
      }
      // facing
      let target = this.face;
      const mouseOn = set.mouse && (performance.now() / 1000 - In.mouse.moved) < 5;
      if (mouseOn) { const m = G.render.screenToWorld(In.mouse.x, In.mouse.y); target = Math.atan2(m.y - this.y, m.x - this.x); this.face += U.angDiff(this.face, target) * Math.min(1, dt * 16); }
      else if (this.moving) { this.face += U.angDiff(this.face, this.moveAng) * Math.min(1, dt * 9); }
      this.face = ((this.face + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      // controls
      if (In.pressed('flash')) { if (s.bat > 0) { s.flashOn = !s.flashOn; G.sfx('click'); G.noise(this.x, this.y, 1.2); } else { G.sfx('click', 0.5); G.toast('باتری خالی است'); } }
      if (In.pressed('reload')) G.swapBattery();
      this.updateFlash(dt, G);
    },

    updateFlash(dt, G) {
      const s = G.state;
      if (s.flashOn) {
        s.bat -= dt * (100 / 160);
        if (s.bat <= 0) { s.bat = 0; s.flashOn = false; G.sfx('click'); G.toast('باتری تمام شد'); if (s.spare > 0) G.sub(G.str.lowbat, 3.2); }
        else if (s.bat < 20 && !G.warnedLow) { G.warnedLow = true; G.sub(s.spare > 0 ? G.str.lowbat : 'باتری ضعیف است و باتری یدکی نداری.', 3.5); }
        if (s.bat > 25) G.warnedLow = false;
      }
    },

    // light intensity factor 0..1 (flicker when low)
    flashPower(t, s) {
      if (!s.flashOn || s.bat <= 0) return 0;
      let p = 1;
      if (s.bat < 20) { p = 0.55 + 0.25 * Math.sin(t * 31) * Math.sin(t * 7.3); if (Math.sin(t * 17.7) > 0.93) p = 0.1; }
      else if (s.bat < 40) p = 0.85 + 0.05 * Math.sin(t * 9);
      return p;
    }
  };

  RZ.Player = Player;
})(typeof window !== 'undefined' ? window : globalThis);
