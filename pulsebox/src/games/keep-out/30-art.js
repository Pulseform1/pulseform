/* ---------- the pixel art: every sprite is painted here, pixel by pixel, when the game starts ----------
   The world is drawn small (428 x 240) and blown up three times with hard edges, which is what makes it pixel art.
   A tile is 16 of those small pixels. Sprites get a dark one-pixel outline added by outline(). */
const TS = 16, LW = 428, LH2 = 240, INK = '#1c1426';
const ART = { ok: false, hero: {}, tiles: {} };
function PX(g) {
  const o = { g,
    r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); return o; },
    p(x, y, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); return o; },
    d(cx, cy, rad, c) { g.fillStyle = c; for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad + rad * .8 - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } return o; },
    l(x0, y0, x1, y1, c) { g.fillStyle = c; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); return o; },
    // a triangle pointing up (dir -1) or down (dir 1) from a flat base
    t(x, y, w, h, c, dir = -1) { g.fillStyle = c; for (let i = 0; i < h; i++) { const ww = Math.max(1, Math.round(w * (1 - i / h))); g.fillRect(Math.round(x + (w - ww) / 2), dir < 0 ? y - i : y + i, ww, 1); } return o; },
    m(x, y, rows, pal) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = pal[row[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i, y + j, 1, 1); } } }); return o; } };
  return o;
}
function outline(c, col = INK) {
  const w = c.width, h = c.height, o = document.createElement('canvas'); o.width = w + 2; o.height = h + 2; const g = o.getContext('2d'), d = c.getContext('2d').getImageData(0, 0, w, h).data; g.fillStyle = col;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { g.fillRect(x, y + 1, 3, 1); g.fillRect(x + 1, y, 1, 3); }
  g.drawImage(c, 1, 1); return o;
}
function mk(w, h, fn, ol) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(PX(c.getContext('2d'))); return ol === false ? c : outline(c); }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + ((1 << 24) | (f(n >> 16) << 16) | (f(n >> 8 & 255) << 8) | f(n & 255)).toString(16).slice(1); };
/* a hero: 12 wide, 16 tall. pose 0, 1, 2 run, 3 jumping, 4 bashing */
function heroSprite(k, pose) {
  const H = HEROES[k], tunic = H.c[0], hat = H.c[1], skin = '#f6cfa2', sk2 = '#d8a878', dk = shade(tunic, .68), hd = shade(hat, .7), boot = '#4a3424';
  return mk(12, 16, p => {
    const bob = pose === 1 ? 1 : 0, y = bob;
    // legs
    if (pose === 3) { p.r(2, 13, 3, 2, boot).r(7, 12, 3, 2, boot); }
    else if (pose === 0) { p.r(1, 13 + y, 3, 3 - y, dk).r(1, 15, 3, 1, boot).r(7, 13 + y, 3, 2, dk).r(8, 14, 3, 1, boot); }
    else if (pose === 2) { p.r(2, 13, 3, 2, dk).r(1, 14, 3, 1, boot).r(7, 13, 3, 3, dk).r(7, 15, 4, 1, boot); }
    else p.r(2, 13, 3, 3, dk).r(2, 15, 3, 1, boot).r(7, 13, 3, 3, dk).r(7, 15, 3, 1, boot);
    // body and arms
    p.r(2, 9 + y, 8, 4, tunic).r(2, 12 + y, 8, 1, dk).r(2, 9 + y, 1, 4, dk).r(5, 12 + y, 2, 1, '#ffe08a');
    if (pose === 3) { p.r(0, 6, 2, 4, tunic).r(10, 6, 2, 4, tunic).r(0, 5, 2, 1, skin).r(10, 5, 2, 1, skin); }
    else if (pose === 4) { p.r(9, 8 + y, 3, 2, tunic).r(11, 7 + y, 1, 2, skin).r(0, 10 + y, 2, 3, dk); }
    else { const s = pose === 0 ? 1 : pose === 2 ? -1 : 0; p.r(0, 10 + y - s, 2, 3, dk).r(0, 12 + y - s, 2, 1, skin).r(10, 10 + y + s, 2, 3, tunic).r(10, 12 + y + s, 2, 1, skin); }
    // head
    p.r(1, 3 + y, 10, 6, skin).r(1, 8 + y, 10, 1, sk2).r(1, 3 + y, 1, 6, sk2).p(1, 3 + y, null);
    p.r(7, 5 + y, 1, 2, INK).r(10, 5 + y, 1, 2, INK).p(7, 5 + y, '#fff').p(10, 5 + y, '#fff').r(8, 8 + y, 2, 1, '#b0603a');
    const hair = '#6a3e22';
    switch (k) {
      case 'walker': p.r(1, 2 + y, 10, 2, hat).r(2, 1 + y, 8, 1, hat).r(9, 3 + y, 3, 1, hd).r(2, 0 + y, 2, 2, '#ff5a5a').p(1, 4 + y, hair).p(1, 5 + y, hair); break;
      case 'runner': p.r(1, 2 + y, 10, 1, hair).r(2, 1 + y, 7, 1, hair).r(0, 2 + y, 2, 2, hair).r(1, 3 + y, 10, 1, hat).r(0, 4 + y, 1, 2, hat); break;
      case 'jumper': p.r(1, 1 + y, 10, 3, hat).r(0, 3 + y, 2, 5, hat).r(2, 0 + y, 3, 2, tunic).r(7, 0 + y, 3, 2, tunic).p(3, 0 + y, INK).p(8, 0 + y, INK); break;
      case 'shield': p.r(1, 1 + y, 10, 3, hat).r(2, 0 + y, 8, 1, hat).r(1, 3 + y, 10, 1, hd).r(5, 0 + y, 2, 4, '#e8eef4').r(1, 4 + y, 2, 3, hat); break;
      case 'climber': p.r(1, 1 + y, 10, 3, hat).r(0, 2 + y, 2, 7, hat).r(1, 7 + y, 10, 2, hat).r(2, 0 + y, 8, 1, hat).r(0, 9 + y, 1, 2, hd); break;
      case 'tank': p.r(1, 1 + y, 10, 3, hat).r(1, 3 + y, 10, 1, hd).r(0, 0 + y, 2, 3, '#f4ecd8').r(10, 0 + y, 2, 3, '#f4ecd8').r(8, 4 + y, 1, 4, hat).r(1, 8 + y, 10, 1, '#5a3e2a'); break;
      case 'builder': p.r(1, 2 + y, 10, 2, hat).r(2, 1 + y, 8, 1, hat).r(0, 3 + y, 12, 1, hd).r(5, 0 + y, 2, 2, hd).p(1, 5 + y, hair); break;
      case 'disarmer': p.r(1, 2 + y, 10, 1, hair).r(2, 1 + y, 8, 1, hair).r(1, 4 + y, 10, 3, '#3a3a4a').r(6, 5 + y, 2, 2, hat).r(9, 5 + y, 2, 2, hat).r(3, 0 + y, 1, 2, '#9aa').p(3, 0 + y, '#ffd23f'); break;
      case 'balloon': p.r(1, 1 + y, 10, 2, hat).r(2, 0 + y, 8, 1, hat).r(1, 3 + y, 10, 1, '#fff').r(5, -1 + y + 1, 2, 1, '#fff'); break;
      case 'twins': p.r(1, 2 + y, 10, 2, hat).r(2, 1 + y, 8, 1, hat).d(1, 1 + y, 1, tunic).d(10, 1 + y, 1, tunic); break;
      case 'healer': p.r(1, 1 + y, 10, 3, hat[0] === '#' ? '#f4f4f4' : hat).r(0, 2 + y, 2, 6, '#f4f4f4').r(2, 0 + y, 8, 1, '#f4f4f4').r(5, 1 + y, 2, 3, '#e8483a').r(4, 2 + y, 4, 1, '#e8483a').r(5, 9 + y, 2, 3, '#e8483a').r(4, 10 + y, 4, 1, '#e8483a'); break;
      case 'thief': p.r(1, 1 + y, 10, 3, hat).r(0, 2 + y, 2, 7, hat).r(2, 0 + y, 8, 1, hat).r(2, 4 + y, 9, 3, tunic).r(7, 5 + y, 1, 1, '#fff').r(10, 5 + y, 1, 1, '#fff'); break;
      case 'bomber': p.r(1, 2 + y, 10, 1, hair).d(5, 0 + y, 2, hat).p(7, -1 + y + 1, '#ffd23f').r(1, 3 + y, 10, 1, '#ffd23f'); break;
    }
  });
}
function tileSet(T) {
  const r = rng32(T.n.length * 31 + 7), g = T.g, gd = shade(g, .8), gl = shade(g, 1.15), top = T.top, tl = shade(top, 1.18), td = shade(top, .78);
  const grass = mk(TS, TS, p => { p.r(0, 0, 16, 16, g); for (let i = 0; i < 14; i++) p.r(r() * 15, 5 + r() * 10, 1 + r() * 2, 1, r() < .5 ? gd : gl); p.r(0, 0, 16, 4, top).r(0, 0, 16, 1, tl).r(0, 3, 16, 1, td); for (let x = 0; x < 16; x += 2) p.r(x, 4, 1, 1 + (r() * 2 | 0), top); p.r(3, 1, 2, 1, tl).r(10, 2, 3, 1, tl); }, false);
  const dirt = mk(TS, TS, p => { p.r(0, 0, 16, 16, g); for (let i = 0; i < 16; i++) p.r(r() * 15, r() * 15, 1 + r() * 2, 1, r() < .5 ? gd : gl); p.r(4, 6, 3, 2, gd).r(10, 11, 3, 2, gd); }, false);
  const wall = mk(TS, TS, p => { p.r(0, 0, 16, 16, shade(g, .5)); for (let i = 0; i < 10; i++) p.r(r() * 15, r() * 15, 2, 1, shade(g, .42)); }, false);
  return { grass, dirt, wall };
}
function makeArt() {
  if (ART.ok) return; ART.ok = true;
  for (const k in HEROES) ART.hero[k] = [0, 1, 2, 3, 4].map(i => heroSprite(k, i));
  const A = ART, bk = (b, m, hi, lo) => mk(TS, TS, p => { p.r(0, 0, 16, 16, m); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 8 + (j % 2 ? 4 : 0), y = j * 4; p.r(x + 1, y + 1, 7, 3, b).r(x + 1, y + 1, 7, 1, hi).r(x + 7, y + 2, 1, 2, lo); } p.r(0, 0, 16, 1, m).r(0, 0, 1, 16, m).r(15, 0, 1, 16, m).r(0, 15, 16, 1, m); }, false);
  A.brick = bk('#8a56e0', '#2e1860', '#b48cff', '#6a3cc0'); A.tower = bk('#5a4a78', '#241a3a', '#7a6a9a', '#443660');
  A.stone = mk(TS, TS, p => { p.r(0, 0, 16, 16, '#3a3e4a').r(1, 1, 14, 14, '#8a90a0').r(1, 1, 14, 2, '#b8bece').r(1, 1, 2, 14, '#a4aabb').r(13, 3, 2, 12, '#666c7c').r(3, 13, 12, 2, '#5c6272').l(5, 5, 8, 8, '#5c6272').l(8, 8, 7, 11, '#5c6272').p(10, 5, '#5c6272'); }, false);
  A.pivot = mk(TS, TS, p => { p.r(0, 0, 16, 16, INK).r(1, 1, 14, 14, '#4a4458').r(1, 1, 14, 2, '#6a6480').r(3, 3, 2, 2, '#b8bece').r(11, 3, 2, 2, '#b8bece').r(3, 11, 2, 2, '#b8bece').r(11, 11, 2, 2, '#b8bece').d(8, 8, 2, '#ffb347'); }, false);
  A.crack = [mk(TS, TS, p => { p.l(4, 0, 7, 5, INK).l(7, 5, 5, 9, INK).l(11, 15, 9, 10, INK); }, false), mk(TS, TS, p => { p.l(4, 0, 7, 5, INK).l(7, 5, 5, 9, INK).l(5, 9, 8, 15, INK).l(11, 15, 9, 10, INK).l(9, 10, 14, 6, INK).l(7, 5, 12, 2, INK).l(0, 11, 5, 9, INK); }, false)];
  A.plank = mk(TS, 5, p => { p.r(0, 0, 16, 5, '#b8843c').r(0, 0, 16, 1, '#e0b060').r(0, 4, 16, 1, '#7a5220').p(2, 2, '#5a3a14').p(13, 2, '#5a3a14').r(7, 1, 1, 3, '#8a5e28'); }, false);
  A.pile = mk(TS, 7, p => { ['#f2b33d', '#3f9a4a', '#7ab8ff', '#ff8a3a'].forEach((c, i) => { p.t(i * 4, 5, 5, 4, c).r(i * 4 - 1, 5, 6, 1, c); }); p.r(0, 6, 16, 1, '#5a4630'); });
  A.spikes = mk(TS, 8, p => { p.r(0, 6, 16, 2, '#4a4e5c'); for (let i = 0; i < 4; i++) { p.t(i * 4, 5, 4, 6, '#c8d0dc').l(i * 4 + 1, 5, i * 4 + 1, 1, '#f4f8ff').p(i * 4 + 2, 0, '#fff'); } });
  A.blunt = mk(TS, 8, p => { p.r(0, 6, 16, 2, '#4a4e5c'); for (let i = 0; i < 4; i++) p.r(i * 4 + 1, 4, 2, 2, '#7a808e'); });
  A.ball = mk(16, 16, p => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.l(8 + Math.cos(a) * 3, 8 + Math.sin(a) * 3, 8 + Math.cos(a) * 7.4, 8 + Math.sin(a) * 7.4, '#f0e4c8'); p.l(8 + Math.cos(a + .22) * 3, 8 + Math.sin(a + .22) * 3, 8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, '#c8b890'); } p.d(8, 8, 4, '#4a4660').d(7, 7, 2, '#6e6a8c').p(6, 6, '#b8b4d8').d(9, 9, 1, '#2e2a40'); });
  A.saw = mk(18, 18, p => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; p.l(9 + Math.cos(a) * 5, 9 + Math.sin(a) * 5, 9 + Math.cos(a + .3) * 8.4, 9 + Math.sin(a + .3) * 8.4, '#e8eef6'); p.l(9 + Math.cos(a + .15) * 5, 9 + Math.sin(a + .15) * 5, 9 + Math.cos(a + .32) * 7, 9 + Math.sin(a + .32) * 7, '#aab4c4'); } p.d(9, 9, 6, '#c4ccd8').d(9, 9, 4, '#98a2b4').d(8, 8, 2, '#dfe6f0').d(9, 9, 1, '#4a4e5c'); });
  A.fire = [0, 1].map(f => mk(8, 8, p => { p.d(4, 4, 3, '#ff7a1a').d(4, 4, 2, '#ffc23a').d(f ? 3 : 4, f ? 4 : 3, 1, '#fff6c0'); if (f) p.p(1, 1, '#ff7a1a'); else p.p(6, 1, '#ff7a1a'); }));
  A.spring = [0, 1].map(f => mk(14, 12, p => { const y = f ? 0 : 6; p.r(0, y, 14, 3, '#e8483a').r(1, y, 12, 1, '#ff9a8a'); for (let i = 0; i < (f ? 4 : 1); i++) p.l(2, y + 3 + i * 2, 11, y + 4 + i * 2, '#c8d0dc').l(11, y + 4 + i * 2, 2, y + 5 + i * 2, '#8a92a0'); p.r(1, 10, 12, 2, '#4a4e5c'); }));
  A.crusher = [0, 1].map(f => mk(16, 18, p => { p.r(0, 0, 16, 14, '#7a8094').r(0, 0, 16, 2, '#aab0c2').r(0, 0, 2, 14, '#969cb0').r(14, 2, 2, 12, '#565c70').r(0, 12, 16, 2, '#565c70'); p.r(3, 5, 4, 3, f ? '#ff4a3a' : '#f4f4f4').r(9, 5, 4, 3, f ? '#ff4a3a' : '#f4f4f4').r(5, 6, 2, 2, INK).r(9, 6, 2, 2, INK).l(2, 3, 7, 5, INK).l(13, 3, 8, 5, INK).r(4, 10, 8, 1, INK); for (let i = 0; i < 4; i++) p.t(i * 4, 14, 4, 4, '#e8eef6', 1); }));
  A.tesla = [0, 1].map(f => mk(12, 24, p => { p.r(1, 18, 10, 6, '#4a4e5c').r(1, 18, 10, 1, '#7a808e').r(4, 20, 4, 3, '#ffd23f').l(6, 20, 5, 21, INK).l(5, 21, 6, 22, INK); for (let i = 0; i < 4; i++) p.r(3, 8 + i * 3, 6, 2, i % 2 ? '#b87a3a' : '#e0a050'); p.r(5, 7, 2, 11, '#7a808e'); p.d(6, 4, 3, f ? '#fff' : '#9ad8ff').d(5, 3, 1, '#fff'); }));
  A.chomper = [0, 1].map(f => mk(18, 22, p => { p.r(8, 12, 2, 10, '#2f8a44').r(4, 17, 5, 2, '#3fae58').r(10, 14, 5, 2, '#3fae58'); if (f) { p.d(8, 7, 6, '#1fa890').r(2, 6, 13, 3, INK).d(5, 4, 1, '#ffe08a').d(11, 4, 1, '#ffe08a'); for (let i = 0; i < 4; i++) p.r(3 + i * 3, 6, 2, 1, '#fff').r(4 + i * 3, 8, 2, 1, '#fff'); } else { p.d(8, 4, 5, '#1fa890').d(8, 12, 4, '#178a76').r(3, 6, 11, 5, '#7a1a3a'); for (let i = 0; i < 4; i++) { p.t(3 + i * 3, 6, 2, 2, '#fff', 1); p.t(4 + i * 3, 10, 2, 2, '#fff'); } p.d(5, 2, 1, '#ffe08a').d(11, 2, 1, '#ffe08a'); } }));
  A.cannon = mk(18, 13, p => { p.r(0, 2, 13, 6, '#3a3e4a').r(0, 2, 13, 1, '#6a7080').r(0, 1, 3, 8, '#2a2e3a').r(11, 1, 5, 8, '#3a3e4a').d(11, 9, 3, '#8a5e28').d(11, 9, 1, '#5a3a14').r(13, 3, 2, 3, '#6a7080'); });
  // the four traps from the master prompt: a chain mace, an arrow tower, a ballista and the snapper in its pool
  A.link = mk(3, 3, p => { p.r(0, 0, 3, 3, '#5c6272').p(1, 1, '#b8bece'); }, false);
  A.mount = mk(12, 5, p => { p.r(0, 0, 12, 3, '#4a4458').r(0, 0, 12, 1, '#6a6480').r(4, 3, 4, 2, '#3a3e4a').p(2, 1, '#b8bece').p(9, 1, '#b8bece'); });
  A.mace = mk(16, 16, p => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.t(8 + Math.cos(a) * 6 - 1, 8 + Math.sin(a) * 6 + 1, 3, 3, '#dfe6f0'); } p.d(8, 8, 5, '#3a3e4a').d(8, 8, 4, '#5c6272').d(6, 6, 1, '#b8bece').p(5, 5, '#fff'); });
  A.arrows = [0, 1].map(f => mk(16, 26, p => { p.r(2, 10, 12, 16, '#8a5e28').r(2, 10, 12, 1, '#c08a40').r(2, 10, 1, 16, '#a87436').r(13, 10, 1, 16, '#5a3a14');
    for (let y = 13; y < 26; y += 4) p.r(2, y, 12, 1, '#6a4418'); p.r(0, 6, 16, 5, '#5a4a78').r(0, 6, 16, 1, '#7a6a9a'); for (let i = 0; i < 4; i++) p.r(i * 4 + 1, 3, 2, 3, '#5a4a78');
    p.r(6, 14, 4, 6, INK).r(7, 15, 2, 4, f ? '#ffd23f' : '#3a2a5a'); if (f) p.r(8, 0, 1, 4, '#e8e0d0').p(7, 0, '#fff').p(9, 0, '#fff'); }));
  A.arrow = mk(9, 3, p => { p.r(1, 1, 6, 1, '#b8843c').r(7, 0, 2, 3, '#dfe6f0').p(8, 1, '#fff').r(0, 0, 2, 1, '#ff5a7a').r(0, 2, 2, 1, '#ff5a7a'); });
  A.bolt = mk(18, 5, p => { p.r(3, 2, 13, 1, '#8a5e28').r(3, 1, 13, 1, '#c08a40').t(0, 4, 4, 5, '#dfe6f0').r(15, 0, 3, 5, '#3fbf5a').r(15, 2, 3, 1, '#8affb0'); });
  A.ballista = [0, 1].map(f => mk(20, 16, p => { p.r(3, 12, 3, 4, '#5a3a14').r(14, 12, 3, 4, '#5a3a14').r(2, 9, 16, 4, '#8a5e28').r(2, 9, 16, 1, '#c08a40');
    p.l(4, f ? 2 : 0, 4, f ? 14 : 16, '#3a3e4a'); p.r(3, 4, 3, 8, '#a87436'); if (!f) p.r(0, 7, 16, 2, '#c08a40').t(0, 8, 2, 3, '#dfe6f0'); p.l(5, f ? 3 : 1, 15, 8, '#e8e0d0').l(5, f ? 13 : 15, 15, 8, '#e8e0d0'); p.r(15, 6, 3, 4, '#3a3e4a'); }));
  A.snap = [0, 1].map(f => mk(16, 14, p => { p.r(2, 6, 12, 8, '#2f8a44').r(2, 6, 12, 1, '#5ac26a'); if (f) { p.r(1, 0, 14, 5, '#3fae58').r(1, 0, 14, 1, '#8ae09a').r(2, 4, 12, 3, '#c8242a'); for (let i = 0; i < 6; i++) p.p(2 + i * 2, 4, '#fff').p(3 + i * 2, 7, '#fff'); }
    else p.r(1, 3, 14, 4, '#3fae58').r(1, 3, 14, 1, '#8ae09a').r(2, 7, 12, 1, INK); p.r(4, f ? 1 : 3, 2, 2, '#ffe08a').p(5, f ? 1 : 3, INK).r(10, f ? 1 : 3, 2, 2, '#ffe08a').p(10, f ? 1 : 3, INK); for (let i = 0; i < 3; i++) p.r(4 + i * 3, 9 + (i % 2), 2, 2, '#1f6a32'); }));
  A.shot = mk(8, 8, p => { p.d(4, 4, 3, '#2a2e3a').d(3, 3, 1, '#7a8090'); });
  A.rock = mk(14, 14, p => { p.d(7, 7, 6, '#8a7a6a').d(6, 6, 4, '#a89886').d(5, 5, 1, '#c8b8a4').l(8, 3, 10, 7, '#5a4e42').l(10, 7, 8, 10, '#5a4e42').l(3, 9, 6, 11, '#5a4e42'); });
  A.bomb = [0, 1].map(f => mk(12, 14, p => { p.d(6, 8, 5, f ? '#c8242a' : '#2a2a36').d(4, 6, 1, f ? '#ffb0a0' : '#7a7a90').r(5, 1, 2, 3, '#b8843c').p(7, 0, '#ffd23f').p(8, 1, f ? '#fff' : '#ff7a1a'); }));
  A.glue = mk(TS, 6, p => { p.r(1, 3, 14, 3, '#8ad03a').r(3, 2, 5, 1, '#8ad03a').r(10, 1, 3, 2, '#8ad03a').r(2, 3, 12, 1, '#c4f070').p(5, 1, '#c4f070').p(11, 0, '#8ad03a'); });
  A.vent = mk(TS, 5, p => { p.r(1, 2, 14, 3, '#4a6a8a').r(1, 2, 14, 1, '#7aa0c8').r(4, 0, 8, 2, '#2a3e56'); });
  A.nozzle = mk(12, 5, p => { p.r(0, 2, 12, 3, '#4a4e5c').r(0, 2, 12, 1, '#7a808e').r(3, 0, 6, 2, '#2a2a36').r(4, 0, 4, 1, '#ff7a1a'); });
  A.bumper = mk(14, 14, p => { p.d(7, 7, 6, '#ff5ab0').d(7, 7, 4, '#fff').d(7, 7, 3, '#ffd23f').d(6, 6, 1, '#fff'); });
  A.belt = [0, 1, 2, 3].map(f => mk(TS, 5, p => { p.r(0, 0, 16, 5, '#2a2e3a').r(0, 0, 16, 1, '#5a6070'); for (let i = -1; i < 3; i++) { const x = i * 8 - f * 2 + 6; p.p(x, 2, '#ffd23f').p(x + 1, 1, '#ffd23f').p(x + 1, 3, '#ffd23f').p(x + 2, 2, '#ffd23f'); } }, false));
  A.gold = mk(14, 9, p => { [[3, 6], [7, 6], [11, 6], [5, 3], [9, 3], [7, 1]].forEach(([x, y]) => p.d(x, y, 2, '#e8a81a').d(x, y, 1, '#ffd23f').p(x - 1, y - 1, '#fff6c0')); });
  A.magnet = mk(14, 14, p => { p.r(1, 0, 12, 5, '#e8483a').r(1, 0, 12, 1, '#ff9a8a').r(1, 4, 4, 6, '#e8483a').r(9, 4, 4, 6, '#e8483a').r(1, 10, 4, 4, '#e8eef6').r(9, 10, 4, 4, '#e8eef6').r(5, 5, 4, 9, 'rgba(0,0,0,0)'); });
  A.cloud = [0, 1].map(f => mk(22, 12, p => { p.d(6, 7, 4, '#5a5a70').d(12, 5, 5, '#5a5a70').d(17, 7, 4, '#5a5a70').r(4, 8, 15, 4, '#4a4a60').d(11, 4, 3, '#7a7a92').r(8, 6, 2, 2, f ? '#ffd23f' : '#fff').r(13, 6, 2, 2, f ? '#ffd23f' : '#fff').l(7, 4, 10, 5, INK).l(16, 4, 13, 5, INK); }));
  A.freeze = mk(12, 18, p => { p.t(1, 17, 10, 17, '#7ad8f8').l(6, 1, 3, 16, '#d8f6ff').l(6, 1, 8, 16, '#3a9ac8').r(4, 9, 1, 2, INK).r(7, 9, 1, 2, INK).r(4, 13, 4, 1, INK).r(0, 16, 12, 2, '#3a9ac8'); });
  A.portal = [0, 1].map(f => mk(14, 22, p => { const g = p.g; g.fillStyle = '#5a2aa8'; for (let y = 0; y < 22; y++) { const w = Math.round(Math.sqrt(1 - Math.pow((y - 10.5) / 11, 2)) * 6.5); g.fillRect(7 - w, y, w * 2, 1); } g.fillStyle = '#c77dff'; for (let y = 3; y < 19; y++) { const w = Math.round(Math.sqrt(1 - Math.pow((y - 10.5) / 8, 2)) * 4); g.fillRect(7 - w, y, w * 2, 1); } p.l(5, f ? 6 : 14, 9, f ? 10 : 10, '#fff').l(9, f ? 12 : 8, 5, f ? 15 : 5, '#f0d8ff').d(7, 11, 1, '#fff'); }));
  A.boot = mk(30, 30, p => { p.r(6, 0, 14, 20, '#8a5cff').r(6, 0, 4, 20, '#a888ff').r(17, 0, 3, 20, '#6a3cd0').r(6, 16, 22, 10, '#8a5cff').r(20, 16, 8, 3, '#a888ff').r(26, 19, 3, 7, '#6a3cd0').r(4, 26, 26, 4, '#2a1a4a').r(4, 26, 26, 1, '#4a3a7a').r(6, 11, 14, 3, '#ffd23f').r(11, 10, 4, 5, '#ffe88a').r(12, 11, 2, 3, '#b8860a'); });
  A.leg = mk(14, 8, p => { p.r(0, 0, 14, 8, '#f4ecd8').r(0, 0, 4, 8, '#fff').r(11, 0, 3, 8, '#d0c8b0').r(0, 2, 14, 2, '#8a5cff').r(0, 6, 14, 2, '#8a5cff'); }, false);
  A.door = mk(18, 26, p => { const g = p.g; g.fillStyle = '#7a4a22'; for (let y = 0; y < 26; y++) { const w = y < 8 ? Math.round(Math.sqrt(1 - Math.pow((8 - y) / 8, 2)) * 9) : 9; g.fillRect(9 - w, y, w * 2, 1); } p.r(8, 1, 2, 25, '#4a2a10').r(3, 10, 12, 1, '#4a2a10').r(3, 18, 12, 1, '#4a2a10').l(2, 5, 2, 25, '#a8703a').d(13, 15, 1, '#ffd23f'); });
  A.sign = mk(22, 16, p => { p.r(0, 0, 22, 14, '#f1e4c0').r(0, 0, 22, 1, '#fff').r(0, 13, 22, 1, '#b8a878').r(10, 14, 2, 2, '#7a4a22'); const F = { K: '101110100110101', E: '111100110100111', P: '110101110100100', O: '111101101101111', U: '101101101101111', T: '111010010010010', '!': '010010010000010' };
    const w = (str, x, y) => [...str].forEach((ch, n) => { const b = F[ch]; for (let k = 0; k < 15; k++) if (b[k] === '1') p.p(x + n * 4 + k % 3, y + (k / 3 | 0), '#8a1a2a'); }); w('KEEP', 3, 1); w('OUT!', 3, 7); });
  A.gate = mk(30, 34, p => { p.r(0, 4, 30, 30, '#6a6a7a').r(0, 4, 30, 2, '#9a9aac').r(0, 0, 6, 5, '#6a6a7a').r(12, 0, 6, 5, '#6a6a7a').r(24, 0, 6, 5, '#6a6a7a'); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) p.r(i * 8 + (j % 2) * 4, 8 + j * 6, 7, 1, '#4a4a5a'); const g = p.g; g.fillStyle = '#120c1e'; for (let y = 10; y < 34; y++) { const w = y < 19 ? Math.round(Math.sqrt(1 - Math.pow((19 - y) / 9, 2)) * 10) : 10; g.fillRect(15 - w, y, w * 2, 1); } });
  A.cloudS = [0, 1].map(f => mk(f ? 30 : 22, 10, p => { p.d(6, 6, 4, '#fff').d(13, 4, 4, '#fff').d(f ? 22 : 17, 6, 3, '#fff').r(4, 7, f ? 22 : 15, 3, '#fff').r(5, 9, f ? 20 : 13, 1, '#d8e8f8'); }, false));
  A.balloon = mk(12, 22, p => { p.d(6, 6, 5, '#ff5a9a').d(4, 4, 1, '#ffc0dc').t(4, 13, 4, 2, '#d83a7a', 1).l(6, 13, 5, 21, '#f4f4f4'); });
  A.chute = mk(22, 14, p => { p.d(11, 9, 9, '#f4f4f4').r(0, 9, 22, 6, 'rgba(0,0,0,0)'); const g = p.g; g.clearRect(0, 9, 22, 5); p.r(6, 1, 3, 8, '#ff8a3a').r(13, 1, 3, 8, '#ff8a3a').l(2, 9, 10, 13, '#c8c8d8').l(19, 9, 11, 13, '#c8c8d8'); });
  A.shield = mk(6, 9, p => { p.r(0, 0, 6, 6, '#5a9ae8').r(1, 6, 4, 2, '#5a9ae8').r(2, 8, 2, 1, '#5a9ae8').r(0, 0, 6, 1, '#b8dcff').r(2, 2, 2, 4, '#ffd23f').r(1, 3, 4, 1, '#ffd23f'); });
  A.helm = mk(10, 4, p => { p.r(1, 0, 8, 1, '#c8d0dc').r(0, 1, 10, 3, '#9aa4b4').r(0, 1, 10, 1, '#dfe6f0'); });
  A.crown = mk(10, 5, p => { p.r(0, 2, 10, 3, '#ffd23f').p(0, 0, '#ffd23f').p(0, 1, '#ffd23f').p(4, 0, '#ffd23f').p(5, 0, '#ffd23f').p(4, 1, '#ffd23f').p(5, 1, '#ffd23f').p(9, 0, '#ffd23f').p(9, 1, '#ffd23f').p(2, 3, '#e8483a').p(7, 3, '#5ad0ff').r(0, 4, 10, 1, '#b8860a'); });
  A.hammer = mk(7, 8, p => { p.r(3, 2, 1, 6, '#8a5e28').r(0, 0, 7, 3, '#9aa4b4').r(0, 0, 7, 1, '#dfe6f0'); });
  A.star = mk(5, 5, p => { p.r(2, 0, 1, 5, '#ffd23f').r(0, 2, 5, 1, '#ffd23f').r(1, 1, 3, 3, '#fff6c0'); }, false);
  A.coin = mk(5, 5, p => { p.d(2, 2, 2, '#e8a81a').r(1, 1, 3, 3, '#ffd23f').p(1, 1, '#fff6c0'); }, false);
  A.ice = mk(14, 18, p => { p.r(0, 0, 14, 18, 'rgba(140,216,255,.55)').r(0, 0, 14, 1, '#e8fbff').r(0, 0, 1, 18, '#e8fbff').l(3, 3, 6, 6, '#fff').l(8, 10, 10, 13, '#fff'); });
  A.wizard = {};
}
// the wizard, the boss of every tower, in one of his moods: calm, scowl (arms folded), grin, laugh, gasp (sweating),
// dance (the victory jig). f is the animation frame (0 or 1). (true and false still mean scowl and calm.)
function wizardSprite(sk, mood, f = 0) {
  mood = mood === true ? 'scowl' : mood === false || !mood ? 'calm' : mood;
  const key = sk.name + mood + f; if (ART.wizard[key]) return ART.wizard[key];
  const a = sk.c[0], b = sk.c[1], ad = shade(a, .7), skin = '#f0d4b0', sk2 = '#d8b088', beard = '#f4f4f4', staff = '#8a5e28';
  return ART.wizard[key] = mk(22, 28, p => {
    const o = 1, y = mood === 'laugh' || mood === 'dance' ? f : 0;
    // robe and belt
    p.t(3 + o, 27, 14, 12, a).r(3 + o, 24, 14, 4, a).r(3 + o, 27, 14, 1, ad).r(9 + o, 16 + y, 2, 12, ad).r(5 + o, 15 + y, 10, 2, b);
    // face
    p.r(5 + o, 9 + y, 10, 6, skin).r(5 + o, 14 + y, 10, 1, sk2);
    const ey = 11 + y;
    if (mood === 'laugh') { p.l(7 + o, ey, 8 + o, ey - 1, INK).l(8 + o, ey - 1, 9 + o, ey, INK).l(11 + o, ey, 12 + o, ey - 1, INK).l(12 + o, ey - 1, 13 + o, ey, INK); }
    else if (mood === 'gasp') { p.r(7 + o, ey - 1, 3, 3, '#fff').r(11 + o, ey - 1, 3, 3, '#fff').p(8 + o, ey, INK).p(12 + o, ey, INK); }
    else { p.r(8 + o, ey, 1, 2, INK).r(12 + o, ey, 1, 2, INK); }
    // brows: down and angry, or raised
    if (mood === 'scowl' || mood === 'calm') { p.l(7 + o, ey - 2, 9 + o, ey - 1, INK).l(13 + o, ey - 2, 11 + o, ey - 1, INK); }
    else if (mood === 'gasp' || mood === 'grin' || mood === 'dance') { p.l(7 + o, ey - 3, 9 + o, ey - 3, INK).l(11 + o, ey - 3, 13 + o, ey - 3, INK); }
    // beard, and the mouth in it
    p.t(6 + o, 23 + y, 8, 9, beard, 1).r(6 + o, 14 + y, 8, 2, beard);
    if (mood === 'grin' || mood === 'dance') p.r(8 + o, 14 + y, 4, 1, '#7a1a2a').p(7 + o, 13 + y, '#7a1a2a').p(12 + o, 13 + y, '#7a1a2a');
    else if (mood === 'laugh') p.r(8 + o, 14 + y, 4, 3, '#7a1a2a').r(9 + o, 16 + y, 2, 1, '#ff7a8a');
    else if (mood === 'gasp') p.r(9 + o, 14 + y, 2, 3, '#3a0a14');
    else p.r(9 + o, 14 + y, 2, 1, mood === 'scowl' ? '#7a1a2a' : '#b0603a');
    // hat
    p.t(4 + o, 8 + y, 12, 8, a).r(3 + o, 8 + y, 14, 1, b).r(2 + o, 9 + y, 16, 1, a).p(10 + o, y, b).p(9 + o, y, b);
    // arms and the staff
    if (mood === 'scowl') { p.r(4 + o, 18, 12, 3, ad).r(4 + o, 18, 12, 1, a).r(5 + o, 19, 2, 2, skin).r(13 + o, 19, 2, 2, skin); p.l(20, 6, 20, 27, staff).d(20, 5, 1, b); }
    else if (mood === 'calm') { p.r(1 + o, 17, 3, 2, a).r(16 + o, 17, 3, 2, a).l(20, 8, 20, 27, staff).d(20, 7, 1, b); }
    else if (mood === 'gasp') { p.r(2 + o, 11 + y, 3, 6, a).r(2 + o, 10 + y, 3, 2, skin).r(15 + o, 11 + y, 3, 6, a).r(15 + o, 10 + y, 3, 2, skin).p(4 + o, 7, '#7ad0ff').p(16 + o, 6, '#7ad0ff').p(16 + o, 7, '#7ad0ff').p(3 + o, 6, '#bfe8ff'); }
    else if (mood === 'dance') { const L = f ? 5 : 13, R = f ? 13 : 5; p.r(0 + o, L, 3, 7, a).r(0 + o, L - 2, 3, 2, skin).r(17 + o, R, 3, 7, a).r(17 + o, R - 2, 3, 2, skin); }
    else { p.r(0 + o, 9 + y, 3, 7, a).r(0 + o, 7 + y, 3, 2, skin).r(17 + o, 17, 3, 2, a).l(20, 1 + y, 20, 18, staff).d(20, y, 2, b).p(19, y - 1, '#fff'); }   // grin and laugh: the staff held high
  });
}
