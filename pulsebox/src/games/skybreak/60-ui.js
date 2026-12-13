/* ---------- menus: home, single player, multiplayer + lobby, hangar (its own 3D bay), maps, challenges, leaderboards,
   statistics, settings + keybinds, pause, tutorial text, results, toasts. Every clickable thing carries data-a="action"
   (and data-v) and runs through one delegated listener, so the screens are plain HTML strings rendered on navigation only. */
const UI = { cur: '', arg: null, scene: null, cam: null, el: null, back: 'home', sp: null, hgTab: 'jet', chTab: 'daily', stTab: 'gfx', lbTab: 'best', rebind: null, netErr: '', netWait: 0, lastCfg: null, paused: false, loading: false, mpMode: 'ffa', host: null, chat: [], fpsT: 0 };
const QUICK_CHAT = ['Hello!', 'Good luck, have fun!', 'Ready when you are', 'Nice shot!', 'Follow me', 'Need help!', 'Good game!', 'One more?'];
const UI_RAR = ['#9aa7b8', '#9aa7b8', '#45e08a', '#3d8bff', '#b06bff', '#ffb238'];
const UI_TABS = [['jet', 'Jets'], ['paint', 'Paint'], ['engine', 'Engine'], ['trail', 'Contrail'], ['cockpit', 'Cockpit'], ['fx', 'Effects'], ['banner', 'Banner'], ['title', 'Title']];
const UI_STATN = { spd: 'Top speed', acc: 'Thrust', turn: 'Turn rate', roll: 'Roll rate', hp: 'Hull', sh: 'Shield', bst: 'Boost tank', gun: 'Blaster', dart: 'Darts' };
const UI_KEYN = { pitchUp: 'Nose up (pull)', pitchDown: 'Nose down (push)', rollLeft: 'Roll left', rollRight: 'Roll right', yawLeft: 'Yaw left', yawRight: 'Yaw right', throttleUp: 'Throttle up', throttleDown: 'Throttle down', fire: 'Fire blasters', missile: 'Fire guided dart', boost: 'Boost', camera: 'Change camera', target: 'Switch target', lookBack: 'Look back', pause: 'Pause', scores: 'Scoreboard (hold)' };
const uiSnd = n => { if (typeof SFX === 'function') try { SFX(n); } catch (e) { /* audio not ready */ } };
const uiMus = n => { if (typeof music === 'function') try { music(n); } catch (e) { /* audio not ready */ } };
const uiPlay = () => typeof PLAY !== 'undefined' ? PLAY : null;
const uiNet = () => typeof NET !== 'undefined' ? NET : null;

/* ---------- icons (inline SVG, stroke = currentColor) ---------- */
const UI_IC = {
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
  jet: '<path d="M12 2.5l1.6 6.2 7.4 4.6v1.9l-7.2-1.6-.6 4.6 2.8 2v1.3L12 20.6l-4 .9v-1.3l2.8-2-.6-4.6-7.2 1.6v-1.9l7.4-4.6z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  hangar: '<path d="M2.5 20.5V10L12 4l9.5 6v10.5M6.5 20.5v-6h11v6M6.5 17.5h11"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  podium: '<path d="M2.5 20.5h19M4.5 20.5v-6h5v6M9.5 20.5V8.5h5v12M14.5 20.5v-4h5v4M12 3.5v2"/>',
  bars: '<path d="M5 20V11M10 20V5M15 20v-7M20 20V9M3 20.5h18"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/><circle cx="12" cy="12" r="6.6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2A3.6 3.6 0 1 0 14.8 14.8"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.8-3.8 3.4-5.6 6.5-5.6s5.7 1.8 6.5 5.6M16 5.2a3.4 3.4 0 0 1 0 6.6M18 14.7c1.8.7 3 2.4 3.5 5.3"/>',
  key: '<circle cx="7.5" cy="12" r="4"/><path d="M11.5 12H21M18 12v3.5M15 12v2.5"/>',
  edit: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/>',
  sound: '<path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  pad: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="16" cy="11" r=".9" fill="currentColor"/><circle cx="18" cy="13.5" r=".9" fill="currentColor"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4-6.5 8-6.5s7 2.1 8 6.5"/>',
  fire: '<path d="M12 2.5c1 3.6 5.5 5.6 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.6 1.4-4.2 2.6-5.4.2 1.8 1 2.9 2.1 3.4-.5-3.2.1-6.1.8-8.5z"/>',
  free: '<path d="M3 15c4-1 6.5-4 9-8.5 1.4 3 4.2 4.8 9 5.5-4.5 1.3-6.6 3.8-8 7-1-2.3-3.7-3.6-10-4z"/>',
  duel: '<path d="M4 4l9 9M4 4v4M4 4h4M20 4l-9 9M20 4v4M20 4h-4M7.5 16.5l-3 3M16.5 16.5l3 3M6 14l4 4M18 14l-4 4"/>',
  team: '<path d="M12 3l8 3v5.5c0 4.8-3.3 8.3-8 9.5-4.7-1.2-8-4.7-8-9.5V6z"/><path d="M12 3v18"/>',
  ffa: '<path d="M12 2.5l1.8 5.3 5.4-2-2.6 5 5 2.4-5.4 1.4 1.4 5.4-5-2.7-2.6 4.9-1-5.6-5.6 1 3.3-4.6-4.8-3 5.6-.4-.4-5.6 4.2 3.7z"/>',
  survival: '<path d="M3 8c3-2.5 6-2.5 9 0s6 2.5 9 0M3 13c3-2.5 6-2.5 9 0s6 2.5 9 0M3 18c3-2.5 6-2.5 9 0s6 2.5 9 0"/>',
  race: '<path d="M5 21V3.5M5 4h13l-2.5 4.5L18 13H5"/><path d="M9 4v9M13 4v9M5 8.5h13"/>',
  zone: '<circle cx="12" cy="12" r="2"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
  course: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  tourney: '<path d="M7 3.5h10v5a5 5 0 0 1-10 0zM7 5.5H3.5c0 3 1.5 4.5 4 4.8M17 5.5h3.5c0 3-1.5 4.5-4 4.8M12 13.5v4M8 20.5h8M9.5 17.5h5v3h-5z"/>',
  tutorial: '<path d="M2.5 9L12 4.5 21.5 9 12 13.5zM6.5 11v5c3.5 2.5 7.5 2.5 11 0v-5M21.5 9v5.5"/>',
  random: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  crown: '<path d="M3.5 18.5h17M4 16l-1-9 5 4 4-6.5 4 6.5 5-4-1 9z"/>',
  chat: '<path d="M4 5h16v11H9.5L5 20v-4H4z"/>', eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  trash: '<path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5l1 14h10l1-14"/>',
};
const uiIc = (n, c) => `<svg class="ic${c ? ' ' + c : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI_IC[n] || ''}</svg>`;

