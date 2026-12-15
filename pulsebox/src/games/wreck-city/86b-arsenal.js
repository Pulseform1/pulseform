
  /* ================= the oddball arsenal: 20 more guns, from a pocket pea shooter to a meteor shower =================
     Their stats are in WEAPONS (10-data.js, the ones with g3: true). This part holds everything else they need: the art
     (GART, which also builds the 3D shop picture and the gun in your hands), the size in your hands (GUNS/GUN2), their
     sounds, and their tricks: playerFire hands them to gun3Fire, fireBullet to gun3Hit, the rockets to gun3Steer and
     gun3Boom, and drawEffects3 draws their extra effects with gun3Fx. */

  /* ---------- in your hands: [len, height, width], and a box for the flat fallback (see GUNS, GUN2 in 77-actors.js) ---------- */
  Object.assign(GUNS, { peashot: [9, 3.4, 2.4], spudgun: [30, 6, 5.6], zipgun: [14, 4, 3.2], flaregun: [14, 5.4, 3.6], blunder: [30, 4, 3.4], lever: [36, 3.6, 3],
    burst: [28, 4.6, 3.4], ricochet: [28, 4.4, 3.4], flechette: [30, 4.4, 3.8], bloodlet: [13, 4.6, 3.2], cryo: [30, 5.4, 4], sticky: [26, 6.4, 5.6], seeker: [18, 5, 3.4],
    sawblade: [30, 6.8, 5], sunlance: [34, 5.6, 4.4], prism: [30, 6, 4.4], quake: [30, 8.4, 8], swarm: [32, 9, 9], wraith: [44, 4.4, 3.6], starfall: [32, 9, 9],
    needler: [30, 5, 3.6], lantern: [38, 7, 5], banshee: [36, 5.6, 4.4], hydra: [32, 9, 9], singular: [32, 9, 9], fortune: [34, 5.6, 4.4] });
  Object.assign(GUN2, { spudgun: [-14, 24, 10, 7, 6, '#d9dde2'], blunder: [22, 26.5, 8, 5, 5, '#c9a04a'], flaregun: [10, 27, 4, 5, 5, '#ff3b3b'], cryo: [10, 30.5, 10, 3, 3, '#9ff3ff'],
    sticky: [4, 26.5, 8, 9, 7, '#2a2c31'], sawblade: [-2, 31, 9, 9, 3, '#a9b0ba'], sunlance: [6, 26.5, 6, 6, 6, '#ffd84a'], prism: [16, 28, 8, 9, 5, '#c8f4ff'],
    quake: [22, 26.5, 8, 14, 12, '#55603a'], swarm: [26, 26.5, 6, 8, 8, '#a8302a'], wraith: [16, 30.5, 12, 3, 3, '#6dffd8'], starfall: [22, 26.5, 10, 10, 10, '#7f9bff'],
    needler: [12, 27, 6, 3, 3, '#b6ff3a'], lantern: [10, 28, 7, 7, 7, '#9fdcff'], banshee: [26, 26.5, 6, 6, 6, '#d9c8ff'], hydra: [26, 26.5, 6, 8, 8, '#3fbf7a'], singular: [22, 26.5, 10, 10, 10, '#d08bff'], fortune: [-4, 26.5, 5, 7.5, 7.5, '#c4161e'] });

  /* ---------- the art (side view, the muzzle to the right: see GART in 80-hud.js for the part codes) ---------- */
  // a sawblade's teeth and a star, as polygons
  const g3Teeth = (cx, cy, r, n, m) => { const A = []; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = a0 + TAU / n * .55; A.push(cx + Math.cos(a0) * r * .78, cy + Math.sin(a0) * r * .78, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r); } return ['p', A, m]; };
  const g3Star = (cx, cy, r, m) => { const A = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, q = i % 2 ? r * .45 : r; A.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } return ['p', A, m]; };
  const PVC = '#eef0f2', PVC2 = '#d6dbe1';
  Object.assign(GART, {
    // a pocket pistol: polished steel, a pearl grip, gold screws
    peashot: [['p', [-11, -1, -3, -1, -1, 10.5, -8.5, 11.5], '#f1e9da'], ['l', -9, 3, -3.5, 3, 'rgba(0,0,0,.15)', .5], ['l', -8.5, 6, -3, 6, 'rgba(0,0,0,.15)', .5], ['c', -6, 4.5, 1, 'G'],
      ['r', -12, -3.4, 18, 4, 'S', 1], ['s', -4, 0, 6.5, 4.5, 2], ['l', -1, 1, -.4, 3.6, '#15171a', 1],
      ['r', -12.5, -8.4, 21, 5.6, 'S', 1.4], ['g', -12, -7.8, -8, -3.4, 4], ['k', -1, -7.2, 4, 2], ['c', -9.8, -2, .7, 'G'], ['c', 3.6, -2, .7, 'G'],
      ['r', 8.5, -7.6, 2.4, 3.6, 'K', .5], ['r', 10.6, -6.6, .8, 1.6, '#0c0d10', 0], ['r', 6.4, -9.6, 1.4, 1.4, 'B', 0], ['r', -12, -9.6, 2.2, 1.4, 'B', 0]],
    // plumbing pipe, glue and a barbecue igniter: the potato is still sticking out
    spudgun: [['r', -31, -10.5, 3, 15, PVC2, 1.2], ['r', -29, -9.5, 17, 13, PVC, 3.2], ['l', -26, -9.5, -15, -9.5, 'rgba(255,255,255,.5)', .8],
      ['r', -13, -10.5, 1.6, 15, '#8a5fc4', .4], ['p', [-12, -8.5, -6, -6, -6, .5, -12, 3], PVC2],
      ['r', -6, -6, 34, 6.5, PVC, 1.6], ['r', 4, -6.8, 5, 8, '#8a9098', .8], ['g', 4.5, -6.2, 8.5, 1, 3], ['r', -6.6, -6.8, 1.4, 8, '#8a5fc4', .3],
      ['c', 29.5, -2.8, 3.4, '#b8894a'], ['c', 28.5, -3.8, .6, '#7a5a2e'], ['r', 26.5, -7.2, 3, 9, PVC2, 1],
      ['p', [-24, 3.5, -17, 3.5, -15, 14, -22, 14], PVC], ['s', -17.5, 3.5, 6, 4.5, 2], ['r', -16.5, 4.2, 3, 2.6, 'R', 1], ['c', -15, 5.5, 1.1, '*#ff4a3a'],
      ['l', -14, -3, -9, 3.6, '#c33c3c', .8], ['r', -22, -15, 6, 4.6, 'B', 1.2], ['r', -20.6, -16.6, 3, 1.8, 'R', .6]],
    // a steel pipe taped to a wooden block, a nail for a firing pin and a rubber band for a hammer
    zipgun: [['p', [-15, -4, -3, -4, -1, 12, -10, 13, -13, 4], 'W'], ['l', -12, 1, -5, 1, 'rgba(0,0,0,.25)', .6], ['c', -7, 8, .9, 'S'], ['c', -9, 3.5, .9, 'S'],
      ['r', -14, -10, 30, 5.6, '#8c6a52', 2], ['l', -12, -9, 12, -9, 'rgba(255,220,180,.35)', .6], ['r', -17, -11, 4, 7.6, 'K', 1], ['r', 14.5, -10.6, 3.4, 6.8, 'K', .8], ['r', 17.4, -8.4, .8, 2.4, '#0c0d10', 0],
      ['r', -7, -10.6, 3, 6.8, '#aab0b6', .4], ['c', -5.5, -11.4, 1, 'S'], ['r', 4, -10.6, 6, 6.8, '#7d8288', .5], ['g', 4.5, -10.2, 9.5, -4.2, 4],
      ['l', -14, -6, -21, -3, '#d0423a', 1.1], ['l', -21, -3, -6, -3, '#d0423a', 1.1], ['c', -19, -7.4, 1.3, 'S'], ['l', -19, -7.4, -14, -7.4, 'S', .8],
      ['s', -6, 0, 6.5, 4.5, 2], ['l', -3, 1, -2.4, 4, '#15171a', 1.1]],
    // bright orange plastic, a fat short barrel with the flare glowing inside
    flaregun: [['p', [-13, -1, -4, -1, -2, 12.5, -10.5, 13.5], '#f26a1b'], ['g', -11, 3, -4, 11, 0], ['c', -7, 11.4, 1, 'B'],
      ['r', -15, -4.4, 18, 5, '#f26a1b', 1.4], ['p', [-14, -9, -19, -13.4, -17.6, -14.6, -12, -11], 'B'], ['s', -4, 0, 7, 4.5, 2], ['l', -1, 1, -.4, 4, '#15171a', 1.2],
      ['r', -13, -13, 29, 9.4, '#ff7a22', 3.4], ['l', -11, -12, 14, -12, 'rgba(255,255,255,.35)', .9], ['k', -6, -10, 10, 1.4], ['c', -12, -4, 1.4, 'B'],
      ['r', 15, -13.6, 3.4, 10.6, '#d14d10', 1.2], ['c', 18.6, -8.3, 3.2, '*#ff3b3b'], ['c', 18.6, -8.3, 1.4, '*#fff0c0'], ['r', 10, -15, 1.4, 2, 'B', 0]],
    // walnut and brass, a bell-mouthed barrel
    blunder: [['p', [-37, -2, -18, -6.5, -14, 0, -18, 3, -30, 9.5, -37, 9.5], 'W'], ['r', -38, -2.5, 2, 12.4, 'N', .6], ['r', -18, -7.4, 14, 6.4, 'W', 1.6],
      ['r', -16.5, -6.6, 10, 4.6, 'N', 1.2], ['c', -14, -4.3, .8, 'K'], ['c', -9, -4.3, .8, 'K'], ['p', [-14, -6.4, -17.4, -11.6, -15.4, -12.6, -11.8, -7], 'B'],
      ['r', -6, -3.8, 26, 3.8, 'W', 1.6], ['l', -4, -.8, 20, -.8, '#5a3b22', .9],
      ['r', -6, -7.8, 31, 4, 'N', .5], ['p', [24, -7.8, 34, -12.6, 35.4, -12.6, 35.4, 2, 34, 2, 24, -3.8], 'N'], ['r', 34.6, -13, 2, 15.4, '#9c7a2a', .6], ['r', 36.2, -11.4, .8, 12, '#0c0d10', 0],
      ['r', 2, -8.4, 1.6, 8.8, '#9c7a2a', .3], ['r', 14, -8.4, 1.6, 8.8, '#9c7a2a', .3], ['s', -14.5, 0, 7, 4.5, 2], ['l', -11, 1, -10.4, 4, '#15171a', 1.1]],
    // a cowboy's lever-action: walnut, a brass receiver, a long blued barrel
    lever: [['p', [-36, -3, -19, -5, -18, 2, -22, 3, -33, 9, -36, 9], 'L'], ['r', -37, -3.5, 2, 13, 'B', .6], ['l', -33, 0, -21, -1.5, 'rgba(0,0,0,.2)', .6],
      ['r', -19, -7.4, 15, 9, 'N', 1.6], ['c', -14, -3, .9, 'K'], ['c', -9, -3, .9, 'K'], ['l', -18, -1, -5, -1, 'rgba(0,0,0,.25)', .5], ['p', [-19, -6.4, -22.4, -10.6, -20.8, -11.6, -17.2, -7.6], 'B'],
      ['s', -15, 1.4, 6, 4, 1.8], ['l', -16, 1.5, -15, 6, '#2a2c31', 1.3], ['q', -11, 7.4, 3.6, '#2a2c31', 1.4], ['l', -12, 1.6, -11.4, 3.6, '#15171a', 1],
      ['r', -4, -7, 40, 3, 'K', .4], ['r', -4, -3.8, 33, 2.4, 'K', .3], ['r', -4, -4.6, 16, 4.8, 'L', 1.8], ['r', 28, -7.4, 1.8, 6.8, 'K', .3],
      ['r', 33, -8.8, 1.2, 1.8, 'G', 0], ['r', 2, -8.6, 1.8, 1.6, 'B', 0]],
    // a sand-coloured bullpup with a red dot and three orange burst lights
    burst: [['p', [-31, -7.5, 6, -7.5, 9, -3.5, 9, 3, -31, 3], 'T'], ['r', -32.5, -8, 2.6, 11.6, 'B', .6], ['r', -29, -9.8, 14, 2.6, 'B', 1],
      ['p', [-23, 3, -16.5, 3, -15.5, 12.5, -22, 13], 'B'], ['l', -22, 7, -16, 7, 'rgba(255,255,255,.12)', .5], ['p', [-6, 3, -1, 3, 0, 13, -5, 13], 'B'], ['s', -9, 3, 7, 4.5, 2],
      ['r', 9, -6.4, 12, 8.4, 'B', 1.6], ['k', 11, -4.6, 2, 1.2], ['k', 14.5, -4.6, 2, 1.2], ['k', 18, -4.6, 2, 1.2], ['r', 21, -3.6, 9, 2.6, 'K', 0], ['r', 29, -4.8, 4.6, 5, 'M', .6], ['k', 30.6, -4.2, 1, 3.8],
      ['r', -16, -10.2, 22, 2.6, 'K', 0], ['g', -15, -10.2, 5, -7.6, 9], ['r', -6, -14.6, 8, 4.6, 'B', 1.2], ['c', 2, -12.3, 1.3, '*#ff4040'],
      ['k', -12, -5.8, 6, 2], ['c', -25, -2, 1, '*#ff9a2a'], ['c', -22, -2, 1, '*#ff9a2a'], ['c', -19, -2, 1, '*#ff9a2a']],
    // a chrome carbine with yellow chevrons and an angled deflector on the muzzle
    ricochet: [['p', [-33, -6.5, -20, -6.5, -20, -3, -29, -3, -29, 4, -20, 2, -20, 5.5, -33, 7.5], 'S'], ['r', -34, -7, 2, 15, 'B', .6],
      ['p', [-20, -8.5, 4, -8.5, 8, -5, 8, 2.5, -20, 2.5], 'S'], ['p', [-15, -7, -12, -7, -9, -3, -12, 1, -15, 1, -12, -3], 'Y'], ['p', [-8, -7, -5, -7, -2, -3, -5, 1, -8, 1, -5, -3], 'Y'],
      ['p', [-12.5, 2.5, -7.5, 2.5, -5.5, 13, -11, 13], 'B'], ['s', -9.5, 2.5, 7, 4.5, 2], ['p', [-2, 2.5, 3, 2.5, 5.5, 11.5, .5, 12], 'K'],
      ['r', 8, -6.8, 12, 7.4, 'K', 1.2], ['k', 10, -5, 2.4, 1.2], ['k', 14, -5, 2.4, 1.2], ['r', 20, -4.6, 10, 2.4, 'S', 0], ['p', [29, -7, 35.5, -9.4, 35.5, 1.4, 29, -1], 'Y'], ['k', 31, -6.6, 1, 5.6],
      ['r', -12, -12, 13, 3.4, 'K', 1.2], ['c', 1.6, -10.3, 1.2, '*#ffe066']],
    // a teal-steel pump with a heat shield and a side saddle of dart shells
    flechette: [['p', [-34, -4, -19, -6.5, -18, 2, -24, 3, -32, 8.5, -34, 8.5], 'B'], ['r', -35, -4.5, 2, 13, 'B', .6],
      ['r', -19, -8.6, 20, 10.6, '#3d5a55', 1.6], ['r', -17, -6.6, 12, 5.2, 'B', .8], ['r', -16, -6, 2, 4, 'S', .5], ['r', -13, -6, 2, 4, 'S', .5], ['r', -10, -6, 2, 4, 'S', .5], ['r', -7, -6, 2, 4, 'S', .5],
      ['p', [-15, 2, -10, 2, -8, 12, -13.5, 12], 'B'], ['s', -11.5, 2, 6.5, 4.5, 2],
      ['r', 1, -8, 33, 3, 'K', .4], ['r', 3, -9.2, 22, 3.4, '#3d5a55', 1], ['k', 5, -8.6, 2.2, 1.4], ['k', 9.5, -8.6, 2.2, 1.4], ['k', 14, -8.6, 2.2, 1.4], ['k', 18.5, -8.6, 2.2, 1.4],
      ['r', 1, -4.6, 27, 2.6, 'K', .3], ['r', 6, -5.6, 13, 6, 'B', 2], ['g', 7, -5.2, 18, .2, 6], ['r', 32, -8.8, 3, 4.6, 'M', .5]],
    // a crimson pistol with a gold line and a glass vial of blood in the grip
    bloodlet: [['p', [-14, -1, -5, -1, -2, 13, -11, 14], 'B'], ['r', -11, 2, 4.4, 9.4, '*#ff2a4a', 1.8], ['l', -11, 2, -6.6, 2, 'G', .8], ['l', -11, 11.4, -6.6, 11.4, 'G', .8],
      ['r', -16, -3.4, 30, 4.6, 'B', 1], ['s', -6, .5, 9, 5.5, 2.5], ['l', -2, 1.5, -1.2, 4.6, '#15171a', 1.2],
      ['r', 2, -2.8, 12, 4.6, 'S', 1.6], ['r', 3.4, -2.1, 9, 3.2, '*#ff2a4a', 1.4],
      ['r', -17, -10.4, 33, 7.6, '#5a1420', 1.4], ['g', -16, -9.8, -11, -3.4, 5], ['r', -17, -7.2, 33, 1, 'G', 0], ['k', 0, -9.6, 7, 2.2],
      ['p', [16, -10.4, 20.5, -7.6, 16, -4.8], 'S'], ['r', 11.4, -12, 2, 1.6, 'G', 0], ['r', -16, -12, 3, 1.6, 'G', 0]],
    // white and ice-blue, a coolant tank on top and frost fins along the barrel
    cryo: [['p', [-34, -5, -19, -5, -18, 3, -24, 3, -32, 8.5, -34, 8.5], '#e8f1f6'], ['r', -35, -5.5, 2, 14, '#2f6a8a', .6],
      ['r', -19, -8.4, 22, 10.6, '#e8f1f6', 2.2], ['r', -19, -4, 22, 1.4, '*#7fe8ff', 0], ['r', -14.6, -14.6, 15, 5.8, 'S', 2.8], ['r', -12.8, -13.8, 11.4, 4.2, '*#9ff3ff', 2],
      ['r', -12, -9.4, 2, 1.2, 'K', 0], ['r', -4, -9.4, 2, 1.2, 'K', 0], ['p', [-15, 2.2, -10, 2.2, -8, 12.5, -13.5, 12.5], 'B'], ['s', -11.5, 2.2, 6.5, 4.5, 2], ['r', -3, 2.2, 6, 8, '#2f6a8a', 1.4],
      ['r', 3, -5.4, 26, 3, 'K', .4], ['r', 6, -9, 1.6, 10, '#bfe6f5', .4], ['r', 9.6, -9, 1.6, 10, '#bfe6f5', .4], ['r', 13.2, -9, 1.6, 10, '#bfe6f5', .4], ['r', 16.8, -9, 1.6, 10, '#bfe6f5', .4], ['r', 20.4, -9, 1.6, 10, '#bfe6f5', .4],
      ['c', 30, -3.9, 3.2, '#2f6a8a'], ['c', 30, -3.9, 1.8, '*#bff7ff']],
    // lime green and black: a fat barrel and a drum of glowing sticky bombs
    sticky: [['p', [-33, -5, -20, -5, -20, -2, -29, -2, -29, 4, -20, 3, -20, 6, -33, 7], 'B'],
      ['r', -20, -9.5, 18, 12.5, '#7bc23a', 2.6], ['g', -18, -8, -6, 1, 5], ['p', [-14, 3, -9, 3, -7, 13, -12.5, 13], 'B'], ['s', -10, 3, 6, 4.5, 2],
      ['r', -4, -12, 14, 17, 'B', 2.4], ['r', .2, -9.8, 5.6, 5.6, '*#c6ff4d', 2.8], ['r', .2, -3.2, 5.6, 5.6, '*#c6ff4d', 2.8], ['r', 2.4, -7.6, 1.2, 1.2, '#3a5a1a', .6], ['r', 2.4, -1, 1.2, 1.2, '#3a5a1a', .6], ['r', -3, -12.6, 12, 1.6, 'Y', .4], ['r', -3, 4.2, 12, 1.6, 'Y', .4],
      ['r', 10, -8.4, 19, 8.6, 'K', 2.4], ['r', 27.4, -9.8, 4.4, 11.4, '#7bc23a', 1.4], ['r', 31.4, -8, .8, 7.8, '#0c0d10', 0], ['c', 31.2, -4.1, 1.6, '*#c6ff4d'],
      ['p', [14, .2, 18.5, .2, 19.5, 10.5, 15, 10.5], 'B'], ['r', -15, -13.4, 9, 3.6, 'K', 1], ['c', -6.4, -11.6, 1, '*#c6ff4d']],
    // black with a neon green stripe, a tracking eye and an antenna on top
    seeker: [['l', -27, -3, -16, -3, 'S', 1.4], ['l', -27, 3, -16, 1, 'S', 1.4], ['r', -29.4, -5, 2.6, 9.6, 'B', .8],
      ['r', -16, -8.4, 24, 10, '#1f2629', 1.8], ['r', -16, -3.6, 24, 1.4, '*#9dff3a', 0], ['k', -6, -7.4, 6, 2],
      ['r', -9, -14.6, 11, 5.8, 'B', 1.8], ['c', 2.4, -11.7, 2.6, '#1f2629'], ['c', 2.4, -11.7, 1.5, '*#9dff3a'], ['l', -7, -14.6, -9, -19, 'S', .8], ['c', -9.2, -19.4, 1, '*#9dff3a'],
      ['p', [-13, 1.6, -8, 1.6, -6, 12, -11.5, 12], 'B'], ['s', -9.5, 1.6, 6.5, 4.5, 2], ['p', [0, 1.6, 5, 1.6, 9, 13, 4, 14], '#1f2629'], ['l', 1.6, 5, 5.6, 5, '*#9dff3a', .6],
      ['r', 8, -7, 10, 6.4, 'K', 1.2], ['k', 10, -5.4, 1.6, 3.2], ['k', 13, -5.4, 1.6, 3.2], ['r', 18, -5.2, 6, 2.6, 'K', 0], ['r', 23.6, -6, 3, 4.2, 'M', .6], ['c', 27.2, -3.9, 1, '*#9dff3a']],
    // hazard orange with black stripes, a drum of sawblades and one loaded in the jaws
    sawblade: [['p', [-34, -4, -20, -6.5, -19, 2, -24, 3, -32, 8.5, -34, 8.5], 'B'], ['r', -35, -4.5, 2, 13, 'B', .6],
      ['r', -20, -8.4, 30, 10.4, '#e8741c', 2.2], ['p', [-5, -8.4, -2, -8.4, -6, 2, -9, 2], 'B'], ['p', [1, -8.4, 4, -8.4, 0, 2, -3, 2], 'B'], ['l', -20, -5, 10, -5, 'rgba(255,255,255,.18)', .6],
      g3Teeth(-10, -14, 8.6, 14, 'S'), ['c', -10, -14, 6.4, 'S'], ['q', -10, -14, 4.4, 'rgba(0,0,0,.25)', .6], ['c', -10, -14, 2.4, 'K'],
      ['r', 10, -7.6, 18, 2.4, 'S', 0], ['r', 10, -1.6, 18, 2.4, 'S', 0], ['r', 9, -8.4, 4, 9, 'K', 1],
      g3Teeth(27, -3.2, 6, 12, 'S'), ['c', 27, -3.2, 4.4, '#d8dde6'], ['c', 27, -3.2, 1.4, 'K'],
      ['p', [-15, 2, -10, 2, -8, 12.5, -13.5, 12.5], 'B'], ['s', -11.5, 2, 6.5, 4.5, 2]],
    // white and gold, a little sun burning in a ring
    sunlance: [['p', [-35, -5, -20, -6, -19, 3, -25, 3, -32, 8.5, -35, 8.5], '#f3efe6'], ['r', -36, -5.5, 2, 14, 'G', .6], ['l', -33, 1, -22, -1, 'G', .8],
      ['p', [-15, -8, -4, -8, -6, -13, -12, -13], 'G'], ['r', -20, -8.4, 26, 11.4, 'G', 3], ['r', -18, -6.4, 10, 7.4, '#f3efe6', 1.8],
      ['c', 0, -2.7, 5.8, '#f3efe6'], ['c', 0, -2.7, 4.2, '*#ffb000'], ['c', 0, -2.7, 2, '*#fff6c0'],
      ['r', 6, -5, 26, 3, '#f3efe6', .6], ['p', [20, -9.4, 34, -6.4, 34, -5.2, 20, -6.4], 'G'], ['p', [20, 1.2, 34, -1.6, 34, -.4, 20, 3.8], 'G'], ['c', 35, -3.5, 1.8, '*#ffd84a'],
      ['p', [-15, 3, -10, 3, -8, 13, -13.5, 13], 'B'], ['s', -11.5, 3, 6.5, 4.5, 2]],
    // a dark gunmetal body, rainbow light strips and a crystal prism up front
    prism: [['p', [-33, -5, -19, -5, -18, 3, -24, 3, -31, 8.5, -33, 8.5], '#20243a'], ['r', -34, -5.5, 2, 14, 'S', .6],
      ['r', -19, -8.4, 26, 11.4, '#20243a', 2.6], ['r', -17, -6.4, 16, 1, '*#ff4d4d', 0], ['r', -17, -5, 16, 1, '*#ff9a2a', 0], ['r', -17, -3.6, 16, 1, '*#ffe14a', 0], ['r', -17, -2.2, 16, 1, '*#5aff7a', 0], ['r', -17, -.8, 16, 1, '*#4dc4ff', 0],
      ['r', -14, -12.6, 10, 3.6, 'K', 1.2], ['r', 6, -12.6, 3, 19, 'S', .8], ['p', [9, -11.6, 21, -3.4, 9, 4.8], '#bfeaff'], ['p', [11, -7.6, 17, -3.4, 11, .8], '*#ffffff'],
      ['r', 20.6, -5.2, 10, 3.6, 'S', .8], ['c', 31.6, -3.4, 2, '*#ffffff'], ['p', [-15, 3, -10, 3, -8, 13, -13.5, 13], 'B'], ['s', -11.5, 3, 6.5, 4.5, 2]],
    // a heavy olive cannon: a piston, a pressure gauge and a flared horn
    quake: [['r', -31, -8.4, 5.4, 11, 'K', 1.6], ['r', -27, -10.4, 28, 14.6, 'M', 2.6], ['r', -23, -16.6, 3, 6.4, 'K', .8], ['r', -21, -15.2, 17, 4, 'S', 1.6], ['r', -6, -16, 3, 5.6, 'K', .8],
      ['c', -11, -3.2, 4.2, '#f3efe6'], ['q', -11, -3.2, 4.2, '#30353d', 1], ['l', -11, -3.2, -8.6, -5.6, 'R', .8], ['c', -11, -3.2, .8, 'K'], ['g', -25, -8, -17, 2, 4],
      ['p', [0, -8.4, 22, -15.6, 24, -15.6, 24, 9.6, 22, 9.6, 0, 2.4], '#55603a'], ['r', 8, -11.8, 2, 17.4, 'K', .6], ['r', 15, -13.8, 2, 21.4, 'K', .6], ['r', 23.6, -15.6, 1.8, 25.2, '*#bfe9ff', .6],
      ['p', [-19, 4.2, -14, 4.2, -12, 14, -17.5, 14], 'B'], ['s', -15.5, 4.2, 6.5, 4.5, 2], ['p', [-3, 4.2, 2, 4.2, 2, 13, -2, 13], 'B']],
    // a shoulder pod of homing missiles: two noses peeking out, a targeting screen on top
    swarm: [['r', -31, -12.4, 5, 13, 'K', 1.6], ['r', -27, -14.4, 39, 16.4, '#3a4250', 3], ['r', -10, -14.4, 2.4, 16.4, 'Y', .4], ['r', -5, -14.4, 2.4, 16.4, 'Y', .4], ['g', -24, -12, -14, 0, 5],
      ['p', [12, -12.6, 18, -12.6, 22, -10, 18, -7.4, 12, -7.4], 'R'], ['p', [12, -5, 18, -5, 22, -2.4, 18, .2, 12, .2], 'R'], ['r', 14, -12.6, 1.4, 5.2, '#f3efe6', 0], ['r', 14, -5, 1.4, 5.2, '#f3efe6', 0],
      ['r', 11, -14.8, 2.4, 17.2, 'K', .8], ['r', -15, -21, 10, 6.4, 'B', 1.2], ['r', -13.6, -19.8, 7.2, 4, '*#ff5a3a', .6], ['l', -10, -14.4, -10, -15, 'K', 1],
      ['p', [-17, 2, -12, 2, -10, 12, -15.5, 12], 'B'], ['s', -13.5, 2, 6.5, 4.5, 2], ['p', [2, 2, 6, 2, 7, 11, 3, 11], 'B']],
    // a long black-violet rifle with spectral coils and a teal scope
    wraith: [['p', [-39, -4, -22, -5, -20, 2, -24, 3, -28, 1, -32, 8.5, -39, 8.5], '#1d1a2b'], ['k', -34, -1, 5, 3.6], ['r', -40, -4.5, 2, 13.4, 'K', .6],
      ['r', -22, -7.4, 22, 9.4, '#1d1a2b', 1.8], ['r', -22, -3.4, 22, 1, '*#6dffd8', 0],
      ['r', 0, -5.8, 40, 2.6, 'M', .3], ['r', 0, -7.4, 8, 5.6, '#1d1a2b', 1], ['r', 10, -7.8, 1.8, 6.6, '*#6dffd8', .4], ['r', 17, -7.8, 1.8, 6.6, '*#6dffd8', .4], ['r', 24, -7.8, 1.8, 6.6, '*#6dffd8', .4], ['r', 31, -7.8, 1.8, 6.6, '*#6dffd8', .4],
      ['r', 39, -6.8, 3.6, 4.6, '#1d1a2b', .6], ['c', 43, -4.5, 1.4, '*#6dffd8'],
      ['r', -18, -14, 20, 3.8, 'K', 1.6], ['p', [2, -15, 6, -16, 6, -9.4, 2, -10.4], 'K'], ['r', 5.4, -15.4, 1, 5.6, '*#6dffd8', .3], ['r', -12, -10.4, 2.4, 3, 'B', 0], ['r', -4, -10.4, 2.4, 3, 'B', 0],
      ['p', [-17, 2, -12, 2, -10, 12, -15.5, 12], 'B'], ['s', -13.5, 2, 6.5, 4.5, 2], ['l', 30, -3, 26, 8, '#2c2f35', 1.2], ['l', 30, -3, 34, 8, '#2c2f35', 1.2]],
    // midnight blue with gold trim and stars, a caged orb with a star burning inside
    starfall: [['p', [-33, -12.4, -28, -10.4, -28, 3.4, -33, 6.4], 'G'], ['r', -28, -10.4, 32, 13.8, '#141a3a', 3], ['r', -28, -10.4, 32, 1.8, 'G', .6], ['r', -28, 1.6, 32, 1.8, 'G', .6],
      ['c', -21, -5, 1, '*#fff6c0'], ['c', -15, -2, .7, '*#bfe0ff'], ['c', -9, -6, .9, '*#ffffff'], ['c', -4, -2.6, .6, '*#ffd84a'], ['c', -18, -7.4, .5, '*#bfe0ff'],
      ['r', -18, -15.6, 10, 4, 'K', 1.2], ['c', -8.6, -13.6, 1, '*#9fb4ff'],
      ['r', 4, -12.6, 3, 17.6, 'G', 1], ['p', [6, -12.6, 22, -13.6, 24, -11.6, 8, -10.6], 'G'], ['p', [6, 5, 22, 6, 24, 4, 8, 3], 'G'],
      ['c', 14.5, -3.6, 8.4, '#141a3a'], ['c', 14.5, -3.6, 6.6, '*#6f8cff'], g3Star(14.5, -3.6, 5, '*#fff6c0'), ['c', 14.5, -3.6, 1.4, '*#ffffff'],
      ['p', [-17, 3.4, -12, 3.4, -10, 13, -15.5, 13], 'B'], ['s', -13.5, 3.4, 6.5, 4.5, 2]],
    // the gem arsenal ----------
    // dusk-violet, a venom canister on top and three needle barrels with glowing tips
    needler: [['p', [-30, -6, -16, -7, -15, 0, -19, 1, -24, 0, -27, 6, -31, 6], '#2b1f3a'], ['r', -31.5, -6.5, 2, 13, 'K', .6],
      ['r', -17, -9, 24, 10, '#2b1f3a', 2], ['r', -17, -5, 24, 1, '*#b6ff3a', 0], ['g', -15, -8, -9, -1, 4],
      ['r', -12, -15, 12, 5.6, 'K', 1.4], ['c', -6, -12.2, 2.2, '*#b6ff3a'], ['c', -6.6, -12.8, .7, '*#efffd0'],
      ['r', 7, -8.6, 5, 8.6, 'K', 1], ['r', 12, -8.4, 14, 1.6, 'S', .3], ['r', 12, -5.4, 16, 1.6, 'S', .3], ['r', 12, -2.4, 14, 1.6, 'S', .3],
      ['p', [26, -8.6, 29, -7.6, 26, -6.6], '*#b6ff3a'], ['p', [28, -5.6, 31, -4.6, 28, -3.6], '*#b6ff3a'], ['p', [26, -2.6, 29, -1.6, 26, -.6], '*#b6ff3a'],
      ['p', [-13, 1, -8, 1, -6, 12, -11.5, 12], 'B'], ['s', -9.5, 1, 6.5, 4.5, 2], ['p', [0, 1, 6, 1, 8, 9, 3, 9], '#3a2a50']],
    // a brass-caged glass lantern full of lightning, on a blue-steel rifle with coil rings at the muzzle
    lantern: [['p', [-36, -4, -20, -6, -18, 2, -22, 3, -30, 8.5, -36, 8.5], 'W'], ['r', -37, -4.5, 2, 13.4, 'B', .6],
      ['r', -20, -8, 15, 10, '#2a3f5a', 2], ['g', -18, -6, -10, 0, 4],
      ['c', 5, -5, 8.2, '*#9fdcff'], ['c', 5, -5, 5, '*#e8fbff'], ['l', 2, -10, 6, -6, '*#3a8fff', .9], ['l', 6, -6, 3, -3, '*#3a8fff', .9], ['l', 3, -3, 8, 1, '*#3a8fff', .9],
      ['r', -6, -15, 2.4, 20, 'N', .8], ['r', 13.6, -15, 2.4, 20, 'N', .8], ['r', -6, -16.6, 22, 2.4, 'N', 1], ['r', -6, 3.4, 22, 2.4, 'N', 1], ['q', 5, -19.4, 2.6, 'N', 1.1],
      ['r', 16, -7, 20, 3.2, 'K', .4], ['r', 20, -8.4, 1.6, 6, '*#8fe3ff', .3], ['r', 25, -8.4, 1.6, 6, '*#8fe3ff', .3], ['r', 30, -8.4, 1.6, 6, '*#8fe3ff', .3],
      ['r', 36, -8.2, 3.4, 5.6, 'N', .6], ['c', 40.4, -5.4, 1.4, '*#d8f8ff'],
      ['p', [-17, 2, -12, 2, -10, 12, -15.5, 12], 'B'], ['s', -13.5, 2, 6.5, 4.5, 2]],
    // bone-white double barrel with violet fittings and a flared, wailing mouth
    banshee: [['p', [-38, -3, -20, -6, -18, 2, -22, 3, -32, 9, -38, 9], '#e8e4f0'], ['r', -39, -3.5, 2, 13, '#5a4a7a', .6], ['c', -27, 2.4, 1.4, '*#b89cff'],
      ['r', -20, -8.6, 16, 11, '#5a4a7a', 2], ['k', -17, -6.4, 9, 2], ['r', -15, -2.6, 7, 1, '*#d9c8ff', 0],
      ['r', -4, -8, 31, 3.6, '#e8e4f0', .6], ['r', -4, -4, 31, 3.6, '#e8e4f0', .6], ['r', 2, -9, 2, 9.2, '#5a4a7a', .4], ['r', 13, -9, 2, 9.2, '#5a4a7a', .4],
      ['r', 0, .2, 16, 4.6, '#5a4a7a', 1.6], ['g', 2, .8, 14, 4.4, 5],
      ['p', [26, -8.6, 34, -12.6, 35.6, -12.6, 35.6, 4.4, 34, 4.4, 26, .4], '#5a4a7a'], ['r', 35, -12, 1.6, 16, '*#d9c8ff', .5], ['c', 31, -4.1, 1.3, '*#b89cff'],
      ['p', [-17, 3, -12, 3, -10, 12.5, -15.5, 12.5], '#5a4a7a'], ['s', -13.5, 3, 6.5, 4.5, 2]],
    // a three-headed launcher: a green tube, gold bands and three warheads with yellow eyes
    hydra: [['r', -32, -12, 5, 13, 'K', 1.6], ['r', -27, -14.4, 36, 16.4, '#1f3a2e', 3], ['r', -27, -14.4, 36, 2, 'G', .6], ['r', -27, 0, 36, 2, 'G', .6],
      ['g', -22, -11, -10, -2, 5], ['r', -6, -12, 10, 10, '#2f5a46', 2], ['r', 9, -15, 3, 18, 'K', .8],
      ['p', [12, -14, 18, -14, 23, -11.6, 18, -9.2, 12, -9.2], '#3fbf7a'], ['p', [12, -8.4, 20, -8.4, 26, -5.8, 20, -3.2, 12, -3.2], '#3fbf7a'], ['p', [12, -2.4, 18, -2.4, 23, 0, 18, 2.4, 12, 2.4], '#3fbf7a'],
      ['c', 17, -11.6, .8, '*#ffe14a'], ['c', 19, -5.8, .8, '*#ffe14a'], ['c', 17, 0, .8, '*#ffe14a'],
      ['r', -15, -21, 10, 6.4, 'B', 1.2], ['r', -13.6, -19.8, 7.2, 4, '*#7dffb0', .6], ['l', -10, -14.4, -10, -15, 'K', 1],
      ['p', [-17, 2, -12, 2, -10, 12, -15.5, 12], 'B'], ['s', -13.5, 2, 6.5, 4.5, 2], ['p', [2, 2, 6, 2, 7, 11, 3, 11], 'B']],
    // a black-violet cannon holding a tiny black hole in a glowing ring
    singular: [['p', [-34, -12, -28, -10, -28, 4, -34, 7], '#3a2a5a'], ['r', -28, -11, 26, 14.6, '#0e0a1c', 3], ['r', -28, -6.4, 26, 1.2, '*#d08bff', 0], ['r', -28, -2, 26, 1.2, '*#8a4dff', 0],
      ['r', -20, -16.6, 12, 4.4, 'K', 1.2], ['c', -9.4, -14.4, 1, '*#d08bff'], ['r', -2, -9, 8, 10, '#3a2a5a', 1.6],
      ['q', 17, -3.8, 11, '#3a2a5a', 2.6], ['c', 17, -3.8, 8.6, '*#d08bff'], ['c', 17, -3.8, 6.2, '*#4a1a8a'], ['c', 17, -3.8, 3.6, '#05030a'], ['c', 15.4, -5.4, .8, '*#ffffff'],
      ['p', [-17, 3.6, -12, 3.6, -10, 13, -15.5, 13], 'B'], ['s', -13.5, 3.6, 6.5, 4.5, 2], ['p', [-2, 1, 3, 1, 4, 10, 0, 10], 'B']],
    // the Death Wheel's prize: black and gold, a bone skull on the stock and a little roulette wheel for a cylinder
    fortune: [['p', [-34, -4, -20, -6, -18, 2, -22, 3, -32, 9, -34, 9], '#1a1410'], ['r', -35, -4.5, 2, 13.5, 'G', .6], ['l', -32, -2.6, -21, -4.4, 'G', .7],
      ['c', -27, 2, 2.6, '#efe6cc'], ['c', -27.9, 1.6, .7, '#14161c'], ['c', -26.1, 1.6, .7, '#14161c'], ['r', -28, 4, 2, 1.2, '#efe6cc', .2],
      ['r', -20, -8.6, 18, 11, 'G', 2], ['k', -17, -6.6, 7, 2], ['g', -19, -1.4, -12, 1.6, 4],
      ['r', 0, -7.6, 30, 3.6, 'K', .8], ['r', 0, -3.6, 24, 2.6, '#1a1410', .6], ['r', 9, -8.2, 2, 4.8, 'G', .4], ['r', 20, -8.2, 2, 4.8, 'G', .4],
      ['r', 29, -8.4, 3.6, 5.2, 'G', .8], ['c', 32.6, -5.8, .9, '*#ffe27a'],
      ['q', -5, -3, 6.6, '#1a1410', 2], ['c', -5, -3, 5.4, '#c4161e'], ['c', -5, -6.4, 1, '*#ffe14a'], ['c', -1.6, -3, 1, '*#5aff7a'], ['c', -5, .4, 1, '*#4dc4ff'], ['c', -8.4, -3, 1, '*#ff4d4d'], ['c', -5, -3, 1.8, 'G'],
      ['r', -15, -12, 8, 3, 'K', .8], ['r', -13.8, -11.2, 5.6, 1.4, '*#ffe14a', .4],
      ['p', [-17, 2.4, -12, 2.4, -10, 12.5, -15.5, 12.5], '#1a1410'], ['s', -13.5, 2.4, 6.5, 4.5, 2], ['c', -13.4, 9, .8, 'G']],
  });

  /* ---------- their sounds: most use the baked gun families (GUNSND); the strange ones are played live (gun3Snd) ---------- */
  Object.assign(GUNSND, {
    peashot: { crack: .35, body: 4800, thump: 230, len: .028, tail: .22, g: .5 },
    zipgun: { crack: 1, body: 2300, thump: 95, len: .11, tail: .85, big: true, g: .88 },
    blunder: { crack: 1, body: 1300, thump: 48, len: .26, tail: 1.5, big: true, g: .95 },
    lever: { crack: 1, body: 3700, thump: 82, len: .12, tail: 1.15, big: true, snap: true, g: .92 },
    burst: { crack: .9, body: 5400, thump: 128, len: .065, tail: .55, snap: true, g: .85 },
    ricochet: { crack: .85, body: 4700, thump: 135, len: .07, tail: .6, snap: true, g: .85 },
    flechette: { crack: .9, body: 2600, thump: 74, len: .15, tail: .95, big: true, mech: 'pump', g: .9 },
    bloodlet: { crack: 1, body: 2900, thump: 100, len: .11, tail: .9, big: true, g: .9 },
    seeker: { crack: .45, body: 4500, thump: 200, len: .035, tail: .28, g: .72 },
    needler: { crack: .4, body: 5200, thump: 210, len: .03, tail: .25, g: .7 },
  });
  // the ones with a live layer: true = that is the whole sound, false = add it on top of the baked shot
  const G3SND = { spudgun: 1, zipgun: 1, flaregun: 1, blunder: 1, lever: 1, ricochet: 1, cryo: 1, sticky: 1, seeker: 1, sawblade: 1, sunlance: 1, prism: 1, quake: 1, swarm: 1, wraith: 1, starfall: 1, needler: 1, lantern: 1, banshee: 1, hydra: 1, singular: 1, fortune: 1 };
  function gun3Snd(id, x, y, t, j, byPlayer) {
    const tone = (o, ty, f0, f1, d, v, at, att) => auTone(ty, f0, f1, d, v, o, t + (at || 0), att), noise = (o, d, v, ft, f0, f1, at, q, br) => auNoise(d, v, ft, f0, f1, o, t + (at || 0), q, br);
    if (id === 'spudgun') { const o = auBus(x, y, .2, 1.4); if (!o) return true; noise(o, .05, .6, 'lowpass', 900, 200, 0, 1, true); tone(o, 'sine', 95 * j, 40, .22, .9); noise(o, .3, .25, 'bandpass', 500, 180, .01, 1.2); tone(o, 'triangle', 420 * j, 300, .05, .12, .01); return true; }
    if (id === 'flaregun') { const o = auBus(x, y, .25, 2); if (!o) return true; noise(o, .03, .6, 'bandpass', 1400, 900, 0, 1.5); tone(o, 'sine', 160 * j, 70, .1, .5); noise(o, .9, .22, 'highpass', 2400, 5200, .03, .5); noise(o, .7, .1, 'bandpass', 900, 600, .05, 2); return true; }
    if (id === 'cryo') { const o = auBus(x, y, .2, 1.2); if (!o) return true; noise(o, .03, .55, 'highpass', 3000 * j, 2400, 0, .7); tone(o, 'sine', 1900 * j, 600, .07, .12); tone(o, 'square', 140, 70, .03, .16); noise(o, .16, .16, 'highpass', 6000, 9000, .015, .6); return true; }
    if (id === 'sticky') { const o = auBus(x, y, .2, 1.4); if (!o) return true; tone(o, 'sine', 140 * j, 60, .14, .7); noise(o, .07, .45, 'lowpass', 1200, 300, 0, 1.2); tone(o, 'triangle', 520 * j, 260, .12, .14, .02); noise(o, .12, .12, 'bandpass', 700, 1500, .05, 3); return true; }
    if (id === 'sawblade') { const o = auBus(x, y, .25, 1.6); if (!o) return true; noise(o, .04, .5, 'bandpass', 1800, 1200, 0, 2); tone(o, 'sine', 120, 55, .12, .55); tone(o, 'sawtooth', 900 * j, 1500, .35, .08, .01); auRing(1150 * j, [[1, 1], [1.53, .5], [2.4, .3]], .4, .1, o, t + .005); return true; }
    if (id === 'sunlance') { const o = auBus(x, y, .25, 1.2); if (!o) return true; const h = GS && GS.pl ? GS.pl.g3h || 0 : 0; tone(o, 'sawtooth', (520 + h * 380) * j, 260, .07, .1); tone(o, 'sine', (1400 + h * 900) * j, 900, .06, .12); noise(o, .05, .3, 'bandpass', 2600, 1400, 0, 2); tone(o, 'sine', 90, 50, .06, .35); return true; }
    if (id === 'prism') { const o = auBus(x, y, .4, 1.8); if (!o) return true; tone(o, 'sine', 2600 * j, 1200, .12, .18); auRing(1760 * j, [[1, 1], [1.5, .6], [2, .45], [3, .25]], .5, .1, o, t + .01); noise(o, .04, .4, 'highpass', 3500, 3000, 0, .7); tone(o, 'sine', 110, 50, .1, .4); return true; }
    if (id === 'quake') { const o = auBus(x, y, .6, 2.6, 2200); if (!o) return true; tone(o, 'sine', 70 * j, 24, .6, 1, 0, .002); noise(o, .5, .7, 'lowpass', 1600, 60, 0, .7, true); noise(o, .06, .5, 'bandpass', 600, 300, 0, 1); tone(o, 'triangle', 180, 60, .3, .2, .01); return true; }
    if (id === 'swarm') { const o = auBus(x, y, .3, 1.6); if (!o) return true; noise(o, .35, .4, 'bandpass', 1800 * j, 4200, 0, 1.4); noise(o, .05, .45, 'lowpass', 900, 200, 0, 1, true); tone(o, 'sine', 220 * j, 90, .12, .3); return true; }
    if (id === 'wraith') { const o = auBus(x, y, .7, 3, 2200); if (!o) return true; noise(o, .015, .7, 'highpass', 1500, 1500, 0, .5); tone(o, 'sine', 80, 28, .45, .85, 0, .001); tone(o, 'sine', 620 * j, 180, .7, .1, .02); tone(o, 'sine', 930 * j, 240, .7, .07, .03); noise(o, .7, .3, 'bandpass', 900, 300, .02, 1.5); return true; }
    if (id === 'starfall') { const o = auBus(x, y, .5, 2.6); if (!o) return true; tone(o, 'sine', 300 * j, 1800, .6, .16, 0, .02); tone(o, 'sine', 450 * j, 2700, .6, .1, .04, .02); noise(o, .5, .3, 'bandpass', 1200, 4000, 0, 2); tone(o, 'sine', 70, 35, .3, .7); return true; }
    if (id === 'lantern') { const o = auBus(x, y, .35, 1.8); if (!o) return true; noise(o, .025, .7, 'highpass', 2800 * j, 3600, 0, .6); tone(o, 'sawtooth', 1600 * j, 120, .22, .14, 0, .001); tone(o, 'square', 70 * j, 40, .08, .3); noise(o, .3, .22, 'bandpass', 4200, 1200, .02, 2.5); tone(o, 'sine', 95, 45, .2, .55); return true; }
    if (id === 'banshee') { const o = auBus(x, y, .4, 2); if (!o) return true; noise(o, .08, .75, 'lowpass', 1500, 180, 0, 1, true); tone(o, 'sine', 70 * j, 32, .3, .8); tone(o, 'triangle', 760 * j, 1180, .42, .12, .02, .05); tone(o, 'sine', 520 * j, 900, .5, .09, .05, .08); return true; }
    if (id === 'hydra') { const o = auBus(x, y, .35, 1.8); if (!o) return true; noise(o, .4, .45, 'bandpass', 1200 * j, 3200, 0, 1.2); noise(o, .07, .55, 'lowpass', 800, 150, 0, 1, true); tone(o, 'sine', 150 * j, 60, .18, .45); tone(o, 'sawtooth', 330 * j, 180, .12, .06, .02); return true; }
    if (id === 'singular') { const o = auBus(x, y, .6, 3, 2000); if (!o) return true; tone(o, 'sine', 90 * j, 30, .9, .8, 0, .02); tone(o, 'sawtooth', 220 * j, 55, .7, .12, .02, .04); noise(o, .8, .35, 'bandpass', 300, 2400, 0, 2); tone(o, 'sine', 1200 * j, 200, .5, .06, .05); return true; }
    if (id === 'fortune') { const o = auBus(x, y, .3, 1.6); if (!o) return true; noise(o, .03, .6, 'bandpass', 2600 * j, 1600, 0, 1.2); tone(o, 'sine', 140 * j, 55, .1, .55); tone(o, 'triangle', 880 * j, 1320, .09, .1, .01); auRing(1568 * j, [[1, 1], [1.5, .5], [2.01, .35]], .35, .06, o, t + .015); return true; }
    // a live layer on top of the baked shot
    if (!byPlayer) return false; const o = auBus(x, y, .1, 1); if (!o) return false;
    if (id === 'zipgun') { noise(o, .03, .2, 'bandpass', 1600, 1200, .05, 3); tone(o, 'triangle', 700 * j, 500, .06, .06, .04); }
    else if (id === 'blunder') { noise(o, 1.2, .14, 'lowpass', 900, 200, .05, .7, true); }
    else if (id === 'lever') { noise(o, .03, .22, 'bandpass', 2600, 2200, .32, 3); noise(o, .04, .2, 'bandpass', 1700, 1300, .42, 2.5); noise(o, .03, .24, 'bandpass', 3000, 2600, .52, 3); }
    else if (id === 'ricochet') { tone(o, 'sine', 3200 * j, 1800, .12, .05, .03); }
    else if (id === 'seeker') { tone(o, 'square', 2400 * j, 3200, .03, .04, .01); }
    else if (id === 'needler') { tone(o, 'sine', 3000 * j, 4400, .04, .05, .005); }
    return false;
  }
  // a meteor whistling down from the sky
  function g3Whistle(x, y, d) { if (!auOk()) return; const o = auBus(x, y, .3, d + 1); if (!o) return; const t = AU.ctx.currentTime; auTone('sine', 2400, 400, d, .09, o, t, d * .5); auNoise(d, .12, 'bandpass', 3000, 700, o, t, 3, false, d * .6); }

  /* ---------- firing ---------- */
  const G3RAIN = ['#ff4d4d', '#ff9a2a', '#ffe14a', '#5aff7a', '#4dc4ff', '#b06bff'];
  const G3SHARD = G3RAIN.map(c => ({ tc: c, tw: 2, pierce: 2 }));
  // a scrap gun jams now and then: a click, a puff of smoke and a moment to clear it
  function gun3Jam(pl, w) {
    if (R() >= w.jam) return false;
    pl.trig = true; pl.fireCd = .65; SFX('dry');
    const me = pl.car || pl; GS.pops.push({ x: me.x, y: me.y - 30, s: 'JAMMED!', c: '#ffb35a', t: 0 });
    GS.smoke.push({ x: me.x + Math.cos(pl.aim) * 18, y: me.y + Math.sin(pl.aim) * 18, r: 8, t: 0, T: .8 });
    return true;
  }
  // the zombie a smart round curves toward: the nearest one close to the aim
  function g3Seek(x0, y0, a, w) {
    let best = null, bs = 1e9; const h = w.range / 2;
    pedsNear(x0 + Math.cos(a) * h, y0 + Math.sin(a) * h, h + 60, p => {
      if (p.dead || p === GS.pl || !KINDS[p.kind].zombie) return;
      const d = hyp(p.x - x0, p.y - y0); if (d > w.range || d < 8) return;
      const da = Math.abs(angD(a, Math.atan2(p.y - y0, p.x - x0))); if (da > w.seek) return;
      const sc = da * 400 + d * .3; if (sc < bs) { bs = sc; best = p; }
    });
    return best ? Math.atan2(best.y - y0, best.x - x0) + rr(-.015, .015) : a;
  }
  function gun3Fire(pl, w, src, mx, my, a) {
    if (w.kind === 'rocket') {
      if (w.swarm) {
        for (let k = 0; k < w.swarm; k++) {
          const go = () => { if (pl.dead || GS.pl !== pl || pl.weapon !== w.id) return; const s2 = pl.car || pl, a2 = pl.aim, off = pl.car ? pl.car.d.wid / 2 + 6 : 18;
            const x0 = s2.x + Math.cos(a2) * off, y0 = s2.y + Math.sin(a2) * off;
            GS.rockets.push({ x: x0, y: y0, a: a2 + (k % 2 ? 1 : -1) * (.22 + .12 * (k >> 1)), t: 0, src: pl, w: w.id, home: true, mini: true });
            GS.flashes.push({ x: x0, y: y0, a: a2, t: 0, s: 1.2, c: w.mc }); gunSound(w); pl.recoil = 1;
            for (let n = 0; n < 2; n++) GS.smoke.push({ x: x0 - Math.cos(a2) * 22 + rr(-6, 6), y: y0 - Math.sin(a2) * 22 + rr(-6, 6), r: 8, t: 0, T: .7 }); };
          if (k) GS.pending.push({ t: k * .09, f: go }); else go();
        }
      } else {   // a beacon (meteors), or a hydra that splits in flight (gun3Steer)
        const r = { x: mx, y: my, a, t: 0, src: pl, w: w.id }; if (w.meteors) r.beacon = true; if (w.hydra) r.home = r.hydra = true;
        GS.rockets.push(r); GS.flashes.push({ x: mx, y: my, a, t: 0, s: 1.6, c: w.mc }); gunSound(w);
      }
      alarm(src.x, src.y, 600); addHeat(.8, src.x, src.y);
      return;
    }
    const n = w.pellets || 1;
    const shot = (a0, x0, y0, me) => {
      const spr = w.spread * (GS.lock && !GS.lock.dead ? .75 - .3 * Math.min(1, (K.t - (GS.lockAt || 0)) / .5) : 1);   // locked on: steadier (as playerFire)
      let dmg = w.dmg, heat = 0;
      if (w.ramp) { pl.g3h = K.t - (pl.g3t || -9) < w.rate * 4 + .12 ? Math.min(1, (pl.g3h || 0) + w.rate / 1.5) : 0; pl.g3t = K.t; heat = pl.g3h; dmg *= 1 + w.ramp * heat; }
      const t0 = GS.tracers.length;
      for (let k = 0; k < n; k++) { let aa = a0 + rr(-spr, spr); if (w.seek) aa = g3Seek(x0, y0, aa, w); fireBullet(pl, x0, y0, aa, dmg, w.range * (n > 1 ? rr(.8, 1) : 1), true, false, n > 1 ? 1.5 : 2.2, w); }
      if (heat > .05) for (let i = t0; i < GS.tracers.length; i++) { const tr = GS.tracers[i]; tr.w *= 1 + heat * .9; if (heat > .6) tr.c = '#fff3c4'; }
      GS.flashes.push({ x: x0, y: y0, a: a0, t: 0, s: (n > 1 ? 1.4 : w.tw ? 1.3 : 1) * (w.quiet ? .55 : w.puff || w.knock > 100 ? 1.9 : 1) * (1 + heat * .5), c: w.mc });
      const was = pl.shotT; gunSound(w); if (w.quiet) pl.shotT = was;   // a quiet gun: the police nearby do not hear it
      alarm(me.x, me.y, w.quiet ? 140 : 520); addHeat((n > 1 ? .22 : .12) * (w.quiet ? .25 : 1), me.x, me.y);
      if (w.puff) for (let k = 0; k < 8; k++) { const d = rr(8, 46); GS.smoke.push({ x: x0 + Math.cos(a0) * d + rr(-10, 10), y: y0 + Math.sin(a0) * d + rr(-10, 10), r: rr(10, 17), t: -k * .02, T: rr(1.1, 1.8) }); }
      if (w.knock > 100) { K.shake && K.shake(6); for (let k = 0; k < 5; k++) GS.smoke.push({ x: x0 + Math.cos(a0) * rr(10, 60), y: y0 + Math.sin(a0) * rr(10, 60), r: 9, t: -k * .02, T: .5 }); }
    };
    shot(a, mx, my, src);
    if (w.burst) for (let k = 1; k < w.burst; k++) GS.pending.push({ t: k * w.gap, f: () => {
      if (pl.dead || GS.pl !== pl || pl.weapon !== w.id) return;
      const s2 = pl.car || pl, a2 = pl.aim, off = pl.car ? pl.car.d.wid / 2 + 6 : 18; pl.recoil = 1;
      shot(a2, s2.x + Math.cos(a2) * off, s2.y + Math.sin(a2) * off, s2);
    } });
  }

  /* ---------- what a round does when it lands (fireBullet hands it here after the hits) ---------- */
  // frozen: the zombie keeps a share of its speed for a while (its own speed comes back after)
  function g3Chill(p, dur, k) {
    if (p.g3s0 === undefined) { p.g3s0 = p.spd || 1; p.spd = p.g3s0 * k; } else p.spd = Math.min(p.spd, p.g3s0 * k);
    p.g3c = Math.max(p.g3c || 0, K.t + dur);
    GS.pending.push({ t: dur + .02, f: () => { if (p.g3s0 !== undefined && K.t >= p.g3c - .03) { p.spd = p.g3s0; p.g3s0 = undefined; } } });
  }
  function gun3Hit(w, ppl, src, x, y, ex, ey, a, dmg, best, range, hk, wid) {
    const pl = GS.pl;
    if (w.leech && !pl.dead) { let n = 0; for (const q of ppl) if (q[1].dead) n++; if (n) { const v = w.leech * n; pl.hp = Math.min(pl.max, pl.hp + v); GS.pops.push({ x: pl.x, y: pl.y - 26, s: '+' + v + ' HP', c: '#ff5a7a', t: 0 }); } }
    for (const q of ppl) {
      const p = q[1]; if (p.dead) continue;
      if (w.knock && !p.boss && p.g3kT !== K.t) {   // shoved back (once a shot, however many pellets hit), a few steps so walls stop it
        p.g3kT = K.t; const k = w.knock / bigOf(p) / 4;
        for (let s = 0; s < 4; s++) { p.x += Math.cos(a) * k; p.y += Math.sin(a) * k; collideCircle(p, 9); }
        if (p.cd !== undefined) p.cd = Math.max(p.cd, .35);
      }
      if (w.chill) { g3Chill(p, w.chill[0], p.boss ? Math.max(.75, w.chill[1]) : w.chill[1]); if (R() < .5) GS.smoke.push({ x: p.x + rr(-8, 8), y: p.y + rr(-8, 8), r: 6, t: 0, T: .5 }); }
    }
    if (w.stick) {   // a sticky bomb: on the first zombie hit (it walks around with it), or wherever the round stopped
      const p = ppl.length ? ppl[0][1] : null, s = { p, x: p ? p.x : ex, y: p ? p.y : ey, t0: K.t, T: w.stick[2] }, st = w.stick;
      (GS.g3s || (GS.g3s = [])).push(s);
      GS.pending.push({ t: st[2], f: () => { const i = GS.g3s.indexOf(s); if (i >= 0) GS.g3s.splice(i, 1); if (s.p) { s.x = s.p.x; s.y = s.p.y; } explode(s.x, s.y, st[0], st[1], pl, false); } });
    }
    if (w.split && ppl.length) {   // the beam shatters on the first zombie into a fan of rainbow shards
      const p0 = ppl[0][1];
      for (let k = 0; k < w.split; k++) { const sa = a + (k - (w.split - 1) / 2) * .34 + rr(-.05, .05); fireBullet(p0, p0.x + Math.cos(sa) * 14, p0.y + Math.sin(sa) * 14, sa, dmg * .45, 380, true, false, 1.8, G3SHARD[k % G3SHARD.length]); }
      sparks(p0.x, p0.y, a, 6);
    }
    if (w.bounce && hk === 'wall' && range - best > 30) {   // off the wall it hit: flip the side of the way in that met the building
      const dx = Math.cos(a), dy = Math.sin(a), bx = ex - dx * 3, by = ey - dy * 3;
      const hx = tileAt(ex + dx * 3, by) === BLD, hy = tileAt(bx, ey + dy * 3) === BLD;
      const nx = hx && !hy ? -dx : hy && !hx ? dx : -dx, ny = hy && !hx ? -dy : hx && !hy ? dy : -dy, na = Math.atan2(ny, nx);
      sparks(ex, ey, na, 4); SFX('rico', { x: ex, y: ey });
      const wb = w.g3b || (w.g3b = Object.assign({}, w, { bounce: w.bounce - 1, g3b: null }));
      fireBullet(pl, bx, by, na, dmg * .85, range - best, true, false, wid, wb);
    }
  }

  /* ---------- the rockets: missiles that home, a beacon that calls the sky down ---------- */
  function gun3Steer(r, dt) {
    if (r.hydra) {   // flies straight a moment, then splits into its heads (this rocket becomes the middle one)
      if (r.t < .26) return; r.hydra = false; r.mini = true; const n = WBY[r.w].hydra || 3;
      for (let k = 1; k < n; k++) GS.rockets.push({ x: r.x, y: r.y, a: r.a + (k % 2 ? 1 : -1) * .42 * Math.ceil(k / 2), t: .12, src: r.src, w: r.w, home: true, mini: true });
      GS.flashes.push({ x: r.x, y: r.y, a: r.a, t: 0, s: 1.4, c: WBY[r.w].mc }); sparks(r.x, r.y, r.a, 6); SFX('launch', { x: r.x, y: r.y });
      for (let k = 0; k < 3; k++) GS.smoke.push({ x: r.x + rr(-8, 8), y: r.y + rr(-8, 8), r: 10, t: 0, T: .8 });
      return;
    }
    if (r.t < .1) return;
    if (!r.tg || r.tg.dead) { r.tg = null; let bd = 620; pedsNear(r.x, r.y, 620, p => { if (p.dead || p === GS.pl || !KINDS[p.kind].zombie) return; const d = hyp(p.x - r.x, p.y - r.y); if (d < bd && Math.abs(angD(r.a, Math.atan2(p.y - r.y, p.x - r.x))) < 1.7) { bd = d; r.tg = p; } }); }
    if (r.tg) { const d = angD(r.a, Math.atan2(r.tg.y - r.y, r.tg.x - r.x)); r.a += cl(d, -6.5 * dt, 6.5 * dt); }
    else r.a += Math.sin(r.t * 18 + r.x) * dt * 1.5;
  }
  function gun3Boom(r, rw) {
    if (rw.swarm || rw.hydra) {
      explode(r.x, r.y, rw.boomR, rw.dmg, r.src, false);
      if (rw.cluster) for (let k = 0; k < rw.cluster; k++) { const t = R() * TAU, d = rr(50, 110), bx = r.x + Math.cos(t) * d, by = r.y + Math.sin(t) * d; GS.pending.push({ t: .15 + k * .08, f: () => explode(bx, by, 65, 160, r.src, false) }); }
      return true;
    }
    if (rw.meteors) {
      // with a vortex: a black hole drags the crowd in first (stepHoles in 60-combat.js), and the meteors fall into it
      const vx = rw.vortex, t1 = vx ? 1 : .55, sp = vx ? 90 : 200;
      if (vx) { GS.holes = GS.holes || []; GS.holes.push({ x: r.x, y: r.y, t: 0, T: 1.6, src: r.src, w: rw.id }); SFX('vortex', { x: r.x, y: r.y }); K.flash(rw.mc, .25); }
      else { explode(r.x, r.y, 70, 120, r.src, false); K.flash('#9fb4ff', .22); }
      GS.g3m = GS.g3m || [];
      GS.g3b = GS.g3b || []; const bc = { x: r.x, y: r.y, t0: K.t, T: t1 + rw.meteors * .17, c: vx ? rw.mc : null }; GS.g3b.push(bc);
      for (let k = 0; k < rw.meteors; k++) {
        const t = R() * TAU, d = k ? rr(30, sp) : 0, x = r.x + Math.cos(t) * d, y = r.y + Math.sin(t) * d, at = t1 + k * .17, m = { x, y, t0: K.t, T: at };
        GS.g3m.push(m); if (k % 2 === 0) GS.pending.push({ t: Math.max(0, at - .45), f: () => g3Whistle(x, y, .45) });
        GS.pending.push({ t: at, f: () => { const i = GS.g3m.indexOf(m); if (i >= 0) GS.g3m.splice(i, 1); explode(x, y, 95, 380, r.src, k % 3 === 0); for (let n = 0; n < 6; n++) GS.fire.push({ x: x + rr(-30, 30), y: y + rr(-30, 30), t: -n * .03, T: rr(.6, 1), r: rr(12, 20) }); } });
      }
      GS.pending.push({ t: bc.T, f: () => { const i = GS.g3b.indexOf(bc); if (i >= 0) GS.g3b.splice(i, 1); } });
      return true;
    }
    return false;
  }

  /* ---------- their effects (from drawEffects3) ---------- */
  function gun3Fx() {
    const t = K.t;
    // frost on slowed zombies, a blinking sticky bomb on a stuck one
    for (const p of GS.peds) if (p.g3s0 !== undefined && !p.dead && p.g3c > t) { mA.makeScale(30 * bigOf(p), 1, 30 * bigOf(p)); mA.setPosition(p.x, 1.2, p.y); put(I.glow, mA, col('#7fe8ff')); }
    if (GS.g3s) for (const s of GS.g3s) {
      if (s.p && !s.p.dead) { s.x = s.p.x; s.y = s.p.y; }
      const k = (t - s.t0) / s.T, on = Math.sin(k * k * 60) > 0;
      mA.makeScale(4.6, 4.6, 4.6); mA.setPosition(s.x, s.p && !s.p.dead ? 30 : 6, s.y); put(I.slime, mA, col(on ? '#e6ff9a' : '#7bc23a'));
      if (on) { mA.makeScale(26, 1, 26); mA.setPosition(s.x, 1.4, s.y); put(I.glow, mA, col('#c6ff4d')); }
    }
    // the beacon's ring, and the meteors coming in at a slant with a fiery tail
    for (const r of GS.rockets) if (r.beacon) { mA.makeScale(40, 1, 40); mA.setPosition(r.x, 1.4, r.y); put(I.glow, mA, col(WBY[r.w].mc || '#9fb4ff')); }
    if (GS.g3b) for (const b of GS.g3b) { const k = Math.min(1, (t - b.t0) / b.T), s = 260 + Math.sin(t * 20) * 20; mA.makeScale(s, 1, s); mA.setPosition(b.x, 1.4, b.y); put(I.glow, mA, col(k > .8 ? '#ff8a3d' : b.c || '#6f8cff')); }
    if (GS.g3m) for (const m of GS.g3m) {
      const k = cl((t - m.t0) / m.T, 0, 1); if (k < .25) continue; const f = (k - .25) / .75, z = 6 + (1 - f) * 560;
      for (let j = 0; j < 5; j++) { const fj = Math.max(0, f - j * .045), zj = 6 + (1 - fj) * 560, r = (13 - j * 2.2) * (j ? 1 : 1 + Math.sin(t * 40) * .12);
        mA.makeRotationY(t * 5 + j); mA.scale(vB.set(r, r, r)); mA.setPosition(m.x - (1 - fj) * 240, zj, m.y - (1 - fj) * 90); put(I.fire, mA, col(j === 0 ? '#fff6d0' : j < 2 ? '#ffd84a' : j < 4 ? '#ff8a3d' : '#c8401a')); }
      shadow(m.x, m.y, 20 + f * 30, 20 + f * 30); if (z < 300) { mA.makeScale(60 * f, 1, 60 * f); mA.setPosition(m.x, 1.6, m.y); put(I.glow, mA, col('#ff8a3d')); }
    }
  }
