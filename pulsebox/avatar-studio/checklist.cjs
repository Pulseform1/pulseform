// The final testing checklist, automated. Run after building:
//   node pulsebox/tools/build-avatar-studio.mjs && node pulsebox/avatar-studio/checklist.cjs
// Uses the pre-installed Playwright + Chromium. Prints PASS/FAIL per item and exits 1 on any failure.
const { chromium, devices } = require('playwright');
const path = require('path');
const URL = 'file://' + (process.env.AV_PAGE || path.resolve(__dirname, '../private-builds/avatar-studio.html')) + '?full=1';
const results = []; const ok = (name, pass, info = '') => { results.push([name, !!pass, info]); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info ? '  (' + info + ')' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p = await ctx.newPage();
  const errs = [], requests = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:')) requests.push(u); });
  await p.goto(URL); await p.waitForFunction(() => window.AV_READY);
  const E = (f, a) => p.evaluate(f, a);

  // catalogue minimums from the brief
  const counts = await E(() => Object.fromEntries(CATS.map(c => [c, AV.items[c].length])));
  const accSlots = await E(() => AV.items.acc.reduce((m, i) => (m[i.slot] = (m[i.slot] || 0) + 1, m), {}));
  const clothes = counts.top + counts.bottom + counts.shoes;
  const need = { skin: 24, shape: 10, eyes: 20, brows: 15, nose: 12, mouth: 20, expr: 15, ears: 10, hair: 60, hat: 40, acc: 50, bg: 40, build: 4, height: 3, prop: 3, def: 3, beard: 8 };
  for (const [k, n] of Object.entries(need)) ok(`at least ${n} ${k}`, counts[k] >= n, counts[k] + '');
  ok('at least 100 clothing items', clothes >= 100, `${counts.top} tops, ${counts.bottom} bottoms, ${counts.shoes} shoes`);
  ok('profile frames (10+ kinds)', counts.frame >= 10, counts.frame + '');
  ok('accessories in every slot', ['eyes', 'face', 'ear', 'neck', 'wrist', 'back', 'pet', 'float'].every(s => accSlots[s] > 0), JSON.stringify(accSlots));
  ok('optional freckles and facial details', counts.detail >= 2);
  const v1 = await E(() => { const r = validateConfig({ v: 1, skin: 's05', face: { shape: 'round', eyes: 'dot' }, hair: { id: 'afro-large', c1: '#1b1412' } }, policy()); return { v: r.cfg.v, body: r.cfg.body, face: r.cfg.face.eyeSize, eyes: r.cfg.face.eyes, hair: r.cfg.hair.id }; });
  ok('old (v1) avatars upgrade to v2 without losing choices', v1.v === 2 && v1.body.prop === 'balanced' && v1.face === 'medium' && v1.eyes === 'dot' && v1.hair === 'afro-large', JSON.stringify(v1));
  const fine = await E(() => { const r = validateConfig(Object.assign(defaultConfig(), { face: Object.assign(defaultConfig().face, { eyeSize: 'huge', browColor: '#123456', beardColor: PAL.hair[2] }) }), policy()); return [r.cfg.face.eyeSize, r.cfg.face.browColor, r.cfg.face.beardColor === PAL.hair[2], r.problems.length]; });
  ok('fine-tuning values are checked too', fine[0] === 'medium' && fine[1] === null && fine[2] && fine[3] === 2, JSON.stringify(fine));
  ok('seasonal collections have items', await E(() => COLLECTIONS.every(c => CATS.some(k => AV.items[k].some(i => i.season === c.id)))));
  ok('skin tones are never locked or ranked', await E(() => AV.items.skin.every(s => !isLockable(s)) && AV.items.shape.every(s => !isLockable(s))));

  // every asset renders without throwing, on a full avatar and a profile picture
  const bad = await E(() => { const out = []; const base = defaultConfig();
    for (const cat of CATS) for (const it of AV.items[cat]) { const c = JSON.parse(JSON.stringify(base)); const sub = cat === 'acc' ? 'acc:' + it.slot : cat;
      try { applyPick(c, sub, it.id); const s = avatarSvg(c) + pfpSvg(c, { size: 64 }); if (!s.includes('<path')) out.push(cat + ':' + it.id + ' empty'); } catch (e) { out.push(cat + ':' + it.id + ' ' + e.message); } }
    return out; });
  ok('every asset renders', !bad.length, bad.slice(0, 5).join(', '));

  // every category tab and sub-tab opens, and picking an option updates the preview immediately
  const tabs = await E(() => TABS.map(t => [t.id, t.subs.map(s => s[0])]));
  let tabFail = [];
  for (const [cat, subs] of tabs) {
    await p.click(`[data-act=cat][data-v="${cat}"]`);
    for (const sub of subs) {
      if (subs.length > 1) await p.click(`[data-act=sub][data-v="${sub}"]`);
      const n = await p.locator('#panel .tile').count(); if (!n) { tabFail.push(sub + ' empty'); continue; }
      const before = await p.locator('#stageView').innerHTML();
      const tiles = p.locator('#panel .tile:not(.on)'); if (await tiles.count()) { await tiles.nth(Math.min(2, (await tiles.count()) - 1)).click(); }
      const after = await p.locator('#stageView').innerHTML();
      if (before === after && sub !== 'bg' && sub !== 'frame') tabFail.push(sub + ' no change');
    }
  }
  ok('every category works and updates the preview immediately', !tabFail.length, tabFail.join(', '));

  // colours update
  await p.click('[data-act=cat][data-v=top]');
  const c1a = await E(() => ST.cur.top.c1); await p.locator('#panel [data-act=col1]:not(.on)').first().click(); const c1b = await E(() => ST.cur.top.c1);
  ok('colours update', c1a !== c1b && (await p.locator('#stageView').innerHTML()).includes(c1b));

  // hair under hats: covering hats clip the hair above the brim; every hair + hat pair renders
  const hh = await E(() => { const hats = AV.items.hat.filter(h => h.cut != null).slice(0, 6), hairs = AV.items.hair; let n = 0, clips = 0;
    for (const h of hats) for (const hr of hairs) { const c = defaultConfig(); c.hair = { id: hr.id, c1: '#3f2b20' }; c.hat = { id: h.id }; const s = avatarSvg(c); n++; if (hr.hatClip === false || s.includes('hat)')) clips++; }
    return { n, clips, cutHats: AV.items.hat.filter(h => h.cut != null).length, noCut: AV.items.hat.filter(h => h.cut == null).length }; });
  ok('hair fits under hats (clipped at the brim)', hh.n > 0 && hh.clips === hh.n, `${hh.n} pairs, ${hh.cutHats} brimmed hats, ${hh.noCut} sit-on-hair items`);

  // randomize with locks
  await E(() => { ST.player.locks = ['hair', 'skin']; });
  const pre = await E(() => ({ hair: JSON.stringify(ST.cur.hair), skin: ST.cur.skin, top: JSON.stringify(ST.cur.top) }));
  let changedTop = false; for (let i = 0; i < 4; i++) { await p.click('.rand-wrap > .btn'); if (await E(() => JSON.stringify(ST.cur.top)) !== pre.top) changedTop = true; }
  const post = await E(() => ({ hair: JSON.stringify(ST.cur.hair), skin: ST.cur.skin }));
  ok('randomize works and keeps locked categories', changedTop && post.hair === pre.hair && post.skin === pre.skin);
  await E(() => { ST.player.locks = []; });

  // undo / redo
  const h0 = await E(() => JSON.stringify(ST.cur)); await p.click('.rand-wrap > .btn'); const h1 = await E(() => JSON.stringify(ST.cur));
  await p.click('#undoBtn'); const h2 = await E(() => JSON.stringify(ST.cur)); await p.click('#redoBtn'); const h3 = await E(() => JSON.stringify(ST.cur));
  ok('undo and redo work', h1 !== h0 && h2 === h0 && h3 === h1);

  // save, profile picture, survives refresh
  await E(() => { ST.player.owned = []; }); await p.click('[data-act=cat][data-v=hat]'); await p.locator('#panel .tile[data-v=""]').click();
  await p.click('#saveBtn'); await p.waitForTimeout(1200);
  const sv = await E(() => ({ cfg: ST.player.cfg && JSON.stringify(ST.player.cfg), pfp: ST.player.pfp }));
  ok('profile pictures render (circle, square, icon PNG)', sv.pfp && ['circle', 'square', 'icon'].every(k => (sv.pfp[k] || '').startsWith('data:image/png') && sv.pfp[k].length > 2000));
  await p.reload(); await p.waitForFunction(() => window.AV_READY);
  ok('saved avatar survives a refresh', await E(() => JSON.stringify(ST.player.cfg)) === sv.cfg);
  const sizes = await E(async () => { const out = {}; for (const [k, s, px] of [['big', 'circle', 1024], ['sq', 'square', 512], ['nav', 'circle', 32]]) { const u = await svgToPng(pfpSvg(myShown(), { shape: s, size: 512, anim: false }), px); const img = new Image(); await new Promise(r => { img.onload = r; img.src = u; }); out[k] = img.width; } return out; });
  ok('high-resolution and small icon pictures', sizes.big === 1024 && sizes.sq === 512 && sizes.nav === 32, JSON.stringify(sizes));

  // locked items can be previewed but not saved
  const lockedId = await E(() => { const it = AV.items.hat.find(i => isLockable(i)); return it && it.id; });
  if (lockedId) {
    await p.click('[data-act=cat][data-v=hat]'); await p.locator(`#panel .tile[data-v="${lockedId}"]`).click(); await p.click('#saveBtn'); await p.waitForTimeout(400);
    ok('locked cosmetics preview but cannot be saved', await E(id => ST.cur.hat.id === id && (!ST.player.cfg.hat || ST.player.cfg.hat.id !== id), lockedId));
    await p.click('#undoBtn');
  }

  // exclusive suits: nobody can save them without an admin grant; a grant makes them saveable; demo players need a grant too
  const ex = await E(async () => {
    const out = {}; ST.admin.grants = {}; ST.player.owned = ST.player.owned.filter(k => !EXCLUSIVE_IDS().includes(k));
    ST.cur = JSON.parse(JSON.stringify(ST.player.cfg || defaultConfig())); ST.cur.top = { id: 'suit-classic', c1: '#363c45', c2: '#c81e3a', pat: '' };
    out.blocked = !(await saveAvatar()).ok;
    const v = validateConfig(ST.cur, policy()); out.validatorSwaps = v.cfg.top.id !== 'suit-classic';
    ST.admin.role = 'admin'; devAct('own', 'top:suit-classic'); out.playerCantSelfUnlock = !ST.player.owned.includes('top:suit-classic');
    document.body.insertAdjacentHTML('beforeend', '<select id="grantWho" hidden><option value="me" selected>me</option></select>'); devAct('grant');
    out.savedAfterGrant = (await saveAvatar()).ok && ST.player.cfg.top.id === 'suit-classic';
    const u = JSON.parse(JSON.stringify(ST.admin.users.u3)); u.top = { id: 'suit-tux', c1: '#1a1d23', c2: '#1a1d23' };
    out.friendNeedsGrant = shown(u, null, 'u3').top.id !== 'suit-tux'; ST.admin.grants.u3 = EXCLUSIVE_IDS(); out.friendWithGrant = shown(u, null, 'u3').top.id === 'suit-tux';
    devAct('revoke', 'me'); out.revoked = !ST.player.owned.includes('top:suit-classic'); document.getElementById('grantWho').remove(); delete ST.admin.grants.u3; saveAdmin();
    ST.cur = defaultConfig(); return out; });
  ok('exclusive suits: only accounts an admin chose can wear them', Object.values(ex).every(Boolean), JSON.stringify(ex));

  // outfits: one tap sets top, bottom and shoes; the all-black suit belongs to the owner only
  const of = await E(async () => {
    const out = {}; studioAct('cat', 'outfit'); await new Promise(r => setTimeout(r, 300));
    out.tab = document.querySelectorAll('#panel [data-act=outfit]').length >= 15;
    studioAct('outfit', 'grey-sweats'); out.sets = ST.cur.top.id === 'hoodie' && ST.cur.bottom.id === 'joggers' && ST.cur.shoes.id === 'runners' && ST.cur.top.c1 === '#9aa2ad';
    out.allValid = OUTFITS.every(o => { const c = applyOutfit(defaultConfig(), o); return validateConfig(c, { owned: new Set(CATS.flatMap(k => AV.items[k].map(x => k + ':' + x.id))), disabled: new Set() }).problems.length === 0; });
    studioAct('outfit', 'all-black-suit'); out.ownerSaves = (await saveAvatar()).ok && ST.player.cfg.top.id === 'suit-black';
    out.notGrantable = !EXCLUSIVE_IDS().includes('top:suit-black');
    ST.admin.grants.u3 = EXCLUSIVE_IDS().concat(['top:suit-black']); const u = applyOutfit(JSON.parse(JSON.stringify(ST.admin.users.u3)), outfitOf('all-black-suit'));
    out.othersCant = shown(u, null, 'u3').top.id !== 'suit-black' && shown(u, null, 'u3').bottom.id !== 'suit-black-trousers'; delete ST.admin.grants.u3;
    out.notRandom = Array.from({ length: 40 }, (_, i) => randomConfig(null, [], policy(), 500 + i)).every(c => !isExclusive(assetOf('top', c.top.id)));
    ST.cur = defaultConfig(); await saveAvatar(); return out; });
  ok('outfits: matching sets in one tap; the all-black suit is only yours', Object.values(of).every(Boolean), JSON.stringify(of));

  // the step-by-step creator: boy or girl, then body, clothes, hair, face, extras, finish; Next waits for the first choice
  await p.goto(URL + '#studio'); await p.waitForTimeout(400);
  await p.click('[data-wiz=start]'); await p.waitForTimeout(500);
  const wz = { nextLocked: await E(() => document.getElementById('wNext').disabled), steps: await E(() => document.querySelectorAll('.wiz-dots li').length) };
  await p.click('[data-act=gender][data-v=girl]'); await p.waitForTimeout(300);
  wz.girlStart = await E(() => ST.cur.hair.id === 'long-wavy');
  wz.noSkipAhead = await E(() => document.querySelector('.wiz-dots li:nth-child(4) button').disabled); await E(() => studioAct('wgo', '5')); wz.stillStep1 = await E(() => ST.wiz === 0);
  for (let i = 1; i < 7; i++) { await p.click('#wNext'); await p.waitForTimeout(250); }
  wz.lastStep = await E(() => ST.wiz === 6);
  await p.click('#wNext'); await p.waitForTimeout(1200);
  wz.saved = await E(() => ST.wiz == null && ST.player.cfg && ST.player.cfg.hair.id === 'long-wavy');
  await E(() => closeModal());
  ok('step-by-step creator: 7 steps in order (no skipping ahead), starts from boy or girl, saves at the end', wz.nextLocked && wz.steps === 7 && wz.girlStart && wz.noSkipAhead && wz.stillStep1 && wz.lastStep && wz.saved, JSON.stringify(wz));

  // the preview turns all the way around (a back view, no face), the background stays still
  const sp = await E(async () => { studioAct('view', 'full'); await new Promise(r => setTimeout(r, 1500));
    if (document.getElementById('three')) { ST.ry = 180; await new Promise(r => setTimeout(r, 300)); return { mode3d: !!T3.mesh, mesh: !!T3.mesh && T3.mesh.geometry.index.count > 1000, still: !!document.querySelector('.photo .backdrop svg'), button: !!document.querySelector('[data-act=spin]') }; }
    ensureBack(); setTurn(180);
    const back = document.querySelector('#turn .side.back svg'), front = document.querySelector('#turn .side.front svg');
    return { back: !!back && !/class="[^"]*eye/.test(back.outerHTML) && back.outerHTML.length > 2000, front: !!front, still: !!document.querySelector('.photo .backdrop svg'), button: !!document.querySelector('[data-act=spin]') }; });
  await E(() => setTurn(0));
  ok('preview turns 360 degrees (3D figure, or the flat front/back without WebGL); background stays still', Object.values(sp).every(Boolean), JSON.stringify(sp));

  // no uploads, no free text on avatars
  const inputs = await E(() => ({ file: document.querySelectorAll('input[type=file]').length, editable: document.querySelectorAll('[contenteditable]').length, text: [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=search]), textarea:not([readonly])')].length }));
  ok('no uploads, drawing or free text on the avatar', inputs.file === 0 && inputs.editable === 0 && inputs.text === 0, JSON.stringify(inputs));
  const tamper = await E(() => validateConfig({ v: 1, hair: { id: 'upload.png' }, top: { id: 'tee', c1: 'url(x)', pat: 'custom' }, acc: { eyes: { id: 'nope' } }, words: 'hello' }, policy()));
  ok('server-style validator rejects tampered configs', tamper.problems.length >= 3 && !('words' in tamper.cfg) && tamper.cfg.top.c1.startsWith('#'), tamper.problems.length + ' problems');

  // moderation: report -> admin reset; disable an asset globally
  await p.goto(URL + '#preview'); await p.waitForTimeout(500);
  await p.click('[data-act=report][data-v=u2]'); await p.click('[data-act=sendreport]');
  await p.goto(URL + '#dev'); await p.waitForTimeout(400); await p.click('[data-act=role][data-v=admin]'); await p.waitForTimeout(300);
  const rid = await E(() => ST.admin.reports.filter(r => r.status === 'open').slice(-1)[0].id);
  await p.click(`[data-act=rreset][data-v="${rid}"]`); await p.waitForTimeout(300);
  ok('admins can review a report and reset the avatar', await E(id => ST.admin.reports.find(r => r.id === id).status === 'avatar reset' && JSON.stringify(ST.admin.users.u2) === JSON.stringify(defaultConfig()), rid));
  const usedHair = await E(() => ST.player.cfg.hair.id);
  await p.fill('#assetQ', usedHair); await p.waitForTimeout(200);
  await p.click(`[data-act=toggleasset][data-v="hair:${usedHair}"]`);
  const dis = await E(id => ({ gone: !document.querySelector('#page-studio .tile[data-v="' + id + '"]'), shown: myShown().hair.id !== id, inList: ST.admin.disabled.includes('hair:' + id) }), usedHair);
  await p.goto(URL + '#studio'); await p.click('[data-act=cat][data-v=hair]');
  const gone = await p.locator(`#panel .tile[data-v="${usedHair}"]`).count();
  ok('disabling an asset removes it everywhere', dis.inList && dis.shown && gone === 0);
  await p.goto(URL + '#dev'); await p.waitForTimeout(300); await p.click(`[data-act=toggleasset][data-v="hair:${usedHair}"]`).catch(() => {});
  await E(() => { ST.admin.disabled = []; saveAdmin(); });
  ok('player role cannot use admin tools', await E(() => { ST.admin.role = 'player'; devRefresh(); const r = !document.querySelector('#alist') && !document.querySelector('[data-admin=feature]'); ST.admin.role = 'admin'; saveAdmin(); return r; }));

  // phones and Chromebooks: no sideways scrolling, controls reachable (the first page is closed so its 3D view stops)
  await p.goto('about:blank');
  for (const [name, opt] of [['iPhone 13', devices['iPhone 13']], ['Pixel 7', devices['Pixel 7']], ['iPad Mini', devices['iPad Mini']], ['Chromebook 1366x768', { viewport: { width: 1366, height: 768 } }], ['small laptop 1280x720', { viewport: { width: 1280, height: 720 } }]]) {
    const c = await b.newContext(opt), q = await c.newPage(); await q.goto(URL); await q.waitForFunction(() => window.AV_READY);
    const r = await q.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: innerWidth, save: (b => b.top < innerHeight && b.bottom > 0)(document.querySelector('#saveBtn').getBoundingClientRect()), tiles: document.querySelectorAll('#panel .tile').length }));
    await q.locator('#panel .tile').nth(3).tap?.().catch(() => q.locator('#panel .tile').nth(3).click());
    ok(`${name}: fits the screen, Save visible, options usable`, r.w <= r.iw + 1 && r.save && r.tiles > 0, `${r.w}/${r.iw}`);
    await c.close();
  }
  const okNet = u => /fonts\.(googleapis|gstatic)\.com/.test(u) || /^https:\/\/(cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/|cdn\.jsdelivr\.net\/npm\/three@0\.128\.0\/)/.test(u);
  ok('no network requests except fonts and the 3D library', requests.every(okNet), requests.filter(u => !okNet(u)).slice(0, 3).join(' '));
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  const failed = results.filter(r => !r[1]); console.log(`\n${results.length - failed.length}/${results.length} passed`); process.exit(failed.length ? 1 : 0);
})();
