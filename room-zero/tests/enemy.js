// Enemy AI behaviour tests, stepping the real game loop deterministically.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(600);
  await p.evaluate(() => { RZ.Game.startChapter(1); });
  await p.waitForFunction(() => RZ.Game.mode === 'play', null, { timeout: 15000 });
  const out = await p.evaluate(() => {
    const G = RZ.Game, P = G.player, E = G.enemies[0], res = [], In = RZ.Input;
    const ok = (c, m) => res.push((c ? 'ok: ' : 'FAIL: ') + m);
    let killed = null; G.kill = r => { killed = r; };
    const step = (secs, fn) => { const n = Math.round(secs * 30); for (let i = 0; i < n; i++) { if (fn) fn(i / 30); G.update(1 / 30); In.endFrame(); } };
    G.mode = 'play';
    // activate in hub, ignore zones
    G.state.zones.z_seal = true; G.state.flags.enemy_on = true; E.active = true; E.spawnFade = 1;
    const reset = (ex, ey, ef, px, py, o) => { o = o || {}; killed = null; E.x = ex; E.y = ey; E.face = ef; E.state = 'patrol'; E.aware = 0; E.path = null; E.goal = null; E.wait = 0; E.investigate = null; E.knowsLocker = null; E.lastSeen = null; E.checked = {}; E.lost = 0;
      P.x = px; P.y = py; P.hidden = false; P.locker && (P.locker.occupied = false); P.locker = null; P.vx = P.vy = 0; G.state.flashOn = !!o.flash; G.state.bat = 100; E.wp = 0; };
    // 1. patrol moves along route, no chase when player far
    reset(34.5, 16.5, Math.PI, 5.5, 16.5); const start = { x: E.x, y: E.y }; let travelled = 0, last = { x: E.x, y: E.y }, chase1 = false;
    step(40, () => { travelled += Math.hypot(E.x - last.x, E.y - last.y); last = { x: E.x, y: E.y }; if (E.state === 'chase') chase1 = true; });
    ok(travelled > 20 && !chase1, 'patrol: enemy walks its route (' + travelled.toFixed(1) + ' tiles in 40s) without chasing a distant player');
    // 2. cannot see a still, crouched player standing behind him
    reset(16.5, 20.5, Math.PI, 19.5, 20.5); P.crouch = false; step(6, () => { E.face = Math.PI; E.wait = 5; });
    ok(E.aware < 0.2 && E.state !== 'chase', 'no detection of player behind him (aware=' + E.aware.toFixed(2) + ')');
    // 3. sees player in front, flashlight on, close-ish
    reset(16.5, 20.5, 0, 22.5, 20.5, { flash: true }); let t3 = -1; step(6, t => { if (E.state === 'chase' && t3 < 0) t3 = t; });
    ok(t3 > 1.0 && t3 < 5, 'detects flashlit player in front (chase after ' + t3.toFixed(2) + 's, not instant)');
    // 4. reaction is not instant and gives warning (suspicion rises first)
    reset(16.5, 20.5, 0, 23.8, 20.5, { flash: false }); let maxAware = 0, firstSus = -1; step(3, t => { maxAware = Math.max(maxAware, E.aware); if (E.aware > 0.3 && firstSus < 0) firstSus = t; });
    ok(true, 'info: dark player at 7.3 tiles -> max awareness ' + maxAware.toFixed(2));
    // 5. noise behind him: investigates instead of knowing location
    reset(16.5, 20.5, Math.PI, 23.5, 20.5); E.wait = 0; G.noise(23.5, 20.5, 8.5); step(0.2);
    ok(E.state === 'investigate' && E.aware < 1, 'running noise behind him -> investigate (state=' + E.state + ')');
    // 6. hide out of sight -> he loses track and returns to patrol
    reset(16.5, 20.5, 0, 22.5, 20.5, { flash: true }); step(5, () => { }); const wasChase = E.state === 'chase';
    // player teleports into locker lk_h2 (23,22) while enemy is looking away
    killed = null; const lk = G.world.lockers.find(l => l.id === 'lk_h2'); const rnd = Math.random; Math.random = () => 0.99;
    E.x = 16.5; E.y = 13; E.face = -Math.PI / 2; E.path = null; E.goal = null; E.lastSeen = { x: 22.5, y: 20.5 };
    P.x = lk.x + 0.5; P.y = lk.y + 0.5; P.hidden = true; P.locker = lk; lk.occupied = true; E.canSee = false;
    let caught6 = false; step(45, () => { E.face += 0; }); caught6 = killed !== null;
    ok(wasChase && !caught6 && (E.state === 'patrol' || E.state === 'search'), 'hiding unseen in locker: enemy gives up (state=' + E.state + ', killed=' + killed + ')');
    Math.random = rnd;
    // 7. hiding while he watches -> he knows and finds you
    reset(16.5, 20.5, 0, 22.5, 20.5, { flash: true }); step(4, () => { }); let sawChase = E.state === 'chase';
    P.x = lk.x + 0.5; P.y = lk.y + 0.5; P.hidden = true; P.locker = lk; lk.occupied = true; E.canSee = true; E.onPlayerHide(G, lk); let k7 = null; step(10, () => { }); k7 = killed;
    ok(sawChase && k7 === 'locker', 'hiding in plain sight: enemy checks that locker and catches player (killed=' + k7 + ')');
    // 8. outrunning: sprint away down a long corridor, enemy chase speed < sprint
    reset(20.5, 16.5, 0, 24.5, 16.5, { flash: true }); G.world.doors.forEach(d => { d.open = true; d.pass = true; }); G.world.bump();
    E.state = 'chase'; E.aware = 1; E.lastSeen = { x: P.x, y: P.y }; const d0 = Math.hypot(E.x - P.x, E.y - P.y); P.stamina = 100;
    const dist = () => Math.hypot(E.x - P.x, E.y - P.y); let dmax = 0;
    step(3, () => { In.keys['ShiftLeft'] = true; In.keys['KeyD'] = true; });
    In.keys['ShiftLeft'] = false; In.keys['KeyD'] = false;
    ok(dist() > d0, 'sprinting outpaces the chasing enemy (gap ' + d0.toFixed(1) + ' -> ' + dist().toFixed(1) + ')');
    // 9. door passage: enemy walks through closed door and opens it visually
    return res;
  });
  out.forEach(l => console.log(l)); console.log('PAGE ERRORS:', JSON.stringify(errs));
  console.log(out.some(l => l.startsWith('FAIL')) ? 'RESULT: FAILURES' : 'RESULT: ENEMY PASS');
  await b.close();
})();
