// A lineup of avatars made with the creator, as one transparent PNG for the home page banner
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 2 });
  await p.goto('file:///home/user/pulseform/pulsebox/private-builds/avatar-studio.html?full=1'); await p.waitForFunction(() => window.AV_READY);
  await p.evaluate(() => {
    const mk = f => { const c = defaultConfig(); f(c); return c; };
    const list = [
      mk(c => { applyGender(c, 'girl'); c.skin = 's05'; applyPick(c, 'hair', 'space-buns'); c.hair.c1 = '#ff8fc4'; applyOutfit(c, outfitOf('blush-sweats')); c.face.expr = 'joyful'; }),
      mk(c => { applyGender(c, 'boy'); c.skin = 's17'; applyPick(c, 'hair', 'high-top'); applyOutfit(c, outfitOf('varsity-look')); c.face.expr = 'confident'; }),
      mk(c => { applyGender(c, 'girl'); c.skin = 's11'; applyPick(c, 'hair', 'box-braids'); applyOutfit(c, outfitOf('street-black')); c.face.expr = 'happy'; c.acc.eyes = { id: (AV.items.acc.find(a => a.slot === 'eyes') || {}).id }; }),
      mk(c => { applyGender(c, 'boy'); c.skin = 's03'; applyPick(c, 'hair', 'textured-crop'); applyOutfit(c, outfitOf('puffer-shorts')); c.face.expr = 'excited'; }),
      mk(c => { applyGender(c, 'girl'); c.skin = 's21'; applyPick(c, 'hair', 'afro-puffs'); applyOutfit(c, outfitOf('navy-track')); c.face.expr = 'laughing'; }),
    ];
    for (const c of list) { for (const k of Object.keys(c.acc)) if (c.acc[k] && !c.acc[k].id) c.acc[k] = null; c.bg = { id: null }; }
    const h = list.map((c, i) => `<div style="width:210px;height:380px;margin:0 -26px;position:relative;z-index:${[2, 3, 5, 3, 2][i]};transform:translateY(${[18, 6, 0, 6, 18][i]}px) scale(${[.9, .96, 1.04, .96, .9][i]})">${avatarSvg(c, { view: 'full', tall: true }).replace('<svg', '<svg width="210" height="380"')}</div>`).join('');
    document.body.innerHTML = `<div id="crew" style="display:inline-flex;align-items:flex-end;padding:20px 40px 10px">${h}</div>`;
    document.body.style.background = 'transparent'; document.documentElement.style.background = 'transparent';
  });
  await p.waitForTimeout(400);
  await p.locator('#crew').screenshot({ path: '/tmp/claude-0/s/533474443866/scratchpad/sitepv/media/avatar-crew.png', omitBackground: true });
  await b.close();
})();
