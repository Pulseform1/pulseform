// Cover (600x600) and two screenshots (1280x720) for the hub, captured from the running game.
// Start the game's dev server first: (cd road-to-the-nba && npm run dev), then: node tools/road-to-the-nba-media.cjs
const { chromium } = require('playwright');
const path = require('path');
const out = path.resolve(__dirname, '../public/media');
const URL = process.env.URL || 'http://127.0.0.1:5180/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const start = async (p, cfg, cam) => {
    await p.goto(URL); await p.waitForTimeout(1200);
    await p.evaluate(([cfg, cam]) => { const g = window.rttn; g.save.settings.quality = 'high'; g.save.settings.hints = false; g.save.settings.camera = cam; g.applyGraphics(); g.startQuick(cfg); g.state = 'playing'; g.hud.center(null); g.renderer.rig.cinematic(false); }, [cfg, cam]);
  };
  // screenshot 1: pro arena, broadcast
  let p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await start(p, { size: 5, team: 'harbor', opp: 'ironvale', court: 'harbor-arena', rules: 'pro', minutes: 5, difficulty: 'pro' }, 'broadcast');
  await p.waitForTimeout(14000);
  await p.screenshot({ path: path.join(out, 'road-to-the-nba-shot1.jpg'), type: 'jpeg', quality: 82 });
  await p.close();
  // screenshot 2: high school gym, follow camera
  p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await start(p, { size: 5, team: 'lincoln', opp: 'cedar', court: 'lincoln-gym', rules: 'highschool', minutes: 5, difficulty: 'pro' }, 'follow');
  await p.waitForTimeout(12000);
  await p.screenshot({ path: path.join(out, 'road-to-the-nba-shot2.jpg'), type: 'jpeg', quality: 82 });
  await p.close();
  // cover: night court, close camera, title on top, HUD hidden
  p = await b.newPage({ viewport: { width: 600, height: 600 } });
  await start(p, { size: 3, team: 'bayline', opp: 'summit', court: 'eastside-night', rules: 'pro', minutes: 5, difficulty: 'pro' }, 'follow');
  await p.waitForTimeout(9000);
  await p.evaluate(() => {
    window.rttn.hud.show(false);
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:26px 24px 30px;z-index:99;background:linear-gradient(0deg,#000d,#0000);font:700 64px/0.9 Impact,"Arial Narrow",sans-serif;text-transform:uppercase;color:#fff;letter-spacing:.02em';
    d.innerHTML = 'Road to<br><span style="color:#ff6a1f">the NBA</span><div style="font:600 18px/1.4 system-ui,sans-serif;text-transform:none;color:#ffffffcc;margin-top:10px;letter-spacing:0">Every legend starts somewhere.</div>';
    document.body.appendChild(d);
  });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, 'road-to-the-nba-cover.jpg'), type: 'jpeg', quality: 85 });
  await b.close();
  console.log('wrote road-to-the-nba-cover.jpg, -shot1.jpg, -shot2.jpg');
})();
