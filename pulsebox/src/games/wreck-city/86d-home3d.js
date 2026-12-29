  /* ================= the home screen in 3D: the same toon pipeline as the shop's guns =================
     Every picture on the home screen (the two mode cards' scenes, the four big buttons, the gear, the coin, the
     hideout and the cars that drive past the logo) is a little low-poly model built with the shop's helpers (o3Make
     in 86c-shop3d-objs.js), lit and outlined like the guns, drawn once offscreen and kept as an image. Until a picture
     is ready, and whenever the 3D renderer is missing, the flat drawing it replaces is shown.
     The scenes are framed in their old drawing's own units (1 unit = 20 px of the old viewBox, y up), so the animated
     bits that stay flat (the lamp's light, the smoke, the bats' flight, the blinking eyes) still line up. */
  const H3 = { url: new Map(), q: [], on: false, dead: false };
  const H3K = {
    img: (u, cls) => `<img class="h3i${cls ? ' ' + cls : ''}" src="${u[0]}" alt="" draggable="false">`,
    // Zombie Town: the moon's glow behind, the 3D street, the lamp's flickering light and the wreck's smoke on top
    city: u => `<svg class="mc-art" viewBox="-280 0 540 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="120" cy="64" r="58" fill="#ffc56a" opacity=".22"/><circle cx="120" cy="64" r="26" fill="#ffd890" opacity=".35"/>
<image href="${u[0]}" x="-280" y="0" width="540" height="160"/>
<g class="mc-lamp"><path d="M221 70l-32 72h64z" fill="#ffe9a0" opacity=".2"/></g>
<g class="mc-smoke" fill="#8a8f99" opacity=".55"><circle cx="150" cy="104" r="6"/><circle cx="156" cy="94" r="8"/><circle cx="164" cy="82" r="10"/></g></svg>`,
    // Endless Waves: the moon's glow, the 3D graveyard, bats flapping across, eyes blinking, the hand clawing out of its dirt
    zed: u => `<svg class="mc-art zart" viewBox="-300 0 520 160" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<defs><radialGradient id="mcZMoon3" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#f4f7d0"/><stop offset=".7" stop-color="#d9ff9a" stop-opacity=".45"/><stop offset="1" stop-color="#b6ff6a" stop-opacity="0"/></radialGradient></defs>
<circle class="zm" cx="166" cy="40" r="46" fill="url(#mcZMoon3)"/>
<image href="${u[0]}" x="-300" y="0" width="520" height="160"/>
<g class="zbat b1"><image href="${u[3]}" x="-17" y="-9" width="34" height="17"/></g><g class="zbat b2"><image href="${u[3]}" x="-17" y="-9" width="34" height="17"/></g>
<g class="zeye"><circle cx="150" cy="124" r="2.6" fill="#c6ff4a"/><circle cx="159" cy="124" r="2.6" fill="#c6ff4a"/></g>
<g class="zeye e2"><circle cx="32" cy="148" r="2.2" fill="#ff4a3a"/><circle cx="40" cy="148" r="2.2" fill="#ff4a3a"/></g>
<g class="zhand"><image href="${u[1]}" x="88" y="52" width="76" height="120"/></g>
<image href="${u[2]}" x="78" y="134" width="120" height="30"/></svg><i class="zfog f1"></i><i class="zfog f2"></i>`,
  };
  // a home-screen picture: the 3D one if it is ready, else the flat drawing (and the 3D one is asked for)
  function h3Html(kind, ids, fb, cls) {
    const L = ids.split(' '), ok = L.every(i => H3.url.has(i));
    if (!ok) for (const i of L) h3Want(i);
    return `<span class="h3${cls ? ' ' + cls : ''}${ok ? ' on' : ''}" data-h3="${ids}" data-h3k="${kind}">${ok ? H3K[kind](L.map(i => H3.url.get(i)), cls) : fb}</span>`;
  }
  function h3Want(id) {
    if (H3.dead || H3.url.has(id) || H3.q.includes(id) || typeof g3Ok !== 'function' || !g3Ok()) return;
    H3.q.push(id); if (!H3.on) { H3.on = true; requestAnimationFrame(h3Pump); }
  }
  // one or two pictures a frame, so the menu never stutters
  function h3Pump() {
    const t0 = performance.now();
    while (H3.q.length && performance.now() - t0 < 12) {
      const id = H3.q.shift(); let pic = null;
      try { pic = id.startsWith('car:') ? h3CarMake(id.slice(4)) : o3Make(id); } catch (e) { console.error('[Dead End Blvd] home 3D picture failed', id, e); }
      if (!pic) { H3.dead = true; H3.q.length = 0; break; }
      H3.url.set(id, pic.toDataURL());
      for (const el of document.querySelectorAll('.h3[data-h3]')) {
        const L = el.dataset.h3.split(' '); if (el.classList.contains('on') || !L.includes(id) || !L.every(i => H3.url.has(i))) continue;
        el.innerHTML = H3K[el.dataset.h3k](L.map(i => H3.url.get(i)), el.className.replace(/\bh3\b|\bon\b/g, '').trim()); el.classList.add('on');
      }
    }
    if (H3.q.length) requestAnimationFrame(h3Pump); else H3.on = false;
  }
  // a car seen from the side (a little from the front and above), nose to the right, for the cars that drive past the logo
  function h3CarMake(key) {
    const [type, paint] = key.split('|');
    if (!G3.scene) g3Setup();
    const G = typeof CV !== 'undefined' && CV && CV.geo && CV.geo[type], d = CARS[type]; if (!G || !d) return null;
    const grp = new THREE.Group(), inner = new THREE.Group(); grp.add(inner);
    inner.add(new THREE.Mesh(G.paint, car3dMat('p', paint || d.cols[0])), new THREE.Mesh(G.trim, car3dMat('t', '')));
    inner.rotation.y = -.3; grp.rotation.x = .2;
    return g3Shoot(grp, [], 360, 150, .96);
  }
  // the 3D bits of the home screen that are not drawn by the menu's own markup: the hideout's picture
  function home3d() {
    for (const el of document.querySelectorAll('.h3:not(.on)')) for (const i of el.dataset.h3.split(' ')) h3Want(i);
    const ha = document.querySelector('#hqHomeB .ha');
    if (ha && !ha.querySelector('.h3')) {
      const l = typeof hquSv === 'function' ? ((hquSv() || {}).land || 1) : 1;
      ha.innerHTML = h3Html('img', l <= 3 ? 'h_hq0' : l <= 6 ? 'h_hq1' : 'h_hq2', ha.innerHTML, 'hq');
    }
  }

  /* ---------- the models (units: about 2 across for an icon; the scenes in their drawing's units) ---------- */
  const HC = { ink: '#14161c', brick: '#7a1a26', brick2: '#5e1420', win: '*#ffc531', dark: '#2a070c', vine: '#3e8a32', leaf: '#5fb84a', stone: '#5a6378', stone2: '#454c5e', moon: '#eef3c2', zom: '#7d8f68', rot: '#5f7350', shirt: '#4b3a5c', dirt: '#3a2a1e', dirt2: '#4d3826', bone: '#efe6cc', nail: '#5b4a2c', blood: '#c4161e' };
  Object.assign(O3, {
    /* ----- the four big buttons ----- */
    // Missions: a red and white target on a little stand, a dart stuck in the bullseye
    h_mis(h) {
      const F = [Math.PI / 2, 0, 0];
      h.cy(1, 1, .22, OC.white, [0, 0, -.06], F, 40); h.cy(.86, .86, .28, OC.red, [0, 0, -.04], F, 40);
      h.cy(.62, .62, .34, OC.white, [0, 0, -.02], F, 36); h.cy(.4, .4, .4, OC.red, [0, 0, 0], F, 32); h.cy(.18, .18, .46, OC.white, [0, 0, .02], F, 24);
      h.bx(.14, 1.1, .14, OC.brown, [-.45, -.95, -.35], [.3, 0, .35], .04); h.bx(.14, 1.1, .14, OC.brown, [.45, -.95, -.35], [.3, 0, -.35], .04);
      h.G([.02, .02, .25], h.along([.55, .5, .7]), () => {
        h.cy(.035, .035, .35, OC.steel, [0, -.05, 0], 0, 8); h.cy(.08, .08, .55, OC.gold, [0, .4, 0], 0, 12); h.cy(.05, .05, .45, OC.dark, [0, .9, 0], 0, 10);
        for (let k = 0; k < 3; k++) h.G([0, 1.05, 0], [0, k * 2.09, 0], () => h.ex('M0 -.25 L.36 .12 L.36 .3 L0 .05 Z', .04, OC.red, [0, 0, 0], [0, Math.PI / 2, 0], .015));
      });
      h.hi([-.45, .5, .2], [.16, .08, .04], [0, 0, .7]);
      return { r: [.12, -.42, 0], w: 200, h: 160, pad: .92 };
    },
    // Garage: a chunky toy car, orange, chrome bumpers, headlights on
    h_gar(h) {
      const O = '#ff8a2a', O2 = '#e0661a', W = Math.PI / 2;
      h.bx(2.3, .56, 1.15, O, [0, -.05, 0], 0, .2); h.bx(1.3, .52, 1.02, O2, [-.12, .45, 0], 0, .18);
      h.bx(.08, .36, .86, '#2a5aa0', [.53, .46, 0], [0, 0, -.45], .03); h.bx(.08, .34, .86, '#2a5aa0', [-.78, .45, 0], [0, 0, .35], .03);
      for (const z of [-.52, .52]) { h.bx(.46, .3, .04, '#2a5aa0', [.1, .48, z], 0, .03); h.bx(.42, .3, .04, '#2a5aa0', [-.42, .48, z], 0, .03); }
      for (const x of [-.72, .72]) for (const z of [-.55, .55]) { h.cy(.3, .3, .24, '#1c1e24', [x, -.32, z], [W, 0, 0], 20); h.cy(.14, .14, .26, OC.steel, [x, -.32, z], [W, 0, 0], 14); }
      h.bx(.12, .16, 1.1, OC.steel, [1.17, -.22, 0], 0, .05); h.bx(.12, .16, 1.1, OC.steel, [-1.17, -.22, 0], 0, .05);
      h.sp(.11, '*#fff6b0', [1.16, .02, .36]); h.sp(.11, '*#fff6b0', [1.16, .02, -.36]); h.sp(.09, '*#ff3a3a', [-1.16, .02, .36]); h.sp(.09, '*#ff3a3a', [-1.16, .02, -.36]);
      h.bx(1.9, .08, .04, OC.white, [0, .02, .58], 0, .02);
      h.hi([.2, .18, .56], [.4, .05, .02]);
      return { r: [.32, -.58, 0], w: 200, h: 160, pad: .92 };
    },
    // Rewards: a gold gift box, a red ribbon and a big bow, the lid popping up a little
    h_rew(h) {
      h.bx(1.5, 1.1, 1.5, OC.gold, [0, -.3, 0], 0, .1); h.bx(1.68, .34, 1.68, '#ffd75e', [0, .42, 0], [0, 0, .04], .1);
      h.bx(.32, 1.12, 1.53, OC.red, [0, -.3, 0], 0, .04); h.bx(1.53, 1.12, .32, OC.red, [0, -.3, 0], 0, .04);
      h.bx(.34, .36, 1.71, OC.red, [0, .42, 0], [0, 0, .04], .04); h.bx(1.71, .36, .34, OC.red, [0, .42, 0], [0, 0, .04], .04);
      h.to(.3, .1, OC.red, [-.3, .78, 0], [0, 0, .5]); h.to(.3, .1, OC.red, [.3, .78, 0], [0, 0, -.5]); h.sp(.17, OC.red2, [0, .72, 0]);
      h.ex('M0 0 L-.2 -.55 L-.06 -.48 L.02 -.6 Z', .08, OC.red, [-.1, .66, .25], 0, .02); h.ex('M0 0 L.22 -.55 L.08 -.5 L0 -.6 Z', .08, OC.red, [.1, .66, .25], 0, .02);
      for (const [x, y] of [[-1.05, .7], [1.0, 1.0], [1.15, .3]]) h.ex(h.star(4, .16, .05), .04, '*#fff3b0', [x, y, .3], 0, .01);
      h.hi([-.45, .1, .76], [.18, .1, .03]);
      return { r: [.34, -.6, 0], w: 200, h: 160, pad: .9 };
    },
    // Shop: a shopping cart, wire basket, red handle, four wheels
    h_shop(h) {
      const S = '#d9dee6', S2 = '#8f98a8';
      h.ex('M-1 .55 L1 .55 L.75 -.35 L-.8 -.35 Z', .9, S, [0, 0, 0], 0, .05);
      h.ex('M-.88 .45 L.88 .45 L.68 -.25 L-.7 -.25 Z', .8, '#3a404d', [0, .02, .06], 0, .02);
      for (let k = 0; k < 5; k++) h.cy(.03, .03, .8, S2, [-.66 + k * .33, .1, .48], 0, 6);
      for (let k = 0; k < 4; k++) h.cy(.03, .03, .82, S2, [-.62 + k * .41, .1, 0], [Math.PI / 2, 0, 0], 6);
      h.tu([-1, .5, .45, -1.3, .95, .45, -1.4, 1, .45], .055, S2); h.tu([-1, .5, -.45, -1.3, .95, -.45, -1.4, 1, -.45], .055, S2);
      h.cy(.1, .1, 1.05, OC.red, [-1.42, 1.02, 0], [Math.PI / 2, 0, 0], 14);
      h.bx(1.6, .07, .07, S2, [-.02, -.55, .4], 0, .02); h.bx(1.6, .07, .07, S2, [-.02, -.55, -.4], 0, .02);
      h.tu([.7, -.35, .4, .65, -.55, .4], .04, S2); h.tu([-.75, -.35, .4, -.7, -.55, .4], .04, S2); h.tu([.7, -.35, -.4, .65, -.55, -.4], .04, S2); h.tu([-.75, -.35, -.4, -.7, -.55, -.4], .04, S2);
      for (const x of [-.7, .62]) for (const z of [-.4, .4]) h.cy(.15, .15, .1, '#1c1e24', [x, -.72, z], [Math.PI / 2, 0, 0], 16);
      h.ex(h.star(5, .2, .09), .06, OC.gold, [.15, .12, .5], 0, .02);
      return { r: [.3, -.55, 0], w: 200, h: 160, pad: .92 };
    },
    /* ----- the corner gear and the cash coin ----- */
    h_gear(h) {
      const s = new THREE.Shape(), n = 8;
      for (let k = 0; k < n * 4; k++) { const a = k / (n * 4) * TAU, r = (k % 4 === 1 || k % 4 === 2) ? 1 : .76; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      s.closePath(); const hl = new THREE.Path(); hl.absarc(0, 0, .32, 0, TAU, true); s.holes.push(hl);
      h.ex(s, .34, '#c3cad6', [0, 0, 0], 0, .06); h.to(.5, .07, '#8f98a8', [0, 0, .2], 0, 32);
      h.hi([-.35, .45, .25], [.18, .07, .03], [0, 0, .7]);
      return { r: [.3, -.35, 0], w: 128, h: 128, pad: .9 };
    },
    h_coin(h) {
      h.cy(1, 1, .3, OC.gold, [0, 0, 0], [Math.PI / 2, 0, 0], 40); h.to(.98, .08, OC.gold2, [0, 0, .12], 0, 40); h.to(.98, .08, OC.gold2, [0, 0, -.12], 0, 40);
      h.cy(.74, .74, .34, '#ffd75e', [0, 0, 0], [Math.PI / 2, 0, 0], 36);
      h.lbl('$', '#d99a14', 1.3, [0, -.02, .19], 0, '900 100px "Lilita One", Arial Black, sans-serif');
      h.hi([-.42, .42, .2], [.2, .08, .03], [0, 0, .7]);
      return { r: [.15, -.55, 0], w: 112, h: 112, pad: .92 };
    },
    /* ----- the hideout: a camp, a walled yard, a fortress (by how far your land has come) ----- */
    h_hq0(h) { h3Yard(h, 0); return { r: [.5, -.62, 0], w: 232, h: 176, pad: .96 }; },
    h_hq1(h) { h3Yard(h, 1); return { r: [.5, -.62, 0], w: 232, h: 176, pad: .96 }; },
    h_hq2(h) { h3Yard(h, 2); return { r: [.5, -.62, 0], w: 232, h: 176, pad: .96 }; },

    /* ----- Zombie Town's card: an abandoned street ----- */
    h_city(h) {
      // a ruined downtown at dusk, in Dead Highway's colours: a dark skyline far back, a row of burnt-out brown blocks
      // with fire-lit windows (some with their tops blown off, vines climbing), then the street with its wrecks, a
      // burning barrel and the dead shambling along it. Fills the whole card, edge to edge.
      const P = ['#7a6e66', '#6a5e58', '#8a7a6a', '#5e5450', '#7d6a5a', '#665a52'], Hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
      // the far skyline
      for (let k = 0, x = -14.5; x < 13.5; k++) { const w = .9 + Hs(k, 1) * 1.3, ht = 2.6 + Hs(k, 2) * 3.4; h.bx(w, ht, .4, Hs(k, 3) < .5 ? '#3d2c27' : '#46322b', [x + w / 2, -7.2 + ht / 2, -3], 0, .03);
        for (let r = 0; r < 4; r++) if (Hs(k, r + 9) < .25 && -7.2 + ht - .5 - r * .6 > -6.6) h.bx(.14, .18, .04, '*#ff9a3a', [x + w * (.3 + Hs(k, r) * .4), -7.2 + ht - .5 - r * .6, -2.78], 0, 0);
        if (Hs(k, 4) < .3) h.bx(.06, .9, .06, '#2e2220', [x + w * .6, -7.2 + ht + .45, -3], [0, 0, .2], 0);
        x += w + .05; }
      // the street: asphalt with lane marks, a kerb and a sidewalk
      h.G([-.5, -7.75, 0], [.55, 0, 0], () => { h.bx(28, .3, 1.6, '#3e3a3a', [0, 0, 0], 0, .06); h.bx(28, .12, .24, '#8a7a6a', [0, .2, -.7], 0, .04);
        for (let x = -13; x < 13.5; x += 1.6) h.bx(.7, .04, .07, '#d8a24a', [x, .17, .25], 0, 0);
        for (const [x, s] of [[-9, 1], [-2.5, .8], [5.5, 1.1], [10.5, .7]]) h.bx(.9 * s, .02, .6 * s, '#2c2a2a', [x, .16, .1 + s * .1], [0, .4, 0], 0); });
      // the blocks
      const blk = (x, w, ht, d, k) => { const col = P[k % P.length], y = -7.35 + ht / 2, brk = Hs(k, 7) < .45;
        h.G([x, y, 0], [0, -.38, 0], () => {
          h.bx(w, ht, d, col, [0, 0, 0], 0, .06);
          if (brk) for (let q = 0; q < 3; q++) { const hh = .3 + Hs(k, q + 20) * 1; h.bx(w / 3 + .01, hh, d, col, [-w / 2 + (q + .5) * w / 3, ht / 2 + hh / 2 - .02, 0], 0, .03); }
          else { h.bx(w + .16, .2, d + .16, '#4e4440', [0, ht / 2 + .05, 0], 0, .04); h.bx(.5, .4, .4, '#4e4440', [w * .25, ht / 2 + .3, -.1], 0, .03); }
          const cols = Math.max(2, Math.round(w / .55)), rows = Math.floor((ht - .7) / .72);
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const lit = Hs(k * 13 + r, c) < .22, wx = -w / 2 + (c + .5) * (w / cols), wy = ht / 2 - .55 - r * .72;
            h.bx(.26, .34, .06, lit ? '*#ffa13a' : '#2a2624', [wx, wy, d / 2 + .02], 0, .02); if (lit) h.bx(.36, .06, .06, '#3a302c', [wx, wy - .22, d / 2 + .05], 0, .01); }
          h.bx(w * 1.01, .1, d * 1.01, '#3a302c', [0, ht * .1, 0], 0, 0);   // scorch
          if (Hs(k, 8) < .5) h.bx(w * .35, ht * .22, .05, '#2a2624', [w * (Hs(k, 9) - .5) * .5, ht * (Hs(k, 10) * .3), d / 2 + .04], 0, .02);   // a blown-out hole
          for (let q = 0; q < 2; q++) h.bx(.1, .3, .08, '#2a2624', [w / 2 + .02, ht / 2 - .8 - q * 1.2, d / 2 - .3 - q * .3], [0, Math.PI / 2, 0], .02);
          if (Hs(k, 11) < .6) { const vx = -w / 2 + w * (.2 + Hs(k, 12) * .5), pts = []; for (let q = 0; q <= 6; q++) pts.push(vx + Math.sin(q * 1.3 + k) * .16, ht / 2 - q * (ht * .12), d / 2 + .08);
            h.tu(pts, .055, '#3e7a32', 0, 0, 24); for (let q = 1; q < 6; q++) h.sp(.1, '#5a9a42', [pts[q * 3] + (q % 2 ? .11 : -.11), pts[q * 3 + 1], d / 2 + .12], [1.3, .7, .5]); }
          if (brk) for (let q = 0; q < 3; q++) h.bx(.05, .6 + Hs(k, q + 30) * .5, .05, '#4a3a30', [-w / 3 + q * w / 3, ht / 2 + .6, .1], [0, 0, (q - 1) * .25], 0);
        }); };
      let x = -14.2; for (let k = 0; x < 13.5; k++) { const w = 1.5 + Hs(k, 5) * 1, ht = 3.2 + Hs(k, 6) * 2.9; blk(x + w / 2, w, ht, 1.25, k + 3); x += w + .25 + Hs(k, 14) * .3; }
      // rubble along the foot of the blocks
      for (let k = 0; k < 22; k++) h.bx(.25 + Hs(k, 40) * .3, .18 + Hs(k, 41) * .2, .25, P[k % P.length], [-13.8 + k * 1.25 + Hs(k, 42) * .5, -7.38, 1], [0, k * .7, k * .4], .03);
      // a wreck on a burst tyre, hood sprung open, smoking (the smoke is drawn over the picture)
      h.G([5.9, -6.95, 1.5], [.18, -.42, -.12], () => {
        h.bx(3.5, .78, 1.55, '#8a5a3a', [0, 0, 0], 0, .2); h.bx(1.9, .72, 1.42, '#7d5236', [-.25, .68, 0], 0, .16);
        h.bx(.06, .56, 1.2, '#1d2228', [.73, .7, 0], [0, 0, -.35], .02); for (const z of [-.72, .72]) { h.bx(.7, .48, .04, '#1d2228', [.18, .72, z], 0, .02); h.bx(.62, .48, .04, '#1d2228', [-.66, .72, z], 0, .02); }
        h.bx(1.2, .07, 1.4, '#7d5236', [1.45, .62, 0], [0, 0, .7], .03); h.bx(.5, .3, .05, '#4a2a1a', [-1, .02, .79], 0, .03);
        for (const [x2, z, on] of [[1.15, .78, 1], [-1.15, .78, 1], [1.15, -.78, 1], [-1.15, -.78, 0]]) if (on) { h.cy(.42, .42, .3, '#14161c', [x2, -.42, z], [Math.PI / 2, 0, 0], 18); h.cy(.16, .16, .32, '#6c7484', [x2, -.42, z], [Math.PI / 2, 0, 0], 12); }
        h.bx(.4, .2, .3, '#14161c', [-1.2, -.6, -.6], [.2, .3, .5], .04); h.sp(.12, '*#ff5a3a', [-1.74, .05, .45]);
      });
      // a second wreck, on its side, further down the street
      h.G([-11.3, -7.0, 1.4], [.1, .5, 1.45], () => { h.bx(2.5, .7, 1.25, '#4e5a62', [0, 0, 0], 0, .16); h.bx(1.4, .6, 1.15, '#46525a', [-.3, .58, 0], 0, .12);
        for (const xx of [.85, -.85]) { h.cy(.33, .33, .26, '#14161c', [xx, -.38, .62], [Math.PI / 2, 0, 0], 16); h.cy(.13, .13, .28, '#6c7484', [xx, -.38, .62], [Math.PI / 2, 0, 0], 10); } });
      // a burning barrel
      h.G([-3.4, -7.0, 1.6], [.15, 0, 0], () => { h.cy(.34, .34, .9, '#5a4a40', [0, 0, 0], 0, 14); for (const yy of [-.3, .3]) h.cy(.36, .36, .07, '#3a302c', [0, yy, 0], 0, 14);
        h.sp(.3, '*#ffb347', [0, .55, 0], [1, 1.3, 1], 0, 12); h.sp(.2, '*#ffe066', [.05, .75, .05], [1, 1.4, 1], 0, 10); h.sp(.12, '*#ff6a2a', [-.12, .9, 0], [1, 1.5, 1], 0, 8); });
      // the dead walking down the street
      const zom = (x2, z, s, sk, sh, ry) => h.G([x2, -7.25 + .9 * s, z], [0, ry, 0], () => {
        for (const sd of [-1, 1]) h.bx(.22 * s, .6 * s, .24 * s, '#3a3f4b', [sd * .14 * s, -.6 * s, 0], [sd * .2, 0, 0], .03);
        h.bx(.56 * s, .62 * s, .32 * s, sh, [0, 0, 0], [0, 0, .06], .05); h.bx(.42 * s, .4 * s, .4 * s, sk, [.03 * s, .52 * s, .04 * s], [.15, 0, -.1], .06);
        h.bx(.07 * s, .06 * s, .02 * s, '*#ff3a2a', [-.06 * s, .55 * s, .25 * s], 0, 0); h.bx(.07 * s, .06 * s, .02 * s, '*#ff3a2a', [.1 * s, .55 * s, .25 * s], 0, 0);
        for (const sd of [-1, 1]) h.bx(.16 * s, .16 * s, .62 * s, sk, [sd * .35 * s, .16 * s, .3 * s], [-.15, 0, 0], .03); });
      zom(-6.4, 1.7, 1.05, '#8fbf6a', '#5a4a6a', .5); zom(-8.3, 1.4, .95, '#a9c47a', '#6a3a2a', .3); zom(1.2, 1.8, 1.1, '#7aa85a', '#4a5a6a', .6); zom(2.6, 1.3, .9, '#86b066', '#7a6a52', .2); zom(-.8, 1.5, 1, '#9ab86e', '#3a4a3a', .45);
      // a toppled street sign and a fire hydrant
      h.G([-5.2, -7.3, 1.5], [0, .3, 1.3], () => { h.cy(.05, .05, 2, '#3a3f4b', [0, 0, 0], 0, 8); h.bx(.8, .5, .05, '#2f6b44', [0, 1, .05], 0, .02); h.bx(.55, .07, .06, '#e8efe8', [0, 1.05, .09], 0, .01); });
      h.G([8.6, -7.1, 1.4], [.15, 0, 0], () => { h.cy(.16, .18, .5, '#b0442a', [0, 0, 0], 0, 12); h.sp(.17, '#b0442a', [0, .27, 0], 0, 0, 10); h.cy(.07, .07, .5, '#9a3a24', [0, .05, 0], [0, 0, Math.PI / 2], 8); });
      // a streetlight bending over the road, its lamp on
      h.tu([11.8, -7.6, .9, 11.8, -4.2, .9, 11.78, -3.2, .9, 11.5, -2.9, .9, 11.1, -2.9, .9], .13, '#3a3f4b', 0, 0, 40);
      h.bx(.85, .32, .55, '#3a3f4b', [11.05, -3.0, .9], 0, .08); h.bx(.5, .12, .36, '*#ffe066', [11.05, -3.2, .9], 0, .04);
      h.cy(.22, .26, .2, '#2b2f38', [11.8, -7.55, .9], 0, 12);
      return { r: [0, 0, 0], w: 1215, h: 360, frame: [-14, -8, 13, 0] };
    },
    /* ----- Endless Waves' card: a moonlit graveyard ----- */
    h_zed(h) {
      // the moon, pitted with craters
      h.sp(1.2, HC.moon, [8.3, -2, -2], 0, 0, 36);
      for (const [x, y, r] of [[-.4, .3, .25], [.4, -.4, .18], [.5, .45, .12], [-.2, -.55, .1]]) h.sp(r, '#cfd7a0^', [8.3 + x, -2 + y, -2 + Math.sqrt(Math.max(0, 1.44 - x * x - y * y)) - r * .55]);
      // the dark hill, then the graves standing in it
      h.ex('M-15 -8.4 L-15 -6.1 Q-12 -5.6 -9 -6.1 Q-6 -6.6 -3 -6 Q-1.5 -5.7 0 -6.4 Q2.5 -5.6 5.5 -6 Q8.5 -6.4 11 -5.6 L11 -8.4 Z', 1.6, '#16201a', [0, 0, -.4], 0, .25);
      // the graveyard runs on to the left, under the title: more graves, a crooked dead tree, a broken iron fence
      for (const [x, y] of [[-13.6, -6.05], [-11.2, -6.15], [-8.1, -6.35], [-5.2, -6.25], [-2.2, -5.95]]) h.cy(.03, .1, .45, '#2f4a22', [x, y + .1, 1.5], [0, 0, -.2], 5);
      const grave = (x, y, ry, s, col) => h.G([x, y, 1.25], [0, ry, 0], () => { h.ex('M-.62 -.75 L-.62 .1 Q-.62 .72 0 .72 Q.62 .72 .62 .1 L.62 -.75 Z', .38, col, [0, 0, 0], [0, 0, 0], .07); h.sp(.14, '#3e6a2c', [.42, -.68, .2], [1.4, .6, 1]); });
      grave(-12.4, -5.55, .4, 1, '#4e566a'); grave(-9.3, -5.75, -.35, 1, '#5a6378'); grave(-6.6, -5.85, .25, 1, '#4e566a'); grave(-3.6, -5.5, -.5, 1, '#5a6378'); grave(-.8, -5.95, .3, 1, '#4e566a');
      h.G([-7.8, -5.55, 1.1], [0, -.4, .14], () => { h.bx(.34, 1.4, .3, '#4e566a', [0, 0, 0], 0, .06); h.bx(1, .32, .3, '#4e566a', [0, .28, 0], 0, .06); });
      h.G([-4.9, -6.05, 1.35], [0, .3, -.5], () => h.bx(1.1, .5, .3, '#454c5e', [0, 0, 0], 0, .05));   // a fallen stone
      h.tu([-14.2, -6.1, .6, -14.1, -4.8, .6, -13.8, -3.7, .6, -13.95, -2.9, .6], .2, '#241c18', 0, 0, 24);
      h.tu([-13.95, -4.2, .6, -13.2, -3.6, .6, -12.6, -3.5, .6, -12.2, -3.1, .6], .09, '#241c18', 0, 0, 20);
      h.tu([-14.05, -3.4, .6, -14.7, -2.8, .6, -15, -2.2, .6], .08, '#241c18', 0, 0, 16);
      h.tu([-13.8, -3.0, .6, -13.4, -2.4, .6, -13.5, -1.9, .6], .06, '#241c18', 0, 0, 14);
      for (let k = 0; k < 9; k++) { const x = -11 + k * .55, up = k !== 4 && k !== 5; if (up) h.bx(.07, .9 - (k % 3) * .1, .07, '#1c1f26', [x, -5.75 + (k % 2) * .05, .2], [0, 0, (k % 3 - 1) * .06], .01); }
      h.bx(1.9, .06, .06, '#1c1f26', [-10.2, -5.5, .2], [0, 0, .03], .01); h.bx(1.5, .06, .06, '#1c1f26', [-7.4, -5.48, .2], [0, 0, -.05], .01);
      for (const [x, y] of [[1.2, -6.2], [6.4, -6.15], [10, -5.85], [4.6, -6.2]]) h.cy(.03, .1, .45, '#2f4a22', [x, y + .1, 1.5], [0, 0, .2], 5);
      h.G([2, -5.35, 1.3], [0, .35, .05], () => {
        h.ex('M-.8 -1.25 L-.8 .45 Q-.8 1.25 0 1.25 Q.8 1.25 .8 .45 L.8 -1.25 Z', .45, '#5a6378', [0, 0, 0], 0, .08);
        h.ex(h.plus(.34, .07), .06, '#3a4152', [0, .45, .24], 0, .02);
        h.bx(.5, .06, .05, '#3a4152', [.2, -.4, .3], [0, 0, .6], .02); h.sp(.18, '#3e6a2c', [-.6, -1.15, .25], [1.4, .6, 1]);
      });
      h.G([9.75, -5.65, 1.3], [0, -.45, -.06], () => { h.ex('M-.65 -.7 L-.65 .1 Q-.65 .75 0 .75 Q.65 .75 .65 .1 L.65 -.7 Z', .4, '#4e566a', [0, 0, 0], 0, .07); h.sp(.15, '#3e6a2c', [.45, -.62, .2], [1.4, .6, 1]); });
      h.G([3.5, -5.7, 1.2], [0, .5, -.12], () => { h.bx(.38, 1.6, .34, '#4e566a', [0, 0, 0], 0, .06); h.bx(1.15, .36, .34, '#4e566a', [0, .3, 0], 0, .06); });
      return { r: [0, 0, 0], w: 1170, h: 360, frame: [-15, -8, 11, 0] };
    },
    // the zombie's hand reaching up: a torn purple sleeve, a rotting arm, clawed fingers spread, one bone poking out
    h_hand(h) {
      const Z = HC.zom, F = (x, y, a1, a2, len, bone) => h.G([x, y, 0], [0, 0, a1], () => {
        h.cy(.15, .17, len, Z, [0, len / 2, 0], 0, 12); h.sp(.17, Z, [0, len, 0], 0, 0, 12);
        h.G([0, len, 0], [.25, 0, a2], () => { h.cy(.12, .15, len * .8, bone ? HC.bone : Z, [0, len * .4, 0], 0, 10); h.cy(.0, .11, .26, HC.nail, [0, len * .8 + .1, .02], 0, 8); });
      });
      h.cy(.62, .7, 1.2, HC.shirt, [0, -2.3, 0], 0, 9); h.cy(.5, .56, 2.2, Z, [0, -1.3, 0], 0, 18);
      for (let k = 0; k < 7; k++) h.bx(.22, .3, .2, HC.shirt, [Math.cos(k * .9) * .64, -1.7 + (k % 2) * .1, Math.sin(k * .9) * .64], [0, -k * .9, .3], .04);
      h.sp(.62, Z, [0, .02, 0], [1.05, .95, .62], 0, 20);
      F(-.42, .3, .32, .28, .62); F(-.14, .45, .08, .14, .7); F(.16, .45, -.06, -.1, .7, 1); F(.42, .32, -.28, -.25, .6); F(-.58, -.15, 1.05, .5, .5);
      h.sp(.16, '#9b1a1f', [.25, .05, .52], [1.3, 1, .4]); h.sp(.08, HC.bone, [.25, .05, .58]);
      h.sp(.14, HC.rot, [-.25, -.8, .45], [1, 1.6, .5]); h.cy(.05, .03, .5, HC.blood, [.3, -.4, .5], 0, 6); h.sp(.06, HC.blood, [.3, -.68, .5]);
      return { r: [.12, -.25, 0], w: 152, h: 240, pad: .98 };
    },
    // fresh grave dirt, heaped round the hand
    h_dirt(h) {
      for (const [x, y, s] of [[-2, -.1, .9], [-1, .15, 1.1], [0, .25, 1.15], [1.05, .15, 1.05], [2, -.1, .85], [-.5, -.2, .9], [.6, -.2, .95]]) h.sp(.75 * s, x % 2 ? HC.dirt : HC.dirt2, [x, y, 0], [1.4, .55, .8], 0, 14);
      for (const [x, y] of [[-1.4, .45], [.3, .6], [1.5, .38]]) h.sp(.14, '#5a4632', [x, y, .4]);
      return { r: [.35, 0, 0], w: 480, h: 120, pad: 1 };
    },
    // a bat, wings spread, eyes glowing
    h_bat(h) {
      const wing = 'M0 0 Q.5 .55 1.3 .5 Q1.9 .45 2.3 .7 Q2.1 .3 2.2 -.1 Q1.9 .1 1.65 -.15 Q1.45 .1 1.15 -.2 Q.95 .05 .7 -.2 Q.4 -.1 0 -.15 Z';
      h.ex(wing, .06, '#1c1e24', [.15, 0, 0], 0, .02); h.ex(wing, .06, '#1c1e24', [-.15, 0, 0], [0, Math.PI, 0], .02);
      h.sp(.32, '#24222c', [0, -.05, 0], [1, 1.2, 1]); h.sp(.22, '#24222c', [0, .32, .05]);
      h.ex('M-.18 .45 L-.1 .7 L-.02 .45 Z', .05, '#24222c', [0, 0, .05], 0, .01); h.ex('M.02 .45 L.1 .7 L.18 .45 Z', .05, '#24222c', [0, 0, .05], 0, .01);
      h.sp(.05, '*#ff3a3a', [-.08, .35, .25]); h.sp(.05, '*#ff3a3a', [.08, .35, .25]);
      return { r: [.3, 0, 0], w: 136, h: 68, pad: 1 };
    },
  });
  // one of Zombie Town's blocks: turned a little to show its side, windows in rows (some lit), a parapet, vines and a bush on top
  function h3Block(h, x, y, w, ht, d, col, cols, seed) {
    h.G([x, y, 0], [0, -.42, 0], () => {
      h.bx(w, ht, d, col, [0, 0, 0], 0, .08); h.bx(w + .16, .22, d + .16, HC.brick2, [0, ht / 2 + .05, 0], 0, .05);
      const rows = Math.floor((ht - .8) / .75);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const lit = ((r * 7 + c * 3 + seed) % 5) < 2, wx = -w / 2 + (c + .5) * (w / cols), wy = ht / 2 - .6 - r * .75;
        h.bx(.26, .34, .06, lit ? HC.win : HC.dark, [wx, wy, d / 2 + .02], 0, .02);
        if (((r + c + seed) % 4) === 0) h.bx(.3, .06, .06, '#3a0a10', [wx, wy - .22, d / 2 + .05], 0, .01);
      }
      for (let k = 0; k < 2; k++) h.bx(.12, .3, .08, HC.dark, [w / 2 + .02, ht / 2 - .8 - k * 1.2, d / 2 - .3 - k * .3], [0, Math.PI / 2, 0], .02);
      // the vines: up the front, leaves along them, a bush on the roof
      const vx = -w / 2 + w * (.2 + (seed % 3) * .2), pts = []; for (let k = 0; k <= 6; k++) pts.push(vx + Math.sin(k * 1.3 + seed) * .18, ht / 2 - k * (ht * .12), d / 2 + .08);
      h.tu(pts, .06, HC.vine, 0, 0, 30);
      for (let k = 1; k < 6; k += 1) h.sp(.11, HC.leaf, [pts[k * 3] + (k % 2 ? .12 : -.12), pts[k * 3 + 1], d / 2 + .12], [1.3, .7, .5]);
      for (const [bx, bs] of [[-w * .3, .38], [w * .05, .3], [w * .32, .34]]) h.sp(bs, HC.vine, [bx, ht / 2 + .25, 0], [1.2, .7, 1], 0, 10);
      h.sp(.18, HC.leaf, [w * .4, ht / 2 + .15, d / 2], [1, .6, 1]);
    });
  }
  // the hideout: ground, a fence or a stone wall, tents or houses, a watchtower and a flag as it grows
  function h3Yard(h, t) {
    h.cy(1.75, 1.85, .3, '#5c7a3c', [0, -.6, 0], 0, 40); h.cy(1.86, 1.9, .12, '#6a5236', [0, -.8, 0], 0, 40);
    if (t === 0) {
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; if (k === 3) continue; h.bx(.08, .45, .08, OC.brown, [Math.cos(a) * 1.55, -.25, Math.sin(a) * 1.55], 0, .02); }
      h.cy(0, .75, .8, '#c9a46a', [-.5, 0, -.3], 0, 4); h.cy(0, .6, .65, '#8aa05a', [.6, -.05, .2], 0, 4);
      h.cy(.25, .3, .12, '#555', [.1, -.4, .8], 0, 10); h.sp(.15, '*#ff8a2a', [.1, -.25, .8]);
      return;
    }
    const W = t === 2 ? '#9aa3ad' : '#8a6a4a', Wd = t === 2 ? .36 : .2;
    for (const [x, z, l, ry] of [[0, -1.3, 2.6, 0], [-1.3, 0, 2.6, Math.PI / 2], [1.3, 0, 2.6, Math.PI / 2], [-.85, 1.3, .9, 0], [.85, 1.3, .9, 0]]) {
      h.bx(l, .55, Wd, W, [x, -.2, z], [0, ry, 0], .05);
      if (t === 2) for (let k = -2; k <= 2; k++) h.bx(.2, .16, Wd, W, [x + (ry ? 0 : k * l / 5), .14, z + (ry ? k * l / 5 : 0)], [0, ry, 0], .03);
    }
    h.bx(.8, .48, .1, '#6a4a2c', [0, -.22, 1.3], 0, .04);
    h.bx(.9, .6, .7, '#d8c49a', [.3, -.1, -.3], 0, .05); h.ex('M-.55 0 L0 .42 L.55 0 Z', .82, '#c0392b', [.3, .2, -.3], 0, .03);
    h.bx(.18, .3, .04, '*#ffd75e', [.3, -.12, .06], 0, .02);
    const tw = (x, z) => { h.bx(.42, 1.2, .42, t === 2 ? '#7f8894' : OC.brown, [x, .15, z], 0, .05); h.bx(.6, .12, .6, '#5a4632', [x, .78, z], 0, .03); h.cy(0, .45, .4, '#9a2a22', [x, 1.04, z], [0, Math.PI / 4, 0], 4); };
    tw(-1.25, -1.25); if (t === 2) tw(1.25, -1.25);
    h.cy(.025, .025, .9, '#ddd', [-.6, .4, .2], 0, 6); h.ex('M0 0 L.5 -.12 L0 -.26 Z', .03, OC.red, [-.58, .82, .2], 0, .01);
    if (t === 2) { h.bx(.5, .4, .5, '#5c6a4a', [-.55, -.25, .55], 0, .06); h.bx(.4, .3, .4, '#6a5236', [.85, -.3, .55], 0, .04); }
  }
