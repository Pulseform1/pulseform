// The home page banner picture: avatars made with the creator, lined up like bowling pins (two at the back on each side, two in
// the middle, two side by side in front, and ten more fading into the distance behind), as one transparent picture. Run after building: node pulsebox/avatar-studio/site/crew.cjs [out.png]
const { chromium } = require('playwright');
const OUT = process.argv[2] || require('path').resolve(__dirname, 'media/avatar-crew.png');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  await p.goto('file://' + require('path').resolve(__dirname, '../../private-builds/avatar-studio.html') + '?full=1'); await p.waitForFunction(() => window.AV_READY);
  /* the two leads look like the owner and their friend (custom hair and faces, see likeness.cjs) */
  /* the two in front are drawn by hand (leads.cjs); everyone else is made with the creator */
  await p.evaluate(`window.leadSvg = ${require('./leads.cjs').toString()}`);
  const LK = require('./likeness.cjs');
  await p.evaluate(`(${LK.toString()})(); window.__F = { me: ${LK.faces.me.toString().replace(/^me/, 'function')}, friend: ${LK.faces.friend.toString().replace(/^friend/, 'function')} };`);
  if (process.argv[3] === 'bg') {
    /* the crowd behind the words: the same sizes, spacing and haze as the crowd behind the two in suits, so it reads as one crowd
       running across the whole banner (sizes match the lineup picture as it shows on the page, about 0.675 of its own size) */
    await p.evaluate(() => {
      const pol = { owned: allIds(), disabled: new Set() }; let seed = 9100, h = '';
      /* scattered at random, not in rows: more people the further back, each smaller the further away (from a step behind the front row) */
      /* like the people beside the two in suits, only further back: loose rows that shrink slowly, each row's feet a little higher (same ground) */
      let rs = 77; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
      const ppl = [];
      for (let row = 0; row < 9; row++) for (let x = rnd() * 40 - 20; x < 780; ) {
        const t = 1.6 + row * .7 + rnd() * .45, k = .82 * Math.pow(.86, t) * .675, w = 230 * k;
        seed += 41; ppl.push({ t, k, x: x + (rnd() - .5) * w * .5, y: 404 - (530 - (470 - t * 32)) * .675 + (rnd() - .5) * 3, seed });
        x += w * (.55 + rnd() * .5);
      }
      ppl.sort((a, b) => b.t - a.t);
      for (const f of ppl) {
        const c = randomConfig(null, [], pol, f.seed); c.bg = { id: null }; c.acc.pet = null; c.acc.float = null; c.acc.back = null;
        const w = 230 * f.k, hh = 410 * f.k, fade = Math.max(.35, 1 - f.t * .08);
        h += `<div style="position:absolute;left:${f.x - w / 2}px;top:${f.y - hh}px;width:${w}px;height:${hh}px;filter:brightness(${.55 + fade * .45}) saturate(${.5 + fade * .5}) blur(${(1 - fade) * 1.4}px)">${avatarSvg(c, { view: 'full', tall: true, pose: ['hip', 'wave', 'lean', 'hips', null][(f.seed >> 2) % 5] }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`;
      }
      document.body.innerHTML = `<div id="crew" style="position:relative;width:760px;height:400px;overflow:hidden">${h}</div>`;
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
      /* front and centre, side by side: the two of you in the all-black suit with the Pulsebox mark, athletic, drawn with a V-shaped fit (broad shoulders, narrow waist) */
      mk(c => { applyGender(c, 'boy'); window.__F.me(c); c.body.build = 'athletic'; dress(c, ['suit-black', '#1a1d23', '#1a1d23'], ['suit-black-trousers', '#1a1d23'], ['suit-black-shoes', '#1a1d23', '#1a1d23']); }),
      mk(c => { applyGender(c, 'boy'); window.__F.friend(c); c.body.build = 'athletic'; dress(c, ['suit-black', '#1a1d23', '#1a1d23'], ['suit-black-trousers', '#1a1d23'], ['suit-black-shoes', '#1a1d23', '#1a1d23']); }),
    ];
    /* positions (centre x, feet y, scale, layer): back row high and small, the front one big */
    const POS = [[128, 470, .82, 1], [872, 470, .82, 1], [262, 500, .9, 2], [738, 500, .9, 2], [402, 532, 1.08, 3], [598, 532, 1.08, 4]];   /* the front row is the biggest, then everyone shrinks with distance */
    /* the four beside you are part of the crowd now: same haze as its front row, so only the two of you stand out */
    const HAZE = 'filter:brightness(.8) saturate(.8) blur(.25px)';
    const W0 = 230, H0 = 410;
    /* each one poses: hand on hip, wave, hands on hips, a lean; the two in front: one fixing his tie with both hands, one checking his iced-out watch */
    const POSE = ['hip', 'wave', 'lean', 'hips', 'tie', 'watch'];
    /* the crowd behind the front row: people like the ones beside the two in suits, in loose uneven rows that shrink slowly with distance */
    const pol = { owned: allIds(), disabled: new Set() }, far = [];
    let seed = 4100, rs = 31; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
    for (let row = 0; row < 7; row++) for (let x = 10 + rnd() * 60; x < 990; ) {
      const t = 1.2 + row * .75 + rnd() * .45, k = .82 * Math.pow(.86, t), w = W0 * k;
      const c = randomConfig(null, [], pol, seed += 37); c.bg = { id: null }; c.acc.pet = null; c.acc.float = null; c.acc.back = null;
      far.push({ c, x: x + (rnd() - .5) * w * .5, y: 470 - t * 32 + (rnd() - .5) * 4, k, fade: Math.max(.35, 1 - t * .08), z: -t, pose: ['hip', 'wave', 'lean', 'hips', null][(seed >> 2) % 5] });
      x += w * (.5 + rnd() * .55);
    }
    far.sort((a, b) => a.z - b.z);   /* the farthest first, so nearer people stand in front */
    const back = far.map((f, i) => { const w = W0 * f.k, hh = H0 * f.k;
      return `<div style="position:absolute;left:${f.x - w / 2}px;top:${f.y - hh}px;width:${w}px;height:${hh}px;z-index:${f.z};filter:brightness(${.45 + f.fade * .4}) saturate(${.45 + f.fade * .4}) blur(${(1 - f.fade) * 1.2}px)">${avatarSvg(f.c, { view: 'full', tall: true, pose: f.pose }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`; }).join('');
    const h = crew.map((c, i) => { const [x, y, k, z] = POS[i], w = W0 * k, hh = H0 * k;
      if (i >= 4) return `<div style="position:absolute;left:${x - w / 2}px;top:${y - hh}px;width:${w}px;height:${hh}px;z-index:${z}">${window.leadSvg(i === 4 ? 'me' : 'friend').replace('<svg', `<svg width="${w}" height="${hh}" preserveAspectRatio="xMidYMax meet"`)}</div>`;
      return `<div style="position:absolute;left:${x - w / 2}px;top:${y - hh}px;width:${w}px;height:${hh}px;z-index:${z};${i < 4 ? HAZE : ''}">${avatarSvg(c, { view: 'full', tall: true, pose: POSE[i], fit: i >= 4 ? 1.2 : 0 }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`; }).join('');
    document.body.innerHTML = `<div id="crew" style="position:relative;width:1000px;height:540px">${back}${h}</div>`;
    document.body.style.cssText = 'margin:0;background:transparent'; document.documentElement.style.background = 'transparent';
  });
  await p.waitForTimeout(400);
  await p.locator('#crew').screenshot({ path: OUT, omitBackground: true });
  await b.close();
})();
