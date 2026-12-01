(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};
  const U = RZ.U;

  function World(def, state) {
    this.def = def; this.state = state;
    this.w = def.w; this.h = def.h; this.theme = def.theme;
    this.grid = def.grid.map(r => r.slice());
    this.style = def.style;
    this.blocked = new Uint8Array(this.w * this.h);
    this.opq = new Uint8Array(this.w * this.h);
    this.version = 0; this.staticDirty = true;
    this.doors = []; this.items = []; this.docs = []; this.notes = []; this.props = [];
    this.lockers = []; this.lights = []; this.zones = []; this.gates = []; this.books = []; this.decals = [];
    this.doorMap = {}; this.gateMap = {};
    this.time = 0;
    for (const o of def.objects) {
      switch (o.k) {
        case 'door': { const d = Object.assign({ open: false, a: 0, enemyT: 0, pass: false }, o);
          d.cells = []; for (let i = 0; i < o.span; i++) d.cells.push(o.dir === 'v' ? [o.x, o.y + i] : [o.x + i, o.y]);
          d.cells.forEach(c => this.doorMap[c[1] * this.w + c[0]] = d); this.doors.push(d); break; }
        case 'item': if (!state.collected[o.id]) this.items.push(Object.assign({ ph: Math.random() * 6 }, o)); break;
        case 'doc': this.docs.push(o); break;
        case 'note': this.notes.push(o); break;
        case 'prop': this.props.push(Object.assign({}, o)); break;
        case 'locker': this.lockers.push(Object.assign({ occupied: false, openT: 0 }, o)); break;
        case 'light': this.lights.push(Object.assign({ i: 1, cache: null, ver: -1, ph: Math.random() * 100 }, o)); break;
        case 'zone': this.zones.push(o); break;
        case 'gate': { const gt = Object.assign({ closed: false, a: 0 }, o); gt.cells.forEach(c => this.gateMap[c[1] * this.w + c[0]] = gt); this.gates.push(gt); break; }
        case 'book': this.books.push(o); break;
        case 'decal': this.decals.push(o); break;
      }
    }
    // persistent changes
    (state.tiles || []).forEach(t => this.setTile(t[0], t[1], t[2], t[3], true));
    (state.removed || []).forEach(id => { const p = this.props.find(q => q.id === id); if (p) p.removed = true; });
    for (const d of this.doors) if (state.doorsOpen[d.id]) { d.open = true; d.a = 1; }
    this.rebuildBlocks();
    for (const l of this.lockers) this.computeLockerExit(l);
    this.bump();
  }

  World.prototype = {
    idx(x, y) { return y * this.w + x; },
    flag(f) { return !!this.state.flags[f]; },
    bump() { this.version++; },

    rebuildBlocks() {
      this.blocked.fill(0); this.opq.fill(0);
      const mark = (o, solid, opaque) => {
        for (let j = 0; j < (o.h || 1); j++) for (let i = 0; i < (o.w || 1); i++) {
          const cx = o.x + i, cy = o.y + j; if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) continue;
          if (solid) this.blocked[this.idx(cx, cy)] = 1;
          if (opaque) this.opq[this.idx(cx, cy)] = 1;
        }
      };
      for (const p of this.props) if (!p.removed) mark(p, p.solid, p.opaque);
      for (const n of this.notes) if (n.solid) mark(n, true, false);
      for (const l of this.lockers) mark(l, true, true);
      this.bump(); this.staticDirty = true;
    },
    setTile(x, y, c, style, silent) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.grid[y][x] = c; if (style != null) this.style[y][x] = style;
      if (!silent) { this.rebuildBlocks(); }
      this.staticDirty = true; this.bump();
    },
    removeProp(id) { const p = this.props.find(q => q.id === id); if (p) { p.removed = true; if (this.state.removed.indexOf(id) < 0) this.state.removed.push(id); this.rebuildBlocks(); } },

    floorCell(cx, cy) { return cx >= 0 && cy >= 0 && cx < this.w && cy < this.h && this.grid[cy][cx] === 1; },
    solidCell(cx, cy, enemy) {
      if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return true;
      if (this.grid[cy][cx] === 0) return true;
      const i = cy * this.w + cx;
      if (this.blocked[i]) return true;
      const d = this.doorMap[i]; if (d && !d.open && !enemy) return true;
      const gt = this.gateMap[i]; if (gt && gt.closed) return true;
      return false;
    },
    opaqueCell(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return true;
      if (this.grid[cy][cx] === 0) return true;
      const i = cy * this.w + cx;
      if (this.opq[i]) return true;
      const d = this.doorMap[i]; if (d && !d.pass) return true;
      const gt = this.gateMap[i]; if (gt && gt.closed) return true;
      return false;
    },
    blockedCircle(x, y, r, enemy) {
      const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        if (!this.solidCell(cx, cy, enemy)) continue;
        const nx = U.clamp(x, cx, cx + 1), ny = U.clamp(y, cy, cy + 1);
        if ((x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r) return true;
      }
      return false;
    },
    move(e, dx, dy, r, enemy) {
      if (dx && !this.blockedCircle(e.x + dx, e.y, r, enemy)) e.x += dx;
      if (dy && !this.blockedCircle(e.x, e.y + dy, r, enemy)) e.y += dy;
    },

    cast(x, y, dx, dy, maxD) {
      let cx = Math.floor(x), cy = Math.floor(y);
      const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
      const tdx = dx === 0 ? 1e9 : Math.abs(1 / dx), tdy = dy === 0 ? 1e9 : Math.abs(1 / dy);
      let tx = dx === 0 ? 1e9 : (dx > 0 ? cx + 1 - x : x - cx) * tdx;
      let ty = dy === 0 ? 1e9 : (dy > 0 ? cy + 1 - y : y - cy) * tdy;
      let t = 0;
      while (t < maxD) {
        if (tx < ty) { t = tx; tx += tdx; cx += sx; } else { t = ty; ty += tdy; cy += sy; }
        if (t >= maxD) return maxD;
        if (this.opaqueCell(cx, cy)) return t;
      }
      return maxD;
    },
    los(x0, y0, x1, y1) {
      const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
      if (d < 0.001) return true;
      return this.cast(x0, y0, dx / d, dy / d, d) >= d - 0.02;
    },
    visPoly(x, y, radius, a0, a1, n) {
      const pts = [], full = (a1 - a0) >= Math.PI * 2 - 0.001;
      const steps = full ? n : n;
      for (let i = 0; i <= steps; i++) {
        const a = a0 + (a1 - a0) * (i / steps), dx = Math.cos(a), dy = Math.sin(a);
        const d = Math.min(radius, this.cast(x, y, dx, dy, radius) + 0.06);
        pts.push(x + dx * d, y + dy * d);
      }
      return pts;
    },
    lightActive(l) {
      if (l.needs && !this.flag(l.needs)) return false;
      if (l.offFlag && this.flag(l.offFlag)) return false;
      return true;
    },
    lightAt(x, y) {
      let s = 0;
      for (const l of this.lights) {
        if (!this.lightActive(l)) continue;
        const d = Math.hypot(l.x - x, l.y - y);
        if (d > l.r || !this.los(l.x, l.y, x, y)) continue;
        s += Math.pow(1 - d / l.r, 1.4) * l.i * 0.9;
      }
      return Math.min(1.5, s);
    },

    /* ---------- pathfinding (BFS, 8-neighbour) ---------- */
    freeNear(x, y, enemy) {
      let cx = Math.floor(x), cy = Math.floor(y);
      if (!this.solidCell(cx, cy, enemy)) return [cx, cy];
      for (let r = 1; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        if (!this.solidCell(cx + i, cy + j, enemy)) return [cx + i, cy + j];
      }
      return null;
    },
    path(sx, sy, tx, ty, enemy) {
      const s = this.freeNear(sx, sy, enemy), t = this.freeNear(tx, ty, enemy);
      if (!s || !t) return null;
      const W = this.w, prev = new Int32Array(W * this.h).fill(-2), q = [s[1] * W + s[0]];
      prev[q[0]] = -1; const goal = t[1] * W + t[0];
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      let found = q[0] === goal;
      for (let qi = 0; qi < q.length && !found; qi++) {
        const c = q[qi], cx = c % W, cy = (c / W) | 0;
        for (const d of dirs) {
          const nx = cx + d[0], ny = cy + d[1];
          if (this.solidCell(nx, ny, enemy)) continue;
          if (d[0] && d[1] && (this.solidCell(cx + d[0], cy, enemy) || this.solidCell(cx, cy + d[1], enemy))) continue;
          const ni = ny * W + nx; if (prev[ni] !== -2) continue;
          prev[ni] = c; q.push(ni); if (ni === goal) { found = true; break; }
        }
      }
      if (!found) return null;
      const out = []; let c = goal;
      while (c !== -1) { out.push([(c % W) + 0.5, ((c / W) | 0) + 0.5]); c = prev[c]; }
      out.reverse(); out.shift();
      return out;
    },

    /* ---------- lockers ---------- */
    computeLockerExit(l) {
      const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      l.face = 0; l.exit = { x: l.x + 0.5, y: l.y + 1.5 };
      for (let i = 0; i < 4; i++) {
        const d = dirs[i], cx = l.x + d[0], cy = l.y + d[1];
        if (!this.solidCell(cx, cy, true)) { l.face = i; l.exit = { x: cx + 0.5, y: cy + 0.5 }; return; }
      }
    },

    /* ---------- interaction targets ---------- */
    rectDist(px, py, x, y, w, h) {
      const nx = U.clamp(px, x, x + w), ny = U.clamp(py, y, y + h);
      return Math.hypot(px - nx, py - ny);
    },
    findInteract(p) {
      let best = null, bs = 1e9;
      const consider = (o, kind, x, y, w, h, range) => {
        const d = this.rectDist(p.x, p.y, x, y, w, h);
        if (d > range) return;
        const cx = x + w / 2, cy = y + h / 2;
        const ang = Math.abs(U.angDiff(p.face, Math.atan2(cy - p.y, cx - p.x)));
        const s = d + ang * 0.25;
        if (s < bs) { bs = s; best = { o, kind }; }
      };
      for (const d of this.doors) {
        if (d.open) continue;
        const w = d.dir === 'v' ? 1 : d.span, h = d.dir === 'v' ? d.span : 1;
        consider(d, 'door', d.x, d.y, w, h, 1.05);
      }
      for (const it of this.items) consider(it, 'item', it.x, it.y, 1, 1, 1.25);
      for (const dc of this.docs) consider(dc, 'doc', dc.x, dc.y, 1, 1, 1.25);
      for (const n of this.notes) consider(n, 'note', n.x, n.y, 1, 1, 1.25);
      for (const l of this.lockers) consider(l, 'locker', l.x, l.y, 1, 1, 1.2);
      for (const b of this.books) { const sh = this.props.find(q => q.id === 'secret_shelf'); if (sh && sh.removed && b.right) continue; consider(b, 'book', b.x, b.y, b.right ? 2 : 1, 1, 1.2); }
      for (const pr of this.props) {
        if (pr.removed) continue;
        if (pr.puzzle || pr.lever || pr.vname || pr.exit || pr.savepoint || pr.final || pr.id === 'fusebox' || pr.id === 'gen') consider(pr, 'prop', pr.x, pr.y, pr.w, pr.h, 1.2);
      }
      return best;
    },

    /* ---------- update (doors, gates) ---------- */
    update(dt, ents) {
      this.time += dt;
      for (const d of this.doors) {
        if (d.enemyT > 0) d.enemyT -= dt;
        const pass = d.open || d.enemyT > 0;
        if (pass !== d.pass) { d.pass = pass; this.bump(); }
        const tgt = pass ? 1 : 0; d.a += U.clamp(tgt - d.a, -dt * 3, dt * 3);
      }
      if (this.gates.length) {
        const on = this.flag('gates'), period = this.def.gatePeriod || 17;
        const phase = Math.floor(this.time / period) % 2;
        for (const gt of this.gates) {
          let want = on && gt.group === phase;
          if (want && !gt.closed) {
            for (const e of ents) for (const c of gt.cells) if (Math.abs(e.x - (c[0] + 0.5)) < 1.1 && Math.abs(e.y - (c[1] + 0.5)) < 1.1) want = false;
          }
          if (want !== gt.closed) { gt.closed = want; this.bump(); if (this.onGate) this.onGate(gt); }
          gt.a += U.clamp((gt.closed ? 1 : 0) - gt.a, -dt * 1.2, dt * 1.2);
        }
      }
      for (const l of this.lockers) l.openT = U.clamp(l.openT + (l.occupied ? 1 : -1) * dt * 3, 0, 1);
      for (const it of this.items) it.ph += dt;
    }
  };

  RZ.World = World;
})(typeof window !== 'undefined' ? window : globalThis);
