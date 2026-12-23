// The home page banner picture: avatars made with the creator, lined up like bowling pins (two at the back on each side, two in
// the middle, two side by side in front, and ten more fading into the distance behind), as one transparent picture. Run after building: node pulsebox/avatar-studio/site/crew.cjs [out.png]
const { chromium } = require('playwright');
const OUT = process.argv[2] || require('path').resolve(__dirname, 'media/avatar-crew.png');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  await p.goto('file://' + require('path').resolve(__dirname, '../../private-builds/avatar-studio.html') + '?full=1'); await p.waitForFunction(() => window.AV_READY);
  /* the two leads look like the owner and their friend (custom hair and faces, see likeness.cjs) */
  const LK = require('./likeness.cjs');
  await p.evaluate(`(${LK.toString()})(); window.__F = { me: ${LK.faces.me.toString().replace(/^me/, 'function')}, friend: ${LK.faces.friend.toString().replace(/^friend/, 'function')} };`);
  if (process.argv[3] === 'bg') {
    /* the crowd behind the whole banner (and the words): rows of small, hazy people going far back */
    await p.evaluate(() => {
      const pol = { owned: allIds(), disabled: new Set() }; let seed = 9100, h = '';
      /* feet y, size, nearness, spacing: the farthest row is highest and tiniest, and even the nearest stays small and above the front of the banner */
      const rows = [[120, .07, .12, 15], [140, .09, .2, 19], [165, .115, .3, 24], [195, .145, .4, 30], [232, .18, .5, 37], [275, .22, .6, 45]];
      rows.forEach(([y, k, fade, gap], r) => { for (let x = gap / 2 + (r % 2) * gap / 2; x < 1600; x += gap * (.8 + ((seed >> 3) % 9) / 14)) {
        const c = randomConfig(null, [], pol, seed += 41); c.bg = { id: null }; c.acc.pet = null; c.acc.float = null; c.acc.back = null;
        const w = 230 * k, hh = 410 * k, yy = y + (((seed >> 4) % 9) - 4) * k * 1.5, xx = x + ((seed >> 5) % 11 - 5) * gap / 20;
        h += `<div style="position:absolute;left:${xx - w / 2}px;top:${yy - hh}px;width:${w}px;height:${hh}px;z-index:${r};filter:brightness(${.4 + fade * .5}) saturate(${.45 + fade * .5}) blur(${(1 - fade) * 1.6}px)">${avatarSvg(c, { view: 'full', tall: true, pose: ['hip', 'wave', 'lean', 'hips', null][(seed >> 2) % 5] }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`;
      } });
      document.body.innerHTML = `<div id="crew" style="position:relative;width:1600px;height:400px;overflow:hidden">${h}</div>`;
      document.body.style.cssText = 'margin:0;background:transparent'; document.documentElement.style.background = 'transparent';
    });
    await p.waitForTimeout(400); await p.locator('#crew').screenshot({ path: OUT, omitBackground: true }); await b.close(); return;
  }
  await p.evaluate(() => {
    const W = (slot, id, c1, c2) => ({ id, c1: c1 || null, c2: c2 || null });
    const mk = f => { const c = defaultConfig(); f(c); for (const k of Object.keys(c.acc)) if (c.acc[k] && !c.acc[k].id) c.acc[k] = null; c.bg = { id: null }; return c; };
    const dress = (c, top, bottom, shoes) => { applyOutfit(c, { top, bottom, shoes }); };
    const crew = [
      /* back row */
      mk(c => { applyGender(c, 'girl'); c.skin = 's06'; applyPick(c, 'hair', 'ponytail-high'); c.hair.c1 = '#2e211b'; dress(c, ['denim-jacket', '#2a9df4', '#f4f5f7'], ['slim-jeans', '#1a1d23'], ['hi-tops', '#f4f5f7']); c.acc.neck = W('neck', 'neck-phones', '#f4f5f7', '#ff2e88'); c.face.expr = 'happy'; }),
      mk(c => { applyGender(c, 'girl'); c.skin = 's19'; applyPick(c, 'hair', 'afro-puffs'); dress(c, ['two-tone-hoodie', '#7b5cff', '#ff8fc4'], ['wide-jeans', '#2a9df4'], ['sneakers', '#f4f5f7']); c.acc.ear = W('ear', 'ear-hoops', '#ffb020'); c.face.expr = 'joyful'; }),
      /* middle row */
      mk(c => { applyGender(c, 'boy'); c.skin = 's20'; applyPick(c, 'hair', 'high-top'); dress(c, ['varsity', '#c81e3a', '#f4f5f7'], ['slim-jeans', '#1a1d23'], ['hi-tops', '#c81e3a']); c.acc.neck = W('neck', 'chain', '#ffb020'); c.face.expr = 'confident'; }),
      mk(c => { applyGender(c, 'girl'); c.skin = 's04'; applyPick(c, 'hair', 'long-wavy'); c.hair.c1 = '#8d5a34'; dress(c, ['puffer', '#e8dcc6'], ['cargo-pants', '#363c45'], ['ankle-boots', '#5a3f2a']); c.acc.eyes = W('eyes', 'sun-aviator', '#ffb020', '#2459d6'); c.face.expr = 'happy'; }),
      /* front and centre, side by side: the two of you in the all-black suit with the Pulsebox mark, arms crossed */
      mk(c => { applyGender(c, 'boy'); window.__F.me(c); dress(c, ['suit-black', '#1a1d23', '#1a1d23'], ['suit-black-trousers', '#1a1d23'], ['suit-black-shoes', '#1a1d23', '#1a1d23']); }),
      mk(c => { applyGender(c, 'boy'); window.__F.friend(c); dress(c, ['suit-black', '#1a1d23', '#1a1d23'], ['suit-black-trousers', '#1a1d23'], ['suit-black-shoes', '#1a1d23', '#1a1d23']); }),
    ];
    /* positions (centre x, feet y, scale, layer): back row high and small, the front one big */
    const POS = [[120, 440, .84, 1], [880, 440, .84, 1], [255, 480, .92, 2], [745, 480, .92, 2], [428, 530, 1, 3], [572, 530, 1, 4]];
    const W0 = 230, H0 = 410;
    /* each one poses: hand on hip, wave, hands on hips, a lean, and the front one with arms crossed */
    const POSE = ['hip', 'wave', 'lean', 'hips', 'crossed', 'crossed'];
    /* ten more people behind, rows of 4, 3, 2 and 1 going far back: smaller, higher and hazier the further they are */
    const pol = { owned: allIds(), disabled: new Set() }, far = [];
    /* the V keeps going back: five more on each side, each one higher, smaller and hazier, toward a point behind the leads */
    let seed = 4100;
    for (let t = 1; t <= 5; t++) for (const side of [-1, 1]) {
      const c = randomConfig(null, [], pol, seed += 37); c.bg = { id: null }; c.acc.pet = null; c.acc.float = null; c.acc.back = null;
      far.push({ c, x: 500 + side * 380 * (1 - t / 8.2), y: 440 - t * 62, k: .84 * Math.pow(.77, t), fade: 1 - t * .17, z: -t, pose: ['hip', 'wave', 'lean', 'hips', null][(seed >> 2) % 5] });
    }
    /* more of them straight behind the two of you, peeking out between and over the front rows */
    for (const [x, t] of [[340, 1.3], [660, 1.3], [500, 1.9], [395, 2.4], [605, 2.4], [455, 3.1], [545, 3.1], [500, 3.9], [420, 4.4], [580, 4.4]]) {
      const c = randomConfig(null, [], pol, seed += 37); c.bg = { id: null }; c.acc.pet = null; c.acc.float = null; c.acc.back = null;
      far.push({ c, x, y: 440 - t * 62, k: .84 * Math.pow(.77, t), fade: 1 - t * .17, z: -t, pose: ['hip', 'wave', 'lean', 'hips', null][(seed >> 2) % 5] });
    }
    far.sort((a, b) => a.z - b.z);
    const back = far.map((f, i) => { const w = W0 * f.k, hh = H0 * f.k;
      return `<div style="position:absolute;left:${f.x - w / 2}px;top:${f.y - hh}px;width:${w}px;height:${hh}px;z-index:${f.z};filter:brightness(${.55 + f.fade * .45}) saturate(${.5 + f.fade * .5}) blur(${(1 - f.fade) * 1.4}px)">${avatarSvg(f.c, { view: 'full', tall: true, pose: f.pose }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`; }).join('');
    const h = crew.map((c, i) => { const [x, y, k, z] = POS[i], w = W0 * k, hh = H0 * k;
      return `<div style="position:absolute;left:${x - w / 2}px;top:${y - hh}px;width:${w}px;height:${hh}px;z-index:${z}">${avatarSvg(c, { view: 'full', tall: true, pose: POSE[i] }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`; }).join('');
    document.body.innerHTML = `<div id="crew" style="position:relative;width:1000px;height:540px">${back}${h}</div>`;
    document.body.style.cssText = 'margin:0;background:transparent'; document.documentElement.style.background = 'transparent';
  });
  await p.waitForTimeout(400);
  await p.locator('#crew').screenshot({ path: OUT, omitBackground: true });
  await b.close();
})();
