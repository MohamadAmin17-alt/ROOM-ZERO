(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};
  const U = RZ.U;

  /* The Keeper. Perception is limited to sight (cone + line of sight + light level)
     and hearing (noise events). He never reads the player's true position unless he can see it. */
  function Enemy(def) {
    this.def = def;
    this.x = def.x; this.y = def.y; this.face = Math.PI; this.r = 0.32;
    this.active = !!def.active;
    this.state = 'patrol'; this.aware = 0; this.wp = 0;
    this.path = null; this.goal = null; this.repath = 0; this.wait = 0; this.waitLook = 0;
    this.lastSeen = null; this.lastVel = { x: 0, y: 0 }; this.lost = 0; this.searchT = 0; this.points = [];
    this.knowsLocker = null; this.checked = {}; this.checkL = null; this.checkT = 0;
    this.stepT = 0; this.speedNow = 0; this.anim = 0; this.growlT = 8; this.glitch = 0;
    this.stuckT = 0; this.lastPos = { x: this.x, y: this.y }; this.canSee = false; this.seeDist = 99; this.sweep = 0; this.pulse = 0;
    this.investigate = null; this.spawnFade = 0;
  }

  Enemy.prototype = {
    activate(G) { this.active = true; this.spawnFade = 0; this.state = 'patrol'; this.wp = 0; this.aware = 0; },

    /* ---------- hearing ---------- */
    hear(G, x, y, r, strong) {
      if (!this.active || this.state === 'dead') return;
      const d = Math.hypot(x - this.x, y - this.y);
      const eff = r * (this.def.hearing || 1) * (G.world.los(this.x, this.y, x, y) ? 1 : 0.62);
      if (d > eff) return;
      if (this.state === 'chase') { if (!this.canSee && d < eff * 0.7) { this.lastSeen = { x, y }; this.lost = 0; } return; }
      this.investigate = { x, y }; this.aware = Math.max(this.aware, strong ? 0.6 : 0.4);
      if (this.state !== 'investigate') { this.state = 'investigate'; this.path = null; this.wait = 0; G.hint('hearHint'); }
      this.goal = null;
    },

    /* ---------- perception ---------- */
    perceive(dt, G) {
      const w = G.world, p = G.player; this.canSee = false;
      if (p.hidden) { this.seeDist = 99; return; }
      const dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy); this.seeDist = d;
      const fov = (this.state === 'chase' ? 1.3 : 0.95); // half-angle-ish (radians)
      const ang = Math.abs(U.angDiff(this.face, Math.atan2(dy, dx)));
      const close = d < 1.05;
      if (ang > fov && !close) return;
      if (!w.los(this.x, this.y, p.x, p.y)) return;
      const lit = Math.min(1, w.lightAt(p.x, p.y));
      const flash = G.state.flashOn && G.state.bat > 0 ? 1 : 0;
      let range = 2.7 + lit * 4.8 + flash * 3.6;
      if (p.crouch) range *= 0.62; else if (p.running) range *= 1.25; else if (!p.moving) range *= 0.8;
      range *= (this.def.sight || 1);
      if (this.state === 'chase') range *= 1.35;
      if (d > range && !close) return;
      this.canSee = true;
      const prox = 1 - Math.min(1, d / range);
      const rate = (this.state === 'chase' ? 3 : 0.3) + prox * 1.2 + (close ? 4 : 0);
      this.aware = Math.min(1, this.aware + rate * dt);
      this.lastSeen = { x: p.x, y: p.y }; this.lastVel = { x: p.vx || 0, y: p.vy || 0 }; this.lost = 0;
    },

    /* ---------- movement helpers ---------- */
    goTo(G, x, y, speed, dt, repathEvery) {
      const w = G.world;
      if (!this.goal || Math.hypot(this.goal.x - x, this.goal.y - y) > 0.8 || !this.path || (this.repath -= dt) <= 0) {
        this.goal = { x, y }; this.path = w.path(this.x, this.y, x, y, true); this.repath = repathEvery || 0.6;
      }
      if (!this.path) return -1;
      while (this.path.length) {
        const n = this.path[0];
        if (Math.hypot(n[0] - this.x, n[1] - this.y) < 0.28) this.path.shift(); else break;
      }
      if (!this.path.length) {
        const d = Math.hypot(x - this.x, y - this.y);
        if (d < 0.35) return 1;
        this.moveToward(G, x, y, speed, dt);
        return d < 0.35 ? 1 : 0;
      }
      // shortcut when a clear line to the second node exists
      if (this.path.length > 1 && this.lineClear(G, this.path[1][0], this.path[1][1])) this.path.shift();
      const n = this.path[0];
      this.moveToward(G, n[0], n[1], speed, dt);
      return 0;
    },
    lineClear(G, x, y) {
      const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), n = Math.ceil(d / 0.2);
      for (let i = 1; i <= n; i++) if (G.world.blockedCircle(this.x + dx * i / n, this.y + dy * i / n, this.r, true)) return false;
      return true;
    },
    moveToward(G, x, y, speed, dt) {
      const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy) || 1;
      const step = Math.min(speed * dt, d);
      const tgt = Math.atan2(dy, dx);
      const turn = (this.state === 'chase' ? 9 : 4.2) * dt;
      this.face += U.clamp(U.angDiff(this.face, tgt), -turn, turn);
      const align = Math.max(0.25, Math.cos(U.angDiff(this.face, tgt)));
      G.world.move(this, (dx / d) * step * align, (dy / d) * step * align, this.r, true);
      this.speedNow = speed * align;
    },
    lookAt(x, y, dt, rate) { const t = Math.atan2(y - this.y, x - this.x); const tr = (rate || 4) * dt; this.face += U.clamp(U.angDiff(this.face, t), -tr, tr); },
    sweepLook(dt) { this.sweep += dt * 1.6; this.face += Math.sin(this.sweep) * dt * 1.4; },

    /* ---------- state machine ---------- */
    update(dt, G) {
      if (!this.active) return;
      const w = G.world, p = G.player;
      this.anim += dt * (0.5 + this.speedNow); this.pulse += dt; this.speedNow = 0;
      this.spawnFade = Math.min(1, this.spawnFade + dt * 0.8);
      this.perceive(dt, G);
      if (!this.canSee) this.aware = Math.max(0, this.aware - (this.state === 'chase' ? 0.12 : 0.28) * dt);

      // doors open for him (visually) and make noise
      for (const dr of w.doors) {
        if (dr.open) continue;
        const cx = dr.x + (dr.dir === 'v' ? 0.5 : dr.span / 2), cy = dr.y + (dr.dir === 'v' ? dr.span / 2 : 0.5);
        const near = Math.abs(this.x - cx) < (dr.dir === 'v' ? 1.6 : dr.span / 2 + 1) && Math.abs(this.y - cy) < (dr.dir === 'v' ? dr.span / 2 + 1 : 1.6);
        if (near) { if (dr.enemyT <= 0) G.sfxAt('door', this.x, this.y, 14); dr.enemyT = 1.0; }
      }

      // footsteps (spatial)
      if (this.speedNow > 0.1 || this.state === 'chase') {
        this.stepT -= dt; if (this.stepT <= 0) { this.stepT = this.state === 'chase' ? 0.3 : 0.58; G.sfxAt('enemyStep', this.x, this.y, 15, 1); }
      }
      this.growlT -= dt;
      if (this.growlT <= 0 && this.state !== 'chase') { this.growlT = 12 + Math.random() * 14; G.sfxAt(Math.random() < 0.5 ? 'growl' : 'whisper', this.x, this.y, 16, 0.7); }
      this.glitch = Math.max(0, this.glitch - dt);

      switch (this.state) {
        case 'patrol': this.doPatrol(dt, G); break;
        case 'investigate': this.doInvestigate(dt, G); break;
        case 'chase': this.doChase(dt, G); break;
        case 'search': this.doSearch(dt, G); break;
        case 'check': this.doCheck(dt, G); break;
      }

      if (this.state !== 'chase' && this.aware >= 1) this.startChase(G);
      else if ((this.state === 'patrol' || this.state === 'search') && this.aware > 0.32 && this.canSee) { this.state = 'investigate'; this.investigate = { x: this.lastSeen.x, y: this.lastSeen.y }; this.path = null; this.goal = null; }

      // catch
      if (this.state === 'chase' && !p.hidden && Math.hypot(p.x - this.x, p.y - this.y) < 0.78 && w.los(this.x, this.y, p.x, p.y)) G.kill('caught');
    },

    startChase(G) {
      if (this.state === 'chase') return;
      this.state = 'chase'; this.aware = 1; this.path = null; this.goal = null; this.lost = 0; this.glitch = 0.8;
      G.sfx('alert'); G.sfx('growl', 0.9); G.onChase(this);
    },

    doPatrol(dt, G) {
      const pts = this.def.patrol; if (!pts || !pts.length) return;
      if (this.wait > 0) { this.wait -= dt; this.sweepLook(dt); return; }
      const wpt = pts[this.wp % pts.length];
      const r = this.goTo(G, wpt[0] + 0.5, wpt[1] + 0.5, this.def.speed, dt, 0.9);
      if (r === 1 || r === -1) { this.wp = (this.wp + 1) % pts.length; this.wait = r === 1 ? 1.2 + Math.random() * 2 : 0; this.path = null; this.goal = null; }
    },

    doInvestigate(dt, G) {
      const t = this.investigate; if (!t) { this.state = 'patrol'; return; }
      if (this.canSee && this.aware > 0.32) { this.lookAt(this.lastSeen.x, this.lastSeen.y, dt, 6); this.aware += dt * 0.2; return; }
      const r = this.goTo(G, t.x, t.y, this.def.speed * 1.25, dt, 0.7);
      if (r === 1 || r === -1) { this.lastSeen = { x: t.x, y: t.y }; this.investigate = null; this.beginSearch(G, 5.5, false); }
    },

    doChase(dt, G) {
      const p = G.player;
      if (this.canSee) {
        this.lost = 0; this.lookAt(p.x, p.y, dt, 12);
        this.goTo(G, p.x, p.y, this.def.chase, dt, 0.25);
      } else {
        this.lost += dt;
        const t = this.lastSeen;
        if (this.knowsLocker) {
          const l = this.knowsLocker; const r = this.goTo(G, l.exit.x, l.exit.y, this.def.chase * 0.9, dt, 0.5);
          if (r !== 0) { this.state = 'check'; this.checkL = l; this.checkT = 0.9; this.knowsLocker = null; }
          return;
        }
        if (t) {
          const r = this.goTo(G, t.x + this.lastVel.x * 0.25, t.y + this.lastVel.y * 0.25, this.def.chase * 0.95, dt, 0.35);
          if ((r === 1 || r === -1) || this.lost > 6) { this.beginSearch(G, 9, true); }
        } else this.beginSearch(G, 8, true);
      }
    },

    beginSearch(G, time, big) {
      const t = this.lastSeen || { x: this.x, y: this.y };
      this.state = 'search'; this.searchT = time; this.points = []; this.path = null; this.goal = null; this.wait = 0;
      const w = G.world;
      for (let i = 0; i < (big ? 4 : 2); i++) {
        const a = Math.random() * 6.28, d = 2 + Math.random() * 4.5;
        const px = t.x + Math.cos(a) * d, py = t.y + Math.sin(a) * d, f = w.freeNear(px, py, true);
        if (f && !w.solidCell(f[0], f[1], true)) this.points.push({ x: f[0] + 0.5, y: f[1] + 0.5 });
      }
      if (big) for (const l of w.lockers) {
        if (Math.hypot(l.x - t.x, l.y - t.y) < 6.5 && !this.checked[l.id] && Math.random() < 0.4) this.points.push({ locker: l });
      }
      this.aware = Math.min(this.aware, 0.3);
      if (this.state0 !== 'search') G.onLoseTrack && G.onLoseTrack(this);
    },

    doSearch(dt, G) {
      this.searchT -= dt;
      if (this.wait > 0) { this.wait -= dt; this.sweepLook(dt); if (this.wait <= 0) { this.path = null; this.goal = null; } return; }
      const pt = this.points[0];
      if (!pt) { if (this.searchT <= 0) { this.state = 'patrol'; this.path = null; this.goal = null; this.wp = this.nearestWp(); } else this.wait = 1.2; return; }
      if (pt.locker) {
        const r = this.goTo(G, pt.locker.exit.x, pt.locker.exit.y, this.def.speed * 1.3, dt, 0.6);
        if (r !== 0) { this.points.shift(); this.state = 'check'; this.checkL = pt.locker; this.checkT = 1.0; }
        return;
      }
      const r = this.goTo(G, pt.x, pt.y, this.def.speed * 1.25, dt, 0.7);
      if (r !== 0) { this.points.shift(); this.wait = 1.4 + Math.random(); this.sweep = Math.random() * 6; }
      if (this.searchT < -6) { this.state = 'patrol'; this.wp = this.nearestWp(); }
    },

    doCheck(dt, G) {
      const l = this.checkL; if (!l) { this.state = 'search'; return; }
      this.lookAt(l.x + 0.5, l.y + 0.5, dt, 8);
      this.checkT -= dt;
      if (this.checkT <= 0) {
        this.checked[l.id] = true;
        if (l.occupied) { G.kill('locker'); return; }
        G.sfxAt('door', this.x, this.y, 14, 0.8); this.checkL = null; this.state = 'search'; this.wait = 0.8;
      }
    },

    nearestWp() {
      const pts = this.def.patrol; let b = 0, bd = 1e9;
      pts.forEach((q, i) => { const d = Math.hypot(q[0] - this.x, q[1] - this.y); if (d < bd) { bd = d; b = i; } });
      return b;
    },

    /* called when the player enters a locker */
    onPlayerHide(G, locker) {
      if (!this.active) return;
      const d = Math.hypot(locker.x - this.x, locker.y - this.y);
      if ((this.state === 'chase' || this.state === 'investigate') && this.canSee && d < 9) this.knowsLocker = locker;
    }
  };

  RZ.Enemy = Enemy;
})(typeof window !== 'undefined' ? window : globalThis);
