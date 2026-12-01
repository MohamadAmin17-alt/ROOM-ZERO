(function (g) {
  'use strict';
  const RZ = g.RZ = g.RZ || {};
  const U = RZ.U, TS = U.TS;

  function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function shade(c, x, y, w, h, blur, a) { c.save(); c.shadowColor = 'rgba(0,0,0,' + (a || 0.6) + ')'; c.shadowBlur = blur || 10; c.shadowOffsetY = 4; c.fillStyle = '#000'; c.fillRect(x, y, w, h); c.restore(); }

  /* ---------- floors ---------- */
  const FLOORS = {
    tile(c, x, y, cx, cy) {
      const a = (cx + cy) & 1, v = hash(cx, cy, 1);
      c.fillStyle = a ? '#7d8a8d' : '#869396'; c.fillRect(x, y, TS, TS);
      const gr = c.createLinearGradient(x, y, x + TS, y + TS); gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.12)');
      c.fillStyle = gr; c.fillRect(x, y, TS, TS);
      c.strokeStyle = 'rgba(20,28,30,.75)'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, TS - 2, TS - 2);
      c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; c.strokeRect(x + 3.5, y + 3.5, TS - 7, TS - 7);
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,' + (0.04 + hash(cx, cy, i + 5) * 0.08) + ')'; c.fillRect(x + hash(cx, cy, i) * TS, y + hash(cx, cy, i + 9) * TS, 1 + hash(cx, cy, i + 3) * 8, 1); }
      if (v > 0.86) { c.fillStyle = 'rgba(60,45,30,.18)'; c.beginPath(); c.ellipse(x + 24, y + 24, 14 * v, 9 * v, v * 6, 0, 7); c.fill(); }
    },
    carpet(c, x, y, cx, cy) {
      c.fillStyle = '#5a2c32'; c.fillRect(x, y, TS, TS);
      for (let i = 0; i < 90; i++) { const h = hash(cx, cy, i); c.fillStyle = h > 0.5 ? 'rgba(130,70,70,.22)' : 'rgba(20,0,5,.28)'; c.fillRect(x + hash(cx, cy, i + 100) * TS, y + hash(cx, cy, i + 200) * TS, 2, 2); }
      c.strokeStyle = 'rgba(190,150,90,.22)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 24, y + 6); c.lineTo(x + 42, y + 24); c.lineTo(x + 24, y + 42); c.lineTo(x + 6, y + 24); c.closePath(); c.stroke();
      c.fillStyle = 'rgba(190,150,90,.15)'; c.fillRect(x + 22, y + 22, 4, 4);
    },
    metal(c, x, y, cx, cy) {
      c.fillStyle = '#566066'; c.fillRect(x, y, TS, TS);
      c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2;
      for (let i = -TS; i < TS * 2; i += 8) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + TS, y + TS); c.stroke(); }
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
      for (let i = -TS + 4; i < TS * 2; i += 8) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + TS, y + TS); c.stroke(); }
      c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, TS - 2, TS - 2);
      c.fillStyle = '#2a3034'; [[5, 5], [TS - 6, 5], [5, TS - 6], [TS - 6, TS - 6]].forEach(p => { c.beginPath(); c.arc(x + p[0], y + p[1], 2, 0, 7); c.fill(); });
      if (hash(cx, cy, 7) > 0.8) { c.fillStyle = 'rgba(120,60,20,.25)'; c.fillRect(x + hash(cx, cy, 8) * 30, y + hash(cx, cy, 9) * 30, 14, 9); }
    },
    concrete(c, x, y, cx, cy) {
      const t = 96 + (hash(cx, cy, 3) * 18 | 0); c.fillStyle = 'rgb(' + t + ',' + t + ',' + (t - 4) + ')'; c.fillRect(x, y, TS, TS);
      for (let i = 0; i < 70; i++) { const h = hash(cx, cy, i); c.fillStyle = h > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.14)'; c.fillRect(x + hash(cx, cy, i + 50) * TS, y + hash(cx, cy, i + 90) * TS, 1 + h * 2, 1 + h * 2); }
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, TS - 1, TS - 1);
      if (hash(cx, cy, 11) > 0.82) { c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); let px = x + hash(cx, cy, 12) * TS, py = y; c.moveTo(px, py); for (let i = 0; i < 5; i++) { px += (hash(cx, cy, 13 + i) - .5) * 14; py += 10; c.lineTo(px, py); } c.stroke(); }
    },
    wood(c, x, y, cx, cy) {
      const hue = hash(cx >> 1, cy, 2); c.fillStyle = 'rgb(' + (92 + hue * 24 | 0) + ',' + (62 + hue * 16 | 0) + ',' + (36 + hue * 10 | 0) + ')'; c.fillRect(x, y, TS, TS);
      for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(40,22,8,' + (0.08 + hash(cx, cy, i) * 0.14) + ')'; c.lineWidth = 1; const yy = y + 4 + i * 5.2 + hash(cx, cy, i + 20) * 2; c.beginPath(); c.moveTo(x, yy); c.bezierCurveTo(x + 16, yy + 2, x + 32, yy - 2, x + TS, yy + 1); c.stroke(); }
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x, y + TS - 2, TS, 2); c.fillStyle = 'rgba(0,0,0,.35)'; if (((cx + (cy & 1) * 1) & 1) === 0) c.fillRect(x, y, 2, TS);
      c.fillStyle = 'rgba(255,230,180,.06)'; c.fillRect(x, y, TS, 3);
    },
    zero(c, x, y, cx, cy) {
      c.fillStyle = '#2a0b14'; c.fillRect(x, y, TS, TS);
      const gr = c.createRadialGradient(x + 24, y + 24, 2, x + 24, y + 24, 34); gr.addColorStop(0, 'rgba(160,30,50,.28)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = gr; c.fillRect(x, y, TS, TS);
      for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(120,10,30,' + (0.2 + hash(cx, cy, i) * 0.3) + ')'; c.lineWidth = 1 + hash(cx, cy, i + 4) * 2; c.beginPath(); c.moveTo(x + hash(cx, cy, i + 8) * TS, y); c.quadraticCurveTo(x + hash(cx, cy, i + 12) * TS, y + 24, x + hash(cx, cy, i + 16) * TS, y + TS); c.stroke(); }
      c.fillStyle = 'rgba(255,200,210,.05)'; c.beginPath(); c.ellipse(x + 14, y + 12, 12, 5, -.5, 0, 7); c.fill();
    }
  };
  const FNAMES = ['tile', 'carpet', 'metal', 'concrete', 'wood', 'zero'];

  /* ---------- walls ---------- */
  const WALLS = {
    lobby: { face: '#a89f8c', trim: '#6e6350', cap: '#1d1c1b', pat: 'plaster' },
    lab: { face: '#a7bcc1', trim: '#5b7c84', cap: '#15191b', pat: 'panel' },
    archive: { face: '#4d3524', trim: '#2c1c10', cap: '#140e0a', pat: 'wood' },
    basement: { face: '#6b5a4d', trim: '#3c322b', cap: '#120f0d', pat: 'brick' },
    zero: { face: '#3a0f19', trim: '#1c0409', cap: '#0b0204', pat: 'flesh' }
  };
  function wallFace(c, x, y, cx, cy, th) {
    const W = WALLS[th] || WALLS.lobby;
    c.fillStyle = W.face; c.fillRect(x, y, TS, TS);
    if (W.pat === 'plaster') {
      for (let i = 0; i < 25; i++) { c.fillStyle = 'rgba(0,0,0,' + hash(cx, cy, i) * 0.06 + ')'; c.fillRect(x + hash(cx, cy, i + 30) * TS, y + hash(cx, cy, i + 60) * TS, 8, 8); }
      c.fillStyle = W.trim; c.fillRect(x, y + TS - 14, TS, 14); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y + TS - 14, TS, 2);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y + TS - 15, TS, 1);
    } else if (W.pat === 'panel') {
      c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + 3, y + 4, TS - 6, TS - 14); c.strokeStyle = W.trim; c.lineWidth = 2; c.strokeRect(x + 3, y + 4, TS - 6, TS - 14);
      c.fillStyle = W.trim; c.fillRect(x, y + TS - 9, TS, 9); c.fillStyle = 'rgba(120,230,255,.28)'; c.fillRect(x, y + TS - 10, TS, 1);
    } else if (W.pat === 'wood') {
      for (let i = 0; i < 4; i++) { c.fillStyle = i & 1 ? 'rgba(0,0,0,.18)' : 'rgba(255,200,140,.06)'; c.fillRect(x + i * 12, y, 12, TS); }
      c.fillStyle = W.trim; c.fillRect(x, y + TS - 10, TS, 10); c.fillRect(x, y, TS, 5);
    } else if (W.pat === 'brick') {
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
        const ox = (r & 1) ? -8 : 0, bx = x + ox + k * 16 + 0, by = y + r * 12; const v = hash(cx * 3 + k, cy * 4 + r, 4);
        c.fillStyle = 'rgb(' + (92 + v * 30 | 0) + ',' + (66 + v * 18 | 0) + ',' + (54 + v * 12 | 0) + ')'; c.fillRect(Math.max(x, bx), by + 1, Math.min(15, x + TS - bx), 10);
      }
      c.fillStyle = W.trim; c.fillRect(x, y + TS - 8, TS, 8);
      if (hash(cx, cy, 5) > 0.7) { c.fillStyle = 'rgba(80,120,60,.25)'; c.fillRect(x + 6, y + 8, 6, 28); }
    } else {
      const gr = c.createLinearGradient(x, y, x, y + TS); gr.addColorStop(0, '#4a1220'); gr.addColorStop(1, '#210510'); c.fillStyle = gr; c.fillRect(x, y, TS, TS);
      c.strokeStyle = 'rgba(180,30,50,.4)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + hash(cx, cy, i) * TS, y); c.bezierCurveTo(x + hash(cx, cy, i + 5) * TS, y + 16, x + hash(cx, cy, i + 9) * TS, y + 30, x + hash(cx, cy, i + 13) * TS, y + TS); c.stroke(); }
      c.fillStyle = 'rgba(255,150,160,.06)'; c.beginPath(); c.ellipse(x + 20, y + 16, 12, 18, .3, 0, 7); c.fill();
    }
    const sh = c.createLinearGradient(x, y, x, y + TS); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(.3, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)');
    c.fillStyle = sh; c.fillRect(x, y, TS, TS);
  }

  /* ---------- props ---------- */
  const P = {};
  P.desk = (c, x, y, w, h) => { shade(c, x, y, w, h, 10); const g1 = c.createLinearGradient(x, y, x, y + h); g1.addColorStop(0, '#6f4a2a'); g1.addColorStop(1, '#4b2f18'); c.fillStyle = g1; rr(c, x, y, w, h, 4); c.fill(); c.strokeStyle = '#2a190c'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(255,230,190,.1)'; c.fillRect(x + 4, y + 3, w - 8, 3);
    c.fillStyle = '#d8d3c2'; c.fillRect(x + w * .15, y + h * .28, 20, 14); c.fillStyle = '#222'; c.fillRect(x + w * .6, y + h * .22, 14, 18); c.fillStyle = '#8fb0c0'; c.fillRect(x + w * .6 + 2, y + h * .22 + 2, 10, 12); };
  P.counter = (c, x, y, w, h) => { shade(c, x, y, w, h, 12); c.fillStyle = '#3b2a1c'; rr(c, x, y, w, h, 3); c.fill(); const g1 = c.createLinearGradient(x, y, x, y + h); g1.addColorStop(0, '#8f8d86'); g1.addColorStop(1, '#6c6a64'); c.fillStyle = g1; c.fillRect(x + 2, y + 2, w - 4, h - 12); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 2, y + 2, w - 4, 3); c.fillStyle = '#1e140c'; c.fillRect(x, y + h - 10, w, 10);
    c.fillStyle = '#2a4a5a'; c.fillRect(x + 12, y + 8, 26, 18); c.fillStyle = '#6ab0c8'; c.fillRect(x + 14, y + 10, 22, 12); c.fillStyle = '#c8b57a'; c.fillRect(x + w - 40, y + 10, 8, 14); };
  P.couch = (c, x, y, w, h) => { shade(c, x, y, w, h, 12); c.fillStyle = '#4a2430'; rr(c, x, y, w, h, 10); c.fill(); c.fillStyle = '#5e2e3c'; const n = Math.max(1, Math.round(w / 48)); for (let i = 0; i < n; i++) { rr(c, x + 6 + i * (w - 12) / n, y + 14, (w - 12) / n - 3, h - 18, 7); c.fill(); } c.fillStyle = '#3a1a24'; rr(c, x, y, w, 12, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + 8, y + 3, w - 16, 3); };
  P.table = (c, x, y, w, h) => { shade(c, x + 3, y + 3, w - 6, h - 6, 10); const g1 = c.createLinearGradient(x, y, x + w, y + h); g1.addColorStop(0, '#76563a'); g1.addColorStop(1, '#53381f'); c.fillStyle = g1; rr(c, x + 3, y + 3, w - 6, h - 6, 5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(255,230,190,.12)'; c.fillRect(x + 8, y + 7, w - 16, 3); };
  P.chair = (c, x, y, w, h) => { c.save(); c.translate(x + 24, y + 24); c.rotate(((x * 7 + y * 3) % 40 - 20) * 0.02); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(2, 4, 15, 14, 0, 0, 7); c.fill(); c.fillStyle = '#3a3f46'; rr(c, -13, -13, 26, 26, 6); c.fill(); c.fillStyle = '#2a2e34'; rr(c, -14, -16, 28, 8, 4); c.fill(); c.restore(); };
  P.plant = (c, x, y) => { shade(c, x + 12, y + 14, 24, 24, 8, .5); c.fillStyle = '#6a3f28'; c.beginPath(); c.arc(x + 24, y + 28, 12, 0, 7); c.fill(); c.fillStyle = '#2b1a10'; c.beginPath(); c.arc(x + 24, y + 28, 8, 0, 7); c.fill();
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3; c.fillStyle = i & 1 ? '#2d5a34' : '#3a7440'; c.beginPath(); c.ellipse(x + 24 + Math.cos(a) * 10, y + 24 + Math.sin(a) * 10, 11, 4, a, 0, 7); c.fill(); } };
  P.shelf = (c, x, y, w, h) => { shade(c, x, y, w, h, 8); c.fillStyle = '#2c1b0f'; c.fillRect(x, y, w, h); c.fillStyle = '#3d2814'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
    const cols = ['#7a2a2a', '#2a4a6a', '#6a5a2a', '#2a5a3a', '#5a2a5a', '#8a6a3a', '#3a3a3a', '#9a8a6a'];
    for (let i = 0; i < Math.floor(w / 6); i++) { const hh = 24 + hash(i + x, y, 3) * 16; c.fillStyle = cols[(hash(i + x, y, 5) * 8) | 0]; c.fillRect(x + 4 + i * 6, y + h / 2 - hh / 2, 5, hh); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + 4 + i * 6, y + h / 2 - hh / 2, 1, hh); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + h - 5, w, 5); };
  P.crate = (c, x, y, w, h) => { shade(c, x + 3, y + 3, w - 6, h - 6, 8); c.fillStyle = '#7a5a34'; c.fillRect(x + 3, y + 3, w - 6, h - 6); c.strokeStyle = '#3d2a14'; c.lineWidth = 2; c.strokeRect(x + 4, y + 4, w - 8, h - 8); for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 4, y + 4 + i * (h - 8) / 4); c.lineTo(x + w - 4, y + 4 + i * (h - 8) / 4); c.stroke(); } c.strokeStyle = '#2f2f33'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 4, y + 4); c.lineTo(x + w - 4, y + h - 4); c.moveTo(x + w - 4, y + 4); c.lineTo(x + 4, y + h - 4); c.stroke(); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + 4, y + 4, w - 8, 3); };
  P.machine = (c, x, y, w, h) => { shade(c, x + 2, y + 2, w - 4, h - 4, 10); const g1 = c.createLinearGradient(x, y, x, y + h); g1.addColorStop(0, '#7a858a'); g1.addColorStop(1, '#4f585d'); c.fillStyle = g1; rr(c, x + 2, y + 2, w - 4, h - 4, 4); c.fill(); c.strokeStyle = '#222a2e'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#10181a'; c.fillRect(x + 8, y + 8, Math.min(w - 16, 40), 12);
    for (let i = 0; i < Math.max(2, (w / 14) | 0); i++) { c.fillStyle = ['#e23a46', '#e8b35a', '#4fe08f'][i % 3]; c.beginPath(); c.arc(x + 12 + i * 12, y + 30, 3, 0, 7); c.fill(); } c.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 4; i++) c.fillRect(x + 8, y + h - 14 + (i % 2) * 3, w - 16, 1); };
  P.tank = (c, x, y, w, h) => { shade(c, x + 2, y + 2, w - 4, h - 4, 10); c.fillStyle = '#2d3b3f'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2 - 3, h / 2 - 3, 0, 0, 7); c.fill(); const gr = c.createRadialGradient(x + w / 2 - 8, y + h / 2 - 8, 3, x + w / 2, y + h / 2, w / 2); gr.addColorStop(0, 'rgba(160,255,230,.75)'); gr.addColorStop(1, 'rgba(20,110,100,.8)'); c.fillStyle = gr; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(x + w / 2 - 10, y + h / 2 - 12, 8, 4, -.6, 0, 7); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x + w / 2 + (hash(i, x, 1) - .5) * w * .6, y + h / 2 + (hash(i, y, 2) - .5) * h * .6, 2, 0, 7); c.fill(); } };
  P.rack = (c, x, y, w, h) => { shade(c, x + 2, y, w - 4, h, 8); c.fillStyle = '#1a1e22'; c.fillRect(x + 4, y, w - 8, h); c.fillStyle = '#2b3238'; c.fillRect(x + 6, y + 2, w - 12, h - 4); for (let j = 0; j < h / 10; j++) { c.fillStyle = '#0c1012'; c.fillRect(x + 8, y + 5 + j * 10, w - 16, 7); for (let k = 0; k < 3; k++) { c.fillStyle = hash(j, k + x, y) > .6 ? '#4fe0ff' : (hash(j, k, x) > .5 ? '#4fe08f' : '#1a3a40'); c.fillRect(x + 10 + k * 5, y + 7 + j * 10, 3, 3); } } };
  P.gurney = (c, x, y, w, h) => { shade(c, x + 2, y + 6, w - 4, h - 12, 8); c.fillStyle = '#9aa3a6'; rr(c, x + 3, y + 8, w - 6, h - 16, 5); c.fill(); c.fillStyle = '#d7dfe0'; rr(c, x + 6, y + 11, w - 12, h - 22, 4); c.fill(); c.fillStyle = '#b0b9bb'; rr(c, x + 8, y + 13, 18, h - 26, 4); c.fill(); c.fillStyle = 'rgba(120,20,20,.5)'; c.beginPath(); c.ellipse(x + w * .6, y + h / 2, 10, 6, .4, 0, 7); c.fill(); c.strokeStyle = '#444'; c.lineWidth = 2; c.strokeRect(x + 3, y + 8, w - 6, h - 16); };
  P.boiler = (c, x, y, w, h) => { shade(c, x + 2, y + 2, w - 4, h - 4, 12); const g1 = c.createLinearGradient(x, y, x, y + h); g1.addColorStop(0, '#7a6a5c'); g1.addColorStop(.5, '#a1907e'); g1.addColorStop(1, '#4e443a'); c.fillStyle = g1; rr(c, x + 3, y + 3, w - 6, h - 6, 14); c.fill(); c.strokeStyle = '#2a231c'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#2a231c'; for (let i = 0; i < w / 14; i++) { c.beginPath(); c.arc(x + 12 + i * 14, y + 10, 2, 0, 7); c.arc(x + 12 + i * 14, y + h - 10, 2, 0, 7); c.fill(); } c.fillStyle = '#1b1a18'; c.beginPath(); c.arc(x + w / 2, y + h / 2, 11, 0, 7); c.fill(); c.fillStyle = '#e6c53a'; c.beginPath(); c.arc(x + w / 2, y + h / 2, 7, 0, 7); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w / 2, y + h / 2); c.lineTo(x + w / 2 + 4, y + h / 2 - 5); c.stroke(); };
  P.generator = (c, x, y, w, h) => { P.boiler(c, x, y, w, h); c.fillStyle = '#d9a52e'; rr(c, x + 6, y + 6, w - 12, 14, 3); c.fill(); c.fillStyle = '#222'; c.font = 'bold 10px monospace'; c.fillText('GEN-01', x + 12, y + 17); };
  P.vending = (c, x, y) => { shade(c, x + 4, y + 2, 40, 44, 8); c.fillStyle = '#7a1f2a'; rr(c, x + 4, y + 2, 40, 44, 4); c.fill(); c.fillStyle = '#9fe0ff'; c.fillRect(x + 8, y + 6, 24, 30); for (let i = 0; i < 6; i++) { c.fillStyle = ['#e23a46', '#e8b35a', '#4fe08f', '#4aa0e6'][i % 4]; c.fillRect(x + 10 + (i % 3) * 7, y + 9 + ((i / 3) | 0) * 13, 5, 9); } c.fillStyle = '#111'; c.fillRect(x + 35, y + 10, 6, 14); c.fillRect(x + 10, y + 38, 22, 5); };
  P.pipe = (c, x, y, w, h) => { const vert = h >= w; for (let k = 0; k < 2; k++) { const o = k * 14 + 6; c.fillStyle = 'rgba(0,0,0,.45)'; if (vert) c.fillRect(x + o + 3, y, 12, h); else c.fillRect(x, y + o + 3, w, 12);
    const gr = vert ? c.createLinearGradient(x + o, 0, x + o + 12, 0) : c.createLinearGradient(0, y + o, 0, y + o + 12); gr.addColorStop(0, '#4a4036'); gr.addColorStop(.4, '#9a8a76'); gr.addColorStop(1, '#3a3128'); c.fillStyle = gr; if (vert) c.fillRect(x + o, y, 12, h); else c.fillRect(x, y + o, w, 12);
    c.fillStyle = '#2a251f'; const n = Math.floor((vert ? h : w) / 36); for (let i = 0; i <= n; i++) { if (vert) c.fillRect(x + o - 1, y + i * 36 + 4, 14, 4); else c.fillRect(x + i * 36 + 4, y + o - 1, 4, 14); } } };
  P.terminal = (c, x, y, w, h, o) => { shade(c, x + 4, y + 6, 40, 38, 8); c.fillStyle = '#272d31'; rr(c, x + 4, y + 8, 40, 34, 4); c.fill(); c.fillStyle = '#0b1214'; c.fillRect(x + 8, y + 11, 32, 20); c.fillStyle = '#62d3e6'; for (let i = 0; i < 4; i++) c.fillRect(x + 11, y + 14 + i * 4, 10 + hash(x, i, y) * 16, 1.5); c.fillStyle = '#444'; c.fillRect(x + 10, y + 34, 28, 5); c.fillStyle = '#111'; for (let i = 0; i < 7; i++) c.fillRect(x + 11 + i * 4, y + 35, 3, 3); };
  P.fusebox = (c, x, y) => { shade(c, x + 6, y + 6, 36, 36, 6); c.fillStyle = '#5c666b'; rr(c, x + 6, y + 6, 36, 36, 3); c.fill(); c.strokeStyle = '#1d2427'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#1b2225'; c.fillRect(x + 12, y + 12, 24, 16); c.fillStyle = '#e8b35a'; c.fillRect(x + 15, y + 15, 6, 10); c.fillRect(x + 27, y + 15, 6, 10); c.fillStyle = '#d54a3a'; c.beginPath(); c.arc(x + 24, y + 35, 3, 0, 7); c.fill(); };
  P.elevator = (c, x, y, w, h) => { shade(c, x, y, w, h, 10); const gr = c.createLinearGradient(x, y, x + w, y); gr.addColorStop(0, '#6d767a'); gr.addColorStop(.5, '#b3bcc0'); gr.addColorStop(1, '#6d767a'); c.fillStyle = gr; c.fillRect(x, y, w, h); c.strokeStyle = '#222'; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    if (w >= h) { c.beginPath(); c.moveTo(x + w / 2, y + 2); c.lineTo(x + w / 2, y + h - 2); c.stroke(); } else { c.beginPath(); c.moveTo(x + 2, y + h / 2); c.lineTo(x + w - 2, y + h / 2); c.stroke(); } c.fillStyle = '#111'; c.fillRect(x + 6, y + 6, 10, 8); c.fillStyle = '#e23a46'; c.fillRect(x + 8, y + 8, 6, 4); };
  P.lift = (c, x, y, w, h) => { shade(c, x, y, w, h, 10); c.fillStyle = '#4a4e50'; c.fillRect(x, y, w, h); c.strokeStyle = '#d6b43a'; c.lineWidth = 4; for (let i = -h; i < w + h; i += 14) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); c.stroke(); } c.fillStyle = '#222'; c.fillRect(x + 4, y + 4, w - 8, h - 8); c.fillStyle = '#6a6e70'; c.fillRect(x + 8, y + 8, w - 16, h - 16); c.fillStyle = '#e23a46'; c.fillRect(x + 8, y + 8, 8, 8); };
  P.stairs = (c, x, y, w, h) => { const vert = h >= w; c.fillStyle = '#222'; c.fillRect(x, y, w, h); const n = Math.floor((vert ? h : w) / 8); for (let i = 0; i < n; i++) { const t = i / n; c.fillStyle = 'rgb(' + (70 - t * 50 | 0) + ',' + (62 - t * 44 | 0) + ',' + (56 - t * 40 | 0) + ')'; if (vert) c.fillRect(x + 2, y + i * 8, w - 4, 7); else c.fillRect(x + i * 8, y + 2, 7, h - 4); } c.strokeStyle = '#8a8274'; c.lineWidth = 3; c.strokeRect(x + 1, y + 1, w - 2, h - 2); };
  P.valve = (c, x, y, w, h, o) => { const col = o.color || '#ccc'; c.fillStyle = '#3a342c'; c.fillRect(x + 20, y + 20, 8, 28); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x + 27, y + 27, 17, 17, 0, 0, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(x + 24, y + 24, 13, 0, 7); c.stroke(); c.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(x + 24 + Math.cos(a) * 13, y + 24 + Math.sin(a) * 13); c.lineTo(x + 24 - Math.cos(a) * 13, y + 24 - Math.sin(a) * 13); c.stroke(); } c.fillStyle = '#222'; c.beginPath(); c.arc(x + 24, y + 24, 3, 0, 7); c.fill(); };
  P.lever = (c, x, y) => { shade(c, x + 8, y + 6, 32, 36, 6); c.fillStyle = '#4a5156'; rr(c, x + 8, y + 6, 32, 36, 3); c.fill(); c.fillStyle = '#111'; c.fillRect(x + 20, y + 12, 8, 24); c.fillStyle = '#c94a3a'; c.beginPath(); c.arc(x + 24, y + 16, 6, 0, 7); c.fill(); c.strokeStyle = '#999'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 24, y + 30); c.lineTo(x + 24, y + 16); c.stroke(); };
  P.save = (c, x, y) => { shade(c, x + 8, y + 12, 32, 28, 8); c.fillStyle = '#3a2a1c'; rr(c, x + 6, y + 14, 36, 28, 3); c.fill(); c.fillStyle = '#6a4a2a'; c.fillRect(x + 8, y + 16, 32, 4); c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(x + 24, y + 24, 8, 0, 7); c.fill(); c.fillStyle = '#e9c978'; c.beginPath(); c.arc(x + 24, y + 22, 5, 0, 7); c.fill(); c.strokeStyle = '#2a2a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 24, y + 22); c.lineTo(x + 34, y + 14); c.stroke(); };
  P.core = (c, x, y, w, h) => { shade(c, x, y, w, h, 14); c.fillStyle = '#1a2428'; rr(c, x, y, w, h, 10); c.fill(); const gr = c.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#2c566a'); gr.addColorStop(1, '#0f2a36'); c.fillStyle = gr; rr(c, x + 6, y + 6, w - 12, h - 12, 8); c.fill(); c.fillStyle = 'rgba(160,240,255,.25)'; rr(c, x + 10, y + 10, w - 20, h - 20, 6); c.fill(); c.strokeStyle = '#9fe9f6'; c.lineWidth = 2; rr(c, x + 6, y + 6, w - 12, h - 12, 8); c.stroke();
    c.fillStyle = '#dfe9e8'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2 + 3, 9, 28, 0, 0, 7); c.fill(); c.fillStyle = '#1b1210'; c.beginPath(); c.arc(x + w / 2, y + h / 2 - 22, 9, 0, 7); c.fill(); c.fillStyle = '#e8c9b0'; c.beginPath(); c.arc(x + w / 2, y + h / 2 - 20, 7, 0, 7); c.fill(); c.strokeStyle = '#38d8ff'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + 6, y + 18 + i * 22); c.bezierCurveTo(x - 10, y + 30 + i * 22, x - 14, y + 40 + i * 22, x - 24, y + 28 + i * 22); c.stroke(); } };
  P.locker = (c, x, y, w, h, o) => {
    shade(c, x + 4, y + 2, 40, 44, 8); const g1 = c.createLinearGradient(x, y, x + 48, y); g1.addColorStop(0, '#5a666b'); g1.addColorStop(.5, '#84939a'); g1.addColorStop(1, '#4b565b'); c.fillStyle = g1; rr(c, x + 4, y + 2, 40, 44, 3); c.fill(); c.strokeStyle = '#1b2225'; c.lineWidth = 2; c.stroke();
    const f = o.face || 0; c.save(); c.translate(x + 24, y + 24); c.rotate([0, Math.PI, -Math.PI / 2, Math.PI / 2][f] + 0); c.translate(-24, -24);
    c.fillStyle = '#4a555a'; c.fillRect(8, 26, 32, 18); c.strokeStyle = '#1b2225'; c.strokeRect(8, 26, 32, 18); c.fillStyle = '#0c1012'; for (let i = 0; i < 4; i++) c.fillRect(13, 30 + i * 3.5, 22, 1.8); c.fillStyle = '#c9c9c9'; c.fillRect(36, 33, 2, 5); c.restore(); };

  /* ---------- decals ---------- */
  const D = {};
  D.stain = (c, x, y, w, h, o) => { for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(30,22,10,' + (0.12 + i * .02) + ')'; c.beginPath(); c.ellipse(x + w * (.3 + hash(x, i, 1) * .4), y + h * (.3 + hash(y, i, 2) * .4), w * (.12 + hash(i, x, 3) * .2), h * (.1 + hash(i, y, 4) * .2), hash(i, x, y) * 6, 0, 7); c.fill(); } };
  D.blood = (c, x, y, w, h) => { for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(' + (80 + i * 6) + ',6,10,' + (0.35 + i * 0.07) + ')'; c.beginPath(); c.ellipse(x + w * (.25 + hash(x, i, 7) * .5), y + h * (.25 + hash(y, i, 8) * .5), w * (.07 + hash(i, x, 9) * .13), h * (.07 + hash(i, y, 6) * .12), hash(i, y, x) * 6, 0, 7); c.fill(); }
    for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(90,6,10,.6)'; c.beginPath(); c.arc(x + hash(x, i, 21) * w, y + hash(y, i, 22) * h, 1 + hash(i, x, 4) * 2.5, 0, 7); c.fill(); } };
  D.papers = (c, x, y, w, h) => { for (let i = 0; i < Math.round(w / TS) * 3; i++) { c.save(); c.translate(x + hash(x, i, 31) * w, y + hash(y, i, 32) * h); c.rotate(hash(i, x, 33) * 6); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(1, 2, 14, 18); c.fillStyle = '#d8d3c0'; c.fillRect(0, 0, 14, 18); c.fillStyle = 'rgba(40,40,40,.4)'; for (let k = 0; k < 4; k++) c.fillRect(2, 3 + k * 3.5, 9, 1); c.restore(); } };
  D.crack = (c, x, y, w, h) => { c.strokeStyle = 'rgba(0,0,0,.65)'; c.lineWidth = 1.5; c.beginPath(); let px = x + w * .3, py = y + h * .1; c.moveTo(px, py); for (let i = 0; i < 8; i++) { px += (hash(x, i, 40) - .4) * 18; py += h * 8; c.lineTo(px, py); if (i === 3) { c.moveTo(px, py); c.lineTo(px + 18, py + 12); c.moveTo(px, py); } } c.stroke(); };
  D.rug = (c, x, y, w, h) => { c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, x + 7, y + 8, w - 10, h - 10, 6); c.fill(); c.fillStyle = '#6a2430'; rr(c, x + 4, y + 4, w - 8, h - 8, 5); c.fill(); c.strokeStyle = '#d0b070'; c.lineWidth = 2; rr(c, x + 10, y + 10, w - 20, h - 20, 3); c.stroke(); c.strokeStyle = 'rgba(208,176,112,.5)'; c.lineWidth = 1; rr(c, x + 15, y + 15, w - 30, h - 30, 2); c.stroke(); c.fillStyle = 'rgba(208,176,112,.4)'; c.beginPath(); c.arc(x + w / 2, y + h / 2, Math.min(w, h) * .12, 0, 7); c.fill(); };
  D.entrance = (c, x, y, w, h) => { const gr = c.createLinearGradient(x, y, x + 20, y); gr.addColorStop(0, 'rgba(120,160,220,.35)'); gr.addColorStop(1, 'rgba(120,160,220,0)'); c.fillStyle = gr; c.fillRect(x, y, 26, h); c.fillStyle = '#2a3036'; c.fillRect(x - 4, y, 10, h); c.fillStyle = '#7fa2c8'; c.fillRect(x - 2, y + 4, 4, h - 8); c.fillStyle = '#10151a'; for (let i = 1; i < 4; i++) c.fillRect(x - 3, y + i * h / 4 - 1, 8, 2); };
  D.veins = (c, x, y, w, h) => { c.lineCap = 'round'; for (let i = 0; i < w * h / 2400 + 3; i++) { const px = x + hash(x, i, 50) * w, py = y + hash(y, i, 51) * h; c.strokeStyle = 'rgba(' + (120 + hash(i, x, 5) * 60 | 0) + ',8,28,' + (0.25 + hash(i, y, 6) * .3) + ')'; c.lineWidth = 1 + hash(i, x, 7) * 4; c.beginPath(); c.moveTo(px, py); c.bezierCurveTo(px + (hash(i, x, 8) - .5) * 120, py + (hash(i, y, 9) - .5) * 120, px + (hash(i, x, 10) - .5) * 160, py + (hash(i, y, 11) - .5) * 160, px + (hash(i, x, 12) - .5) * 200, py + (hash(i, y, 13) - .5) * 200); c.stroke(); } };

  /* ---------- notes drawn into the static layer ---------- */
  function drawNoteStatic(c, n, world) {
    const x = n.x * TS, y = n.y * TS, wallAbove = !world.floorCell(n.x, n.y - 1);
    if (n.t === 'terminal') { P.terminal(c, x, y, TS, TS, n); return; }
    if (n.t === 'note') return;
    const fx = wallAbove ? x + 6 : x + 8, fy = wallAbove ? y - TS + 8 : y + 8, fw = TS - 12, fh = wallAbove ? 30 : 32;
    c.save(); if (!wallAbove) { c.translate(x + 24, y + 24); c.rotate(hash(n.x, n.y, 5) * 1.2 - .6); c.translate(-24, -24); }
    const bx = wallAbove ? fx : 8, by = wallAbove ? fy : 8;
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(bx + 2, by + 3, fw, fh);
    if (n.t === 'photo') { c.fillStyle = '#4a3320'; c.fillRect(bx, by, fw, fh); c.fillStyle = '#a89a80'; c.fillRect(bx + 3, by + 3, fw - 6, fh - 6); c.fillStyle = '#5a5648'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(bx + 9 + i * 6, by + 13, 2.5, 0, 7); c.fill(); c.fillRect(bx + 7 + i * 6, by + 15, 4, 10); } if (!wallAbove) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(bx + 4, by + 5); c.lineTo(bx + 14, by + 3); c.stroke(); } }
    else if (n.t === 'board') { c.fillStyle = '#5a3d22'; c.fillRect(bx, by, fw, fh); c.fillStyle = '#9a7b4e'; c.fillRect(bx + 2, by + 2, fw - 4, fh - 4); [['#e8e0c8', 4, 4, 12, 10], ['#d0d8e0', 18, 6, 12, 9], ['#e8b8b0', 8, 17, 14, 9]].forEach(p => { c.fillStyle = p[0]; c.fillRect(bx + p[1], by + p[2], p[3], p[4]); }); c.fillStyle = '#c02a2a'; c.fillRect(bx + 24, by + 17, 11, 9); c.fillStyle = '#111'; c.beginPath(); c.arc(bx + 10, by + 6, 1.5, 0, 7); c.fill(); }
    else if (n.t === 'poster') { c.fillStyle = '#2a0c0c'; c.fillRect(bx, by, fw, fh); c.fillStyle = '#b3121f'; c.font = 'bold 11px sans-serif'; c.fillText('◆▲●■', bx + 3, by + 20); c.strokeStyle = 'rgba(200,30,40,.5)'; c.strokeRect(bx + 1, by + 1, fw - 2, fh - 2); }
    else if (n.t === 'plinth') { c.restore(); c.save(); c.fillStyle = '#242a2e'; rr(c, x + 6, y + 6, 36, 36, 6); c.fill(); c.strokeStyle = '#38d8ff'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(56,216,255,.15)'; c.beginPath(); c.arc(x + 24, y + 24, 11, 0, 7); c.fill(); }
    else { c.fillStyle = '#d8d3c0'; c.fillRect(bx, by, fw, fh); c.fillStyle = '#333'; for (let i = 0; i < 3; i++) c.fillRect(bx + 3, by + 5 + i * 7, fw - 8, 1.5); }
    c.restore();
  }

  /* ---------- static layer ---------- */
  const Textures = RZ.Textures = {
    hash, rr, P, D,
    buildStatic(world, cv) {
      const W = world.w * TS, H = world.h * TS;
      if (!cv) cv = U.mk(W, H); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      const wl = WALLS[world.theme] || WALLS.lobby, fl = world.floorCell.bind(world);
      // floors
      for (let cy = 0; cy < world.h; cy++) for (let cx = 0; cx < world.w; cx++) {
        if (!fl(cx, cy)) continue; FLOORS[FNAMES[world.style[cy][cx]] || 'tile'](c, cx * TS, cy * TS, cx, cy);
      }
      // wall faces and caps
      for (let cy = 0; cy < world.h; cy++) for (let cx = 0; cx < world.w; cx++) {
        if (fl(cx, cy)) continue;
        let near = false; for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) if (fl(cx + i, cy + j)) { near = true; break; }
        if (!near) continue;
        const x = cx * TS, y = cy * TS;
        if (fl(cx, cy + 1)) wallFace(c, x, y, cx, cy, world.theme);
        else { c.fillStyle = wl.cap; c.fillRect(x, y, TS, TS); const gr = c.createLinearGradient(x, y, x, y + TS); gr.addColorStop(0, 'rgba(255,255,255,.04)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = gr; c.fillRect(x, y, TS, TS); }
      }
      // wall caps highlight edges (south-facing wall tops & side edges)
      c.fillStyle = 'rgba(255,255,255,.12)';
      for (let cy = 0; cy < world.h; cy++) for (let cx = 0; cx < world.w; cx++) {
        if (fl(cx, cy)) continue; const x = cx * TS, y = cy * TS;
        if (fl(cx, cy - 1) && !fl(cx, cy + 1)) c.fillRect(x, y, TS, 2);
        if (fl(cx - 1, cy) && !fl(cx, cy + 1)) c.fillRect(x, y, 2, TS);
        if (fl(cx + 1, cy) && !fl(cx, cy + 1)) c.fillRect(x + TS - 2, y, 2, TS);
      }
      // ambient occlusion on floors
      for (let cy = 0; cy < world.h; cy++) for (let cx = 0; cx < world.w; cx++) {
        if (!fl(cx, cy)) continue; const x = cx * TS, y = cy * TS;
        const edge = (dx, dy, x0, y0, x1, y1) => { const gr = c.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x, y, TS, TS); };
        if (!fl(cx, cy - 1)) edge(0, -1, x, y, x, y + 16);
        if (!fl(cx, cy + 1)) edge(0, 1, x, y + TS, x, y + TS - 12);
        if (!fl(cx - 1, cy)) edge(-1, 0, x, y, x + 12, y);
        if (!fl(cx + 1, cy)) edge(1, 0, x + TS, y, x + TS - 12, y);
      }
      // decals
      for (const d of world.decals) { c.save(); (D[d.t] || D.stain)(c, d.x * TS, d.y * TS, d.w * TS, d.h * TS, d); c.restore(); }
      // props
      for (const p of world.props) {
        if (p.removed) continue; const f = P[p.t]; if (!f) continue;
        c.save(); f(c, p.x * TS, p.y * TS, p.w * TS, p.h * TS, p); c.restore();
      }
      for (const l of world.lockers) { c.save(); P.locker(c, l.x * TS, l.y * TS, TS, TS, l); c.restore(); }
      for (const n of world.notes) { c.save(); drawNoteStatic(c, n, world); c.restore(); }
      // book hints on secret shelf
      return cv;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
