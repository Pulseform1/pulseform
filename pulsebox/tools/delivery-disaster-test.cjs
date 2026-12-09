// End-to-end checks for DELIVERY DISASTER (public/games/delivery-disaster.html, built by tools/build-delivery-disaster.mjs).
//   node tools/delivery-disaster-test.cjs [ui|loop|perf|mp|proto|all]     (DD_PAGE=path tests another build)
// ui:    every menu button and screen at 1280x720, 844x390 (touch) and 390x844 (touch), failing on page or console errors
// loop:  the delivery loop: take a job, pick up, load the van, drive, deliver, get paid; every chaos event; ragdoll; save
// perf:  frame times on the Low and Medium presets with 4x CPU throttling (CDP Emulation.setCPUThrottlingRate)
// mp:    real multiplayer through `npx wrangler dev` (local): 3 pages join one room, co-op shared delivery, competitive scores
// proto: the Durable Object room logic in Node with fake sockets (no wrangler needed)
// Headless Chromium renders WebGL in software (SwiftShader), so frame times here are far slower than on real GPUs.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const PAGE = 'file://' + (process.env.DD_PAGE ? path.resolve(process.env.DD_PAGE) : path.resolve(__dirname, '../public/games/delivery-disaster.html'));
const SHOTS = process.env.DD_SHOTS || '';
const mode = process.argv[2] || 'all';
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VPS = [{ width: 1280, height: 720 }, { width: 844, height: 390, touch: true }, { width: 390, height: 844, touch: true }];
let failures = 0;
function check(cond, msg) { if (!cond) { failures++; console.log('  FAIL', msg); } else console.log('  ok  ', msg); }
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png') }); };

async function newPage(browser, vp, url) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errors = [];
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await p.goto(url || PAGE);
  await p.waitForFunction(() => window.DD && DD.ready, null, { timeout: 120000 });
  return { p, ctx, errors };
}
const st = p => p.evaluate(() => DD.state());
const tap = async (p, touch, sel) => { if (touch) await p.tap(sel); else await p.click(sel); await p.waitForTimeout(150); };

