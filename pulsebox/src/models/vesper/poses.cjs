// node poses.cjs crew.html out.jpg [who]   everyone caught in the middle of their moves: look for tearing, and for limbs through cloth
const { chromium } = require('playwright'), fs = require('fs');
const P = (process.env.POSES || 'stance:.8:.5 fists:1.9:.6 rush:1.9:-.5 steal:.45:.5 guard:.8:.4 hurt:.3:.4 fallen:2:.6 drink:.8:.3 leap:.75:.5 stance:.8:2.6').split(' ').map(s => s.split(':'));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1200, height: 480 } });
  p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 600)));
  await p.addInitScript(() => { window.STILL = 1; }); await p.goto('file://' + process.argv[2]); await p.waitForFunction(() => window.V, null, { timeout: 60000 });
  const u = await p.evaluate(P => {
    for (const i of ['n', 'v', 'b']) document.getElementById(i).style.display = 'none';
    const C = V.CAST, W = 1200, H = 480, k = document.createElement('canvas'); k.width = W * 2; k.height = H * Math.ceil(P.length / 2); const g = k.getContext('2d');
    P.forEach(([mv, t, a], i) => {
      C.forEach((c, q) => { c.stand((q - 1.5) * 1.15, 0, +a); c.body.play('stance'); }); for (let q = 0; q < 16; q++) V.advance(1 / 30);
      C.forEach(c => c.body.play(mv)); for (let q = 0; q < +t * 60; q++) V.advance(1 / 60);
      V.cam.fov = 21; V.cam.updateProjectionMatrix(); V.ctl.target.set(0, .95, 0); V.ctl.maxDistance = 30; V.cam.position.set(0, 1.3, 6.4); V.draw(); g.drawImage(document.getElementById('c'), i % 2 * W, Math.floor(i / 2) * H, W, H);
    });
    return k.toDataURL('image/jpeg', .9);
  }, P);
  fs.writeFileSync(process.argv[3], Buffer.from(u.split(',')[1], 'base64')); await b.close();
})();
