const { chromium } = require('playwright'); const path = require('path'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  await p.evaluate(() => RZ.Game.startChapter(1)); await p.waitForFunction(() => RZ.Game.mode === 'play', null, { timeout: 12000 });
  await p.evaluate(() => { const G = RZ.Game, P = G.player, E = G.enemies[0]; G.kill = () => { }; G.state.zones.z_seal = true; G.state.flags.enemy_on = true; E.active = true; E.spawnFade = 1;
    P.x = 19.5; P.y = 20.5; P.face = -1.2; G.state.flashOn = true; E.x = 21.5; E.y = 15.5; E.face = 1.57; E.state = 'chase'; E.aware = 1; E.lastSeen = { x: P.x, y: P.y }; });
  await p.waitForTimeout(250); await p.screenshot({ path: OUT + '/enemy_chase.png' });
  await p.evaluate(() => { const G = RZ.Game; G.enemies[0].active = false; G.player.x = 5.5; G.player.y = 16.5; G.player.face = 0; });
  await p.waitForTimeout(600); await p.screenshot({ path: OUT + '/flashlight.png' });
  await b.close();
})();