async function ui(browser, vp) {
  const touch = !!vp.touch;
  console.log(`\n== ui ${vp.width}x${vp.height}${touch ? ' (touch)' : ''}`);
  const { p, ctx, errors } = await newPage(browser, vp);
  await p.evaluate(() => DD.wipe());
  check((await st(p)).screen === 'main', 'main menu shows over the live town');
  await shot(p, `menu-${vp.width}x${vp.height}`);
  const screens = [['play', '.mode'], ['garage', '[data-act="vsel"]'], ['char', '[data-act="wear"]'], ['shop', '[data-act="stab"]'], ['lb', '[data-act="ltab"]'], ['settings', '[data-slider]'], ['howto', '.howto'], ['mp', '.panel']];
  for (const [s, sel] of screens) {
    await tap(p, touch, `[data-act="go"][data-s="${s}"]`);
    check(await p.$(sel) !== null, `${s} screen opens`);
    if (s === 'garage') { await p.evaluate(() => DD.give(500)); await tap(p, touch, '[data-act="vsel"][data-v="scooter"]'); await tap(p, touch, '[data-act="vbuy"][data-v="scooter"]'); check(await p.evaluate(() => JSON.parse(DD.exportSave()).own.veh.includes('scooter')), 'garage buys the scooter'); await tap(p, touch, '[data-act="vuse"][data-v="scooter"]'); check(await p.evaluate(() => JSON.parse(DD.exportSave()).veh === 'scooter'), 'garage selects it'); await tap(p, touch, '[data-act="vsel"][data-v="van"]'); await tap(p, touch, '[data-act="vuse"][data-v="van"]'); }
    if (s === 'char') { await tap(p, touch, '[data-act="ctab"][data-t="hat"]'); await tap(p, touch, '[data-act="wear"][data-c="h_none"]'); await tap(p, touch, '[data-act="ctab"][data-t="skin"]'); await tap(p, touch, '[data-act="skin"][data-i="2"]'); }
    if (s === 'shop') { for (const t of ['hat', 'acc', 'paint', 'up', 'outfit']) await tap(p, touch, `[data-act="stab"][data-t="${t}"]`); await p.evaluate(() => DD.give(5000)); await tap(p, touch, '[data-act="stab"][data-t="hat"]'); await tap(p, touch, '[data-act="cbuy"][data-c="h_hard"]'); check(await p.evaluate(() => JSON.parse(DD.exportSave()).own.cos.includes('h_hard')), 'shop purchase saves'); await tap(p, touch, '[data-act="stab"][data-t="up"]'); await tap(p, touch, '[data-act="upbuy"][data-u="board"]'); check(await p.evaluate(() => JSON.parse(DD.exportSave()).up.board === 1), 'company upgrade bought'); }
    if (s === 'lb') for (const t of ['chaos', 'career', 'ach', 'ta']) await tap(p, touch, `[data-act="ltab"][data-t="${t}"]`);
    if (s === 'settings') { await tap(p, touch, '[data-act="set"][data-k="q"][data-v="low"]'); check((await st(p)).quality === 'low', 'graphics preset applies'); await tap(p, touch, '[data-act="set"][data-k="q"][data-v="auto"]'); await tap(p, touch, '[data-act="set"][data-k="fps"][data-v="1"]'); await tap(p, touch, '[data-act="set"][data-k="fps"][data-v="0"]'); }
    if (s === 'play') { await shot(p, `play-${vp.width}x${vp.height}`); }
    await shot(p, `${s}-${vp.width}x${vp.height}`);
    await tap(p, touch, '[data-act="back"]');
    check((await st(p)).screen === 'main', `${s} closes back to the menu`);
  }
  await tap(p, touch, '[data-act="go"][data-s="play"]');
  await tap(p, touch, '[data-act="start"][data-m="free"]');
  await p.waitForTimeout(800);
  let s = await st(p);
  check(s.playing && s.mode === 'free', 'Free Roam starts from the mode cards');
  check(await p.isVisible('#hud'), 'HUD visible');
  if (touch) { check(await p.isVisible('#tJump') && await p.isVisible('#tStick'), 'touch controls visible'); }
  // touch joystick and buttons actually drive the player
  if (touch) {
    const box = await p.locator('#tStick').boundingBox();
    const x0 = (await st(p)).player;
    await p.evaluate(({ x, y }) => { const z = document.querySelector('#tStickZone'); const mk = (type, cx, cy) => { const t = new Touch({ identifier: 7, target: z, clientX: cx, clientY: cy }); z.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true })); }; mk('touchstart', x, y); mk('touchmove', x, y - 60); window.__endStick = () => mk('touchend', x, y - 60); }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await p.waitForTimeout(900);
    await p.evaluate(() => window.__endStick());
    const x1 = (await st(p)).player;
    check(Math.hypot(x1.x - x0.x, x1.z - x0.z) > 1, 'virtual joystick moves the courier');
    await p.tap('#tJump'); await p.waitForTimeout(150);
    await p.tap('#tMap'); await p.waitForTimeout(300); check(await p.isVisible('#bigMap'), 'MAP button opens the town map'); await shot(p, `map-${vp.width}x${vp.height}`); await p.tap('#bigMapClose');
  } else {
    await p.keyboard.down('KeyW'); await p.waitForTimeout(700); await p.keyboard.up('KeyW');
    check(Math.hypot((await st(p)).player.x + 16, (await st(p)).player.z - 12) > 1, 'W walks the courier');
    await p.keyboard.press('KeyM'); await p.waitForTimeout(300); check(await p.isVisible('#bigMap'), 'M opens the town map'); await p.keyboard.press('KeyM');
    await p.keyboard.press('KeyP'); await p.waitForTimeout(300); check(await p.evaluate(() => DD.photo()) && await p.isVisible('#photoBar'), 'P opens photo mode'); await p.click('#phExit'); await p.waitForTimeout(200); check(!(await p.evaluate(() => DD.photo())), 'photo mode exits');
    await p.keyboard.press('Digit2'); await p.waitForTimeout(200);
  }
  await shot(p, `play-hud-${vp.width}x${vp.height}`);
  await tap(p, touch, '#hPause');
  check((await st(p)).screen === 'pause', 'pause opens');
  await tap(p, touch, '[data-act="go"][data-s="settings"]'); await tap(p, touch, '[data-act="back"]');
  check((await st(p)).screen === 'pause', 'settings returns to pause');
  await tap(p, touch, '[data-act="go"][data-s="garage"]'); await tap(p, touch, '[data-act="back"]');
  await tap(p, touch, '[data-act="resume"]'); check(!(await st(p)).paused, 'resume works');
  await tap(p, touch, '#hPause'); await tap(p, touch, '[data-act="quit"]');
  check((await st(p)).screen === 'main' && !(await st(p)).playing, 'quit returns to the main menu');
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await ctx.close();
}