/* ---------- small renderers ---------- */
const uiCred = () => `<div class="cred" title="Credits">${uiIc('coin')}<b data-live="cred">${fmt(S.credits)}</b></div>`;
const uiHead = (title, back, extra) => `<header class="sh"><button class="b-back" data-a="back" data-v="${back || 'home'}" aria-label="Back">${uiIc('back')}</button><h2>${title}</h2><div class="sh-r">${extra || ''}${uiCred()}</div></header>`;
const uiChip = (a, v, label, on, dis) => `<button class="chip${on ? ' on' : ''}" data-a="${a}" data-v="${esc(v)}"${dis ? ' disabled' : ''}>${label}</button>`;
const uiBar = (k, col) => `<div class="bar"${col ? ` style="--c:${col}"` : ''}><i style="width:${Math.round(cl(k, 0, 1) * 100)}%"></i></div>`;
const uiOrd = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
function uiKeyName(c) {
  if (!c) return '—';
  const M = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt', Space: 'Space', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', CapsLock: 'Caps' };
  if (M[c]) return M[c];
  if (/^Key[A-Z]$/.test(c)) return c.slice(3); if (/^Digit\d$/.test(c)) return c.slice(5); if (/^Numpad/.test(c)) return 'Num ' + c.slice(6);
  return c.replace(/(Left|Right)$/, ' $1');
}
function uiBannerCss(id) { const b = COSBY.banner[id] || BANNERS[0]; return `--b1:${b.c[0]};--b2:${b.c[1]}`; }
function uiPilotCard(compact) {
  const L = mtLevel(), t = COSBY.title[S.eq.title] || TITLES[0];
  return `<div class="pcard${compact ? ' sm' : ''}" style="${uiBannerCss(S.eq.banner)}">
    <div class="pc-ban"></div>
    <div class="pc-row"><div class="pc-lvl"><small>LVL</small>${L.lvl}</div>
      <div class="pc-id"><button class="pc-name" data-a="rename" title="Change your pilot name">${esc(S.name)} ${uiIc('edit')}</button><div class="pc-tt">${esc(t.name)} · ${L.rank}</div></div></div>
    <div class="pc-xp">${uiBar(L.into / L.need)}<span>${fmt(L.into)} / ${fmt(L.need)} XP</span></div>
    ${compact ? '' : `<div class="pc-foot">${uiCred()}<span class="pc-jet">${uiIc('jet')}${esc(JETBY[S.eq.jet].name)}</span></div>`}
  </div>`;
}
// small top-down jet drawing for lists (crisp at any size)
const UI_JSVG = {};
function uiJetSvg(j) {
  if (UI_JSVG[j.id]) return UI_JSVG[j.id];
  const L = j.look, c0 = L.col[0], c1 = L.col[1];
  const W = { straight: 'M50 40 L8 50 L8 56 L50 54 L92 56 L92 50 Z', swept: 'M50 34 L10 60 L12 64 L50 52 L88 64 L90 60 Z', delta: 'M50 22 L12 70 L50 62 L88 70 Z', cranked: 'M50 30 L22 52 L8 64 L50 58 L92 64 L78 52 Z',
    stealth: 'M50 14 L6 66 L30 74 L50 66 L70 74 L94 66 Z', forward: 'M50 56 L12 34 L10 40 L50 64 L90 40 L88 34 Z', flyingwing: 'M50 26 L2 62 L14 68 L32 60 L50 70 L68 60 L86 68 L98 62 Z', gull: 'M50 40 L28 46 L8 40 L8 48 L50 56 L92 48 L92 40 L72 46 Z',
    swing: 'M50 34 L14 54 L14 60 L50 54 L86 60 L86 54 Z', ring: 'M50 30 m-26 22 a26 12 0 1 0 52 0 a26 12 0 1 0 -52 0' };
  const tail = L.tail === 'none' ? '' : L.tail === 'twin' || L.tail === 'v' ? '<path d="M40 80 L30 94 L42 92 Z M60 80 L70 94 L58 92 Z"/>' : '<path d="M50 78 L34 94 L66 94 Z"/>';
  const s = `<svg viewBox="0 0 100 100" class="jsvg"><g fill="${c0}" stroke="rgba(0,0,0,.35)" stroke-width="1"><path d="${W[L.wing] || W.delta}"${L.wing === 'ring' ? ` fill="none" stroke="${c0}" stroke-width="5"` : ''}/>${tail}<path d="M50 4 C56 16 57 30 57 60 L55 92 L45 92 L43 60 C43 30 44 16 50 4 Z"/></g><path d="M50 14 C53 20 53 26 52 32 L48 32 C47 26 47 20 50 14 Z" fill="${c1}" opacity=".9"/><path d="M45 86 h10 v6 h-10z" fill="${c1}"/></svg>`;
  return (UI_JSVG[j.id] = s);
}
function uiSwatch(k, it) {
  if (k === 'paint') { const c = it.c || JETS[0].look.col; return `<i class="sw" style="background:linear-gradient(135deg,${c[0]} 0%,${c[0]} 45%,${c[1] || c[0]} 46%,${c[1] || c[0]} 70%,${c[2] || c[0]} 71%)"></i>`; }
  if (k === 'engine') return `<i class="sw glow" style="--g:${it.c === 'rainbow' ? '#fff' : it.c};background:${it.c === 'rainbow' ? 'conic-gradient(#ff4b5c,#ffd23f,#45e08a,#39d0ff,#a15cff,#ff4b5c)' : `radial-gradient(circle,#fff 0,${it.c} 35%,transparent 72%)`}"></i>`;
  if (k === 'trail') return `<i class="sw" style="background:${it.c === 'rainbow' ? 'linear-gradient(90deg,#ff4b5c,#ffd23f,#45e08a,#39d0ff,#a15cff)' : `linear-gradient(90deg,transparent,${it.c})`}"></i>`;
  if (k === 'cockpit') return `<i class="sw" style="background:radial-gradient(circle at 50% 70%,${it.c[1]} 0,${it.c[1]} 18%,${it.c[0]} 22%)"></i>`;
  if (k === 'fx') return `<i class="sw fxs">${uiIc({ none: 'close', vortex: 'free', sparks: 'ffa', ring: 'zone', glow: 'eye', lightning: 'fire', halo: 'crown' }[it.kind] || 'star')}</i>`;
  if (k === 'banner') return `<i class="sw" style="background:linear-gradient(120deg,${it.c[0]},${it.c[1]})"></i>`;
  return `<i class="sw tt">${uiIc('user')}</i>`;
}

/* ---------- map art: a painted preview for each map, cached ---------- */
const UI_ART = {};
function uiMapArt(id) {
  if (UI_ART[id]) return UI_ART[id];
  const W = 480, H = 270, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(hash32('art' + id));
  const grad = (y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const glow = (px, py, rad, col) => { const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); };
  const ridge = (base, amp, col, rough, snow) => { x.beginPath(); x.moveTo(0, H); let y = base; const pts = []; for (let px = 0; px <= W; px += 12) { y = base - amp * (.5 + .5 * Math.sin(px * .012 + r() * 6)) * r.r(.6, 1) - rough * r(); pts.push([px, y]); x.lineTo(px, y); } x.lineTo(W, H); x.closePath(); x.fillStyle = col; x.fill(); if (snow) { x.fillStyle = snow; pts.forEach(([px, py], i) => { if (i && py < base - amp * .55) { x.beginPath(); x.moveTo(px - 10, py + 9); x.lineTo(px, py); x.lineTo(px + 10, py + 9); x.closePath(); x.fill(); } }); } };
  const hz = H * .62;
  if (id === 'pacific') {
    x.fillStyle = grad(0, hz, ['#0e1a2e', '#2c4a70', '#7d97b5']); x.fillRect(0, 0, W, hz);
    for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(${20 + r() * 30},${30 + r() * 30},${50 + r() * 30},${.35 + r() * .3})`; x.beginPath(); x.ellipse(r() * W, r() * hz * .55, 40 + r() * 90, 12 + r() * 22, 0, 0, TAU); x.fill(); }
    x.strokeStyle = 'rgba(220,235,255,.95)'; x.lineWidth = 2.2; x.shadowColor = '#bfe3ff'; x.shadowBlur = 14; x.beginPath(); let lx = W * .7, ly = 20; x.moveTo(lx, ly); while (ly < hz - 20) { lx += r.r(-16, 16); ly += r.r(10, 22); x.lineTo(lx, ly); } x.stroke(); x.shadowBlur = 0;
    x.fillStyle = grad(hz, H, ['#1e4b6e', '#0a1c2e']); x.fillRect(0, hz, W, H - hz);
    x.strokeStyle = 'rgba(190,225,255,.25)'; x.lineWidth = 1; for (let i = 0; i < 60; i++) { const py = hz + 4 + Math.pow(r(), 1.6) * (H - hz), px = r() * W, w = 6 + (py - hz) * .3; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + w / 2, py - 2, px + w, py); x.stroke(); }
    x.fillStyle = '#142a22'; [[90, 50, 16], [150, 26, 9], [380, 40, 12]].forEach(([px, w, h]) => { x.beginPath(); x.ellipse(px, hz + 2, w, h, 0, PI, TAU); x.fill(); });
    x.fillStyle = '#1b222b'; x.fillRect(250, hz + 18, 120, 8); x.fillRect(330, hz + 6, 12, 12);
  } else if (id === 'frozen') {
    x.fillStyle = grad(0, hz, ['#6f9fcf', '#a9cdec', '#e7f2fb']); x.fillRect(0, 0, W, H); glow(W * .25, 60, 90, 'rgba(255,250,230,.8)');
    ridge(hz - 40, 120, '#7d9cbb', 14, '#f4f9ff'); ridge(hz - 5, 90, '#97b4cf', 10, '#ffffff'); ridge(hz + 30, 50, '#b8cfe3', 6, null);
    x.fillStyle = grad(hz + 40, H, ['#d6e9f6', '#9ec3dd']); x.fillRect(0, hz + 40, W, H); x.strokeStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 14; i++) { const py = hz + 50 + r() * (H - hz - 50); x.beginPath(); x.moveTo(r() * W, py); x.lineTo(r() * W, py + r.r(-3, 3)); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 70; i++) { x.beginPath(); x.arc(r() * W, r() * H, r.r(.6, 2), 0, TAU); x.fill(); }
  } else if (id === 'desert') {
    x.fillStyle = grad(0, hz, ['#e9873e', '#f6b26b', '#ffe0a8']); x.fillRect(0, 0, W, H); glow(W * .62, hz - 30, 120, 'rgba(255,240,190,.95)');
    x.fillStyle = '#a3502d'; [[40, 70, 110], [300, 50, 90], [390, 80, 60]].forEach(([px, h, w]) => { x.beginPath(); x.moveTo(px - 10, hz + 6); x.lineTo(px, hz - h); x.lineTo(px + w, hz - h); x.lineTo(px + w + 14, hz + 6); x.fill(); });
    for (let k = 0; k < 4; k++) { x.fillStyle = ['#d9964f', '#c98545', '#b8733a', '#a6642f'][k]; x.beginPath(); x.moveTo(0, H); const b = hz + k * 22; for (let px = 0; px <= W; px += 10) x.lineTo(px, b - 14 * Math.sin(px * .015 + k * 1.7) - 6 * Math.sin(px * .04 + k)); x.lineTo(W, H); x.fill(); }
    x.fillStyle = 'rgba(255,220,160,.25)'; x.fillRect(0, hz - 30, W, 40);
  } else if (id === 'metro') {
    x.fillStyle = grad(0, H, ['#120f2a', '#3a2456', '#b0566e', '#f09a6a']); x.fillRect(0, 0, W, H);
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 16; i++) {
      const w = r.r(18, 40), h = r.r(60, 190) * (layer ? 1 : .7), px = r() * W, py = H - h; x.fillStyle = layer ? '#0d1120' : '#2a2340'; x.fillRect(px, py, w, h);
      if (layer) { for (let wy = py + 6; wy < H - 6; wy += 7) for (let wx = px + 3; wx < px + w - 3; wx += 6) if (r() < .3) { x.fillStyle = r() < .6 ? 'rgba(255,214,120,.85)' : 'rgba(110,220,255,.8)'; x.fillRect(wx, wy, 2.5, 3); } }
    }
    x.fillStyle = '#0d1120'; x.fillRect(120, 140, 160, 6); x.fillStyle = 'rgba(110,220,255,.9)'; x.fillRect(120, 146, 160, 1.5);
    glow(W * .5, H, 200, 'rgba(255,140,120,.25)');
  } else if (id === 'volcano') {
    x.fillStyle = grad(0, H, ['#14070a', '#4a1410', '#8a2c14']); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${40 + r() * 30},${30 + r() * 20},${30 + r() * 20},${.5 + r() * .3})`; x.beginPath(); x.ellipse(W * .5 + r.r(-40, 120) * (i / 26), 70 - i * 2.5 + r.r(-10, 10), 22 + i * 3, 12 + i * 1.5, 0, 0, TAU); x.fill(); }
    glow(W * .5, 112, 70, 'rgba(255,120,40,.7)');
    x.fillStyle = '#1a1112'; x.beginPath(); x.moveTo(60, H); x.lineTo(W * .45, 112); x.lineTo(W * .55, 112); x.lineTo(W - 40, H); x.fill();
    x.strokeStyle = '#ff7a1a'; x.lineWidth = 3; x.shadowColor = '#ff5a00'; x.shadowBlur = 16; for (let k = 0; k < 3; k++) { x.beginPath(); let px = W * .5 + r.r(-8, 8), py = 116; x.moveTo(px, py); while (py < H) { px += r.r(-14, 14) + (k - 1) * 4; py += r.r(10, 18); x.lineTo(px, py); } x.stroke(); } x.shadowBlur = 0;
    x.fillStyle = '#0c0809'; ridge(H - 30, 30, '#0c0809', 6, null);
    x.fillStyle = 'rgba(255,170,90,.6)'; for (let i = 0; i < 40; i++) x.fillRect(r() * W, r() * H * .7, 1.5, 1.5);
  } else {
    x.fillStyle = grad(0, H, ['#3d9ad6', '#8fd0f0', '#e6f7ff']); x.fillRect(0, 0, W, H); glow(W * .8, 50, 80, 'rgba(255,255,230,.9)');
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${.6 + r() * .4})`; x.beginPath(); x.ellipse(r() * W, H - r() * 50, 40 + r() * 70, 14 + r() * 18, 0, 0, TAU); x.fill(); }
    [[110, 120, 60], [300, 80, 46], [400, 150, 30], [210, 175, 24]].forEach(([px, py, w]) => {
      x.fillStyle = '#7b5a3c'; x.beginPath(); x.moveTo(px - w, py); x.lineTo(px + w, py); x.lineTo(px + w * .2, py + w * 1.3); x.lineTo(px - w * .3, py + w * .9); x.fill();
      x.fillStyle = '#4fae5a'; x.beginPath(); x.ellipse(px, py, w * 1.05, w * .22, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(235,250,255,.85)'; x.fillRect(px + w * .45, py, 3, w * 1.6);
    });
  }
  // a jet and its contrail crossing every preview
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-10, H * .42); x.quadraticCurveTo(W * .3, H * .2, W * .62, H * .26); x.stroke();
  x.save(); x.translate(W * .64, H * .255); x.rotate(-.12); x.fillStyle = '#1c2533'; x.beginPath(); x.moveTo(14, 0); x.lineTo(-10, -2); x.lineTo(-14, -9); x.lineTo(-16, -9); x.lineTo(-14, 0); x.lineTo(-16, 3); x.lineTo(-10, 3); x.closePath(); x.fill(); x.restore();
  const v = x.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  return (UI_ART[id] = c.toDataURL('image/jpeg', .82));
}

/* ---------- boot, navigation, delegated events ---------- */
async function initUI(onProg) {
  const root = $('ui');
  root.innerHTML = `<div id="uiBg"><i class="bg-sky"></i><i class="bg-sun"></i><i class="bg-cl c1"></i><i class="bg-cl c2"></i><i class="bg-cl c3"></i><i class="bg-grid"></i><i class="bg-jet j1"></i><i class="bg-jet j2"></i></div>
    <div id="uiShade"></div><div id="scrHost"></div><div id="hud"></div><div id="ovl"></div><div id="modal"></div>
    <div id="kfeed"></div><div id="toasts"></div><div id="bigmsg"></div><div id="radiosub"></div><div id="fpsc"></div>`;
  rollChallenges(); mtAchCheck();
  root.addEventListener('click', uiClick);
  root.addEventListener('input', uiInput); root.addEventListener('change', uiInput);
  root.addEventListener('keydown', e => { const t = e.target; if (t && t.dataset && t.dataset.enter && e.key === 'Enter') { e.preventDefault(); uiAct(t.dataset.enter, t.value, t); } });
  addEventListener('keydown', uiKey, true);
  const first = () => { if (typeof auInit === 'function') try { auInit(); } catch (e) { /* no audio */ } };
  addEventListener('pointerdown', first, { passive: true }); addEventListener('keydown', first, { passive: true });
  addEventListener('resize', () => { if (HG.cam) { HG.cam.aspect = innerWidth / innerHeight; HG.cam.updateProjectionMatrix(); } });
  if (typeof hudInit === 'function') hudInit();
  uiFps();
  onProg && onProg(.2);
  try { await ubBuild(k => onProg && onProg(.2 + k * .75)); } catch (e) { console.error(e); ubFallback(); }
  onProg && onProg(1);
  go('home');
  if (!S.tut.done && !S.seen.tutAsk) { S.seen.tutAsk = 1; saveSoon(); setTimeout(() => uiConfirm('Welcome, pilot', 'New to SKYBREAK? The flight lesson takes two minutes and pays 500 credits.', 'Start the lesson', () => uiTutorial(), 'Maybe later'), 900); }
}
const UI_S = {};
function go(name, arg) {
  if (name !== 'none' && !UI_S[name]) name = 'home';
  const host = $('scrHost'); if (!host) return;
  if (UI.cur === 'hangar' && name !== 'hangar') hgHide();
  if (UI.rebind) UI.rebind = null;
  for (const old of [...host.children]) { old.classList.remove('in'); old.classList.add('out'); old.style.pointerEvents = 'none'; setTimeout(() => old.remove(), 280); }
  UI.cur = name; UI.arg = arg; UI.el = null;
  const inMatch = !!uiPlay();
  document.body.classList.toggle('in-menu', name !== 'none' && !inMatch);
  document.body.classList.toggle('in-match', inMatch);
  if (name === 'none') return;
  const el = document.createElement('div'); el.className = 'scr scr-' + name;
  el.innerHTML = UI_S[name].html(arg); host.appendChild(el); UI.el = el;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  if (UI_S[name].mount) UI_S[name].mount(el, arg);
  if (!inMatch) { ubEnsure(); if (name === 'home') uiMus('menu'); }
}
// re-render the current screen in place (keeps scroll positions)
function uiRefresh() {
  const el = UI.el, s = UI_S[UI.cur]; if (!el || !s) return;
  const sc = [...el.querySelectorAll('.sb, .scroll')].map(n => n.scrollTop);
  el.innerHTML = s.html(UI.arg);
  [...el.querySelectorAll('.sb, .scroll')].forEach((n, i) => { if (sc[i]) n.scrollTop = sc[i]; });
  if (s.mount) s.mount(el, UI.arg, true);
}
function uiLive() { document.querySelectorAll('[data-live="cred"]').forEach(n => { n.textContent = fmt(S.credits); }); }
const UI_ACT = {};
function uiAct(a, v, el) { const f = UI_ACT[a]; if (f) { f(v, el); return true; } return false; }
function uiClick(e) {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const a = el.dataset.a;
  if (uiAct(a, el.dataset.v, el)) uiSnd(a === 'back' ? 'uiBack' : 'ui');
}
const UI_IN = {};
function uiInput(e) { const el = e.target; if (!el || !el.dataset || !el.dataset.in) return; const f = UI_IN[el.dataset.in]; if (f) f(el.value, el, e.type); }
function uiKey(e) {
  if (UI.rebind) { e.preventDefault(); e.stopImmediatePropagation(); uiRebindKey(e.code); return; }
  if (e.code === 'Escape' && !uiPlay()) {
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) { t.blur(); return; }
    if ($('modal').classList.contains('on')) { uiModalClose(); return; }
    if (UI.cur && UI.cur !== 'home' && UI.cur !== 'none') { const b = UI.el && UI.el.querySelector('[data-a="back"]'); if (b) b.click(); }
  }
}
UI_ACT.go = v => go(v);
UI_ACT.back = v => { if (UI.cur === 'settings' && UI.arg && UI.arg.from === 'pause') { go('none'); uiPause(true); return; } if (v === 'leave') return UI_ACT.leave(); go(v || 'home'); };

/* ---------- toasts, big messages, kill feed, radio subtitles, FPS ---------- */
function toast(title, sub, col) {
  const box = $('toasts'); if (!box) return;
  const t = document.createElement('div'); t.className = 'toast'; if (col) t.style.setProperty('--c', col);
  t.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
  box.appendChild(t); while (box.children.length > 4) box.firstChild.remove();
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(() => { t.classList.remove('in'); t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3800);
  uiLive();
}
function bigMsg(text, sub, dur) {
  const b = $('bigmsg'); if (!b) return;
  b.innerHTML = `<div class="bm-t">${esc(text)}</div>${sub ? `<div class="bm-s">${esc(sub)}</div>` : ''}`;
  b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('in'), (dur || 1.6) * 1000);
}
function killFeed(html) {
  const k = $('kfeed'); if (!k) return;
  const d = document.createElement('div'); d.className = 'kf'; d.innerHTML = html; k.appendChild(d);
  while (k.children.length > 5) k.firstChild.remove();
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); }, 5500);
}
function radioSub(who, text) {
  const r = $('radiosub'); if (!r) return;
  r.innerHTML = `<span class="rs-w">${uiIc('chat')}${esc(who)}</span><span class="rs-t">${esc(text)}</span>`;
  r.classList.add('in'); clearTimeout(r._t); r._t = setTimeout(() => r.classList.remove('in'), 4200);
}
function uiChat(name, text) {
  UI.chat.push({ name, text, t: Date.now() }); if (UI.chat.length > 30) UI.chat.shift();
  if (UI.cur === 'lobby') { const log = UI.el && UI.el.querySelector('.chatlog'); if (log) { log.innerHTML = uiChatLog(); log.scrollTop = 1e6; } }
  else if (uiPlay()) radioSub(name, text);
}
function uiFps() { const f = $('fpsc'); if (f) f.style.display = S.set.fps ? 'block' : 'none'; }
function uiFpsStep(dt) { if (!S.set.fps) return; UI.fpsT += dt; if (UI.fpsT < .5) return; UI.fpsT = 0; const f = $('fpsc'); if (f && typeof LOOP !== 'undefined') f.textContent = LOOP.fps + ' FPS' + (G.r ? ' · ' + G.q.name : ''); }

/* ---------- modal confirm ---------- */
let uiModalFn = null;
function uiConfirm(title, text, ok, fn, cancel) {
  const m = $('modal'); uiModalFn = fn;
  m.innerHTML = `<div class="mdl"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="mdl-b"><button class="btn ghost" data-a="m-no">${esc(cancel || 'Cancel')}</button><button class="btn pri" data-a="m-ok">${esc(ok)}</button></div></div>`;
  m.classList.add('on');
}
function uiModalClose() { const m = $('modal'); m.classList.remove('on'); m.innerHTML = ''; uiModalFn = null; }
UI_ACT['m-ok'] = () => { const f = uiModalFn; uiModalClose(); if (f) f(); };
UI_ACT['m-no'] = () => uiModalClose();

/* ---------- home ---------- */
const UI_TILES = [['sp', 'jet', 'Single Player', 'Bots, every mode'], ['mp', 'globe', 'Multiplayer', 'Online rooms'], ['hangar', 'hangar', 'Hangar', 'Jets & paint'], ['maps', 'map', 'Maps', 'Six theatres'],
  ['chal', 'star', 'Challenges', 'Daily · season'], ['lb', 'podium', 'Leaderboards', 'Records'], ['stats', 'bars', 'Statistics', 'Your career'], ['settings', 'gear', 'Settings', 'Graphics · keys']];
UI_S.home = {
  html() {
    rollChallenges();
    const dl = S.daily.list.map(c => { const p = Math.min(c.n, S.daily.prog[c.id] || 0), d = !!S.daily.done[c.id]; return `<div class="dch${d ? ' done' : ''}"><div class="dch-n">${d ? uiIc('check') : ''}${esc(c.name)}</div>${uiBar(p / c.n, d ? '#45e08a' : '')}<div class="dch-p">${d ? 'Done' : fmt(p) + ' / ' + fmt(c.n)}</div></div>`; }).join('');
    const diff = (DIFFS[(UI.sp || S.sp || {}).diff] || DIFFS.normal).name;
    return `<div class="home">
      <div class="hm-l">
        <div class="logo">SKY<span>BREAK</span></div><div class="tagline">Arcade air combat · ${MODES.length} modes · ${MAPS.length} theatres</div>
        <button class="playnow" data-a="playnow"><span class="pn-i">${uiIc('play')}</span><span class="pn-tx"><b>PLAY NOW</b><small>Instant match vs bots · ${diff}</small></span></button>
        <div class="tiles">${UI_TILES.map(([id, ic, n, s]) => `<button class="tile" data-a="go" data-v="${id}">${uiIc(ic)}<b>${n}</b><small>${s}</small></button>`).join('')}</div>
      </div>
      <div class="hm-r scroll">
        ${uiPilotCard()}
        <button class="panel dpanel" data-a="go" data-v="chal"><div class="ph">${uiIc('star')}Daily challenges<span>${uiResetIn()}</span></div>${dl}</button>
        ${S.tut.done ? '' : `<button class="panel tutp" data-a="tutorial">${uiIc('tutorial')}<div><b>Flight lesson</b><small>Learn to fly in two minutes · +500 credits</small></div></button>`}
      </div></div>`;
  },
};
function uiResetIn() { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), h = Math.max(0, (t - n) / 3600000); return 'resets in ' + (h >= 1 ? Math.floor(h) + 'h ' : '') + Math.floor((h % 1) * 60) + 'm'; }
UI_ACT.rename = (v, el) => {
  const inp = document.createElement('input'); inp.className = 'pc-in'; inp.maxLength = 16; inp.value = S.name; inp.setAttribute('aria-label', 'Pilot name');
  el.replaceWith(inp); inp.focus(); inp.select();
  const done = () => { const n = inp.value.replace(/[^\w .\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); if (n.length >= 2) { S.name = n; saveSoon(); } uiRefresh(); };
  inp.addEventListener('blur', done); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); });
};
UI_ACT.playnow = () => {
  const modes = ['ffa', 'ffa', 'team', 'team', 'duel', 'race', 'zone', 'survival'], mode = pick(modes), m = pick(MAPS), sp = UI.sp || S.sp || {};
  const weather = R() < .6 ? m.weather[0] : pick(m.weather), time = R() < .7 ? pick(m.times.filter(t => t !== 'night')) || 'day' : pick(m.times);
  const bots = { ffa: 5, team: 7, duel: 1, race: 5, zone: 7, survival: 0 }[mode];
  uiStart({ mode, map: m.id, time, weather, diff: sp.diff || 'normal', bots, teamSize: Math.ceil((bots + 1) / 2), timeLimit: 300, scoreLimit: { ffa: 15, team: 25, duel: 5, zone: 200 }[mode] || 0, laps: 3, online: false });
};
UI_ACT.tutorial = () => uiTutorial();
function uiTutorial() { uiStart({ mode: 'tutorial', map: 'pacific', time: 'day', weather: 'clear' }); }
// start a match through the gameplay's startMatch, with a loading veil
async function uiStart(cfg) {
  const tour = cfg.mode === 'tourney' && typeof startTourney === 'function';
  if (typeof startMatch !== 'function' && !tour) { toast('Flight systems not installed', 'This build has no gameplay part yet, so matches cannot start.', '#ff4b5c'); return; }
  if (typeof auInit === 'function') try { auInit(); } catch (e) { /* no audio */ }
  UI.lastCfg = Object.assign({}, cfg);
  ubHide(); go('none'); uiLoading(true, (MAPBY[cfg.map] || MAPS[0]).name, cfg.mode === 'tutorial' ? 'Flight lesson' : (MODEBY[cfg.mode] || {}).name, cfg.map);
  try { await (tour ? startTourney(cfg) : startMatch(cfg)); }
  catch (e) { console.error(e); uiLoading(false); toast('The match could not start', String(e && e.message || e), '#ff4b5c'); go('home'); }
}
// uiLoading(true, mapName, modeName) shows the veil, uiLoading(0..1) moves its bar, uiLoading(false) hides it
function uiLoading(on, mapName, modeName, mapId) {
  if (typeof on === 'number') return uiLoadProg(on);
  const o = $('ovl'); UI.loading = !!on;
  if (!on) { o.querySelectorAll('.loadv').forEach(l => { l.classList.add('out'); setTimeout(() => l.remove(), 400); }); return; }
  if (o.querySelector('.loadv:not(.out)')) { const h = o.querySelector('.loadv h2'); if (h && mapName) h.textContent = mapName; return; }
  const id = mapId || (MAPS.find(m => m.name === mapName) || MAPS[0]).id;
  const d = document.createElement('div'); d.className = 'loadv'; d.style.backgroundImage = `linear-gradient(180deg,rgba(6,11,22,.35),rgba(6,11,22,.92)),url(${uiMapArt(id)})`;
  d.innerHTML = `<div class="lv-in"><small>${esc(modeName || '')}</small><h2>${esc(mapName || '')}</h2><div class="lv-bar"><i id="lvBar"></i></div><div class="lv-tip">${esc(pick(['Boost is fastest in a straight line: save it for closing in or escaping.', 'Darts need a lock. Keep the target in the reticle until it turns solid.', 'Shields recharge when you stop taking hits for a few seconds.', 'Blasters overheat. Short bursts keep them cool.', 'Pull up early: the ground always wins.', 'Hold the scoreboard key to see who is winning.']))}</div></div>`;
  o.appendChild(d);
}
function uiLoadProg(k) { const b = $('lvBar'); if (b) b.style.width = Math.round(cl(k, 0, 1) * 100) + '%'; }

/* ---------- single player setup ---------- */
const UI_MOPT = { free: [], duel: ['diff', 'time', 'score'], team: ['diff', 'bots', 'time', 'score'], ffa: ['diff', 'bots', 'time', 'score'], survival: ['diff'], race: ['diff', 'bots', 'laps'], zone: ['diff', 'bots', 'time', 'score'], course: [], tourney: ['diff'] };
const UI_SCORE = { duel: [3, 5, 10], team: [10, 20, 30, 50], ffa: [10, 15, 25], zone: [100, 200, 300] }, UI_SCN = { duel: 'takedowns', team: 'team takedowns', ffa: 'takedowns', zone: 'points' };
const UI_BOTR = { team: [1, 11, 7], ffa: [1, 11, 5], race: [0, 7, 5], zone: [1, 11, 7] };
function uiSp() {
  if (!UI.sp) UI.sp = Object.assign({ mode: 'ffa', map: 'pacific', time: 'random', weather: 'random', diff: 'normal', bots: 5, timeLimit: 300, scoreLimit: 15, laps: 3 }, S.sp || {});
  const s = UI.sp; if (!MODEBY[s.mode]) s.mode = 'ffa'; if (s.map !== 'random' && !MAPBY[s.map]) s.map = 'pacific'; return s;
}
UI_S.sp = {
  html(arg) {
    const s = uiSp(); if (arg && arg.map) s.map = arg.map; if (arg && arg.mode) s.mode = arg.mode;
    const m = MAPBY[s.map], o = UI_MOPT[s.mode] || [];
    const times = m ? m.times : ['dawn', 'day', 'dusk', 'night'], weathers = m ? m.weather : [];
    if (s.time !== 'random' && !times.includes(s.time)) s.time = 'random'; if (s.weather !== 'random' && !weathers.includes(s.weather)) s.weather = 'random';
    const row = (lab, body) => `<div class="orow"><label>${lab}</label><div class="chips">${body}</div></div>`;
    let opts = row('Time of day', uiChip('sp', 'time:random', 'Random', s.time === 'random') + times.map(t => uiChip('sp', 'time:' + t, TIMES[t], s.time === t)).join(''));
    opts += row('Weather', uiChip('sp', 'weather:random', 'Random', s.weather === 'random') + (m ? weathers.map(w => uiChip('sp', 'weather:' + w, WEATHERS[w], s.weather === w)).join('') : '<span class="dim">Picked with the map</span>'));
    if (o.includes('diff')) opts += row('Difficulty', Object.keys(DIFFS).map(d => uiChip('sp', 'diff:' + d, DIFFS[d].name + (DIFFS[d].cred !== 1 ? ` <em>×${DIFFS[d].cred}</em>` : ''), s.diff === d)).join(''));
    if (o.includes('bots')) { const [a, b, d] = UI_BOTR[s.mode]; if (s.bots < a || s.bots > b) s.bots = d; opts += row(s.mode === 'team' || s.mode === 'zone' ? 'Bots (both teams)' : 'Bots', `<div class="stepper"><button data-a="spbots" data-v="-1" aria-label="Fewer bots">−</button><b>${s.bots}</b><button data-a="spbots" data-v="1" aria-label="More bots">+</button></div>`); }
    if (o.includes('time')) opts += row('Time limit', [180, 300, 480, 600, 0].map(t => uiChip('sp', 'timeLimit:' + t, t ? t / 60 + ' min' : 'None', s.timeLimit === t)).join(''));
    if (o.includes('score')) { const L = UI_SCORE[s.mode]; if (!L.includes(s.scoreLimit)) s.scoreLimit = L[1]; opts += row('Score limit', L.map(n => uiChip('sp', 'scoreLimit:' + n, n + ' ' + UI_SCN[s.mode], s.scoreLimit === n)).join('')); }
    if (o.includes('laps')) opts += row('Laps', [1, 2, 3, 4, 5].map(n => uiChip('sp', 'laps:' + n, n, s.laps === n)).join(''));
    if (s.mode === 'tourney') opts += row('Bracket', '<span class="dim">Eight pilots, three rounds of one-on-one dogfights</span>');
    const md = MODEBY[s.mode];
    return uiHead('Single Player') + `<div class="sb sp">
      <section><h3>Mode</h3><div class="modes">${MODES.map(x => `<button class="mcard${x.id === s.mode ? ' on' : ''}" data-a="sp" data-v="mode:${x.id}">${uiIc(x.id)}<b>${x.name}</b><small>${x.desc}</small></button>`).join('')}</div></section>
      <section><h3>Map</h3><div class="mapsr">${MAPS.map(x => `<button class="mpick${x.id === s.map ? ' on' : ''}" data-a="sp" data-v="map:${x.id}"><img alt="" src="${uiMapArt(x.id)}"><b>${x.name}</b></button>`).join('')}<button class="mpick rnd${s.map === 'random' ? ' on' : ''}" data-a="sp" data-v="map:random"><span>${uiIc('random')}</span><b>Random</b></button></div></section>
      <section class="opts"><h3>Settings</h3>${opts}</section>
    </div><footer class="sf"><div class="sf-sum">${uiIc(s.mode)}<div><b>${md.name}</b><small>${m ? m.name : 'Random map'}${o.includes('diff') ? ' · ' + DIFFS[s.diff].name : ''}</small></div></div><button class="btn pri big" data-a="spstart">${uiIc('play')}Start</button></footer>`;
  },
};
UI_ACT.sp = v => { const s = uiSp(), i = v.indexOf(':'), k = v.slice(0, i), raw = v.slice(i + 1); s[k] = /^-?\d+$/.test(raw) ? +raw : raw; if (k === 'mode' && UI_BOTR[raw]) s.bots = UI_BOTR[raw][2]; uiRefresh(); };
UI_ACT.spbots = v => { const s = uiSp(), [a, b] = UI_BOTR[s.mode] || [0, 11]; s.bots = cl(s.bots + +v, a, b); uiRefresh(); };
UI_ACT.spstart = () => {
  const s = uiSp(); S.sp = Object.assign({}, s); saveSoon();
  const m = s.map === 'random' ? pick(MAPS) : MAPBY[s.map];
  const time = s.time === 'random' || !m.times.includes(s.time) ? pick(m.times) : s.time, weather = s.weather === 'random' || !m.weather.includes(s.weather) ? pick(m.weather) : s.weather;
  const o = UI_MOPT[s.mode] || [];
  let bots = o.includes('bots') ? s.bots : s.mode === 'duel' ? 1 : s.mode === 'tourney' ? 7 : 0;
  uiStart({ mode: s.mode, map: m.id, time, weather, diff: s.diff, bots, teamSize: MODEBY[s.mode].team ? Math.ceil((bots + 1) / 2) : 1, timeLimit: o.includes('time') ? s.timeLimit : 0, scoreLimit: o.includes('score') ? s.scoreLimit : 0, laps: s.mode === 'race' ? s.laps : 0, online: false });
};
