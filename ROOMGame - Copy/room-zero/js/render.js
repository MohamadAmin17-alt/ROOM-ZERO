(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};
  const U = RZ.U, TS = U.TS, T = RZ.Textures;

  const RGBC = {};
  function hexRGB(h) { let r = RGBC[h]; if (!r) { const n = parseInt(h.slice(1), 16); r = RGBC[h] = [n >> 16 & 255, n >> 8 & 255, n & 255]; } return r; }
  const SYMS = { dia: '◆', tri: '▲', cir: '●', sq: '■' };

  const R = RZ.Render = {
    cv: null, ctx: null, W: 0, H: 0, zoom: 1, ratio: 1,
    cam: { x: 0, y: 0 }, shake: 0, particles: [], time: 0, world: null, ambTint: [0.8, 0.95, 1.25],

    init(canvas) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.lc = U.mk(16, 16); this.lctx = this.lc.getContext('2d');
      this.sc = U.mk(16, 16);
      this.noise = U.mk(128, 128); const nc = this.noise.getContext('2d'), id = nc.createImageData(128, 128);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      nc.putImageData(id, 0, 0);
      this.vig = U.mk(16, 16);
      g.addEventListener('resize', () => this.resize());
      this.resize();
    },
    resize() {
      const cssW = g.innerWidth, cssH = g.innerHeight;
      let ratio = Math.min(g.devicePixelRatio || 1, 1.25);
      while (cssW * ratio * cssH * ratio > 2.3e6 && ratio > 0.5) ratio -= 0.1;
      this.ratio = ratio;
      this.W = this.cv.width = Math.max(320, Math.floor(cssW * ratio)); this.H = this.cv.height = Math.max(240, Math.floor(cssH * ratio));
      this.zoom = U.clamp(this.H / (13.5 * TS), 0.7, 1.7);
      this.ls = 0.5;
      this.lc.width = Math.ceil(this.W * this.ls); this.lc.height = Math.ceil(this.H * this.ls);
      this.vig.width = this.W; this.vig.height = this.H;
      const v = this.vig.getContext('2d'), gr = v.createRadialGradient(this.W / 2, this.H / 2, Math.min(this.W, this.H) * 0.28, this.W / 2, this.H / 2, Math.hypot(this.W, this.H) * 0.55);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.85)'); v.fillStyle = gr; v.fillRect(0, 0, this.W, this.H);
    },
    screenToWorld(sx, sy) {
      const px = sx * this.ratio, py = sy * this.ratio;
      return { x: (this.cam.x + (px - this.W / 2) / this.zoom) / TS, y: (this.cam.y + (py - this.H / 2) / this.zoom) / TS };
    },
    setWorld(world) {
      this.world = world; this.particles = [];
      this.rebuildStatic();
    },
    rebuildStatic() {
      const w = this.world; if (!w) return;
      T.buildStatic(w, this.sc);
      const c = this.sc.getContext('2d'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.drawImage(this.sc, 0, 0); c.restore();
      w.staticDirty = false;
    },
    snapCamera(p) { this.cam.x = p.x * TS; this.cam.y = p.y * TS; },

    /* ====================== main draw ====================== */
    draw(G, dt) {
      const w = G.world; if (!w) return;
      if (w.staticDirty) this.rebuildStatic();
      const ctx = this.ctx, W = this.W, H = this.H, z = this.zoom, p = G.player, t = this.time += dt;
      // camera
      const tx = p.x * TS, ty = p.y * TS, k = Math.min(1, dt * 7);
      this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k;
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const sh = G.settings.shake ? this.shake : 0;
      const ox = (Math.random() - 0.5) * sh * 14, oy = (Math.random() - 0.5) * sh * 14;
      this.camX = this.cam.x + ox; this.camY = this.cam.y + oy;

      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      this.setCam(ctx, 1);
      const vx0 = Math.max(0, this.camX - W / 2 / z - 2), vy0 = Math.max(0, this.camY - H / 2 / z - 2);
      const vx1 = Math.min(this.sc.width, this.camX + W / 2 / z + 2), vy1 = Math.min(this.sc.height, this.camY + H / 2 / z + 2);
      if (vx1 > vx0 && vy1 > vy0) ctx.drawImage(this.sc, vx0, vy0, vx1 - vx0, vy1 - vy0, vx0, vy0, vx1 - vx0, vy1 - vy0);

      this.drawDynamic(ctx, G, t);
      this.drawParticles(ctx, G, dt, t);
      this.drawEntities(ctx, G, t);

      // lighting
      this.drawLightmap(G, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.lc, 0, 0, this.lc.width, this.lc.height, 0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';

      this.drawEmissive(ctx, G, t);
      this.post(ctx, G, t);
    },
    setCam(ctx, s) { const z = this.zoom * s; ctx.setTransform(z, 0, 0, z, -this.camX * z + this.W * s / 2, -this.camY * z + this.H * s / 2); },
    inView(x, y, m) { return Math.abs(x * TS - this.camX) < this.W / 2 / this.zoom + m * TS && Math.abs(y * TS - this.camY) < this.H / 2 / this.zoom + m * TS; },

    /* ---------- dynamic world objects ---------- */
    drawDynamic(ctx, G, t) {
      const w = G.world, s = G.state;
      // lockers ajar
      for (const l of w.lockers) {
        if (l.openT <= 0 || !this.inView(l.x, l.y, 2)) continue;
        ctx.save(); ctx.translate(l.x * TS, l.y * TS); ctx.fillStyle = 'rgba(0,0,0,' + (0.7 * l.openT) + ')'; ctx.fillRect(10, 8, 28, 30); ctx.restore();
      }
      // doors
      for (const d of w.doors) this.drawDoor(ctx, d, w, s, t);
      // gates (flesh walls)
      for (const gt of w.gates) {
        if (gt.a < 0.01) continue;
        for (const c of gt.cells) {
          const x = c[0] * TS, y = c[1] * TS; ctx.save(); ctx.globalAlpha = Math.min(1, gt.a * 1.2);
          const gr = ctx.createLinearGradient(x, y, x + TS, y + TS); gr.addColorStop(0, '#4a0f1c'); gr.addColorStop(1, '#1c040a'); ctx.fillStyle = gr; ctx.fillRect(x, y, TS, TS);
          ctx.strokeStyle = 'rgba(200,40,60,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 6, y); ctx.bezierCurveTo(x + 30, y + 14, x + 8, y + 30, x + 40, y + TS); ctx.stroke();
          ctx.fillStyle = 'rgba(255,120,140,' + (0.08 + 0.05 * Math.sin(t * 3 + c[1])) + ')'; ctx.beginPath(); ctx.ellipse(x + 24, y + 24, 14, 20, 0, 0, 7); ctx.fill(); ctx.restore();
        }
      }
      // items
      for (const it of w.items) {
        if (!this.inView(it.x, it.y, 1.5)) continue;
        const x = (it.x + 0.5) * TS, y = (it.y + 0.5) * TS + Math.sin(it.ph * 2) * 1.5;
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(2, 5, 12, 6, 0, 0, 7); ctx.fill();
        if (it.t === 'key') { ctx.rotate(-0.4); ctx.fillStyle = it.color; ctx.fillRect(-12, -8, 24, 16); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-12, -8, 24, 3); ctx.fillStyle = '#111'; ctx.fillRect(-9, 0, 10, 4); ctx.fillStyle = '#eee'; ctx.fillRect(4, -3, 5, 5); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.strokeRect(-12, -8, 24, 16); }
        else if (it.t === 'battery') { ctx.rotate(0.6); ctx.fillStyle = '#222'; T.rr(ctx, -12, -6, 24, 12, 3); ctx.fill(); ctx.fillStyle = '#e8b35a'; ctx.fillRect(-10, -4, 14, 8); ctx.fillStyle = '#777'; ctx.fillRect(12, -3, 3, 6); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-10, -4, 14, 2); }
        else if (it.t === 'shard') { ctx.rotate(it.ph * 0.6); ctx.fillStyle = '#7ff0ff'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 0); ctx.lineTo(0, 14); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(3, 0); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }
      // docs
      for (const d of w.docs) {
        if (!this.inView(d.x, d.y, 1.5)) continue; const read = s.read.indexOf(d.id) >= 0;
        ctx.save(); ctx.translate((d.x + 0.5) * TS, (d.y + 0.5) * TS); ctx.rotate(((d.x * 13 + d.y * 7) % 30 - 15) * 0.03);
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-9, -9, 22, 26); ctx.fillStyle = read ? '#a9a592' : '#ece6cf'; ctx.fillRect(-10, -12, 20, 24); ctx.fillStyle = '#555'; for (let i = 0; i < 4; i++) ctx.fillRect(-7, -8 + i * 5, 14 - (i === 3 ? 6 : 0), 1.4);
        if (!read) { ctx.fillStyle = '#b3121f'; ctx.fillRect(-10, -12, 5, 5); }
        ctx.restore();
      }
      // sticky notes
      for (const n of w.notes) {
        if (n.t !== 'note' || !this.inView(n.x, n.y, 1)) continue;
        ctx.save(); ctx.translate((n.x + 0.5) * TS, (n.y + 0.5) * TS); ctx.rotate(0.15); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-8, -7, 18, 18); ctx.fillStyle = '#efd860'; ctx.fillRect(-9, -9, 18, 18); ctx.fillStyle = '#6a5a10'; ctx.fillRect(-6, -4, 12, 1.2); ctx.fillRect(-6, 0, 9, 1.2); ctx.restore();
      }
      // valves state marks
      for (const pr of w.props) {
        if (!pr.vname || pr.removed || !this.inView(pr.x, pr.y, 1.5)) continue;
        if (G.valveDone && G.valveDone[pr.vname]) { ctx.save(); ctx.fillStyle = 'rgba(80,255,140,.9)'; ctx.beginPath(); ctx.arc((pr.x + 0.5) * TS + 14, (pr.y + 0.5) * TS - 14, 4, 0, 7); ctx.fill(); ctx.restore(); }
      }
      // save-point lamp glow handled in emissive
    },
    drawDoor(ctx, d, w, s, t) {
      if (!this.inView(d.x, d.y, 3)) return;
      const vert = d.dir === 'v', len = d.span * TS, x = d.x * TS, y = d.y * TS, a = d.a;
      ctx.save();
      // frame
      ctx.fillStyle = '#23272a';
      if (vert) { ctx.fillRect(x + 14, y - 6, 20, 8); ctx.fillRect(x + 14, y + len - 2, 20, 8); } else { ctx.fillRect(x - 6, y + 14, 8, 20); ctx.fillRect(x + len - 2, y + 14, 8, 20); }
      const l = len * (1 - a * 0.9);
      if (a < 0.98) {
        ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 8;
        const gr = vert ? ctx.createLinearGradient(x + 14, 0, x + 34, 0) : ctx.createLinearGradient(0, y + 14, 0, y + 34);
        gr.addColorStop(0, '#5b666b'); gr.addColorStop(.5, '#8a979c'); gr.addColorStop(1, '#4a5458'); ctx.fillStyle = gr;
        if (vert) ctx.fillRect(x + 14, y, 20, l); else ctx.fillRect(x, y + 14, l, 20);
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.14)';
        if (vert) { ctx.fillRect(x + 16, y + 2, 3, Math.max(0, l - 4)); } else { ctx.fillRect(x + 2, y + 16, Math.max(0, l - 4), 3); }
        ctx.strokeStyle = '#d6b43a'; ctx.lineWidth = 3;
        for (let i = 0; i < l; i += 16) { ctx.beginPath(); if (vert) { ctx.moveTo(x + 15, y + i + 12); ctx.lineTo(x + 33, y + i); } else { ctx.moveTo(x + i + 12, y + 15); ctx.lineTo(x + i, y + 33); } ctx.stroke(); }
        // status light
        let col = '#e8b35a';
        if (d.key) col = s.keys[d.key] ? '#4fe08f' : { blue: '#3a7bd5', green: '#3fb86a', red: '#d54a3a' }[d.key];
        else if (d.flag) col = w.flag(d.flag) ? '#4fe08f' : '#e23a46';
        else if (d.code) col = '#e8b35a';
        ctx.fillStyle = col; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 4 + d.x); ctx.beginPath(); ctx.arc(vert ? x + 24 : x + len / 2, vert ? y + len / 2 : y + 24, 4, 0, 7); ctx.fill();
      }
      ctx.restore();
    },

    /* ---------- entities ---------- */
    drawEntities(ctx, G, t) {
      const p = G.player, en = G.enemies;
      for (const e of en) if (e.active && this.inView(e.x, e.y, 3)) this.drawEnemy(ctx, e, t, G);
      if (!p.hidden) this.drawPlayer(ctx, p, t, G);
      if (G.apparition && G.apparition.t > 0) this.drawApparition(ctx, G.apparition, t);
    },
    drawPlayer(ctx, p, t, G) {
      const x = p.x * TS, y = p.y * TS, sc = p.crouch ? 0.9 : 1, sw = Math.sin(p.walk) * (p.moving ? 1 : 0);
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(3, 5, 15 * sc, 11 * sc, 0, 0, 7); ctx.fill();
      // feet
      ctx.save(); ctx.rotate(p.moveAng); ctx.fillStyle = '#16161a';
      ctx.beginPath(); ctx.ellipse(sw * 7, -6 * sc, 7, 4, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-sw * 7, 6 * sc, 7, 4, 0, 0, 7); ctx.fill(); ctx.restore();
      ctx.rotate(p.face); ctx.scale(sc, sc);
      // backpack
      ctx.fillStyle = '#2a2018'; T.rr(ctx, -15, -8, 9, 16, 3); ctx.fill();
      // torso
      const bob = p.moving ? Math.sin(p.walk * 2) * 0.8 : 0; ctx.translate(0, bob);
      const gr = ctx.createLinearGradient(0, -14, 0, 14); gr.addColorStop(0, '#46707c'); gr.addColorStop(1, '#233f49'); ctx.fillStyle = gr;
      ctx.beginPath(); ctx.ellipse(-1, 0, 10, 15, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      // arms
      ctx.fillStyle = '#2d505c'; ctx.beginPath(); ctx.ellipse(6 + sw * 1.5, 11, 8, 3.8, -0.25, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(10, -10, 9, 3.8, 0.35, 0, 7); ctx.fill();
      // flashlight
      ctx.fillStyle = '#333'; T.rr(ctx, 12, -13, 12, 6, 2); ctx.fill(); ctx.fillStyle = G.state.flashOn && G.state.bat > 0 ? '#fff6c8' : '#777'; ctx.fillRect(22, -12, 3, 4);
      // hands
      ctx.fillStyle = '#e0b090'; ctx.beginPath(); ctx.arc(14, -10, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(14, 9, 3, 0, 7); ctx.fill();
      // head
      ctx.fillStyle = '#e6bd9b'; ctx.beginPath(); ctx.arc(2, 0, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(-1, 0, 8.3, Math.PI * 0.52, Math.PI * 1.48); ctx.fill(); ctx.beginPath(); ctx.arc(-3, 0, 6, 0, 7); ctx.fill();
      ctx.restore();
    },
    drawEnemy(ctx, e, t, G) {
      const x = e.x * TS, y = e.y * TS, gl = e.glitch > 0 || (Math.sin(t * 40) > 0.97);
      const alpha = e.spawnFade;
      const draw = (dx, dy, tint) => {
        ctx.save(); ctx.translate(x + dx, y + dy); ctx.globalAlpha = alpha * (tint ? 0.45 : 1);
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(4, 8, 22, 15, 0, 0, 7); ctx.fill();
        ctx.rotate(e.face);
        const sw = Math.sin(e.anim * 6) * 8, ch = e.state === 'chase' ? 1 : 0;
        const body = tint || '#0c090b', rim = tint || '#3a2128';
        // long arms
        ctx.strokeStyle = body; ctx.lineCap = 'round'; ctx.lineWidth = 6;
        for (const sd of [-1, 1]) {
          const f = (sd > 0 ? sw : -sw) + ch * 10;
          ctx.beginPath(); ctx.moveTo(0, sd * 12); ctx.quadraticCurveTo(14 + f, sd * 26, 28 + f * 0.7, sd * (20 + Math.sin(t * 3 + sd) * 4)); ctx.stroke();
          ctx.lineWidth = 2; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(28 + f * 0.7, sd * 20); ctx.lineTo(38 + f * 0.7, sd * (20 + k * 4) + sd * 3); ctx.stroke(); } ctx.lineWidth = 6;
        }
        // torso
        ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(-2, 0, 13, 20, 0, 0, 7); ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = rim; for (let i = -2; i <= 2; i++) { ctx.fillRect(-10, i * 7, 6, 1.5); }
        // coat tails
        ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-10, -12); ctx.quadraticCurveTo(-34 - sw, 0, -10, 12); ctx.fill();
        // head + mask
        ctx.fillStyle = tint || '#bdb6a6'; ctx.beginPath(); ctx.ellipse(8, 0, 8, 9.5, 0, 0, 7); ctx.fill();
        if (!tint) { ctx.strokeStyle = '#3a3630'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(12, 0); ctx.lineTo(9, 8); ctx.stroke(); ctx.fillStyle = '#0a0808'; ctx.fillRect(10, -4.5, 3, 3); ctx.fillRect(10, 1.5, 3, 3); }
        ctx.restore();
      };
      if (gl) { draw(-3, 1, 'rgba(255,40,60,1)'); draw(3, -1, 'rgba(60,220,255,1)'); }
      draw(0, 0, null);
    },
    drawApparition(ctx, a, t) {
      ctx.save(); ctx.translate(a.x * TS, a.y * TS); ctx.globalAlpha = Math.min(1, a.t) * 0.8 * (0.5 + 0.5 * Math.sin(t * 30)); ctx.fillStyle = '#090607';
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 20, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#c8c0b0'; ctx.beginPath(); ctx.ellipse(0, -22, 7, 9, 0, 0, 7); ctx.fill(); ctx.restore();
    },

    /* ---------- particles ---------- */
    drawParticles(ctx, G, dt, t) {
      if (!G.settings.dust) return;
      const w = G.world, kind = w.def.ambient || 'dust', P = this.particles, z = this.zoom;
      const cw = this.W / 2 / z + TS, ch = this.H / 2 / z + TS;
      const want = kind === 'steam' ? 36 : (kind === 'sparks' ? 16 : 70);
      while (P.length < want) {
        const o = { x: this.camX + (Math.random() * 2 - 1) * cw, y: this.camY + (Math.random() * 2 - 1) * ch, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, life: Math.random() * 6, max: 4 + Math.random() * 6, s: 0.8 + Math.random() * 1.6, a: Math.random() * 6 };
        if (kind === 'embers') { o.vy = -8 - Math.random() * 14; o.vx = (Math.random() - 0.5) * 8; }
        if (kind === 'steam') { o.vy = -10 - Math.random() * 12; o.s = 6 + Math.random() * 10; o.max = 2.5 + Math.random() * 2; }
        if (kind === 'sparks') { o.max = 0.3 + Math.random() * 0.5; o.vx = (Math.random() - 0.5) * 120; o.vy = (Math.random() - 0.5) * 120; o.life = 0; }
        P.push(o);
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = P.length - 1; i >= 0; i--) {
        const o = P[i]; o.life += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += dt;
        if (kind === 'dust' || kind === 'moths') { o.vx += Math.sin(o.a * 0.9) * 2 * dt; o.vy += Math.cos(o.a * 0.7) * 2 * dt; }
        if (o.life > o.max || Math.abs(o.x - this.camX) > cw + 20 || Math.abs(o.y - this.camY) > ch + 20) { P.splice(i, 1); continue; }
        const f = Math.sin(Math.min(1, o.life / o.max) * Math.PI);
        if (kind === 'steam') { ctx.fillStyle = 'rgba(220,235,245,' + (0.05 * f) + ')'; ctx.beginPath(); ctx.arc(o.x, o.y, o.s * (1 + o.life * 0.5), 0, 7); ctx.fill(); }
        else if (kind === 'embers') { ctx.fillStyle = 'rgba(255,90,60,' + (0.6 * f) + ')'; ctx.fillRect(o.x, o.y, o.s, o.s); }
        else if (kind === 'sparks') { ctx.fillStyle = 'rgba(255,220,140,' + (0.9 * f) + ')'; ctx.fillRect(o.x, o.y, 2, 2); }
        else { ctx.fillStyle = 'rgba(255,245,225,' + (0.34 * f) + ')'; ctx.fillRect(o.x, o.y, o.s, o.s); }
      }
      ctx.restore();
    },

    /* ====================== lighting ====================== */
    drawLightmap(G, t) {
      const w = G.world, lc = this.lctx, p = G.player, s = G.state, ls = this.ls, z = this.zoom * ls;
      lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over';
      const base = (1 - (w.def.dark || 0.95)) * (0.45 + (G.settings.bright / 100) * 1.7);
      const tt = this.ambTint;
      lc.fillStyle = 'rgb(' + Math.min(255, base * 255 * tt[0] | 0) + ',' + Math.min(255, base * 255 * tt[1] | 0) + ',' + Math.min(255, base * 255 * tt[2] | 0) + ')';
      lc.fillRect(0, 0, this.lc.width, this.lc.height);
      lc.globalCompositeOperation = 'lighter';
      lc.setTransform(z, 0, 0, z, -this.camX * z + this.lc.width / 2, -this.camY * z + this.lc.height / 2);
      const viewR = Math.hypot(this.W, this.H) / 2 / this.zoom / TS;
      const strobe = G.flickerT > 0 ? (Math.random() < 0.55 ? 0.1 : 1) : 1;
      for (const l of w.lights) {
        if (!w.lightActive(l)) continue;
        if (Math.hypot(l.x - this.camX / TS, l.y - this.camY / TS) > l.r + viewR) continue;
        if (l.ver !== w.version) { l.poly = w.visPoly(l.x, l.y, l.r, 0, Math.PI * 2, 80); l.ver = w.version; }
        let I = l.i;
        if (l.flick) { const n = Math.sin(t * (14 + l.ph % 7) + l.ph) * Math.sin(t * (3.3 + l.ph % 3) + l.ph * 2); if (n > 0.6) I *= 1 - l.flick * 0.75; I *= 1 - l.flick * 0.05 * Math.sin(t * 50 + l.ph); }
        I *= strobe;
        if (G.blackout) I *= 0.1;
        this.fillPoly(lc, l.poly, l.x, l.y, l.r, l.color, I * 0.85);
      }
      // player halo + flashlight
      if (!p.hidden) {
        const poly = w.visPoly(p.x, p.y, 2.6, 0, Math.PI * 2, 36);
        this.fillPoly(lc, poly, p.x, p.y, 2.6, '#9fb4c8', 0.2);
        const fp = p.flashPower(t, s);
        if (fp > 0) {
          const range = 10.5 * (s.bat < 12 ? 0.75 : 1);
          const wide = w.visPoly(p.x, p.y, range, p.face - 0.62, p.face + 0.62, 70);
          this.fillPoly(lc, wide, p.x, p.y, range * 0.85, '#fff0cc', 0.5 * fp);
          const nar = w.visPoly(p.x, p.y, range, p.face - 0.3, p.face + 0.3, 56);
          this.fillPoly(lc, nar, p.x, p.y, range, '#fff6dc', 0.85 * fp);
          const near = w.visPoly(p.x, p.y, 3.4, p.face - 1.0, p.face + 1.0, 30);
          this.fillPoly(lc, near, p.x, p.y, 3.4, '#ffe9bf', 0.35 * fp);
        }
      }
      lc.globalCompositeOperation = 'source-over';
    },
    fillPoly(lc, pts, x, y, r, color, I) {
      if (!pts || pts.length < 4 || I <= 0.001) return;
      const rgb = hexRGB(color), c = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
      const gr = lc.createRadialGradient(x * TS, y * TS, 0, x * TS, y * TS, r * TS);
      gr.addColorStop(0, 'rgba(' + c + ',' + Math.min(1.2, I) + ')'); gr.addColorStop(0.45, 'rgba(' + c + ',' + (I * 0.4) + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)');
      lc.fillStyle = gr; lc.beginPath(); lc.moveTo(x * TS, y * TS);
      for (let i = 0; i < pts.length; i += 2) lc.lineTo(pts[i] * TS, pts[i + 1] * TS);
      lc.closePath(); lc.fill();
    },

    /* ====================== emissive & post ====================== */
    drawEmissive(ctx, G, t) {
      const w = G.world, p = G.player, s = G.state;
      this.setCam(ctx, 1); ctx.globalCompositeOperation = 'lighter';
      const vis = (x, y, md) => Math.hypot(x - p.x, y - p.y) < md && w.los(p.x, p.y, x, y);
      const glow = (x, y, r, col, a) => { const gr = ctx.createRadialGradient(x * TS, y * TS, 0, x * TS, y * TS, r * TS); gr.addColorStop(0, 'rgba(' + col + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = gr; ctx.fillRect((x - r) * TS, (y - r) * TS, r * 2 * TS, r * 2 * TS); };
      if (!p.hidden || true) {
        for (const l of w.lights) {
          if (!w.lightActive(l) || !this.inView(l.x, l.y, 2)) continue;
          if (!vis(l.x, l.y, 16)) continue;
          const rgb = hexRGB(l.color); glow(l.x, l.y, 0.65, rgb.join(','), 0.35 * (1 - l.flick * 0.3 * (Math.sin(t * 20 + l.ph) > 0.7 ? 1 : 0)));
        }
        for (const pr of w.props) {
          if (pr.removed || !this.inView(pr.x, pr.y, 2)) continue;
          const cx = pr.x + pr.w / 2, cy = pr.y + pr.h / 2;
          if (pr.t === 'terminal' || pr.t === 'fusebox' || pr.t === 'save' || pr.t === 'core' || pr.t === 'vending' || pr.t === 'elevator' || pr.t === 'lift' || pr.t === 'generator') {
            if (!vis(cx, cy, 11)) continue;
            if (pr.t === 'terminal') glow(cx, cy - 0.1, 0.75, '98,211,230', 0.28 + 0.06 * Math.sin(t * 5 + pr.x));
            else if (pr.t === 'save') glow(cx, cy - 0.05, 0.85, '255,206,120', 0.38 + 0.05 * Math.sin(t * 2));
            else if (pr.t === 'core') glow(cx, cy, 2.2, '56,216,255', 0.3 + 0.08 * Math.sin(t * 2));
            else if (pr.t === 'vending') glow(cx - 0.1, cy - 0.15, 0.9, '160,225,255', 0.28);
            else if (pr.t === 'elevator' && pr.needs && w.flag(pr.needs)) glow(pr.x + 0.4, pr.y + 0.4, 0.5, '255,60,60', 0.5 + 0.3 * Math.sin(t * 6));
            else if (pr.t === 'generator' && w.flag('gen_on')) glow(cx, cy, 1.8, '255,200,100', 0.2 + 0.1 * Math.sin(t * 30));
          } else if (pr.t === 'rack') {
            if (!vis(cx, cy, 10) || !w.flag('power')) continue; glow(cx, cy, 1.1, '79,224,255', 0.12 + 0.05 * Math.sin(t * 9 + pr.y));
          }
        }
        for (const it of w.items) {
          if (!this.inView(it.x, it.y, 1.5) || !vis(it.x + 0.5, it.y + 0.5, 10)) continue;
          const col = it.t === 'shard' ? '127,240,255' : (it.t === 'key' ? '255,230,160' : '255,210,120');
          glow(it.x + 0.5, it.y + 0.5, 0.9, col, 0.24 + 0.14 * Math.sin(it.ph * 3));
        }
        for (const d of w.docs) { if (s.read.indexOf(d.id) >= 0 || !this.inView(d.x, d.y, 1.5) || !vis(d.x + .5, d.y + .5, 8)) continue; glow(d.x + 0.5, d.y + 0.5, 0.7, '255,240,200', 0.1 + 0.05 * Math.sin(t * 3 + d.x)); }
        for (const e of G.enemies) {
          if (!e.active || !this.inView(e.x, e.y, 3) || !w.los(p.x, p.y, e.x, e.y)) continue;
          const d = Math.hypot(p.x - e.x, p.y - e.y); if (d > 15) continue;
          const col = e.state === 'chase' ? '255,40,40' : (e.aware > 0.3 ? '255,150,50' : '200,40,50'), al = Math.min(1, e.spawnFade) * (e.state === 'chase' ? 1 : 0.75);
          ctx.save(); ctx.translate(e.x * TS, e.y * TS); ctx.rotate(e.face);
          for (const sd of [-4, 4]) { const gr = ctx.createRadialGradient(15, sd, 0, 15, sd, 11); gr.addColorStop(0, 'rgba(' + col + ',' + al + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = gr; ctx.fillRect(2, sd - 14, 26, 28); }
          ctx.restore();
        }
      }
      if (G.apparition && G.apparition.t > 0) glow(G.apparition.x, G.apparition.y - 0.4, 0.5, '255,40,40', 0.4);
      ctx.globalCompositeOperation = 'source-over';
    },
    post(ctx, G, t) {
      const W = this.W, H = this.H, p = G.player;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // locker view slit
      if (p.hidden) {
        ctx.fillStyle = 'rgba(0,0,0,.93)'; ctx.beginPath(); ctx.rect(0, 0, W, H);
        const sw = W * 0.38, sh = H * 0.075, cx = W / 2, cy = H / 2 - H * 0.05; ctx.rect(cx - sw / 2, cy - sh / 2, sw, sh); ctx.fill('evenodd');
      }
      ctx.drawImage(this.vig, 0, 0);
      // fear tint
      const f = G.fear;
      if (f > 0.05) { const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.55); const a = f * (0.35 + 0.15 * Math.sin(t * (4 + f * 6))); gr.addColorStop(0, 'rgba(120,0,10,0)'); gr.addColorStop(1, 'rgba(140,0,12,' + a + ')'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
      // glitch strips
      if (G.glitchT > 0) for (let i = 0; i < 4; i++) { const y0 = Math.random() * H, h = 4 + Math.random() * 24, dx = (Math.random() - 0.5) * 40 * G.glitchT; ctx.drawImage(this.cv, 0, y0, W, h, dx, y0, W, h); }
      // grain
      ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'overlay';
      const gx = -Math.random() * 128, gy = -Math.random() * 128;
      for (let x = gx; x < W; x += 128) for (let y = gy; y < H; y += 128) ctx.drawImage(this.noise, x, y);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // low battery tint / blackout
      if (G.blackout) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
