// The home page banner picture, as ONE scene: a wide crowd of avatars made with the creator, in loose uneven rows that get
// slowly smaller and hazier with distance, and the two site owners in all-black suits (LEADS below, drawn by the creator like
// everyone else) standing in front on the
// right (the words sit on the left). Transparent background; the banner's own colours show through.
// Run after building the creator:  node pulsebox/avatar-studio/site/crew.cjs [out.png]
const { chromium } = require('playwright');
const OUT = process.argv[2] || require('path').resolve(__dirname, 'media/avatar-crew.png');
const W = 1800, H = 620;   /* about the banner's shape (2.9 : 1) */
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
  await p.goto('file://' + require('path').resolve(__dirname, '../../private-builds/avatar-studio.html') + '?full=1'); await p.waitForFunction(() => window.AV_READY);
  /* the two in front: hud da creator (left) and PhilioTHeGOAT (right, the same as their own avatar) */
  const suit = { top: { id: 'suit-black', c1: '#1a1d23', c2: '#1a1d23' }, bottom: { id: 'suit-black-trousers', c1: '#1a1d23' }, shoes: { id: 'suit-black-shoes', c1: '#1a1d23' }, hat: { id: 'none' }, watch: { id: 'none' }, neck: 'none', gender: 'boy', height: 'average' };
  const face = o => Object.assign({ shape: 'oval', eyes: 'almond', eyeColor: '#6b4a2e', brows: 'straight', mouth: 'neutral', freckles: 0, eyeScale: 1, eyeDX: 18, eyeTilt: 0, mouthScale: 1, beard: 'none', detail: 'none' }, o);
  const LEADS = {
    hud: Object.assign({}, suit, { skin: '#e3a97c', build: 'athletic', pose: 'tie', face: face({ mouth: 'smirk', sparkle: true }), hair: { id: 'textured-crop', c1: '#86643f', c2: '#ead7a6' }, acc: { eyes: { id: 'shades-agent' }, wrist: { id: 'watch-iced', side: 'L' } } }),
    philio: Object.assign({}, suit, { skin: '#dca06f', build: 'sturdy', pose: 'watch', face: face({ shape: 'angular', mouthScale: .86 }), hair: { id: 'messy', c1: '#3f2b20' }, acc: { eyes: { id: 'shades-agent' }, ear: { id: 'ear-cuff' }, neck: { id: 'lanyard', c1: '#c6ff3d', c2: '#9aa2ad' }, wrist: { id: 'watch-iced', side: 'R' } } }),
  };
  await p.evaluate(L => { window.leadSvg = who => AV2.av2Svg(L[who]).replace('viewBox="0 0 300 590"', 'viewBox="0 0 300 560"'); }, LEADS);
  await p.evaluate(([W, H]) => {
    const W0 = 230, H0 = 410;   /* an avatar's box at scale 1 */
    const pol = { owned: allIds(), disabled: new Set() };
    let rs = 2024, seed = 4100; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
    /* the crowd: loose rows across the whole width; each row a step further back is a little smaller, a little higher (the same
       flat ground seen from the front) and a little hazier; people are spaced unevenly and nudged so nothing lines up */
    const ppl = [];
    for (let row = 0; row < 10; row++) for (let x = -40 + rnd() * 70; x < W + 40; ) {
      const t = row * .72 + rnd() * .45, k = .78 * Math.pow(.86, t), w = W0 * k;
      const c = randomConfig(null, [], pol, seed += 37); c.bg = { id: null }; c.acc.pet = null; c.acc.float = null; c.acc.back = null;
      ppl.push({ c, x: x + (rnd() - .5) * w * .5, y: 520 - t * 30 + (rnd() - .5) * 4, k, t, pose: ['hip', 'wave', 'lean', 'hips', null, null][(seed >> 2) % 6] });
      x += w * (.5 + rnd() * .55);
    }
    ppl.sort((a, b) => b.t - a.t);   /* the farthest first, so nearer people stand in front */
    let h = ppl.map(f => { const w = W0 * f.k, hh = H0 * f.k, fade = Math.max(.35, 1 - f.t * .07);
      return `<div style="position:absolute;left:${f.x - w / 2}px;top:${f.y - hh}px;width:${w}px;height:${hh}px;filter:brightness(${.42 + fade * .4}) saturate(${.45 + fade * .4}) blur(${(1 - fade) * 1.1}px)">${avatarSvg(f.c, { view: 'full', tall: true, pose: f.pose }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`; }).join('');
    /* a few people close around the two of you: just beside and behind, a little smaller than you, bigger than the crowd */
    const near = [[1072, 590, .97, 'hip'], [1672, 586, .97, 'wave'], [1150, 562, .91, 'hips'], [1370, 548, .87, null], [1590, 560, .91, 'lean']];
    near.sort((a, b) => a[1] - b[1]).forEach(([x, feet, k, pose]) => {
      const c = randomConfig(null, [], pol, seed += 53); c.bg = { id: null }; c.acc.pet = null; c.acc.float = null; c.acc.back = null; c.hat = { id: null, c1: null, c2: null };
      const w = W0 * k, hh = H0 * k;
      h += `<div style="position:absolute;left:${x - w / 2}px;top:${feet - hh}px;width:${w}px;height:${hh}px;filter:brightness(.92) saturate(.92)">${avatarSvg(c, { view: 'full', tall: true, pose }).replace('<svg', `<svg width="${w}" height="${hh}"`)}</div>`;
    });
    /* the two of you, in front on the right: bright, sharp and the biggest */
    for (const [x, who] of [[1262, 'hud'], [1478, 'philio']]) { const k = 1.16, w = W0 * k, hh = H0 * k;
      h += `<div style="position:absolute;left:${x - w / 2}px;top:${H - 8 - hh}px;width:${w}px;height:${hh}px">${window.leadSvg(who).replace('<svg', `<svg width="${w}" height="${hh}" preserveAspectRatio="xMidYMax meet"`)}</div>`; }
    document.body.innerHTML = `<div id="crew" style="position:relative;width:${W}px;height:${H}px;overflow:hidden">${h}</div>`;
    document.body.style.cssText = 'margin:0;background:transparent'; document.documentElement.style.background = 'transparent';
  }, [W, H]);
  await p.waitForTimeout(400);
  await p.locator('#crew').screenshot({ path: OUT, omitBackground: true });
  await b.close();
})();
