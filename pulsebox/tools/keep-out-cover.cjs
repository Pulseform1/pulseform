// Paints the Keep Out! cover (public/media/keep-out-cover.jpg, 600x600) from the game's own sprites: a staged scene drawn
// at 200x200 and blown up three times, then the title on top. Run after python3 tools/build-games.py keep-out.
//   node tools/keep-out-cover.cjs [out.jpg]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), PAGE = 'file://' + path.join(ROOT, 'public/games/keep-out.html'), OUT = process.argv[2] || path.join(ROOT, 'public/media/keep-out-cover.jpg');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 700, height: 700 } }); await p.goto(PAGE + '?demo'); await p.waitForTimeout(2500);
  await p.evaluate(() => document.fonts.load('78px "Press Start 2P"'));
  const jpg = await p.evaluate(() => {
    makeArt(); const A = ART, W = 200, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), px = PX(g), r = rng32(77); g.imageSmoothingEnabled = false;
    const GY = 156;
    // sky: a warm evening, banded like pixel art
    const sky = ['#2a1850', '#3e1f66', '#5a2a78', '#7e3a82', '#a64e7e', '#cc6a74', '#e88a6a', '#f6ae6a', '#fcd08a'];
    sky.forEach((col, i) => px.r(0, i * 14, W, 14, col));
    for (let i = 0; i < 40; i++) px.p(r() * W, r() * 50, r() < .4 ? '#fff' : '#c8b8f0');
    px.d(46, 104, 16, '#ffe9a8').d(46, 104, 13, '#fff6d0');
    g.drawImage(A.cloudS[1], 8, 66); g.drawImage(A.cloudS[0], 120, 54); g.drawImage(A.cloudS[0], 70, 84);
    for (let x = 0; x < W; x++) { const h = 30 + Math.sin(x * .05 + 1) * 12 + Math.sin(x * .13) * 4; px.r(x, GY - h, 1, h, '#7a3a72'); }
    for (let x = 0; x < W; x++) { const h = 14 + Math.sin(x * .08 + 2) * 7 + Math.sin(x * .2) * 2; px.r(x, GY - h, 1, h, '#5a2a5e'); }
    // the ground, with a pit full of water
    const ts = tileSet(TOWERS[9]); for (let x = 0; x < W; x += 16) { if (x === 64) continue; g.drawImage(ts.grass, x, GY); g.drawImage(ts.dirt, x, GY + 16); g.drawImage(ts.dirt, x, GY + 32); }
    g.drawImage(ts.wall, 64, GY); g.drawImage(ts.wall, 64, GY + 16); px.r(64, GY + 18, 16, 30, '#2a7ad0').r(66, GY + 18, 6, 1, '#bfe8ff').r(73, GY + 21, 4, 1, '#bfe8ff').r(64, GY, 1, 48, INK).r(79, GY, 1, 48, INK);
    for (let i = 0; i < 3; i++) g.drawImage(A.pile, 64, GY + 12 - i * 3);
    // the tower on the right, and a very cross wizard
    for (let y = 60; y < GY; y += 16) for (let x = 150; x < W; x += 16) g.drawImage(A.tower, x, y);
    for (let i = 0; i < 4; i++) px.r(150 + i * 14, 52, 9, 8, '#5a4a78').r(150 + i * 14, 52, 9, 1, '#7a6a9a').r(150 + i * 14, 51, 9, 1, INK).r(150 + i * 14, 52, 1, 8, INK).r(158 + i * 14, 52, 1, 8, INK);
    px.r(149, 60, 1, GY - 60, INK); g.drawImage(A.door, 160, GY - 27); g.drawImage(A.sign, 180, GY - 30);
    px.r(158, 74, 28, 22, INK).r(160, 76, 24, 20, '#ffd88a');
    const wz = wizardSprite({ name: 'cover', c: ['#8a5cff', '#ffd23f'] }, true); g.drawImage(wz, 158, 48, 30, 39);
    // traps: a spike ball and a saw in the air, spikes and a spring on the road, bricks
    g.drawImage(A.ball, 98, 94); g.save(); g.translate(126, 118); g.rotate(.4); g.drawImage(A.saw, -10, -10); g.restore(); px.l(108, 118, 146, 118, 'rgba(28,20,38,.5)');
    g.drawImage(A.spikes, 110, GY - 7); g.drawImage(A.spikes, 126, GY - 7); g.drawImage(A.spring[1], 88, GY - 11);
    for (let i = 0; i < 2; i++) g.drawImage(A.brick, 134, GY - 16 - i * 16); g.drawImage(A.spikes, 134, GY - 39);
    // the horde: running in from the left, one leaping the pit, two flung by the spring
    const hero = (k, pose, x, y, rot, s = 1) => { const im = A.hero[k][pose]; g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(im, -7 * s, -18 * s, 14 * s, 18 * s); g.restore(); };
    hero('shield', 1, 58, GY + 1); g.drawImage(A.shield, 62, GY - 12); hero('jumper', 3, 70, GY - 22);
    hero('thief', 3, 96, 92, 2.2); hero('walker', 3, 120, 86, -2.6); hero('runner', 3, 86, 74, 1.1);
    hero('climber', 0, 112, GY + 1); hero('builder', 4, 128, GY + 1);
    // stars and hats where heroes popped
    [[100, 88], [130, 104], [80, 70], [112, 76], [92, 104]].forEach(([x, y]) => g.drawImage(A.star, x, y));
    px.t(140, 82, 8, 7, '#3f9a4a').r(138, 82, 12, 2, '#3f9a4a'); px.t(66, 98, 8, 7, '#ff8a3a').r(64, 98, 12, 2, '#ff8a3a');
    for (let i = 0; i < 6; i++) g.drawImage(A.coin, 58 + i * 12 + (i % 2) * 4, 66 + (i * 37 % 16));
    // the boot, coming down on the front of the horde
    const bx = 6, by = GY - 47; for (let y = by - 12; y > -12; y -= 12) g.drawImage(A.leg, bx + 9, y, 21, 12); g.drawImage(A.boot, bx, by, 45, 45);
    g.save(); g.translate(30, GY + 1); g.scale(1.3, .35); g.drawImage(A.hero.runner[1], -7, -18); g.restore(); [[2, GY - 10], [48, GY - 14], [24, GY - 22]].forEach(([x, y]) => g.drawImage(A.star, x, y));
    px.r(bx + 46, GY - 2, 4, 1, '#e8e0d0').r(bx + 50, GY - 5, 3, 1, '#e8e0d0').r(1, GY - 3, 3, 1, '#e8e0d0');
    for (let i = 0; i < 4; i++) px.r(bx + 2 + i * 13, by - 20 - (i % 2) * 6, 1, 14, 'rgba(255,255,255,.75)');
    // blow it up three times with hard edges, then the title
    const o = document.createElement('canvas'); o.width = o.height = 600; const G = o.getContext('2d'); G.imageSmoothingEnabled = false; G.drawImage(c, 0, 0, 600, 600);
    const band = G.createLinearGradient(0, 0, 0, 200); band.addColorStop(0, 'rgba(22,16,42,.85)'); band.addColorStop(1, 'rgba(22,16,42,0)'); G.fillStyle = band; G.fillRect(0, 0, 600, 200);
    const title = (s, x, y, n, col, edge) => { G.font = `${n}px "Press Start 2P", monospace`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillStyle = INK; const e = edge || 6;
      for (let dx = -e; dx <= e; dx += 3) for (let dy = -e; dy <= e + 6; dy += 3) G.fillText(s, x + dx, y + dy); G.fillStyle = col; G.fillText(s, x, y); };
    title('KEEP', 300, 62, 78, '#ffd23f', 7); title('OUT!', 300, 148, 78, '#ffd23f', 7);
    G.font = '78px "Press Start 2P", monospace'; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillStyle = '#fff6c0'; G.save(); G.beginPath(); G.rect(0, 30, 600, 14); G.rect(0, 116, 600, 14); G.clip(); G.fillText('KEEP', 300, 62); G.fillText('OUT!', 300, 148); G.restore();
    title('STOMP THE HORDE!', 300, 568, 22, '#ffffff', 4);
    return o.toDataURL('image/jpeg', .93);
  });
  fs.writeFileSync(OUT, Buffer.from(jpg.split(',')[1], 'base64')); console.log(OUT, fs.statSync(OUT).size); await b.close();
})();