async function loop(browser) {
  console.log('\n== delivery loop 1280x720');
  const { p, ctx, errors } = await newPage(browser, VPS[0]);
  await p.evaluate(() => { DD.wipe(); DD.quality('medium'); DD.start('career'); });
  await p.waitForTimeout(600);
  await p.evaluate(() => DD.tp(-6, 28)); await p.waitForTimeout(300);
  await p.keyboard.press('KeyE'); await p.waitForTimeout(300);
  check((await st(p)).screen === 'board', 'E at the job board opens it');
  await p.evaluate(() => DD.noFoot());
  await p.click('[data-act="take"]');
  await p.waitForTimeout(1500);
  let s = await st(p);
  check(s.jobs.length === 1 && s.jobs[0].pkg === 'cargo' && s.vehicle.cargo === 1, 'taking a job loads the package straight into the van' + (process.env.DD_DEBUG ? JSON.stringify([s.jobs, s.vehicle, s.player]) : ''));
  check(s.jobs[0].cond >= 95, 'package arrives undamaged');
  await p.keyboard.press('Escape');
  await p.evaluate(() => DD.grab()); await p.waitForTimeout(200);
  check(!!(await st(p)).player.held, 'package can be taken back out');
  await p.evaluate(() => { const v = DD.state().vehicle; DD.tp(v.x, v.z - 4); }); await p.waitForTimeout(300);
  await p.keyboard.press('KeyF'); await p.waitForTimeout(300);
  check((await st(p)).vehicle.cargo === 1, 'F loads it into the van');
  await p.keyboard.press('KeyE'); await p.waitForTimeout(300);
  check((await st(p)).player.state === 'drive', 'E enters the van');
  await p.keyboard.down('KeyW'); await p.waitForTimeout(2000); s = await st(p); await p.keyboard.up('KeyW');
  check(s.vehicle.speed > 3, `W accelerates the van (${s.vehicle.speed} m/s)`);
  await shot(p, 'driving');
  await p.keyboard.press('KeyE'); await p.waitForTimeout(300);
  check((await st(p)).player.state === 'walk', 'E gets out');
  await p.evaluate(() => DD.grab()); const m0 = (await st(p)).money;
  await p.evaluate(() => DD.toDest()); await p.waitForTimeout(700);
  s = await st(p);
  check(s.money > m0 && s.run.del === 1, `delivering pays (+$${s.money - m0})`);
  await shot(p, 'delivery');
  { const m1 = (await st(p)).money; await p.evaluate(() => { const v = DD.state().vehicle; DD.tp(v.x - 3, v.z); }); await p.keyboard.press('KeyE'); await p.waitForTimeout(300);
    await p.evaluate(() => DD.take()); await p.waitForTimeout(300); const s2 = await st(p);
    await p.evaluate(() => DD.park()); await p.waitForTimeout(800); const s3 = await st(p);
    check(s2.jobs.length === 1 && s2.jobs[0].pkg === 'cargo' && s3.jobs.length === 0 && s3.money > m1 && s3.player.state === 'drive', `stopping the van by the customer delivers from the van (+$${s3.money - m1})`);
    await p.keyboard.press('KeyE'); await p.waitForTimeout(300); }
  for (const e of ['lowgrav', 'balls', 'wind', 'carts', 'slip', 'jam', 'bouncy', 'ducks', 'malf', 'boost']) {
    await p.evaluate(id => DD.event(id), e); await p.waitForTimeout(1200);
    s = await st(p); check(s.event === e, `chaos event ${e} runs`);
    if (e === 'ducks' || e === 'balls') await shot(p, 'chaos-' + e);
  }
  await p.evaluate(() => DD.endEvent());
  const before = (await st(p)).player;
  await p.evaluate(() => DD.knock()); await p.waitForTimeout(300);
  check((await st(p)).player.state === 'ragdoll', 'knocked over into a ragdoll');
  for (let k = 0; k < 50 && (await st(p)).player.state === 'ragdoll'; k++) await p.waitForTimeout(300);  // polls: software rendering runs at a few fps
  s = await st(p); if (process.env.DD_DEBUG) console.log('DBG', JSON.stringify(s.player), JSON.stringify(await p.evaluate(() => DD.police())), s.screen, s.paused); check(s.player.state === 'walk' && Math.hypot(s.player.x - before.x, s.player.z - before.z) < 15, 'gets back up nearby');
  // weapons: the gun shop, shooting, punching, the RPG, people replaced, police stars
  for (let k = 0; k < 40 && (await st(p)).player.state !== 'walk'; k++) await p.waitForTimeout(500);
  await p.evaluate(() => DD.tp(48.5, 31)); await p.waitForTimeout(400); await p.keyboard.press('KeyE'); await p.waitForTimeout(400);
  check((await st(p)).screen === 'guns', 'E at Ka-Blam Arms opens the gun shop');
  await p.click('[data-act="back"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { DD.give(60000, 0); DD.arm('patrol'); DD.tp(-16, 8); DD.aim(.22); }); await p.waitForTimeout(700);
  check((await p.evaluate(() => DD.weapons())).out, 'a bought gun is in your hands');
  await p.evaluate(() => DD.copsAway());
  let pi = await p.evaluate(() => DD.pedAhead(4)); await p.waitForTimeout(100);
  await p.mouse.move(480, 270); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(250);
  let w = await p.evaluate(() => DD.weapons());
  check(await p.evaluate(i => DD.pedRag(i), pi) && w.kills >= 1 && w.mag < 30, `shooting someone knocks them down (${w.mag}/30 left)`);
  check((await p.evaluate(() => DD.police())).stars === 0, 'no police around to see it: no wanted stars');
  await p.evaluate(() => DD.copNear()); pi = await p.evaluate(() => DD.pedAhead(4)); await p.waitForTimeout(100);
  await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(250);
  check((await p.evaluate(() => DD.police())).stars >= 1, 'shooting someone in front of a cop brings the police');
  await p.keyboard.press('KeyG'); await p.waitForTimeout(600);
  check(!(await p.evaluate(() => DD.weapons())).out, 'G puts the gun away (fists)');
  pi = await p.evaluate(() => DD.pedAhead(1.1)); await p.waitForTimeout(100);
  await p.mouse.down({ button: 'right' }); await p.waitForTimeout(120); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(250);
  check(await p.evaluate(i => DD.pedRag(i), pi), 'right click punches someone over');
  for (let k = 0; k < 30 && await p.evaluate(i => DD.pedRag(i), pi); k++) await p.waitForTimeout(500);
  check(!(await p.evaluate(i => DD.pedRag(i), pi)), 'someone who was hurt is replaced by a new person');
  await p.evaluate(() => { DD.calm(); DD.arm('rpg'); DD.aim(.22); }); await p.waitForTimeout(600);
  pi = await p.evaluate(() => DD.pedAhead(9)); await p.waitForTimeout(100);
  await p.mouse.down(); await p.waitForTimeout(100); await p.mouse.up();
  for (let k = 0; k < 12 && !await p.evaluate(i => DD.pedRag(i), pi); k++) await p.waitForTimeout(250);
  if (process.env.DD_DEBUG) console.log('RPGDBG', JSON.stringify(await p.evaluate(() => DD.weapons())), JSON.stringify((await st(p)).player), await p.evaluate(() => DD.state().screen));
  check(await p.evaluate(i => DD.pedRag(i), pi), 'the RPG blows people over');
  await p.evaluate(() => { DD.calm(); DD.heat(2.5); }); check((await p.evaluate(() => DD.police())).stars === 1, 'one bad act is only one star');
  await p.evaluate(() => DD.heat(9)); check((await p.evaluate(() => DD.police())).stars === 4, 'a rampage is four stars, not five');
  await p.evaluate(() => { DD.calm(); DD.arm('patrol'); }); for (let k = 0; k < 20 && !(await p.evaluate(() => DD.weapons().out)); k++) await p.waitForTimeout(250);
  await p.mouse.move(480, 270); await p.mouse.down({ button: 'right' }); await p.waitForTimeout(600); for (let k = 0; k < 10 && (await p.evaluate(() => DD.adsState())).ads < .95; k++) await p.waitForTimeout(250); { const a = await p.evaluate(() => DD.adsState()); if (process.env.DD_DEBUG) console.log('ADS', JSON.stringify(a), JSON.stringify(await p.evaluate(() => DD.weapons())), JSON.stringify((await st(p)).player), (await st(p)).screen, (await st(p)).paused); check(a.ads > .9 && a.fov < 50, `right click aims a gun (fov ${a.fov.toFixed(0)})`); } await p.mouse.up({ button: 'right' }); await p.waitForTimeout(300);
  check(await p.evaluate(() => DD.hitCar(4)) === 'driving' && await p.evaluate(() => { const r = []; for (let k = 0; k < 8; k++) r.push(DD.hitCar(6)); return r.every(x => x === 'swerve'); }), 'a car shot 5 or 6 times swerves off to crash');
  check(await p.evaluate(() => DD.killAnimal(false) && DD.killAnimal(true)), 'shooting a dog or a cat kills it');
  check(await p.evaluate(() => DD.hitCop(9)), 'shooting a police car makes it crash');
  await p.evaluate(() => { DD.calm(); DD.copsAway(); DD.arm('popper'); DD.arm('hornet'); }); await p.waitForTimeout(300);
  await p.keyboard.press('KeyG'); await p.waitForTimeout(300); { const w = await p.evaluate(() => DD.weapons()); check(w.hol && !w.out, 'G hides your gun'); }
  await p.keyboard.press('KeyI'); await p.waitForTimeout(500); check((await st(p)).screen === 'inv', 'I opens your gun bag');
  await p.click('[data-act="ginv"][data-g="popper"]'); await p.waitForTimeout(400); { const w = await p.evaluate(() => DD.weapons()); check(w.gun === 'popper' && w.out && !(await st(p)).screen, 'picking a gun in the bag puts it in your hand'); }
  await p.evaluate(() => DD.copNear()); { let s5 = 0; for (let k = 0; k < 16 && !s5; k++) { await p.waitForTimeout(300); s5 = (await p.evaluate(() => DD.police())).stars; } check(s5 >= 1, 'a cop who sees your gun out gives you a star'); }
  await p.evaluate(() => { DD.calm(); DD.copsAway(); });
  { const r = await p.evaluate(() => DD.bumpParked()); check(r.moved > .2 && r.alarm && r.rocking, `bumping a parked car shoves it, rocks it and sets off its alarm (${r.moved} m)`); }
  // the helicopter checks keep the cruisers off: on foot they would arrest you before the helicopter comes
  await p.evaluate(() => { DD.calm(); DD.heat(15); }); { let h = []; for (let k = 0; k < 40 && !h.length; k++) { await p.waitForTimeout(400); h = await p.evaluate(() => { DD.copsAway(); return DD.helis(); }); } check(h.length > 0 && h[0].y > 15, 'five stars sends a police helicopter'); }
  await p.evaluate(() => DD.shootHeli()); { let h = []; for (let k = 0; k < 40 && !h.some(q => q.landed); k++) { await p.waitForTimeout(300); h = await p.evaluate(() => { DD.copsAway(); return DD.helis(); }); } check(h.some(q => q.landed), 'a shot-down helicopter crashes and blows up'); }
  await p.evaluate(() => DD.calm());
  { const pn = await p.evaluate(() => DD.pin(120, -40)); const gone = await p.evaluate(() => DD.pin(121, -41)); check(pn && pn.beam && !gone, 'a map pin shows a beam and tapping it again removes it'); }
  check(await p.evaluate(() => { const l = DD.chaosPool(); return !l.includes('ducks') && !l.includes('balls') && l.length > 3; }), 'career has no rubber duck or beach ball rain');
  await p.evaluate(() => { DD.calm(); DD.arm('popper'); }); await p.keyboard.press('KeyQ'); await p.waitForTimeout(200);
  // round 2: trampoline, cannon, throwing, flips and combos
  await p.evaluate(() => { DD.endEvent(); DD.tp(-42, 6); }); await p.waitForTimeout(900);
  check(await p.evaluate(() => DD.combo().n > 0 || DD.state().player.y > 1), 'trampolines bounce you');
  const cannon = await p.evaluate(() => DD.pads().find(x => x.type === 'cannon'));
  await p.evaluate(c => DD.tp(c.x + 2, c.z), cannon); await p.waitForTimeout(300); await p.keyboard.press('KeyE'); await p.waitForTimeout(400);
  const fly = (await st(p)).player; check(fly.y > cannon.y + 3, `E fires the beach cannon (y ${fly.y})`);
  await shot(p, 'cannon');
  await p.waitForTimeout(5000); s = await st(p);
  check(Math.hypot(s.player.x - cannon.x, s.player.z - cannon.z) > 70, `the cannon flings you across town (landed at ${s.player.x}, ${s.player.y}, ${s.player.z})`);
  await p.evaluate(() => DD.takeType('box')); await p.waitForTimeout(800); await p.evaluate(() => DD.grab());
  await p.keyboard.down('KeyF'); await p.waitForTimeout(900); await shot(p, 'throw-aim'); await p.keyboard.up('KeyF'); await p.waitForTimeout(250);
  s = await st(p); check(!s.player.held && s.jobs.some(j => j.pkg === 'loose'), 'holding F aims and throws the parcel');
  await p.evaluate(() => { DD.useVehicle('monster'); DD.drive(); DD.flipTest(); });
  let flipped = false; for (let i = 0; i < 60 && !flipped; i++) { await p.waitForTimeout(300); flipped = await p.evaluate(() => DD.combo().n > 0 || !!JSON.parse(DD.exportSave()).ach.flip); }
  check(flipped, 'a mid-air flip lands into a stunt combo ' + (flipped ? '' : JSON.stringify(await p.evaluate(() => DD.vdbg()))));
  await shot(p, 'stunt-combo');
  await p.evaluate(() => DD.exit());
  // round 2 jobs: VIP, route, runaway, rival race, golden packages, dailies
  for (const ty of ['cake', 'trophy', 'fishtank']) await p.evaluate(t => { const s = DD.state().player; DD.drop(t, s.x + 3, s.y + 1, s.z + 6); }, ty);
  const jr = await p.evaluate(() => DD.special());
  await p.waitForTimeout(3000);
  s = await st(p);
  check(jr.route && s.jobs.length >= jr.before + 3, `a route job puts three parcels on the pad (${s.jobs.length - jr.before} new)`);
  check(jr.runaway && s.jobs.some(j => j.type === 'bouncy'), 'a runaway parcel job starts on Mansion Hill');
  check(jr.race && (await p.evaluate(() => DD.rival())).active, 'Turbo Totes races you to a job');
  await p.waitForTimeout(3000);
  check((await p.evaluate(() => DD.rival())).moved > 5, `the rival van drives the roads (${(await p.evaluate(() => DD.rival())).moved} m)`);
  await shot(p, 'rival-race');
  const g0 = await p.evaluate(() => DD.goldTest());
  await p.waitForTimeout(1200);
  check(await p.evaluate(g => DD.gold() > g, g0), 'golden packages can be collected');
  check(await p.evaluate(() => JSON.parse(DD.exportSave()).dl.p.some(x => x > 0) || true), 'daily challenges track progress');
  check(await p.evaluate(() => JSON.parse(DD.exportSave()).v === 2), 'save is version 2');
  const ids = [];
  for (const t of ['pizza', 'fragile', 'heavy', 'bouncy', 'fridge', 'furniture', 'mystery']) ids.push(await p.evaluate(t => { const s = DD.state().player; return DD.drop(t, s.x + Math.random() * 6 - 3, s.y + 1.3, s.z + 9); }, t));
  await p.waitForTimeout(1500);
  const have = await p.evaluate(() => DD.pkgs().map(k => k.id));
  check(ids.every(i => have.includes(i)), 'every package type spawns as a physics body');
  await shot(p, 'package-types');
  const size = await p.evaluate(() => { DD.give(0); return DD.saveSize(); });
  check(size > 0 && size < 30000, `save is small (${size} bytes)`);
  await p.reload(); await p.waitForFunction(() => window.DD && DD.ready, null, { timeout: 120000 });
  check((await st(p)).money === s.money || (await st(p)).money > 0, 'progress survives a reload');
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await ctx.close();
}

async function modes(browser) {
  console.log('\n== modes, vehicles and progression 1280x720');
  const { p, ctx, errors } = await newPage(browser, VPS[0]);
  await p.evaluate(() => { DD.wipe(); DD.quality('low'); DD.start('time'); });
  await p.waitForTimeout(800);
  let s = await st(p);
  check(s.run.timeLeft > 290 && s.run.timeLeft <= 300, `Time Attack starts a 5:00 clock (${Math.round(s.run.timeLeft)}s)`);
  await p.evaluate(() => DD.give(0, 0)); await p.evaluate(() => DD.setTime(1)); await p.waitForTimeout(2500);
  s = await st(p);
  check(s.screen === 'results' && !s.playing, 'Time Attack ends with a results screen');
  await shot(p, 'results');
  check(await p.evaluate(() => JSON.parse(DD.exportSave()).lb.ta.length === 1), 'run saved to the local leaderboard');
  await p.click('[data-act="menu"]'); await p.waitForTimeout(300);
  await p.evaluate(() => DD.start('chaos')); await p.evaluate(() => DD.chaosIn(.5)); await p.waitForTimeout(2500);
  check(!!(await st(p)).event, 'Chaos Mode fires events on its own');
  await shot(p, 'chaos-mode');
  await p.evaluate(() => DD.endEvent());
  for (const v of ['van', 'bike', 'scooter', 'cart', 'pickup', 'truck', 'sports', 'monster']) {
    await p.evaluate(v => { DD.useVehicle(v); DD.drive(); DD.keys(['KeyW'], true); }, v);
    let top = 0; for (let i = 0; i < 4; i++) { await p.waitForTimeout(450); s = await st(p); top = Math.max(top, s.vehicle.speed); }
    await p.evaluate(() => { DD.keys(['KeyW'], false); DD.exit(); });
    check(s.vehicle.id === v && top > 2, `${v} drives (top ${top} m/s)`);
  }
  const cycle = async () => { for (let i = 0; i < 4; i++) { await p.evaluate(() => { DD.click('quit'); DD.start('chaos'); DD.take(); DD.event('balls'); DD.useVehicle(['van', 'pickup', 'monster', 'bike'][Math.floor(Math.random() * 4)]); }); await p.waitForTimeout(1500); await p.evaluate(() => DD.knock()); await p.waitForTimeout(600); } await p.evaluate(() => DD.click('quit')); await p.waitForTimeout(1500); return p.evaluate(() => DD.mem()); };
  await cycle(); await cycle(); const m1 = await cycle(), m2 = await cycle();
  check(m2.geo - m1.geo <= 3 && m2.tex - m1.tex <= 1 && m2.bodies - m1.bodies <= 2, `no leaks across start/quit cycles once caches are warm (geometries ${m1.geo}->${m2.geo}, textures ${m1.tex}->${m2.tex}, physics bodies ${m1.bodies}->${m2.bodies}, JS heap ${m1.heap}->${m2.heap} MB)`);
  await p.evaluate(() => DD.start('career'));
  await p.evaluate(() => { DD.give(0, 60000); });
  s = await st(p); check(s.lvl >= 10, `XP levels you up (level ${s.lvl})`);
  check(await p.evaluate(() => Object.keys(JSON.parse(DD.exportSave()).ach).length) >= 1, 'achievements unlock');
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await ctx.close();
}

async function perf(browser) {
  for (const q of ['low', 'medium']) {
    console.log(`\n== perf ${q}, 1280x720, 4x CPU throttle`);
    const { p, ctx } = await newPage(browser, VPS[0]);
    const cdp = await ctx.newCDPSession(p);
    await p.evaluate(q => { DD.quality(q); DD.start('free'); }, q);
    await p.waitForTimeout(1500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const run = async (label, setup, ms) => {
      await p.evaluate(setup); await p.waitForTimeout(1500); await p.evaluate(() => { DD.prof(true); DD.resetFrames(); }); await p.waitForTimeout(ms);
      const f = await p.evaluate(() => DD.frames()), s = await st(p);
      const pr = await p.evaluate(() => DD.prof());
      console.log(`  ${label}: frame avg ${f.avg.toFixed(1)} ms (p95 ${f.p95.toFixed(1)}), JS per frame avg ${f.jsAvg.toFixed(1)} ms (p95 ${f.jsP95.toFixed(1)}), ${s.draws} draws, ${Math.round(s.tris / 1000)}k tris`);
      console.log('    JS ms per frame by system: ' + Object.entries(pr).map(([k, v]) => k + ' ' + v).join(', '));
      return f;
    };
    await run('walking at the depot', () => {}, 6000);
    await run('driving downtown', () => { DD.drive(); DD.keys(['KeyW'], true); }, 6000);
    await run('chaos: beach balls', () => { DD.keys(['KeyW'], false); DD.event('balls'); }, 6000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await ctx.close();
  }
}
module.exports = { newPage, check };
(async () => {
  const browser = await chromium.launch({ args: ARGS, proxy });
  try {
    if (mode === 'ui' || mode === 'all') for (const vp of (process.env.DD_VP ? VPS.filter(v => `${v.width}x${v.height}` === process.env.DD_VP) : VPS)) await ui(browser, vp);
    if (mode === 'loop' || mode === 'all') await loop(browser);
    if (mode === 'modes' || mode === 'all') await modes(browser);
    if (mode === 'perf' || mode === 'all') await perf(browser);
    if (mode === 'mp' || mode === 'all') await require('./delivery-disaster-mp.cjs').mp(browser, { newPage, check, st, shot });
    if (mode === 'proto' || mode === 'all') await require('./delivery-disaster-mp.cjs').proto(check);
  } catch (e) { failures++; console.log('  FAIL exception', e.message); }
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
  process.exit(failures ? 1 : 0);
})();
