/* ---------- menus: home, single player, multiplayer + lobby, hangar (its own 3D bay), maps, challenges, leaderboards,
   statistics, settings + keybinds, pause, tutorial text, results, toasts. Every clickable thing carries data-a="action"
   (and data-v) and runs through one delegated listener, so the screens are plain HTML strings rendered on navigation only. */
const UI = { cur: '', arg: null, scene: null, cam: null, el: null, back: 'home', sp: null, hgTab: 'jet', hgCat: 'all', hgFlag: '', chTab: 'daily', stTab: 'gfx', lbTab: 'best', rebind: null, netErr: '', netWait: 0, lastCfg: null, paused: false, loading: false, mpMode: 'combat', host: null, chat: [], fpsT: 0 };
const QUICK_CHAT = ['Hello!', 'Good luck, have fun!', 'Ready when you are', 'Nice shot!', 'Follow me', 'Need help!', 'Good game!', 'One more?'];
const UI_RAR = ['#8d96a0', '#8d96a0', '#7fbf8e', '#7fa8d6', '#b39ad6', '#e0a948'];
const UI_TABS = [['jet', 'Aircraft'], ['paint', 'Paint'], ['engine', 'Engine'], ['trail', 'Contrail'], ['cockpit', 'Cockpit'], ['fx', 'Effects'], ['banner', 'Banner'], ['title', 'Title']];
const UI_STATN = { spd: 'Speed', acc: 'Acceleration', turn: 'Turn', roll: 'Roll', hp: 'Toughness', bst: 'Boost', gun: 'Cannon', dart: 'Missiles' };
const UI_KEYN = { pitchUp: 'Nose up (pull)', pitchDown: 'Nose down (push)', rollLeft: 'Roll left', rollRight: 'Roll right', yawLeft: 'Yaw left', yawRight: 'Yaw right', throttleUp: 'Throttle up', throttleDown: 'Throttle down', fire: 'Fire cannon', missile: 'Fire missile', boost: 'Boost / afterburner', brake: 'Wheel brakes', gear: 'Landing gear up/down', hover: 'Hover mode (VTOL)', camera: 'Change camera', target: 'Switch target', lookBack: 'Look back', pause: 'Pause', scores: 'Scoreboard (hold)' };
const uiSnd = n => { if (typeof SFX === 'function') try { SFX(n); } catch (e) { /* audio not ready */ } };
const uiMus = n => { if (typeof music === 'function') try { music(n); } catch (e) { /* audio not ready */ } };
const uiPlay = () => typeof PLAY !== 'undefined' ? PLAY : null;
const uiNet = () => typeof NET !== 'undefined' ? NET : null;

/* ---------- icons (inline SVG, stroke = currentColor) ---------- */
const UI_IC = {
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>', pause: '<path d="M8.5 5v14M15.5 5v14" stroke-width="3"/>',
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
  drones: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8V6M12 14.2V18M9.8 12H6M14.2 12H18"/><circle cx="5" cy="5" r="2.4"/><circle cx="19" cy="5" r="2.4"/><circle cx="5" cy="19" r="2.4"/><circle cx="19" cy="19" r="2.4"/>',
  stunt: '<path d="M4 18c0-6 3-11 8-11s6 4 3 6-6 0-5-3 4-5 7-4M17 6l3 1-1 3"/>',
  rescue: '<path d="M12 3v4M8 7h8l2 4H6zM6 11v4h12v-4M9 15v5M15 15v5M3 20.5h18"/><circle cx="12" cy="13" r="1" fill="currentColor"/>',
  landing: '<path d="M2.5 20.5h19M4 16.5l14-4M14 9.5l4 3-6 1.5M8 14l-2-5 2-.5 3 4.5"/>',
  combat: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
  plane: '<path d="M12 2.5l1.6 6.2 7.4 4.6v1.9l-7.2-1.6-.6 4.6 2.8 2v1.3L12 20.6l-4 .9v-1.3l2.8-2-.6-4.6-7.2 1.6v-1.9l7.4-4.6z"/>',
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
      <div class="pc-id"><button class="pc-name" data-a="rename" title="Change your pilot name">${esc(S.name)} ${uiIc('edit')}</button><div class="pc-tt">${esc(t.name)}${t.name !== L.rank ? ' · ' + L.rank : ''}</div></div></div>
    <div class="pc-xp">${uiBar(L.into / L.need)}<span>${fmt(L.into)} / ${fmt(L.need)} XP</span></div>
    ${compact ? '' : `<div class="pc-foot">${uiCred()}<span class="pc-jet">${uiIc('jet')}${esc(JETBY[S.eq.jet].name)}</span></div>`}
  </div>`;
}
// small top-down jet drawing for lists (crisp at any size)
const UI_JSVG = {};
function uiJetSvg(j) {
  if (UI_JSVG[j.id]) return UI_JSVG[j.id];
  const L = Object.assign({}, j.look || {}), cc = L.col || ['#9aa3ab', '#5c646c'], c0 = cc[0], c1 = cc[1] || cc[0], f = gmFlags(j);
  /* the plan shape comes from the category (the model recipe lives in 15-jets) */
  if (!L.wing) L.wing = { fighter: 'cranked', stealth: 'stealth', vector: 'swept', vtol: 'gull', supersonic: 'delta', classic: 'swept', aerobatic: 'straight', airliner: 'swept', cargo: 'straight', experimental: 'forward' }[f.cat] || 'swept';
  if (!L.tail) L.tail = f.cat === 'stealth' && /wing/i.test(j.cls || '') ? 'none' : f.cat === 'stealth' || f.cat === 'vector' ? 'twin' : 'single';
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
  if (k === 'fx') return `<i class="sw fxs">${uiIc({ none: 'close', vortex: 'free', flares: 'fire', cone: 'combat', smoke: 'stunt', pyro: 'star', victory: 'crown' }[it.kind] || 'star')}</i>`;
  if (k === 'banner') return `<i class="sw" style="background:linear-gradient(120deg,${it.c[0]},${it.c[1]})"></i>`;
  return `<i class="sw tt">${uiIc('user')}</i>`;
}

/* ---------- map art: a painted preview for each map, drawn from what its description mentions, cached ---------- */
const UI_ART = {};
/* real renders of each map (06-mapart.js, made by tools/skybreak-map-art.cjs); the drawn art below is only a fallback */
const uiMapReal = id => typeof MAP_ART !== 'undefined' && MAP_ART[id] ? MAP_ART[id] : null;
function uiMapArt(id) {
  const real = uiMapReal(id); if (real) return real.hero;
  if (UI_ART[id]) return UI_ART[id];
  const m = MAPBY[id] || MAPS[0], txt = ((m.name || '') + ' ' + (m.desc || '') + ' ' + (m.weather || []).join(' ')).toLowerCase(), has = re => re.test(txt);
  const W = 480, H = 270, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(hash32('art' + id));
  const grad = (y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.fill(); };
  const snow = has(/snow|alpine|glacier|arctic|frozen|winter|ice/), desert = has(/desert|dune|canyon|mesa|sand/), city = has(/city|metro|tower|downtown|skyline|harbour|bridge/), sea = has(/ocean|island|sea|coast|bay|harbour|atoll|reef|lagoon/), mtn = has(/mountain|peak|range|ridge|valley|alpine|volcan/) || snow, storm = has(/storm/);
  const hz = H * .6;
  x.fillStyle = grad(0, hz, storm ? ['#4c5560', '#7d8791', '#b4bcc2'] : desert ? ['#5f8db8', '#a9c3d6', '#e9dcc2'] : ['#4f7fae', '#93b7d4', '#dfe7ec']); x.fillRect(0, 0, W, hz + 2);
  const sun = x.createRadialGradient(W * .74, hz * .45, 0, W * .74, hz * .45, 90); sun.addColorStop(0, 'rgba(255,248,226,.9)'); sun.addColorStop(1, 'rgba(255,248,226,0)'); x.fillStyle = sun; x.fillRect(0, 0, W, hz);
  for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(255,255,255,${.25 + r() * .35})`; x.beginPath(); x.ellipse(r() * W, 20 + r() * hz * .45, 40 + r() * 70, 6 + r() * 10, 0, 0, TAU); x.fill(); }
  if (storm) { x.fillStyle = 'rgba(70,78,88,.75)'; x.beginPath(); x.ellipse(W * .3, 50, 170, 46, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * .28, 80); x.lineTo(W * .26, 110); x.lineTo(W * .3, 112); x.lineTo(W * .27, 150); x.stroke(); }
  const ridge = (base, amp, col, cap) => { const pts = [[0, H]]; for (let px = 0; px <= W; px += 16) pts.push([px, base - amp * (.4 + .6 * Math.abs(Math.sin(px * .011 + r() * .4))) - r() * amp * .25]); pts.push([W, H]); poly(pts, col); if (cap) { x.fillStyle = cap; for (let i = 1; i < pts.length - 1; i++) { const [px, py] = pts[i]; if (py < base - amp * .65) poly([[px - 9, py + 8], [px, py], [px + 9, py + 8]], cap); } } };
  if (mtn || desert) ridge(hz, desert ? 50 : 95, desert ? '#b98d63' : '#7d8a99', snow ? '#f1f4f7' : null);
  if (desert) { x.fillStyle = '#a5714b'; [[40, 46, 90], [300, 36, 70], [400, 58, 60]].forEach(([px, h, w]) => poly([[px - 8, hz + 4], [px, hz - h], [px + w, hz - h], [px + w + 10, hz + 4]], '#a5714b')); }
  x.fillStyle = grad(hz, H, sea ? ['#4f86a8', '#23506e'] : desert ? ['#d9b98a', '#b8925f'] : snow ? ['#e9eef2', '#b9c6d0'] : ['#7f9c6a', '#4f6b44']); x.fillRect(0, hz, W, H - hz);
  if (sea) { poly([[W * .05, hz + 8], [W * .18, hz - 8], [W * .36, hz - 4], [W * .45, hz + 8]], '#5f7f52'); x.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 30; i++) { const py = hz + 6 + r() * (H - hz), px = r() * W; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 8 + (py - hz) * .2, py); x.stroke(); } }
  if (city) { for (let px = W * .52; px < W * .98; px += r.r(10, 18)) { const h = r.r(18, 70), w = r.r(8, 15); x.fillStyle = r() < .5 ? '#5b6b7a' : '#738595'; x.fillRect(px, hz - h + 4, w, h); x.fillStyle = 'rgba(220,235,245,.35)'; for (let k = 6; k < h - 4; k += 6) x.fillRect(px + 2, hz - h + 4 + k, w - 4, 1.5); } }
  // the runway: a perspective strip with edge and centre lines
  const rx0 = W * .3, rx1 = W * .44, top = hz + 14;
  poly([[rx0 - 70, H], [rx1 + 110, H], [rx1 + 6, top], [rx0 + 40, top]], '#4a4e53');
  x.strokeStyle = 'rgba(240,240,236,.85)'; x.lineWidth = 1.5; x.setLineDash([10, 9]); x.beginPath(); x.moveTo((rx0 + rx1) / 2 + 20, H); x.lineTo((rx0 + rx1) / 2 + 23, top); x.stroke(); x.setLineDash([]);
  for (let i = 0; i < 6; i++) { x.fillStyle = '#f2f2ee'; x.fillRect(rx0 - 40 + i * 14, H - 16, 8, 14); }
  x.fillStyle = '#d7dbde'; x.fillRect(W * .08, hz - 2, 44, 18); poly([[W * .08 - 4, hz - 2], [W * .08 + 22, hz - 14], [W * .08 + 48, hz - 2]], '#b8bec3'); x.fillStyle = '#9aa3ab'; x.fillRect(W * .2, hz - 26, 6, 40); x.fillRect(W * .2 - 6, hz - 32, 18, 8);
  // a jet climbing out with a contrail
  x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-10, H * .5); x.quadraticCurveTo(W * .3, H * .3, W * .6, H * .22); x.stroke();
  x.save(); x.translate(W * .62, H * .215); x.rotate(-.18); x.fillStyle = '#39424d'; x.beginPath(); x.moveTo(16, 0); x.lineTo(-10, -2); x.lineTo(-14, -9); x.lineTo(-17, -9); x.lineTo(-15, 0); x.lineTo(-17, 3); x.lineTo(-10, 3); x.closePath(); x.fill(); x.restore();
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, W, H); const v = x.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  return (UI_ART[id] = c.toDataURL('image/jpeg', .82));
}

/* ---------- boot, navigation, delegated events ---------- */
async function initUI(onProg) {
  const root = $('ui');
  root.innerHTML = `<div id="uiBg"><i class="bg-sky"></i><i class="bg-sun"></i><i class="bg-cl c1"></i><i class="bg-cl c2"></i><i class="bg-cl c3"></i><i class="bg-ground"></i><i class="bg-jet j1"></i><i class="bg-jet j2"></i></div>
    <div id="uiShade"></div><div id="scrHost"></div><div id="hud"></div><div id="ovl"></div><div id="modal"></div>
    <div id="kfeed"></div><div id="toasts"></div><div id="bigmsg"></div><div id="radiosub"></div><div id="fpsc"></div>`;
  rollChallenges(); mtAchCheck();
  root.addEventListener('click', uiClick);
  root.addEventListener('input', uiInput); root.addEventListener('change', uiInput);
  root.addEventListener('keydown', e => { const t = e.target; if (t && t.dataset && t.dataset.enter && e.key === 'Enter') { e.preventDefault(); uiAct(t.dataset.enter, t.value, t); } });
  addEventListener('keydown', uiKey, true);
  const first = () => { if (typeof auInit === 'function') try { auInit(); } catch (e) { /* no audio */ } };
  addEventListener('pointerdown', first, { passive: true }); addEventListener('keydown', first, { passive: true });
  addEventListener('resize', () => { if (HG.cam) { HG.cam.aspect = innerWidth / innerHeight; HG.cam.updateProjectionMatrix(); hgFrame(); } });
  if (typeof hudInit === 'function') hudInit();
  uiFps();
  onProg && onProg(.2);
  try { await ubBuild(k => onProg && onProg(.2 + k * .75)); } catch (e) { console.error(e); ubFallback(); }
  onProg && onProg(1);
  // hooks for the automated tests
  window.SB_UI = { go, toast, bigMsg, killFeed, radioSub, showResults, tutShow, tutHide, uiPause, uiNetUpdate, uiChat, metaMatchEnd, stat, statMax, rec, rollChallenges, mtLbGet, hudShow, get cur() { return UI.cur; }, get touch() { return typeof hdT === 'function' ? hdT() : null; }, ACH: ACH_LIST.length, HG };
  go('home');
  if (!S.tut.done && !S.seen.tutAsk) { S.seen.tutAsk = 1; saveSoon(); setTimeout(() => UI.cur === 'home' && !uiPlay() && !UI.loading && uiConfirm('Welcome, pilot', 'New to SKYBREAK? The flight lesson shows you how to take off, turn and land in about three minutes, and pays 500 credits.', 'Start the lesson', () => uiTutorial(), 'Maybe later'), 900); }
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
  const N = uiNet(); if (!N || !Array.isArray(N.chat)) { UI.chat.push({ name, text, t: Date.now() }); if (UI.chat.length > 30) UI.chat.shift(); }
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
const UI_TILES = [['sp', 'plane', 'Fly', 'All modes, offline', 'Fly'], ['mp', 'globe', 'Multiplayer', 'Online rooms', 'Online'], ['hangar', 'hangar', 'Hangar', 'Aircraft & liveries', 'Hangar'], ['maps', 'map', 'Maps', MAPS.length + ' regions', 'Maps'],
  ['chal', 'star', 'Challenges', 'Daily · season', 'Goals'], ['lb', 'podium', 'Leaderboards', 'Records', 'Ranks'], ['stats', 'bars', 'Statistics', 'Your logbook', 'Stats'], ['settings', 'gear', 'Settings', 'Graphics · keys', 'Settings']];
UI_S.home = {
  html() {
    rollChallenges();
    const dl = S.daily.list.map(c => { const p = Math.min(c.n, S.daily.prog[c.id] || 0), d = !!S.daily.done[c.id]; return `<div class="dch${d ? ' done' : ''}"><div class="dch-n">${d ? uiIc('check') : ''}${esc(c.name)}</div>${uiBar(p / c.n, d ? 'var(--good)' : '')}<div class="dch-p">${d ? 'Done' : fmt(p) + ' / ' + fmt(c.n)}</div></div>`; }).join('');
    return `<div class="home">
      <div class="hm-l">
        <div class="logo">SKY<span>BREAK</span></div><div class="tagline">Modern aviation · ${MODES.filter(m => m.offline).length} modes · ${JETS.length} aircraft</div>
        <button class="playnow" data-a="playnow"><span class="pn-i">${uiIc('play')}</span><span class="pn-tx"><b>Quick flight</b><small>A random challenge in your ${esc((JETBY[S.eq.jet] || JETS[0]).name)}</small></span></button>
        <div class="tiles">${UI_TILES.map(([id, ic, n, s, sh]) => `<button class="tile" data-a="go" data-v="${id}" aria-label="${n}">${uiIc(ic)}<b><span class="lf">${n}</span><span class="ls">${sh}</span></b><small>${s}</small></button>`).join('')}</div>
      </div>
      <div class="hm-r scroll">
        ${uiPilotCard()}
        <button class="panel dpanel" data-a="go" data-v="chal"><div class="ph">${uiIc('star')}Daily challenges<span>${uiResetIn()}</span></div>${dl}</button>
        ${S.tut.done ? '' : `<button class="panel tutp" data-a="tutorial">${uiIc('tutorial')}<div><b>Flight lesson</b><small>Take off, turn and land · +500 credits</small></div></button>`}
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
  const armed = jetSpec(JETBY[S.eq.jet] || JETS[0]).armed, sp = UI.sp || S.sp || {};
  const modes = ['race', 'stunt', 'landing', 'rescue', 'course', 'free'].concat(armed ? ['drones', 'drones'] : []), mode = pick(modes), m = pick(MAPS);
  const weather = R() < .6 ? m.weather[0] : pick(m.weather), time = R() < .7 ? pick(m.times.filter(t => t !== 'night')) || 'day' : pick(m.times);
  const variant = mode === 'landing' ? pick(['calm', 'crosswind', 'calm']) : mode === 'drones' ? 'waves' : '';
  uiStart({ mode, map: m.id, time, weather, diff: (UI_MOPT[mode] || []).includes('diff') ? sp.diff || 'normal' : 'normal', bots: mode === 'race' ? 5 : 0, timeLimit: (MODE_DEF[mode] || {}).time || 0, scoreLimit: 0, laps: 3, variant, start: mode === 'free' ? 'runway' : '', online: false });
};
UI_ACT.tutorial = () => uiTutorial();
function uiTutorial() { const m = MAPS[0]; uiStart({ mode: 'tutorial', map: m.id, time: m.times.includes('day') ? 'day' : m.times[0], weather: m.weather[0], start: 'runway' }); }
// start a match through the gameplay's startMatch, with a loading veil
async function uiStart(cfg) {
    if (typeof startMatch !== 'function') { toast('Flight systems not installed', 'This build has no gameplay part yet, so matches cannot start.', '#e0685a'); return; }
  if (typeof auInit === 'function') try { auInit(); } catch (e) { /* no audio */ }
  UI.lastCfg = Object.assign({}, cfg); if ($('modal').classList.contains('on')) uiModalClose();
  ubHide(); go('none'); uiLoading(true, (MAPBY[cfg.map] || MAPS[0]).name, cfg.mode === 'tutorial' ? 'Flight lesson' : (MODEBY[cfg.mode] || {}).name, cfg.map);
  try { await startMatch(cfg); }
  catch (e) { console.error(e); uiLoading(false); toast('The match could not start', String(e && e.message || e), '#e0685a'); if (typeof PLAY !== 'undefined' && PLAY) { try { endCleanup(); } catch (e2) { /* ignore */ } PLAY = null; } go('home'); }
}
// uiLoading(true, mapName, modeName) shows the veil, uiLoading(0..1) moves its bar, uiLoading(false) hides it
function uiLoading(on, mapName, modeName, mapId) {
  if (typeof on === 'number') return uiLoadProg(on);
  const o = $('ovl'); UI.loading = !!on;
  if (!on) { o.querySelectorAll('.loadv').forEach(l => { l.classList.add('out'); setTimeout(() => l.remove(), 400); }); return; }
  if (o.querySelector('.loadv:not(.out)')) { const h = o.querySelector('.loadv h2'); if (h && mapName) h.textContent = mapName; return; }
  const id = mapId || (MAPS.find(m => m.name === mapName) || MAPS[0]).id;
  const d = document.createElement('div'); d.className = 'loadv'; d.style.backgroundImage = `linear-gradient(180deg,rgba(6,11,22,.35),rgba(6,11,22,.92)),url(${uiMapArt(id)})`;
  d.innerHTML = `<div class="lv-in"><small>${esc(modeName || '')}</small><h2>${esc(mapName || '')}</h2><div class="lv-bar"><i id="lvBar"></i></div><div class="lv-tip">${esc(pick(['Rotate at the speed the hint shows: pull back gently and the wings do the rest.', 'On approach: gear down, throttle back, follow the glide-path diamond.', 'A touchdown under 1.2 m/s sink rate counts as a smooth landing.', 'Hover aircraft can land right next to a rescue site.', 'Chain stunts within five seconds of each other to build the combo.', 'Missiles need a lock: keep the drone near the nose until the circle closes.', 'The cannon heats up. Short bursts keep it firing.', 'Brakes work only on the wheels. Hold them after touchdown.']))}</div></div>`;
  o.appendChild(d);
}
function uiLoadProg(k) { const b = $('lvBar'); if (b) b.style.width = Math.round(cl(k, 0, 1) * 100) + '%'; }

/* ---------- single player setup: mode, variant, map, conditions, aircraft check ---------- */
const UI_MOPT = { free: ['start', 'time', 'weather'], drones: ['variant', 'diff', 'time', 'weather', 'tlimit'], race: ['diff', 'bots', 'laps', 'time', 'weather'], course: ['time', 'weather'], stunt: ['time', 'weather', 'tlimit'], rescue: ['diff', 'start', 'time', 'weather'], landing: ['variant'] };
UI_MOPT.canyon = ['variant', 'time', 'weather'];
const UI_BOTR = { race: [0, 7, 5], combat: [1, 11, 5], team: [1, 11, 7] };
UI_MOPT.combat = ['diff', 'bots', 'tlimit', 'time', 'weather']; UI_MOPT.team = ['diff', 'bots', 'tlimit', 'time', 'weather'];
const UI_START = [['runway', 'On the runway'], ['apron', 'At the hangar'], ['air', 'In the air']];
function uiSp() {
  if (!UI.sp) UI.sp = Object.assign({ mode: 'free', map: MAPS[0].id, time: 'random', weather: 'random', diff: 'normal', bots: 5, timeLimit: 180, laps: 3, variant: '', start: 'runway' }, S.sp || {});
  const s = UI.sp; if (!MODEBY[s.mode] || !MODEBY[s.mode].offline) s.mode = 'free'; if (s.map !== 'random' && !MAPBY[s.map]) s.map = MAPS[0].id; return s;
}
const uiArmed = id => !!jetSpec(JETBY[id] || JETS[0]).armed;
UI_S.sp = {
  html(arg) {
    const s = uiSp(); if (arg && arg.map) { s.map = arg.map; delete arg.map; } if (arg && arg.mode && MODEBY[arg.mode]) { s.mode = arg.mode; delete arg.mode; }
    const m = MAPBY[s.map], o = UI_MOPT[s.mode] || [], md = MODEBY[s.mode];
    const times = m ? m.times : ['dawn', 'day', 'dusk', 'night'], weathers = m ? m.weather : [];
    if (s.time !== 'random' && !times.includes(s.time)) s.time = 'random'; if (s.weather !== 'random' && !weathers.includes(s.weather)) s.weather = 'random';
    if (md.variants && !md.variants.some(v => v[0] === s.variant)) s.variant = md.variants[0][0];
    const row = (lab, body) => `<div class="orow"><label>${lab}</label><div class="chips">${body}</div></div>`;
    let opts = '';
    if (o.includes('variant') && md.variants) opts += row(s.mode === 'landing' ? 'Conditions' : s.mode === 'canyon' ? 'Canyon width' : 'Format', md.variants.map(([v, n]) => uiChip('sp', 'variant:' + v, n, s.variant === v)).join(''));
    if (o.includes('start')) { if (!UI_START.some(x => x[0] === s.start)) s.start = 'runway'; opts += row('Start', UI_START.filter(x => s.mode !== 'rescue' || x[0] !== 'air').map(([v, n]) => uiChip('sp', 'start:' + v, n, s.start === v)).join('')); }
    if (o.includes('time')) opts += row('Time of day', uiChip('sp', 'time:random', 'Random', s.time === 'random') + times.map(t => uiChip('sp', 'time:' + t, TIMES[t], s.time === t)).join(''));
    if (o.includes('weather')) opts += row('Weather', uiChip('sp', 'weather:random', 'Random', s.weather === 'random') + (m ? weathers.map(w => uiChip('sp', 'weather:' + w, WEATHERS[w], s.weather === w)).join('') : '<span class="dim">Picked with the map</span>'));
    if (o.includes('diff')) opts += row('Difficulty', Object.keys(DIFFS).map(d => uiChip('sp', 'diff:' + d, DIFFS[d].name + (DIFFS[d].cred !== 1 ? ` <em>×${DIFFS[d].cred}</em>` : ''), s.diff === d)).join(''));
    if (o.includes('bots')) { const [a, b, d] = UI_BOTR[s.mode]; if (s.bots < a || s.bots > b) s.bots = d; opts += row('Rival pilots', `<div class="stepper"><button data-a="spbots" data-v="-1" aria-label="Fewer rivals">−</button><b>${s.bots}</b><button data-a="spbots" data-v="1" aria-label="More rivals">+</button></div>`); }
    if (o.includes('tlimit') && !(s.mode === 'drones' && s.variant !== 'time')) { if (![120, 180, 300].includes(s.timeLimit)) s.timeLimit = 180; opts += row('Time limit', [120, 180, 300].map(t => uiChip('sp', 'timeLimit:' + t, t / 60 + ' min', s.timeLimit === t)).join('')); }
    if (o.includes('laps')) opts += row('Laps', [1, 2, 3, 4, 5].map(n => uiChip('sp', 'laps:' + n, n, s.laps === n)).join(''));
    // the aircraft: armed modes need cannon + missiles
    const jet = JETBY[S.eq.jet] || JETS[0], f = gmFlags(jet), bad = md.armed && !f.armed;
    const armedOwned = S.owned.jet.filter(id => JETBY[id] && uiArmed(id));
    const ac = `<div class="acrow${bad ? ' bad' : ''}"><i class="sw jt">${uiJetSvg(jet)}</i><div><b>${esc(jet.name)}</b><small>${esc(GM_CATS[f.cat] || '')} · ${uiFlagTxt(jet)}</small></div><button class="btn ghost sm" data-a="go" data-v="hangar">${uiIc('hangar')}Change</button></div>`
      + (bad ? `<p class="warnline">${uiIc('close')}The ${esc(jet.name)} is unarmed, and the ${esc(md.name)} needs cannon and missiles. ${armedOwned.length ? 'Fly one of your armed aircraft:' : 'Buy an armed aircraft in the Hangar first.'}</p>${armedOwned.length ? `<div class="chips">${armedOwned.map(id => uiChip('spjet', id, esc(JETBY[id].name))).join('')}</div>` : ''}` : '')
      + (s.mode === 'rescue' && !f.hover ? '<p class="dim small">Tip: a vertical takeoff aircraft can land right beside each site.</p>' : '')
      + (s.mode === 'landing' && f.heavy ? '<p class="dim small">Airliners and freighters are steady on approach: small corrections, early flare.</p>' : '');
    return uiHead('Fly') + `<div class="sb sp">
      <section><h3>Mode</h3><div class="modes">${MODES.filter(x => x.offline).map(x => `<button class="mcard${x.id === s.mode ? ' on' : ''}" data-a="sp" data-v="mode:${x.id}">${uiIc(x.icon || x.id)}<b>${x.name}</b><small>${x.desc}</small></button>`).join('')}</div></section>
      <section><h3>Aircraft</h3>${ac}</section>
      <section><h3>Map</h3><div class="mapsr">${MAPS.map(x => `<button class="mpick${x.id === s.map ? ' on' : ''}" data-a="sp" data-v="map:${x.id}"><img alt="" src="${uiMapArt(x.id)}"><b>${x.name}</b></button>`).join('')}<button class="mpick rnd${s.map === 'random' ? ' on' : ''}" data-a="sp" data-v="map:random"><span>${uiIc('random')}</span><b>Random</b></button></div></section>
      ${m && uiMapReal(m.id) ? `<section class="mapdet"><button class="md-top" data-a="mapview" data-v="${m.id}" aria-label="View the map"><img alt="" src="${uiMapReal(m.id).top}"></button><div><b>${esc(m.name)}</b><p>${esc(m.desc)}</p>${uiMapFacts(uiMapReal(m.id).info)}<button class="btn ghost" data-a="mapview" data-v="${m.id}">${uiIc('eye')}View map</button></div></section>` : ''}
      ${opts ? `<section class="opts"><h3>Settings</h3>${opts}</section>` : ''}
    </div><footer class="sf"><div class="sf-sum">${uiIc(md.icon || md.id)}<div><b>${md.name}</b><small>${m ? m.name : 'Random map'}${o.includes('diff') ? ' · ' + DIFFS[s.diff].name : ''}</small></div></div><button class="btn pri big" data-a="spstart"${bad ? ' disabled' : ''}>${uiIc('play')}${bad ? 'Needs an armed aircraft' : 'Take off'}</button></footer>`;
  },
};
UI_ACT.sp = v => { const s = uiSp(), i = v.indexOf(':'), k = v.slice(0, i), raw = v.slice(i + 1); s[k] = /^-?\d+$/.test(raw) ? +raw : raw; if (k === 'mode' && UI_BOTR[raw]) s.bots = UI_BOTR[raw][2]; if (k === 'mode') s.variant = ''; uiRefresh(); };
UI_ACT.spbots = v => { const s = uiSp(), [a, b] = UI_BOTR[s.mode] || [0, 11]; s.bots = cl(s.bots + +v, a, b); uiRefresh(); };
UI_ACT.spjet = v => { if (S.owned.jet.includes(v)) { S.eq.jet = v; saveSoon(); uiSnd('select'); uiRefresh(); } };
UI_ACT.spstart = () => {
  const s = uiSp(); S.sp = Object.assign({}, s); saveSoon();
  const md = MODEBY[s.mode]; if (md.armed && !uiArmed(S.eq.jet)) { toast('Unarmed aircraft', 'Pick an armed aircraft for the ' + md.name + '.', '#e0a948'); return; }
  const m = s.map === 'random' ? pick(MAPS) : MAPBY[s.map];
  const o = UI_MOPT[s.mode] || [];
  const time = !o.includes('time') || s.time === 'random' || !m.times.includes(s.time) ? 'random' : s.time, weather = !o.includes('weather') || s.weather === 'random' || !m.weather.includes(s.weather) ? 'random' : s.weather;
  uiStart({ mode: s.mode, map: m.id, time, weather, diff: o.includes('diff') ? s.diff : 'normal', bots: o.includes('bots') ? s.bots : 0, timeLimit: o.includes('tlimit') && !(s.mode === 'drones' && s.variant !== 'time') ? s.timeLimit : 0, scoreLimit: 0, laps: s.mode === 'race' ? s.laps : 0, variant: s.variant || '', start: o.includes('start') ? s.start : '', online: false });
};
// short flag text for an aircraft: hover, thrust vectoring, armed/unarmed, heavy
function uiFlagTxt(j) { const f = gmFlags(j); return [f.hover ? 'Hover' : '', f.tv ? 'Thrust vectoring' : '', f.armed ? 'Armed' : 'Unarmed', f.heavy ? 'Heavy' : ''].filter(Boolean).join(' · '); }

/* ---------- multiplayer: quick match, private rooms, join by code, lobby (driven by NET; gameplay calls uiNetUpdate()) ---------- */
const UI_OMODES = () => MODES.filter(m => m.online);
const UI_SCORE = { combat: [10, 15, 25], team: [15, 25, 40] };
const uiChats = () => typeof CHATS !== 'undefined' && Array.isArray(CHATS) && CHATS.length ? CHATS : QUICK_CHAT;
const uiNetOk = () => typeof netHost === 'function' && typeof netJoin === 'function' && typeof netQuick === 'function';
function uiNetStatus() {
  const N = uiNet(), err = UI.netErr || (N && (N.error || N.err)) || '';
  if (!uiNetOk()) return `<div class="nstat bad">${uiIc('close')}Online play is not part of this build yet. Single Player works fully offline.</div>`;
  if (err) return `<div class="nstat bad">${uiIc('close')}${esc(err)}</div>`;
  if (N && N.status === 'connecting') return `<div class="nstat busy"><i class="spin"></i>Connecting to the Pulseform room server…</div>`;
  return '';
}
UI_S.mp = {
  html() {
    if (!UI.host) UI.host = { mode: 'combat', map: 'random', time: 'random', weather: 'random', bots: 4, timeLimit: 300, scoreLimit: 0, pub: false };
    const H = UI.host, om = UI_OMODES();
    return uiHead('Multiplayer') + `<div class="sb mp">
      <div class="note">${uiIc('globe')}<div>Online play uses the <b>Pulseform room server</b> (box.pulseform.org). Rooms hold up to 8 pilots. In Dogfight and Team Battle, empty seats are filled with computer pilots; in races, with rival racers.<label class="nm">Your name <input data-in="name" maxlength="16" value="${esc(S.name)}" aria-label="Pilot name"></label></div></div>
      <div data-live="net">${uiNetStatus()}</div>
      <div class="mpcards">
        <div class="panel mpc"><h3>${uiIc('play')}Quick Match</h3><p>Join a public room with players looking for the same mode, or open one.</p>
          <div class="chips">${om.map(m => uiChip('mpmode', m.id, m.name, UI.mpMode === m.id)).join('')}</div>
          <button class="btn pri" data-a="quick">${uiIc('globe')}Find a match</button></div>
        <div class="panel mpc"><h3>${uiIc('users')}Create Private Room</h3><p>Get a code to share with friends. You choose the settings.</p>
          <div class="chips">${om.map(m => uiChip('hostset', 'mode:' + m.id, m.name, H.mode === m.id)).join('')}</div>
          <div class="chips">${uiChip('hostset', 'map:random', 'Random map', H.map === 'random')}${MAPS.map(m => uiChip('hostset', 'map:' + m.id, m.name, H.map === m.id)).join('')}</div>
          <button class="btn pri" data-a="host">${uiIc('users')}Create room</button></div>
        <div class="panel mpc"><h3>${uiIc('key')}Join with Code</h3><p>Type the room code a friend gave you.</p>
          <input class="codein" id="joinCode" maxlength="8" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false" data-enter="join" aria-label="Room code">
          <button class="btn pri" data-a="join">${uiIc('key')}Join room</button></div>
      </div></div>`;
  },
};
UI_IN.name = v => { const n = String(v).replace(/[^\w .\-]/g, '').trim().slice(0, 16); if (n.length >= 2) { S.name = n; saveSoon(); } };
UI_ACT.mpmode = v => { UI.mpMode = v; uiRefresh(); };
UI_ACT.hostset = v => { const [k, x] = v.split(':'); UI.host[k] = /^\d+$/.test(x) ? +x : x; uiRefresh(); };
async function uiNetCall(fn, ...args) {
  UI.netErr = '';
  if (!uiNetOk()) { UI.netErr = 'Online play is not part of this build yet.'; uiNetUpdate(); return; }
  if (typeof auInit === 'function') try { auInit(); } catch (e) { /* no audio */ }
  UI.netWait = Date.now(); uiNetUpdate();
  try { const r = await fn(...args); if (r === false) UI.netErr = UI.netErr || 'The room server refused the request.'; }
  catch (e) { UI.netErr = "Can't connect to the Pulseform room server: " + (e && e.message || e); }
  uiNetUpdate();
}
function uiHostCfg(H) {
  const m = H.map === 'random' ? pick(MAPS) : MAPBY[H.map] || MAPS[0];
  return { mode: H.mode, map: H.map === 'random' ? 'random' : m.id, time: 'random', weather: 'random', diff: 'normal', fill: H.mode === 'free' ? 0 : 6, teamSize: 3, timeLimit: H.mode === 'race' || H.mode === 'free' ? 0 : H.timeLimit, scoreLimit: (UI_SCORE[H.mode] || [0, 0])[1] || 0, laps: 3 };
}
UI_ACT.quick = () => uiNetCall(typeof netQuick === 'function' ? netQuick : null, UI.mpMode);
UI_ACT.host = () => uiNetCall(typeof netHost === 'function' ? netHost : null, uiHostCfg(UI.host));
UI_ACT.join = () => { const i = $('joinCode'), c = (i && i.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 3) { UI.netErr = 'Type the room code first.'; uiNetUpdate(); return; } uiNetCall(typeof netJoin === 'function' ? netJoin : null, c); };
// gameplay calls this whenever NET changes
function uiNetUpdate() {
  const N = uiNet();
  if (N && N.status === 'connecting' && UI.netWait && Date.now() - UI.netWait > 15000 && !UI.netErr) UI.netErr = "Can't reach the Pulseform room server. Check your connection and try again.";
  if (N && N.status !== 'connecting') UI.netWait = 0;
  if (UI.cur === 'results') { const v = UI.el && UI.el.querySelector('[data-live="votes"]'); if (v) v.textContent = uiVotes(); }
  if (uiPlay()) return;
  if (N && N.status === 'lobby') { if (UI.cur === 'lobby') uiLobbyRender(); else if (UI.cur !== 'none') go('lobby'); return; }
  if (UI.cur === 'lobby' && (!N || N.status === 'off')) { if (!UI.netErr && N && (N.error || N.err)) UI.netErr = N.error || N.err; go('mp'); return; }
  if (UI.cur === 'mp') { const s = UI.el && UI.el.querySelector('[data-live="net"]'); if (s) s.innerHTML = uiNetStatus(); }
}
function uiChatLog() { const N = uiNet(), L = N && Array.isArray(N.chat) ? N.chat.map(c => ({ name: c.name, text: c.txt != null ? c.txt : c.text })) : UI.chat; return L.length ? L.slice(-30).map(c => `<div><b>${esc(c.name)}</b> ${esc(c.text)}</div>`).join('') : '<div class="dim">Quick chat appears here.</div>'; }
function uiPeers() {
  const N = uiNet(), out = []; if (!N) return out;
  const P = N.peers instanceof Map ? [...N.peers.values()] : Array.isArray(N.peers) ? N.peers : Object.values(N.peers || {});
  P.forEach(p => out.push(p));
  if (!out.some(p => p.id === N.id)) out.unshift({ id: N.id, name: S.name, ready: !!N.ready, jet: S.eq.jet, lvl: mtLevel().lvl, title: S.eq.title, banner: S.eq.banner });
  return out;
}
UI_S.lobby = {
  html() {
    const N = uiNet() || {}, L = N.lobby || {}, host = !!N.isHost, peers = uiPeers(), me = peers.find(p => p.id === N.id) || {};
    const others = peers.filter(p => p.id !== N.id), allReady = others.every(p => p.ready);
    const om = UI_OMODES(), md = MODEBY[L.mode] || om[0], mp = MAPBY[L.map];
    const set = (lab, body) => `<div class="orow"><label>${lab}</label><div class="chips">${body}</div></div>`;
    const fillOpt = md.id === 'combat' || md.id === 'race' ? set(md.id === 'race' ? 'Racers (AI rivals fill empty seats)' : 'Seats (computer pilots fill empty seats)', [2, 4, 6, 8].map(n => uiChip('lset', 'fill:' + n, n, (L.fill || 0) === n)).join(''))
      : md.team ? set('Team size', [1, 2, 3, 4].map(n => uiChip('lset', 'teamSize:' + n, n + ' v ' + n, (L.teamSize || 0) === n)).join('')) : '';
    const hostUI = host && !N.pub ? set('Mode', om.map(m => uiChip('lset', 'mode:' + m.id, m.name, L.mode === m.id)).join('')) + set('Map', uiChip('lset', 'map:random', 'Random', !mp) + MAPS.map(m => uiChip('lset', 'map:' + m.id, m.name, L.map === m.id)).join(''))
      + (mp ? set('Time', uiChip('lset', 'time:random', 'Random', !TIMES[L.time]) + mp.times.map(t => uiChip('lset', 'time:' + t, TIMES[t], L.time === t)).join('')) + set('Weather', uiChip('lset', 'weather:random', 'Random', !WEATHERS[L.weather]) + mp.weather.map(w => uiChip('lset', 'weather:' + w, WEATHERS[w], L.weather === w)).join('')) : '')
      + fillOpt
      + (md.id !== 'race' && md.id !== 'free' ? set('Time limit', [180, 300, 480, 600].map(t => uiChip('lset', 'timeLimit:' + t, t / 60 + ' min', L.timeLimit === t)).join('')) : '')
      + (md.id === 'race' ? set('Laps', [1, 2, 3, 4, 5].map(n => uiChip('lset', 'laps:' + n, n, L.laps === n)).join('')) : '')
      : `<div class="lsum"><div>${uiIc(md.id)}<b>${md.name}</b></div><div>${uiIc('map')}${mp ? mp.name : 'Random map'}${TIMES[L.time] ? ' · ' + TIMES[L.time] : ''}${WEATHERS[L.weather] ? ' · ' + WEATHERS[L.weather] : ''}</div>${L.timeLimit ? `<div>${uiIc('refresh')}${L.timeLimit / 60} min</div>` : ''}<p class="dim">${N.pub ? 'Public room: the match starts automatically.' : 'The host chooses the settings.'}</p></div>`;
    return uiHead(N.pub ? 'Public Room' : 'Private Room', 'leave') + `<div class="sb lobby">
      <div class="codebox"><small>ROOM CODE</small><div class="code" data-live="code">${esc(N.code || '----')}</div>
        <div class="cb-b"><button class="btn ghost sm" data-a="copycode">${uiIc('copy')}Copy</button>${navigator.share ? `<button class="btn ghost sm" data-a="sharecode">${uiIc('share')}Share</button>` : ''}</div></div>
      <div class="lcols">
        <div class="panel"><h3>${uiIc('users')}Pilots <span class="dim">${peers.length}/8</span></h3><div class="plist">${peers.map(p => { const j = JETBY[p.jet] || JETS[0], t = COSBY.title[p.title]; return `<div class="prow" style="${uiBannerCss(p.banner)}"><span class="pl-l">${p.lvl || 1}</span><div class="pl-n"><b>${esc(p.name || 'Pilot')}${p.id === N.hostId ? ' ' + uiIc('crown', 'gold') : ''}${p.id === N.id ? ' <em>you</em>' : ''}</b><small>${esc(j.name)}${md.armed && !uiArmed(j.id) ? ' · unarmed' : ''}${t ? ' · ' + esc(t.name) : ''}</small></div><span class="rdy${p.ready ? ' on' : ''}">${p.ready ? 'READY' : 'NOT READY'}</span></div>`; }).join('')}</div></div>
        <div class="panel"><h3>${uiIc('gear')}Match settings</h3>${hostUI}</div>
        <div class="panel"><h3>${uiIc('chat')}Quick chat</h3><div class="chatlog scroll">${uiChatLog()}</div><div class="chips qc">${uiChats().map((q, i) => uiChip('qchat', i, esc(q))).join('')}</div></div>
      </div></div>
      <footer class="sf"><button class="btn ghost" data-a="leave">${uiIc('close')}Leave</button><button class="btn ${me.ready ? 'good' : 'ghost'}" data-a="ready">${uiIc('check')}${me.ready ? 'Ready!' : 'Ready up'}</button>
        ${N.pub ? `<span class="sf-w auto" data-live="auto">${uiAutoTxt()}</span>` : host ? `<button class="btn pri big" data-a="lstart"${others.length && !allReady ? ' title="Everyone else must be ready"' : ''}>${uiIc('play')}${others.length ? allReady ? 'Start match' : 'Waiting for ready' : 'Start (bots only)'}</button>` : '<span class="dim sf-w">Waiting for the host to start</span>'}</footer>`;
  },
};
function uiLobbyRender() { uiRefresh(); }
UI_ACT.lset = v => { const N = uiNet(); if (!N || !N.isHost || typeof netSetLobby !== 'function') return; const i = v.indexOf(':'), k = v.slice(0, i), raw = v.slice(i + 1), c = Object.assign({}, N.lobby || {}); c[k] = /^\d+$/.test(raw) ? +raw : raw;
  if (k === 'map') { const m = MAPBY[raw]; if (!m || !m.times.includes(c.time)) c.time = 'random'; if (!m || !m.weather.includes(c.weather)) c.weather = 'random'; }
  const part = { [k]: c[k] }; if (k === 'map') { part.time = c.time; part.weather = c.weather; }
  netSetLobby(part); uiLobbyRender(); };
function uiAutoTxt() { const N = uiNet(); return N && N.autoLeft > 0 ? `Match starts in ${Math.ceil(N.autoLeft)} s` : 'Waiting for pilots…'; }
UI_ACT.ready = () => { const N = uiNet(); if (!N || typeof netReady !== 'function') return; const me = uiPeers().find(p => p.id === N.id); netReady(!(me && me.ready)); setTimeout(uiLobbyRender, 60); };
UI_ACT.lstart = () => { const N = uiNet(), others = uiPeers().filter(p => p.id !== N.id); if (others.length && !others.every(p => p.ready)) { toast('Not everyone is ready', 'Start when every pilot shows READY.', '#e0a948'); return; } if (typeof netStart === 'function') netStart(); };
UI_ACT.leave = () => { if (typeof netLeave === 'function') try { netLeave(); } catch (e) { /* already gone */ } UI.chat = []; go('mp'); };
UI_ACT.qchat = v => { if (typeof netChat === 'function') netChat(+v); };
function uiCopy(text) {
  const done = () => toast('Copied', text + ' is on your clipboard.', '#c9d1d9');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => uiCopyOld(text) && done()); else if (uiCopyOld(text)) done();
}
function uiCopyOld(t) { try { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; } }
UI_ACT.copycode = () => { const N = uiNet(); if (N && N.code) uiCopy(N.code); };
UI_ACT.sharecode = () => { const N = uiNet(); if (N && N.code && navigator.share) navigator.share({ title: 'SKYBREAK', text: `Fly with me in SKYBREAK! Room code: ${N.code}`, url: location.href.split('?')[0] }).catch(() => {}); };

/* ---------- hangar: its own 3D bay (UI.scene / UI.cam), turntable, drag to rotate, wheel/pinch to zoom ---------- */
const HG = { scene: null, cam: null, jet: null, jetId: null, lookKey: '', yaw: 2.4, pitch: .22, dist: 1, zoom: 1, drag: null, ptrs: new Map(), spin: true, idleT: 0, burn: false, t: 0, ring: null, sel: null, ready: false };
function hgCanvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function hgInit() {
  if (HG.scene) return;
  const sc = HG.scene = new THREE.Scene(); sc.background = new THREE.Color('#1b1e22'); sc.fog = new THREE.Fog('#1b1e22', 80, 170);
  HG.cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, .5, 400);
  // a light-box environment, pre-filtered once, so metal paint and the glossy floor have something to reflect
  try {
    const pm = new THREE.PMREMGenerator(G.r), es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.BoxGeometry(60, 24, 60), new THREE.MeshBasicMaterial({ color: '#2a2d31', side: THREE.BackSide })));
    const panel = (x, y, z, w, h, d, k, col) => { const m = new THREE.MeshBasicMaterial({ color: col || '#ffffff' }); m.color.multiplyScalar(k); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); es.add(b); };
    for (let i = -2; i <= 2; i++) panel(i * 9, 11.5, 0, 2, .3, 40, 7);
    panel(0, 4, -29.5, 30, 3, .3, 3, '#e8eef4'); panel(-29.5, 5, 0, .3, 4, 30, 2.5, '#ffe2b8'); panel(29.5, 6, 6, .3, 6, 14, 3);
    HG.env = pm.fromScene(es, .035).texture; pm.dispose(); sc.environment = HG.env;
  } catch (e) { /* no PMREM: plain lighting */ }
  sc.add(new THREE.HemisphereLight(0xdde6f0, 0x2a2622, .55));
  const key = new THREE.SpotLight(0xfff3e6, 1.9, 140, .42, .7, 1); key.position.set(22, 34, 26); key.target.position.set(0, 2, 0); sc.add(key); sc.add(key.target);
  if (G.q && G.q.shadow) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; }
  const rim = new THREE.DirectionalLight(0xdfe8f2, 1.1); rim.position.set(-12, 14, -30); sc.add(rim);
  const fill = new THREE.DirectionalLight(0xffe0b0, .45); fill.position.set(-30, 6, 12); sc.add(fill);
  // floor: dark glossy metal with faint panel seams
  const floorTex = hgCanvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8b8d8e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const k = Math.random(); x.fillStyle = `rgba(${k < .5 ? '40,40,40' : '230,230,230'},.05)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.strokeStyle = 'rgba(40,40,40,.35)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); } x.fillStyle = 'rgba(230,190,60,.6)'; x.fillRect(0, 250, w, 8); });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(10, 10);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(150, 64), new THREE.MeshStandardMaterial({ map: floorTex, color: '#9a9c9e', metalness: .15, roughness: .62, envMapIntensity: .5 }));
  floor.rotation.x = -PI / 2; floor.receiveShadow = true; sc.add(floor);
  // turntable with a glowing rim
  const tt = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.6, .5, 72), new THREE.MeshStandardMaterial({ color: '#55585c', metalness: .4, roughness: .5 })); tt.position.y = .25; tt.receiveShadow = true; sc.add(tt);
  const ttTop = new THREE.Mesh(new THREE.CircleGeometry(12.6, 72), new THREE.MeshStandardMaterial({ map: hgCanvasTex(512, 512, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#6d7074'); g.addColorStop(1, '#5a5d61'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(230,190,60,.35)'; x.lineWidth = 2; for (let r = 60; r < w / 2; r += 50) { x.beginPath(); x.arc(w / 2, w / 2, r, 0, TAU); x.stroke(); } }), metalness: .7, roughness: .35 }));
  ttTop.rotation.x = -PI / 2; ttTop.position.y = .51; ttTop.receiveShadow = true; sc.add(ttTop); HG.tt = ttTop;
  HG.ring = new THREE.Mesh(new THREE.TorusGeometry(13.35, .12, 8, 120), new THREE.MeshBasicMaterial({ color: '#e6c04a' })); HG.ring.rotation.x = PI / 2; HG.ring.position.y = .5; sc.add(HG.ring);
  const glowRing = new THREE.Mesh(new THREE.RingGeometry(13.4, 17, 72), new THREE.MeshBasicMaterial({ map: hgCanvasTex(256, 8, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(57,208,255,.55)'); g.addColorStop(1, 'rgba(57,208,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  // RingGeometry UVs are planar, so map the gradient radially with a tiny shader-free trick: use vertex colours instead
  const pos = glowRing.geometry.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)), k = Math.pow(1 - cl((r - 13.4) / 3.6, 0, 1), 2) * .12; col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k; }
  glowRing.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); glowRing.material.map = null; glowRing.material.vertexColors = true;
  glowRing.rotation.x = -PI / 2; glowRing.position.y = .03; sc.add(glowRing);
  // the bay: curved wall with light ribs and stencilled markings
  const wallTex = hgCanvasTex(1024, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a3e43'); g.addColorStop(.6, '#5d6268'); g.addColorStop(1, '#4a4e53'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++) { const px = i * 32; x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(px, 0, 2, h); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(px + 2, 0, 1, h); }
    x.fillStyle = 'rgba(230,190,60,.85)'; for (let i = 0; i < 64; i++) { x.save(); x.translate(i * 16, h - 30); x.transform(1, 0, -.6, 1, 0, 0); x.fillRect(0, 0, 8, 10); x.restore(); }
    x.fillStyle = 'rgba(255,248,230,.75)'; for (let i = 0; i < 8; i++) x.fillRect(i * 128 + 40, 18, 48, 6);
    x.font = '700 34px Barlow Condensed, Arial, sans-serif'; x.fillStyle = 'rgba(235,238,240,.5)'; x.fillText('HANGAR 3', 90, 64); x.fillText('SKYBREAK AVIATION', 560, 64);
  });
  wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(-2, 1); /* seen from inside the drum: flip so the lettering reads correctly */
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 34, 64, 1, true), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide })); wall.position.y = 16; sc.add(wall);
  const strips = new THREE.Group(), sm = new THREE.MeshBasicMaterial({ color: '#fff6e6' }), sg = new THREE.BoxGeometry(1.2, .25, 60);
  for (let i = -3; i <= 3; i++) { const s = new THREE.Mesh(sg, sm); s.position.set(i * 10, 30, 0); strips.add(s); } sc.add(strips);
  // soft contact shadow under the jet
  HG.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: hgCanvasTex(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false }));
  HG.blob.rotation.x = -PI / 2; HG.blob.position.y = .53; sc.add(HG.blob);
  HG.turn = new THREE.Group(); sc.add(HG.turn); HG.turn.add(HG.blob);
  HG.ready = true;
}
// a simple stand-in model when 15-jets is missing, so the hangar still shows something sensible
function uiFallbackJet(jet, look) {
  const g = new THREE.Group(), L = Object.assign({ len: 14, span: 10, col: ['#9aa3ab', '#5c646c'], wing: 'swept' }, jet.look || {}), c0 = L.col[0], c1 = L.col[1] || L.col[0], len = L.len, span = L.span;
  const body = mat(c0, { metalness: .5, roughness: .38 }), acc = mat(c1, { metalness: .4, roughness: .4 }), dark = mat('#111822', { metalness: .6, roughness: .3 });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(len * .055, len * .07, len * .72, 14), body); fus.rotation.x = PI / 2; g.add(fus);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(len * .055, len * .26, 14), body); nose.rotation.x = -PI / 2; nose.position.z = -len * .49; g.add(nose);
  const can = new THREE.Mesh(new THREE.SphereGeometry(len * .05, 14, 10), mat('#16324a', { metalness: .9, roughness: .1 })); can.scale.set(1, .8, 2.6); can.position.set(0, len * .05, -len * .2); g.add(can);
  const wing = (sx, sweep, w, z, mt) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(sx * w, sweep); s.lineTo(sx * w, sweep + len * .08); s.lineTo(0, len * .32); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .18, bevelEnabled: false }), mt); m.rotation.x = PI / 2; m.position.set(0, 0, z); return m; };
  const sw = L.wing === 'forward' ? -len * .05 : L.wing === 'straight' ? len * .05 : len * .2;
  g.add(wing(1, sw, span / 2, -len * .12, body)); g.add(wing(-1, sw, span / 2, -len * .12, body));
  g.add(wing(1, len * .06, span * .18, len * .22, acc)); g.add(wing(-1, len * .06, span * .18, len * .22, acc));
  const fin = new THREE.Mesh(new THREE.BoxGeometry(.18, len * .16, len * .16), acc); fin.position.set(0, len * .1, len * .28); fin.rotation.x = -.35; g.add(fin);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(len * .05, len * .045, len * .06, 12, 1, true), dark); noz.rotation.x = PI / 2; noz.position.z = len * .38; g.add(noz);
  const ec = ENGINES.find(e => e.id === look.engine) || ENGINES[0], flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: ec.c === 'rainbow' ? '#ffffff' : ec.c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  flame.position.z = len * .42; flame.scale.setScalar(len * .12); g.add(flame);
  g.userData = { jet: jet.id, len, span, setFx: s => { const k = s.boost ? 2.6 + Math.sin(s.t * 40) * .2 : .9 + s.thr * .6; flame.scale.set(len * .1 * k, len * .1 * k, 1); flame.position.z = len * (.4 + (k - 1) * .03); }, fallback: true };
  return g;
}
function hgLook() {
  const id = HG.jetId, base = Object.assign({}, lookOf(id)), sel = HG.sel;
  if (sel && ['paint', 'engine', 'trail', 'cockpit', 'fx'].includes(sel.k)) base[sel.k] = sel.id;
  return base;
}
function hgModel() {
  if (!HG.ready) return;
  const look = hgLook(), key = HG.jetId + JSON.stringify(look); if (key === HG.lookKey && HG.jet) return; HG.lookKey = key;
  if (HG.jet) { HG.turn.remove(HG.jet); if (typeof disposeJet === 'function' && !HG.jet.userData.fallback) try { disposeJet(HG.jet); } catch (e) { /* ignore */ } else HG.jet.traverse(o => { if (o.geometry) o.geometry.dispose(); }); HG.jet = null; }
  let g = null;
  if (typeof makeJet === 'function') { try { g = makeJet(HG.jetId, look, 0); } catch (e) { console.error(e); g = null; } }
  if (!g) g = uiFallbackJet(JETBY[HG.jetId], look);
  const holder = new THREE.Group(); holder.add(g);
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), mx = Math.max(size.x, size.z, 1);
  const k = 19 / mx; holder.scale.setScalar(k); g.position.set(-c.x, -box.min.y + .9 / k, -c.z);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  HG.jet = holder; HG.fx = g.userData && g.userData.setFx; HG.turn.add(holder);
  HG.h = size.y * k * .5 + .9; HG.dist = 40 + size.y * k * .6;
  HG.blob.scale.set(size.x * k * 1.1, size.z * k * 1.1, 1);
}
function hgShow() { hgInit(); if (!HG.jetId) HG.jetId = S.eq.jet; UI.scene = HG.scene; UI.cam = HG.cam; HG.cam.aspect = innerWidth / innerHeight; HG.cam.updateProjectionMatrix(); hgModel(); uiMus('hangar'); }
function hgHide() { UI.scene = null; UI.cam = null; HG.burn = false; if (HG.cam) HG.cam.clearViewOffset(); }
function hgStep(dt) {
  if (!HG.ready || UI.scene !== HG.scene) return;
  HG.t += dt;
  if (!HG.drag && HG.ptrs.size === 0) { HG.idleT += dt; if (HG.idleT > 2.5) HG.yaw += dt * .22 * Math.min(1, (HG.idleT - 2.5)); }
  HG.turn.rotation.y = HG.yaw; HG.tt.rotation.z = HG.yaw;
  const d = HG.dist * HG.zoom * (HG.fz || 1), p = HG.pitch;
  const cy = .55; HG.cam.position.set(Math.sin(cy) * Math.cos(p) * d, HG.h + Math.sin(p) * d, Math.cos(cy) * Math.cos(p) * d);
  HG.cam.lookAt(0, HG.h * .8, 0);
  
  if (HG.fx) try { HG.fx({ thr: HG.burn ? 1 : .3, boost: HG.burn && ['ab', 'rocket'].includes(gmFlags(JETBY[HG.jetId] || JETS[0]).eng), t: HG.t, bank: 0, dmg: 0, spd: 3.01, g: 1, ground: true, gear: 1, hover: 0, vec: 0 }); } catch (e) { /* model without fx */ }
}
// centre the model in the part of the screen the panels leave free (a view offset, so nothing is distorted)
function hgFrame() {
  if (!HG.cam || UI.cur !== 'hangar' || !UI.el) return;
  const W = innerWidth, H = innerHeight, side = UI.el.querySelector('.hg-side'), info = UI.el.querySelector('.hg-info'), head = UI.el.querySelector('.sh');
  let L = 0, R = W, T = head ? head.getBoundingClientRect().bottom : 0, B = H;
  const sr = side && side.getBoundingClientRect(), ir = info && info.getBoundingClientRect();
  if (sr && sr.height > H * .5) L = sr.right; else if (sr) B = Math.min(B, sr.top);
  if (ir && ir.height > H * .5 && ir.left > W * .5) R = ir.left; else if (ir && ir.top > H * .3) B = Math.min(B, ir.top);
  if (R - L < W * .3) R = W;
  const cx = (L + R) / 2, cyy = (T + B) / 2;
  HG.cam.aspect = W / H; HG.cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cyy, W, H); HG.cam.updateProjectionMatrix();
  HG.fz = cl(Math.max(W / Math.max(1, R - L) * .75, H / Math.max(1, B - T) * .8), 1, 1.9);
}
function hgStage(el) {
  const st = el.querySelector('.hg-stage'); if (!st) return;
  st.addEventListener('pointerdown', e => { HG.ptrs.set(e.pointerId, [e.clientX, e.clientY]); st.setPointerCapture(e.pointerId); HG.idleT = 0; if (HG.ptrs.size === 2) { const [a, b] = [...HG.ptrs.values()]; HG.pinch = [Math.hypot(a[0] - b[0], a[1] - b[1]), HG.zoom]; } });
  st.addEventListener('pointermove', e => {
    const o = HG.ptrs.get(e.pointerId); if (!o) return;
    if (HG.ptrs.size === 1) { HG.yaw -= (e.clientX - o[0]) * .008; HG.pitch = cl(HG.pitch + (e.clientY - o[1]) * .005, .02, .9); }
    HG.ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (HG.ptrs.size === 2 && HG.pinch) { const [a, b] = [...HG.ptrs.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); HG.zoom = cl(HG.pinch[1] * HG.pinch[0] / Math.max(20, dd), .55, 1.6); }
    HG.idleT = 0;
  });
  const up = e => { HG.ptrs.delete(e.pointerId); if (HG.ptrs.size < 2) HG.pinch = null; };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  st.addEventListener('wheel', e => { e.preventDefault(); HG.zoom = cl(HG.zoom * (1 + Math.sign(e.deltaY) * .08), .55, 1.6); HG.idleT = 0; }, { passive: false });
}
const uiOwned = (k, id) => S.owned[k].includes(id);
function uiItemState(k, it) {
  const L = mtLevel().lvl;
  if (uiOwned(k, it.id)) return { own: true };
  if (it.ach) { const a = ACH_ITEM[k + ':' + it.id]; return { lock: 'ach', why: a ? `Achievement: ${a.name} (${a.desc})` : 'Achievement reward' }; }
  if (it.season) { const T = SEASON_TIERS.find(t => t.item && t.item[1] === it.id); return { lock: 'season', why: `Season reward, tier ${T ? T.t : '?'}` }; }
  if (k === 'title' && it.lvl) return { lock: 'lvl', why: `Reach pilot level ${it.lvl}` };
  const need = k === 'jet' ? it.lvl : it.lvl || 0;
  if (need && L < need) return { lock: 'lvl', why: `Reach pilot level ${need}`, price: it.price };
  return { price: it.price || 0, afford: S.credits >= (it.price || 0) };
}
function uiEquipped(k, id) { if (k === 'jet' || k === 'banner' || k === 'title') return S.eq[k] === id; return lookOf(HG.jetId)[k] === id; }
const UI_FLAGS = [['', 'All'], ['hover', 'Hover'], ['tv', 'Thrust vectoring'], ['armed', 'Armed'], ['unarmed', 'Unarmed'], ['heavy', 'Heavy']];
function uiJetFilter(j) {
  const f = gmFlags(j), c = UI.hgCat, g = UI.hgFlag;
  if (c !== 'all' && f.cat !== c) return false;
  if (g === 'hover' && !f.hover || g === 'tv' && !f.tv || g === 'armed' && !f.armed || g === 'unarmed' && f.armed || g === 'heavy' && !f.heavy) return false;
  return true;
}
UI_S.hangar = {
  html() {
    const tab = UI.hgTab, list = tab === 'jet' ? JETS : COS[tab];
    const sel = HG.sel && HG.sel.k === tab ? HG.sel.id : tab === 'jet' ? HG.jetId : tab === 'banner' || tab === 'title' ? S.eq[tab] : lookOf(HG.jetId)[tab];
    const it = (tab === 'jet' ? JETBY : COSBY[tab])[sel] || list[0], st = uiItemState(tab, it), eq = uiEquipped(tab, it.id);
    const rowOf = x => { const s = uiItemState(tab, x), e = uiEquipped(tab, x.id);
      const tag = e ? `<span class="tg eq">${uiIc('check')}Equipped</span>` : s.own ? '<span class="tg own">Owned</span>' : s.lock ? `<span class="tg lk">${uiIc('lock')}${s.lock === 'lvl' ? 'Lvl ' + (x.lvl || '') : s.lock === 'ach' ? 'Achievement' : 'Season'}</span>` : `<span class="tg pr">${uiIc('coin')}${fmt(x.price || 0)}</span>`;
      return `<button class="item${x.id === it.id ? ' on' : ''}${s.lock ? ' locked' : ''}" data-a="hgsel" data-v="${x.id}" style="--r:${UI_RAR[x.r || 1]}">${tab === 'jet' ? `<i class="sw jt">${uiJetSvg(x)}</i>` : uiSwatch(tab, x)}<span class="it-n"><b>${esc(x.name)}</b><small>${tab === 'jet' ? esc(x.cls || GM_CATS[gmFlags(x).cat]) : tab === 'title' ? '“' + esc(x.name) + '”' : ['', 'Common', 'Common', 'Rare', 'Epic', 'Legendary'][x.r || 1]}</small></span>${tag}</button>`; };
    let rows = '', filt = '';
    if (tab === 'jet') {
      const cats = Object.keys(GM_CATS).filter(k => JETS.some(j => gmFlags(j).cat === k));
      filt = `<div class="hg-filt"><select class="sel" data-in="hgcat" aria-label="Category"><option value="all">All categories (${JETS.length})</option>${cats.map(k => `<option value="${k}"${UI.hgCat === k ? ' selected' : ''}>${esc(GM_CATS[k])} (${JETS.filter(j => gmFlags(j).cat === k).length})</option>`).join('')}</select>
        <div class="chips sm">${UI_FLAGS.filter(([k]) => !k || JETS.some(j => { const f = gmFlags(j); return k === 'unarmed' ? !f.armed : !!f[k]; })).map(([k, n]) => uiChip('hgflag', k || 'none', n, UI.hgFlag === k)).join('')}</div></div>`;
      for (const k of cats) { const js = JETS.filter(j => gmFlags(j).cat === k && uiJetFilter(j)); if (js.length) rows += `<div class="grp">${esc(GM_CATS[k])}</div>` + js.map(rowOf).join(''); }
      if (!rows) rows = '<p class="dim">No aircraft match these filters.</p>';
    } else rows = list.map(rowOf).join('');
    let det = '';
    if (tab === 'jet') {
      const f = gmFlags(it), sp = jetSpec(it), stv = Object.assign({ spd: 5, acc: 5, turn: 5, roll: 5, hp: 5, bst: 5, gun: 0, dart: 0 }, it.st || {});
      if (!f.armed) { stv.gun = 0; stv.dart = 0; }
      const flags = [[f.hover, 'Hover / VTOL'], [f.tv, 'Thrust vectoring'], [f.armed, 'Armed'], [!f.armed, 'Unarmed'], [f.heavy, 'Heavy']].filter(x => x[0]).map(x => `<span class="flag">${x[1]}</span>`).join('');
      const eng = { ab: 'Afterburning jet', jet: 'Jet', fan: 'High-bypass turbofan', prop: 'Piston propeller', turboprop: 'Turboprop', rocket: 'Rocket-assisted' }[f.eng] || 'Jet';
      det = `<div class="flags">${flags}</div><div class="stats">${Object.keys(UI_STATN).map(k => `<div class="srow"><span>${UI_STATN[k]}</span><div class="sbar">${Array.from({ length: 10 }, (_, i) => `<i class="${i < stv[k] ? 'on' : ''}"></i>`).join('')}</div><b>${stv[k] || '–'}</b></div>`).join('')}</div>
        <div class="specs"><span>${esc(GM_CATS[f.cat])}</span><span>${eng}</span><span>Top ${Math.round(sp.vmax * 3.6)} km/h</span><span>Lift-off ${Math.round(sp.vrot * 3.6)} km/h</span></div><p class="desc">${esc(it.desc || '')}</p>`;
    }
    else if (tab === 'banner' || tab === 'title') det = `<div class="prevcard">${uiPilotCardPreview(tab, it.id)}</div>`;
    else det = `<p class="desc">${tab === 'paint' ? 'Livery for this aircraft.' : tab === 'engine' ? 'Engine and afterburner tint.' : tab === 'trail' ? 'Contrail or airshow smoke.' : tab === 'cockpit' ? 'Cockpit trim and display colours (cockpit view).' : 'An extra effect when flying and boosting.'} Each aircraft keeps its own look. Previewing on <b>${esc(JETBY[HG.jetId].name)}</b>.</p>`;
    let btn;
    if (eq) btn = `<button class="btn good" disabled>${uiIc('check')}Equipped</button>`;
    else if (st.own) btn = `<button class="btn pri" data-a="hgequip">${uiIc('check')}${tab === 'jet' ? 'Fly this' : 'Equip'}</button>`;
    else if (st.lock) btn = `<button class="btn ghost" disabled>${uiIc('lock')}${esc(st.why)}</button>`;
    else btn = `<button class="btn buy${st.afford ? '' : ' poor'}" data-a="hgbuy">${uiIc('coin')}Buy · ${fmt(st.price)}</button>`;
    const eng = gmFlags(JETBY[HG.jetId] || JETS[0]).eng;
    return uiHead('Hangar') + `<div class="hg">
      <div class="hg-stage" aria-label="Drag to rotate, scroll or pinch to zoom"></div>
      <div class="hg-side panel"><div class="tabs scrollx">${UI_TABS.map(([k, n]) => `<button class="tab${k === tab ? ' on' : ''}" data-a="hgtab" data-v="${k}">${n}</button>`).join('')}</div>
        ${filt}<div class="hg-list scroll">${rows}</div></div>
      <div class="hg-info panel"><div class="hi-h"><div><small>${tab === 'jet' ? esc(it.cls || '') : UI_TABS.find(t => t[0] === tab)[1]}</small><h3>${esc(it.name)}</h3></div>
        <div class="hi-tools"><button class="btn ghost sm${HG.burn ? ' on' : ''}" data-a="hgburn" title="Engine run-up">${uiIc('fire')}<span>${eng === 'ab' || eng === 'rocket' ? 'Afterburner' : 'Run-up'}</span></button><button class="btn ghost sm" data-a="hgview" title="Reset view">${uiIc('refresh')}</button></div></div>
        <div class="hi-b scroll">${det}</div><div class="hi-act">${btn}</div></div>
      <div class="hg-hint">${uiIc('eye')}Drag to rotate · scroll or pinch to zoom</div></div>`;
  },
  mount(el, arg, re) { if (!re) { HG.sel = null; HG.jetId = S.eq.jet; } hgShow(); hgStage(el); hgFrame(); setTimeout(hgFrame, 350); const on = el.querySelector('.item.on'); if (on && !re) on.scrollIntoView({ block: 'nearest' }); },
};
UI_IN.hgcat = v => { UI.hgCat = v; uiRefresh(); };
UI_ACT.hgflag = v => { UI.hgFlag = v === 'none' ? '' : v; uiRefresh(); };
function uiPilotCardPreview(k, id) { const keep = S.eq[k]; S.eq[k] = id; const h = uiPilotCard(true); S.eq[k] = keep; return h; }
UI_ACT.hgtab = v => { UI.hgTab = v; HG.sel = null; hgModel(); uiRefresh(); const l = UI.el && UI.el.querySelector('.hg-list'); if (l) l.scrollTop = 0; const on = UI.el && UI.el.querySelector('.item.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
UI_ACT.hgsel = v => { if (UI.hgTab === 'jet') { HG.jetId = v; HG.sel = null; } else HG.sel = { k: UI.hgTab, id: v }; hgModel(); uiRefresh(); uiSnd('select'); };
UI_ACT.hgburn = () => { HG.burn = !HG.burn; if (HG.burn) uiSnd('boost'); uiRefresh(); };
UI_ACT.hgview = () => { HG.yaw = 2.4; HG.pitch = .22; HG.zoom = 1; HG.idleT = 0; };
function uiHgCur() { const k = UI.hgTab; return { k, id: k === 'jet' ? HG.jetId : HG.sel && HG.sel.k === k ? HG.sel.id : k === 'banner' || k === 'title' ? S.eq[k] : lookOf(HG.jetId)[k] }; }
UI_ACT.hgequip = () => {
  const { k, id } = uiHgCur(); if (!uiOwned(k, id)) return;
  if (k === 'jet' || k === 'banner' || k === 'title') S.eq[k] = id; else lookOf(HG.jetId)[k] = id;
  if (k !== 'jet' && k !== 'banner' && k !== 'title') HG.sel = null;
  saveSoon(); uiSnd('select'); uiRefresh();
};
UI_ACT.hgbuy = () => {
  const { k, id } = uiHgCur(), it = (k === 'jet' ? JETBY : COSBY[k])[id], st = uiItemState(k, it);
  if (st.own || st.lock) return;
  if (!spend(st.price)) { toast('Not enough credits', `You need ${fmt(st.price - S.credits)} more. Win matches and finish challenges to earn them.`, '#e0685a'); return; }
  S.owned[k].push(id); uiSnd('buy'); toast('Purchased ' + it.name, 'Equipped and ready.', '#e0a948');
  UI_ACT.hgequip(); mtAchCheck(); save(); uiLive();
};

/* ---------- the menu background: a cinematic fly-by over a real map (fallback: an animated CSS sky) ---------- */
const UB = { on: false, world: null, jets: [], trails: [], t: 0, shot: 0, shotT: 0, building: false, fallback: false, c: null, base: 600, camP: null, camL: null };
function ubFallback() { UB.fallback = true; document.body.classList.add('ub-fb'); }
async function ubBuild(onProg) {
  if (typeof buildWorld !== 'function' || !G.r) { ubFallback(); return; }
  UB.building = true; document.body.classList.add('ub-fb');
  try {
    const n = ((+S.seen.menuMap || 0) + 1) % MAPS.length; S.seen.menuMap = n; saveSoon();
    const m = MAPS[n], time = pick(m.times.filter(t => t !== 'night')) || m.times[0], weather = m.weather[R() < .65 ? 0 : 1] || m.weather[0];
    let w = null;
    try { w = await buildWorld(m.id, { menu: true, time, weather, seed: 1 + n, onProg }); }
    catch (e) { console.warn('menu world', m.id, e); w = await buildWorld(MAPS[0].id, { menu: true, time: 'day', weather: 'clear', seed: 1, onProg }); }
    /* superseded by a match build: leave the scene to the match */
    if (!w || typeof PLAY !== 'undefined' && PLAY) { UB.building = false; document.body.classList.remove('ub-fb'); return; }
    UB.world = typeof WORLD !== 'undefined' ? WORLD : null; UB.fallback = false; document.body.classList.remove('ub-fb');
    ubJets();
  } catch (e) { console.error(e); ubFallback(); }
  UB.building = false;
}
function ubJets() {
  ubClear();
  const W = UB.world, gy = (x, z) => typeof groundY === 'function' ? groundY(x, z) : 0;
  let top = 0; for (let a = 0; a < TAU; a += .4) top = Math.max(top, gy(Math.cos(a) * 900, Math.sin(a) * 600));
  UB.base = Math.max(top + 260, W && W.water != null ? W.water + 320 : 0, 380);
  const ids = [S.eq.jet, pick(JETS).id, pick(JETS).id];
  if (typeof makeJet !== 'function') return;
  ids.forEach((id, i) => {
    let g = null; try { g = makeJet(id, i === 0 ? lookOf(id) : { paint: pick(PAINTS.filter(p => !p.ach && !p.season)).id, engine: pick(ENGINES).id, trail: 't0', cockpit: 'c0', fx: 'f0' }, 1); } catch (e) { console.error(e); }
    if (!g) return; G.scene.add(g);
    const tr = [];
    if (typeof trailMake === 'function') { const T = COSBY.trail[(i === 0 ? lookOf(id).trail : 't0')] || TRAILS[0]; try { const tips = g.userData.tips || []; (tips.length ? tips.slice(0, 2) : [null]).forEach(tp => tr.push({ h: trailMake(T.kind, T.c, .5), tp })); } catch (e) { /* no trails */ } }
    UB.jets.push({ g, i, ph: i === 2 ? PI : -i * .07, lat: i === 1 ? 26 : 0, alt: i * 9, tr, prev: new THREE.Vector3(), bank: 0, ab: ['ab', 'rocket'].includes(gmFlags(JETBY[id] || JETS[0]).eng) });
  });
  UB.on = true;
}
function ubClear() {
  UB.jets.forEach(j => { if (j.g.parent) j.g.parent.remove(j.g); if (typeof trailKill === 'function') j.tr.forEach(t => { try { trailKill(t.h); } catch (e) { /* gone */ } }); if (typeof disposeJet === 'function') try { disposeJet(j.g); } catch (e) { /* ignore */ } });
  UB.jets = []; UB.on = false;
}
function ubHide() { ubClear(); }
// back in the menus: rebuild if a match replaced the world, else put the fly-by back
function ubEnsure() {
  if (UB.building || UB.fallback && typeof buildWorld !== 'function') return;
  const W = typeof WORLD !== 'undefined' ? WORLD : null;
  if (!W || W !== UB.world) { ubClear(); ubBuild(); return; }
  if (!UB.jets.length) ubJets();
}
// a figure-of-eight racetrack in the sky
function ubPath(t, j, out) {
  const a = t * .085 + j.ph;
  out.set(Math.sin(a) * 1100, UB.base + j.alt + Math.sin(a * 2 + 1) * 70, Math.sin(a * 2) * 520);
  if (j.lat) { const a2 = a + .01; const dx = Math.cos(a) * 1100, dz = Math.cos(a * 2) * 1040, l = Math.hypot(dx, dz) || 1; out.x += -dz / l * j.lat; out.z += dx / l * j.lat; void a2; }
  return out;
}
function menuStep(dt) {
  uiFpsStep(dt);
  if (UI.cur === 'lobby') { UI.lobT = (UI.lobT || 0) + dt; if (UI.lobT > .25) { UI.lobT = 0; const a = UI.el && UI.el.querySelector('[data-live="auto"]'); if (a) a.textContent = uiAutoTxt(); } }
  if (UI.cur === 'mp' && UI.netWait && Date.now() - UI.netWait > 15000) uiNetUpdate();
  if (UI.scene === HG.scene && HG.scene) { hgStep(dt); return; }
  if (!UB.on || !UB.jets.length || !G.cam) return;
  UB.t += dt; const t = UB.t;
  const P = V1, N = V2, Q = QQ;
  for (const j of UB.jets) {
    ubPath(t, j, P); ubPath(t + .12, j, N);
    j.g.position.copy(P);
    M4.lookAt(P, N, THREE.Object3D.DefaultUp); Q.setFromRotationMatrix(M4);
    const dir = V3.subVectors(N, P).normalize(), turn = j.prevDir ? (j.prevDir.x * dir.z - j.prevDir.z * dir.x) / Math.max(dt, 1e-3) : 0;
    j.prevDir = (j.prevDir || new THREE.Vector3()).copy(dir);
    j.bank = damp(j.bank, cl(-turn * 2.2, -1.2, 1.2), 3, dt);
    QQ2.setFromAxisAngle(V4.set(0, 0, 1), j.bank); j.g.quaternion.copy(Q).multiply(QQ2);
    const boost = Math.sin(t * .3 + j.i * 2) > .75;
    if (j.g.userData.setFx) try { j.g.userData.setFx({ thr: .75, boost: boost && j.ab, t, bank: cl(j.bank, -1, 1), dmg: 0, spd: 160, g: 1 + Math.abs(j.bank), ground: false, gear: 0, hover: 0, vec: 0 }); } catch (e) { /* ignore */ }
    if (typeof trailPush === 'function') j.tr.forEach(tr => { const w = tr.tp ? V4.copy(tr.tp).applyMatrix4(j.g.matrixWorld) : V4.copy(P); try { trailPush(tr.h, w, true); } catch (e) { /* ignore */ } });
  }
  // camera shots: chase, wide orbit, side tracking, fixed fly-past
  UB.shotT += dt; if (UB.shotT > 9) { UB.shotT = 0; UB.shot = (UB.shot + 1) % 4; UB.cut = true; const sh = $('uiShade'); if (sh) { sh.classList.remove('cut'); void sh.offsetWidth; sh.classList.add('cut'); } }
  const lead = UB.jets[0], lp0 = lead.g.position, fw = V3.set(0, 0, -1).applyQuaternion(lead.g.quaternion), cp = V4;
  if (!UB.camP) { UB.camP = new THREE.Vector3(); UB.camL = new THREE.Vector3(); UB.cut = true; }
  if (UB.shot === 0) cp.copy(lp0).addScaledVector(fw, -46).add(V2.set(0, 11, 0));
  else if (UB.shot === 1) cp.set(Math.cos(t * .04) * 1700, UB.base + 340, Math.sin(t * .04) * 1700);
  else if (UB.shot === 2) { const rt = V2.set(1, 0, 0).applyQuaternion(lead.g.quaternion); cp.copy(lp0).addScaledVector(rt, 55).addScaledVector(fw, 22).add(V1.set(0, 6, 0)); }
  else { if (UB.cut) { ubPath(t + 5, lead, UB.fixed || (UB.fixed = new THREE.Vector3())); UB.fixed.y += 18; UB.fixed.x += 40; } cp.copy(UB.fixed); }
  if (typeof groundY === 'function') cp.y = Math.max(cp.y, groundY(cp.x, cp.z) + 25);
  if (UB.cut) { UB.camP.copy(cp); UB.camL.copy(lp0); UB.cut = false; }
  else { UB.camP.lerp(cp, 1 - Math.exp(-(UB.shot === 3 ? 20 : 4) * dt)); UB.camL.lerp(lp0, 1 - Math.exp(-8 * dt)); }
  G.cam.position.copy(UB.camP); G.cam.lookAt(UB.camL);
  if (typeof sunFollow === 'function') sunFollow(G.cam.position);
}

/* ---------- maps ---------- */
UI_S.maps = {
  html() {
    return uiHead('Maps') + `<div class="sb"><div class="mapgrid">${MAPS.map(m => {
      const pm = (S.st.perMap || {})[m.id] || { m: 0, w: 0, k: 0 }, r = k => S.recs[k] ? mtRecFmt(k, S.recs[k].v) : '—';
      const real = uiMapReal(m.id);
      return `<div class="panel mapc"><button class="mc-art" data-a="mapview" data-v="${m.id}" style="background-image:url(${uiMapArt(m.id)})" aria-label="View the ${esc(m.name)} map"><b>${m.name}</b><span class="mc-zoom">${uiIc('eye')}View map</span></button>
        <div class="mc-b">${real ? `<div class="mc-row"><button class="mc-top" data-a="mapview" data-v="${m.id}" aria-label="Overview of ${esc(m.name)}"><img alt="" src="${real.top}"></button><div><p>${esc(m.desc)}</p>${uiMapFacts(real.info)}</div></div>` : `<p>${esc(m.desc)}</p>`}
        <div class="mc-tags">${m.times.map(t => `<span>${TIMES[t]}</span>`).join('')}${m.weather.map(w => `<span class="w">${WEATHERS[w]}</span>`).join('')}</div>
        <div class="mc-recs"><div><small>Flights</small><b>${fmt(pm.m)}</b></div><div><small>Best lap</small><b>${r('lap-' + m.id)}</b></div><div><small>Course</small><b>${r('course-' + m.id)}</b></div><div><small>Stunts</small><b>${r('stunt-' + m.id)}</b></div><div><small>Landing</small><b>${r('landing-' + m.id)}</b></div></div>
        <button class="btn pri" data-a="flymap" data-v="${m.id}">${uiIc('play')}Fly here</button></div></div>`; }).join('')}</div></div>`;
  },
};
UI_ACT.flymap = v => { uiModalClose(); go('sp', { map: v }); };
// airports / runways / helipads / rescue sites, as small chips
function uiMapFacts(i) {
  if (!i) return '';
  const f = [[i.airports, i.airports === 1 ? 'airport' : 'airports'], [i.runways, i.runways === 1 ? 'runway' : 'runways'], [i.pads, 'helipads'], [i.rescues, 'rescue sites'], [i.km + ' × ' + i.km, 'km']];
  return `<div class="mfacts">${f.map(([n, t]) => `<span><b>${n}</b> ${t}</span>`).join('')}</div>`;
}
/* the map viewer: a big scenic view and the overview with a legend */
UI_ACT.mapview = v => {
  const m = MAPBY[v], real = uiMapReal(v); if (!m) return;
  const md = $('modal');
  md.innerHTML = `<div class="mdl mapv"><h3 class="mv-h">${esc(m.name)}</h3><button class="btn ghost mv-x" data-a="m-no" aria-label="Close">${uiIc('close')}</button>
    <div class="mv-g"><div class="mv-hero" style="background-image:url(${uiMapArt(v)})"><b>${esc(m.name)}</b></div>
    ${real ? `<div class="mv-top"><img alt="Overview of ${esc(m.name)}" src="${real.top}"><div class="mv-leg"><span><i class="lg ap">✈</i>Airport</span><span><i class="lg hp">H</i>Helipad</span><span><i class="lg rs">!</i>Rescue site</span></div></div>` : ''}</div>
    <p>${esc(m.desc)}</p>${real ? uiMapFacts(real.info) : ''}
    <div class="mc-tags">${m.times.map(t => `<span>${TIMES[t]}</span>`).join('')}${m.weather.map(w => `<span class="w">${WEATHERS[w]}</span>`).join('')}</div>
    <div class="mdl-b"><button class="btn ghost" data-a="m-no">Close</button><button class="btn pri" data-a="flymap" data-v="${v}">${uiIc('play')}Fly here</button></div></div>`;
  md.classList.add('on');
};

/* ---------- challenges: daily, weekly, achievements, season ---------- */
function uiChCard(c, set) {
  const p = Math.min(c.n, set.prog[c.id] || 0), d = !!set.done[c.id];
  return `<div class="chc${d ? ' done' : ''}"><div class="chc-i">${uiIc(d ? 'check' : c.mode ? (MODEBY[c.mode] && MODEBY[c.mode].icon || c.mode) : 'star')}</div><div class="chc-b"><b>${esc(c.name)}</b>${uiBar(p / c.n, d ? 'var(--good)' : '')}<small>${d ? 'Complete · reward paid' : fmt(p) + ' / ' + fmt(c.n)}</small></div><div class="chc-r"><span>${uiIc('coin')}${fmt(c.cred)}</span><span class="xp">+${fmt(c.xp)} XP</span></div></div>`;
}
UI_S.chal = {
  html() {
    rollChallenges(); const tab = UI.chTab, now = new Date();
    let body = '';
    if (tab === 'daily') body = `<p class="sub">Three new challenges every day · ${uiResetIn()}</p>` + S.daily.list.map(c => uiChCard(c, S.daily)).join('');
    else if (tab === 'weekly') { const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - ((now.getDay() + 6) % 7))), dd = Math.ceil((end - now) / 864e5); body = `<p class="sub">Five bigger missions every week · resets in ${dd} day${dd > 1 ? 's' : ''}</p>` + S.weekly.list.map(c => uiChCard(c, S.weekly)).join(''); }
    else if (tab === 'ach') {
      const got = ACH_LIST.filter(a => S.ach[a.id]).length;
      body = `<p class="sub">${got} of ${ACH_LIST.length} unlocked</p><div class="achgrid">` + ACH_LIST.map(a => { const d = !!S.ach[a.id]; let v = 0; try { v = a.get(); } catch (e) { v = 0; } const it = a.item ? COSBY[a.item[0]][a.item[1]] : null;
        return `<div class="ach${d ? ' done' : ''}"><div class="ach-i">${uiIc(d ? 'star' : 'lock')}</div><div class="ach-b"><b>${esc(a.name)}</b><small>${esc(a.desc)}</small>${d ? '' : uiBar(v / a.goal)}<span class="ach-r">${uiIc('coin')}${fmt(a.cred)}${it ? ` · <em>${esc(it.name)}</em>` : ''}</span></div></div>`; }).join('') + '</div>';
    } else {
      const se = mtSeason(), tier = mtSeasonTier(), into = S.season.xp - tier * SEASON_XP, days = Math.max(0, Math.ceil((se.ends - now) / 864e5));
      body = `<div class="seas"><div class="se-h"><div><small>FREE SEASON TRACK</small><h3>Season ${se.n}</h3><p class="dim">Ends in ${days} days · earn season XP from every match and challenge</p></div><div class="se-t"><b>${tier}</b><small>/ 30</small></div></div>
        ${tier < 30 ? uiBar(into / SEASON_XP, '#ff4fa3') + `<p class="dim">${fmt(into)} / ${fmt(SEASON_XP)} XP to tier ${tier + 1}</p>` : '<p class="good">Track complete. See you next season!</p>'}
        <div class="track scrollx">${SEASON_TIERS.map(T => { const got = S.season.claimed.includes(T.t), it = T.item ? COSBY[T.item[0]][T.item[1]] : null;
          return `<div class="tier${got ? ' got' : ''}${T.t === tier + 1 ? ' next' : ''}${it ? ' big' : ''}"><small>${T.t}</small>${it ? uiSwatch(T.item[0], it) + `<b>${esc(it.name)}</b>` : `<i class="tc">${uiIc('coin')}</i><b>${fmt(T.cred)}</b>`}${got ? uiIc('check', 'ok') : ''}</div>`; }).join('')}</div></div>`;
    }
    return uiHead('Challenges') + `<div class="sb"><div class="tabs">${[['daily', 'Daily'], ['weekly', 'Weekly'], ['ach', 'Achievements'], ['season', 'Season']].map(([k, n]) => `<button class="tab${k === tab ? ' on' : ''}" data-a="chtab" data-v="${k}">${n}</button>`).join('')}</div><div class="chl">${body}</div></div>`;
  },
  mount(el) { const n = el.querySelector('.tier.next'); if (n) n.scrollIntoView({ inline: 'center', block: 'nearest' }); },
};
UI_ACT.chtab = v => { UI.chTab = v; uiRefresh(); };

/* ---------- leaderboards: personal records always; the global board only when the site answers ---------- */
UI_S.lb = {
  html() {
    const keys = Object.keys(S.recs).sort((a, b) => mtRecLabel(a).localeCompare(mtRecLabel(b)));
    const recs = keys.length ? keys.map(k => `<div class="rrow"><span>${esc(mtRecLabel(k))}</span><b>${mtRecFmt(k, S.recs[k].v)}</b><small>${new Date(S.recs[k].t).toLocaleDateString()}</small></div>`).join('') : '<p class="dim">No records yet. Finish a match and your bests appear here.</p>';
    return uiHead('Leaderboards') + `<div class="sb lbs"><div class="panel"><h3>${uiIc('user')}Personal records</h3>${recs}</div>
      <div class="panel"><h3>${uiIc('globe')}Global · best match rating</h3><div class="tabs">${[['best', 'All time'], ['day', 'Today']].map(([k, n]) => `<button class="tab${k === UI.lbTab ? ' on' : ''}" data-a="lbtab" data-v="${k}">${n}</button>`).join('')}<button class="tab" data-a="lbref" aria-label="Refresh">${uiIc('refresh')}</button></div>
      <div class="glb" data-live="glb"><div class="nstat busy"><i class="spin"></i>Asking the Pulseform leaderboard…</div></div>
      <p class="dim small">Match rating = takedowns, objectives and wins, scaled by difficulty. Your best rating: <b>${S.recs.rating ? fmt(S.recs.rating.v) : '—'}</b></p></div></div>`;
  },
  mount(el, a, re) { uiLbLoad(false); },
};
async function uiLbLoad(force) {
  const k = UI.lbTab === 'best' ? 'best' : mtEtDay(), r = await mtLbGet(k, force), box = UI.cur === 'lb' && UI.el && UI.el.querySelector('[data-live="glb"]'); if (!box) return;
  if (!r.ok) { box.innerHTML = `<div class="nstat">${uiIc('globe')}<div><b>Global leaderboards go live when SKYBREAK is on Pulseform.</b><small>${r.why === 'offline' ? 'The leaderboard server could not be reached.' : 'The leaderboard server does not list this game yet.'} Your personal records are saved on this device.</small></div></div>`; return; }
  box.innerHTML = r.top.length ? r.top.map((x, i) => `<div class="rrow g${i < 3 ? ' top' + i : ''}"><span class="rk">${i + 1}</span><span>${esc(x.n)}</span><b>${fmt(x.t)}</b></div>`).join('') + (r.me ? `<div class="rrow me"><span class="rk">${r.me.rank}</span><span>You</span><b>${fmt(r.me.t)}</b></div>` : '') : '<p class="dim">No ratings on this board yet. Be the first!</p>';
}
UI_ACT.lbtab = v => { UI.lbTab = v; uiRefresh(); };
UI_ACT.lbref = () => { const b = UI.el && UI.el.querySelector('[data-live="glb"]'); if (b) b.innerHTML = '<div class="nstat busy"><i class="spin"></i>Refreshing…</div>'; uiLbLoad(true); };

/* ---------- statistics ---------- */
UI_S.stats = {
  html() {
    const t = S.st, pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '—', hrs = s => s >= 3600 ? (s / 3600).toFixed(1) + ' h' : Math.round(s / 60) + ' min';
    const tiles = [['Rounds flown', fmt(t.matches)], ['Wins', fmt(t.wins)], ['Flight time', hrs(t.flightSec)], ['Distance', fmt(t.distKm) + ' km'], ['Takeoffs', fmt(t.takeoffs)], ['Landings', fmt(t.landings)],
      ['Smooth touchdowns', fmt(t.greasers)], ['Vertical landings', fmt(t.vlandings)], ['Crashes', fmt(t.crashes)], ['Best Landing Challenge', t.bestLanding ? fmt(t.bestLanding) : '—'], ['Stunts flown', fmt(t.tricks)], ['Best stunt score', t.bestStunt ? fmt(t.bestStunt) : '—'],
      ['People rescued', fmt(t.rescues)], ['Rescue missions', fmt(t.missions)], ['Drones taken down', fmt(t.drones)], ['Best drone wave', fmt(t.bestWave)], ['Cannon accuracy', pct(t.hits, t.shots)], ['Missile hit rate', pct(t.dartHits, t.darts)],
      ['Races won', fmt(t.raceWins) + ' / ' + fmt(t.races)], ['Gates flown', fmt(t.rings)], ['Top speed', t.maxSpeed ? fmt(t.maxSpeed) + ' km/h' : '—'], ['Highest altitude', t.maxAlt ? fmt(t.maxAlt) + ' m' : '—'], ['Loops / rolls', fmt(t.loops) + ' / ' + fmt(t.rolls)], ['Credits earned', fmt(t.credEarned)]];
    const pm = MODES.map(m => { const x = (t.perMode || {})[m.id]; return x ? `<tr><td>${uiIc(m.icon || m.id)}${m.name}</td><td>${fmt(x.m)}</td><td>${fmt(x.w)}</td><td>${fmt(x.k)}</td><td>${fmt(x.best)}</td></tr>` : ''; }).join('');
    const pp = MAPS.map(m => { const x = (t.perMap || {})[m.id]; return x ? `<tr><td>${m.name}</td><td>${fmt(x.m)}</td><td>${fmt(x.w)}</td><td>${fmt(x.k)}</td><td>${hrs(x.sec)}</td></tr>` : ''; }).join('');
    return uiHead('Statistics') + `<div class="sb"><div class="stgrid">${tiles.map(([n, v]) => `<div class="stt"><small>${n}</small><b>${v}</b></div>`).join('')}</div>
      <div class="twocol"><div class="panel"><h3>By mode</h3>${pm ? `<table class="tbl"><tr><th>Mode</th><th>Played</th><th>Won</th><th>Drones</th><th>Best score</th></tr>${pm}</table>` : '<p class="dim">Play a match to fill this in.</p>'}</div>
      <div class="panel"><h3>By map</h3>${pp ? `<table class="tbl"><tr><th>Map</th><th>Played</th><th>Won</th><th>Drones</th><th>Flown</th></tr>${pp}</table>` : '<p class="dim">Play a match to fill this in.</p>'}</div></div></div>`;
  },
};

/* ---------- settings ---------- */
const UI_STABS = [['gfx', 'Graphics', 'monitor'], ['audio', 'Audio', 'sound'], ['ctl', 'Controls', 'pad'], ['keys', 'Keys', 'key'], ['pilot', 'Pilot', 'user']];
function uiSeg(k, opts) { return `<div class="seg">${opts.map(([v, n]) => `<button class="${String(S.set[k]) === String(v) ? 'on' : ''}" data-a="setv" data-v="${k}:${v}">${n}</button>`).join('')}</div>`; }
function uiTog(k, inv) { const on = inv ? !S.set[k] : !!S.set[k]; return `<button class="tog${on ? ' on' : ''}" data-a="tog" data-v="${k}" role="switch" aria-checked="${on}"><i></i></button>`; }
function uiRange(k, a, b, st, f) { return `<div class="rng"><input type="range" min="${a}" max="${b}" step="${st}" value="${S.set[k]}" data-in="setr" data-k="${k}" aria-label="${k}"><output>${f(S.set[k])}</output></div>`; }
const UI_RF = { pct: v => Math.round(v * 100) + '%', x: v => (+v).toFixed(1) + '×', deg: v => Math.round(v) + '°' };
UI_S.settings = {
  html(arg) {
    const tab = UI.stTab, row = (n, sub, ctl) => `<div class="srow2"><div><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</div>${ctl}</div>`;
    let b = '';
    if (tab === 'gfx') b = row('Quality', 'Low suits older phones and Chromebooks; Ultra wants a strong graphics card.', uiSeg('q', QORDER.map(q => [q, QUALITY[q].name])))
      + row('Automatic performance', 'Lowers the render scale, then quality, to keep the game smooth.', uiTog('auto')) + row('FPS counter', '', uiTog('fps'))
      + row('Field of view', '', uiRange('fov', 55, 100, 1, UI_RF.deg)) + row('Camera shake', '', uiRange('shake', 0, 1.5, .05, UI_RF.pct))
      + row('Default camera', '', uiSeg('cam', [['chase', 'Chase'], ['cockpit', 'Cockpit']]));
    else if (tab === 'audio') b = row('Master volume', '', uiRange('vol', 0, 1, .05, UI_RF.pct)) + row('Effects', '', uiRange('sfx', 0, 1, .05, UI_RF.pct)) + row('Music', '', uiRange('music', 0, 1, .05, UI_RF.pct))
      + row('Cockpit voice', 'Callouts like “Gear down” and “Sink rate”.', uiRange('voice', 0, 1, .05, UI_RF.pct)) + row('Radio chatter', 'Tower, race control and rescue calls, with subtitles.', uiTog('radio'))
      + row('Test sound', '', `<button class="btn ghost sm" data-a="sndtest">${uiIc('sound')}Play</button>`);
    else if (tab === 'ctl') b = row('Control scheme', '', uiSeg('control', [['kb', 'Keyboard'], ['kbm', 'Keyboard + Mouse'], ['touch', 'Touch']]))
      + row('Mouse sensitivity', '', uiRange('mouseSens', .2, 3, .1, UI_RF.x)) + row('Keyboard sensitivity', '', uiRange('keySens', .2, 3, .1, UI_RF.x)) + row('Touch sensitivity', '', uiRange('touchSens', .2, 3, .1, UI_RF.x))
      + row('Invert pitch', 'Push forward to climb.', uiTog('invert')) + row('Invert mouse', '', uiTog('invertMouse')) + row('Auto-level', 'Gently levels the wings when you let go.', uiTog('autoLevel'))
      + row('Automatic landing gear', 'Raises the gear after takeoff and lowers it on approach.', uiTog('autoGear')) + row('Control hints', 'Shows what to press right now (takeoff, gear, brakes, hover).', uiTog('hints'))
      + row('Aim assist', 'Nudges cannon fire toward nearby drones.', uiTog('aimAssist')) + row('Touch layout', 'Which side the buttons sit on.', uiSeg('touchLeft', [['false', 'Buttons right'], ['true', 'Buttons left']]));
    else if (tab === 'keys') b = `<p class="sub">Click a key slot, then press the new key. <b>Esc</b> cancels, <b>Backspace</b> clears the slot.</p><div class="keys">${Object.keys(DEFAULT_KEYS).map(a => `<div class="krow"><span>${UI_KEYN[a] || a}</span>${[0, 1].map(i => { const on = UI.rebind && UI.rebind.act === a && UI.rebind.slot === i; return `<button class="kslot${on ? ' wait' : ''}${S.set.keys[a][i] ? '' : ' empty'}" data-a="rebind" data-v="${a}:${i}">${on ? 'Press a key…' : esc(uiKeyName(S.set.keys[a][i]))}</button>`; }).join('')}</div>`).join('')}</div>
      <div class="kfoot" data-live="kwarn">${UI.kwarn ? `<span class="warn">${esc(UI.kwarn)}</span>` : ''}</div><button class="btn ghost" data-a="keyreset">${uiIc('refresh')}Reset all keys</button>`;
    else b = row('Pilot name', '', `<input class="tin" data-in="name" maxlength="16" value="${esc(S.name)}" aria-label="Pilot name">`)
      + row('Flight lesson', S.tut.done ? 'Completed. Fly it again any time.' : 'Take off, turn and land · +500 credits', `<button class="btn ghost sm" data-a="tutorial"${uiPlay() ? ' disabled' : ''}>${uiIc('tutorial')}Start</button>`)
      + row('Reset progress', 'Deletes credits, aircraft, XP, stats and records on this device. Settings are kept.', `<button class="btn danger sm" data-a="resetprog"${uiPlay() ? ' disabled' : ''}>${uiIc('trash')}Reset</button>`);
    return uiHead('Settings', arg && arg.from === 'pause' ? 'pause' : 'home') + `<div class="sb set"><div class="tabs">${UI_STABS.map(([k, n, ic]) => `<button class="tab${k === tab ? ' on' : ''}" data-a="sttab" data-v="${k}">${uiIc(ic)}<span>${n}</span></button>`).join('')}</div><div class="panel setp">${b}</div></div>`;
  },
};
UI_ACT.sttab = v => { UI.stTab = v; UI.rebind = null; UI.binding = false; uiRefresh(); };
function uiApplySet(k) {
  saveSoon();
  if (k === 'q' && G.r && typeof setQuality === 'function') setQuality(S.set.q);
  if (k === 'fov' && G.cam) { G.cam.fov = S.set.fov; G.cam.updateProjectionMatrix(); }
  if (['vol', 'sfx', 'music', 'voice', 'radio'].includes(k) && typeof auVolumes === 'function') try { auVolumes(); } catch (e) { /* no audio */ }
  if (k === 'fps') uiFps();
  if ((k === 'control' || k === 'touchLeft') && typeof hudControls === 'function') hudControls();
  if (typeof inputRebind === 'function' && ['control', 'invert', 'invertMouse', 'mouseSens', 'keySens', 'touchSens'].includes(k)) try { inputRebind(); } catch (e) { /* ignore */ }
}
UI_ACT.setv = v => { const i = v.indexOf(':'), k = v.slice(0, i), raw = v.slice(i + 1); if (k === 'control') { S.seen.ctlPicked = 1; if (typeof HD !== 'undefined') HD.touchSeen = false; } S.set[k] = raw === 'true' ? true : raw === 'false' ? false : /^-?[\d.]+$/.test(raw) ? +raw : raw; uiApplySet(k); uiRefresh(); };
UI_ACT.tog = v => { S.set[v] = !S.set[v]; uiApplySet(v); uiRefresh(); };
UI_IN.setr = (v, el) => { const k = el.dataset.k; S.set[k] = +v; const o = el.parentNode.querySelector('output'); if (o) o.textContent = ({ fov: UI_RF.deg, mouseSens: UI_RF.x, keySens: UI_RF.x, touchSens: UI_RF.x }[k] || UI_RF.pct)(+v); uiApplySet(k); };
UI_ACT.sndtest = () => { if (typeof auInit === 'function') try { auInit(); } catch (e) { /* no audio */ } if (typeof SFX === 'function') { SFX('select'); setTimeout(() => SFX('ring'), 250); } else toast('Audio is not part of this build yet', '', '#e0a948'); };
UI_ACT.rebind = v => { const [act, slot] = v.split(':'); UI.rebind = { act, slot: +slot }; UI.binding = true; UI.kwarn = ''; uiRefresh(); };
function uiRebindKey(code) {
  const rb = UI.rebind; UI.rebind = null; setTimeout(() => { UI.binding = false; }, 0);
  if (code === 'Escape') { uiRefresh(); return; }
  const K = S.set.keys; UI.kwarn = '';
  if (code === 'Backspace' || code === 'Delete') K[rb.act][rb.slot] = '';
  else {
    for (const a in K) for (let i = 0; i < 2; i++) if (K[a][i] === code && !(a === rb.act && i === rb.slot)) { K[a][i] = ''; UI.kwarn = `${uiKeyName(code)} was used by “${UI_KEYN[a] || a}”, it has been removed there.`; }
    K[rb.act][rb.slot] = code;
  }
  if (UI.kwarn) toast('Key moved', UI.kwarn, '#e0a948');
  saveSoon(); if (typeof inputRebind === 'function') try { inputRebind(); } catch (e) { /* ignore */ }
  uiSnd('select'); uiRefresh();
}
UI_ACT.keyreset = () => uiConfirm('Reset keys?', 'Every action goes back to its default keys.', 'Reset keys', () => { S.set.keys = JSON.parse(JSON.stringify(DEFAULT_KEYS)); UI.kwarn = ''; saveSoon(); if (typeof inputRebind === 'function') try { inputRebind(); } catch (e) { /* ignore */ } uiRefresh(); toast('Keys reset', 'Default controls restored.'); });
UI_ACT.resetprog = () => uiConfirm('Reset all progress?', 'Credits, aircraft, cosmetics, XP, stats, records and challenges on this device will be deleted. This cannot be undone.', 'Delete progress', () => {
  const keep = S.set, name = S.name; S = defSave(); S.set = keep; S.name = name; S.seen.tutAsk = 1; S.seen.fpv = 1; rollChallenges(); save(); HG.jetId = 'j0'; HG.sel = null; toast('Progress reset', 'A fresh start. Good luck, pilot.', '#e0685a'); go('home');
});

/* ---------- pause (gameplay calls uiPause(on) from pauseMatch) ---------- */
function uiPause(on) {
  const o = $('ovl'); UI.paused = on;
  o.querySelectorAll('.pausev').forEach(p => p.remove());
  if (!on) { if (UI.cur === 'settings' && UI.arg && UI.arg.from === 'pause') go('none'); return; }
  if (UI.cur === 'settings' && UI.arg && UI.arg.from === 'pause') return;
  const P = uiPlay(), md = P && (P.modeDef || MODEBY[P.mode]);
  const d = document.createElement('div'); d.className = 'pausev';
  d.innerHTML = `<div class="pz panel"><small>${md ? esc(md.name) : ''}${P && P.online ? ' · online, the match keeps running' : ''}</small><h2>Paused</h2>
    <button class="btn pri big" data-a="resume">${uiIc('play')}Resume</button><button class="btn ghost" data-a="pview">${uiIc('eye')}View: <b class="pview-l">${typeof CAM !== 'undefined' && CAM.mode === 'cockpit' ? 'First person' : 'Third person'}</b></button><button class="btn ghost" data-a="psettings">${uiIc('gear')}Settings</button>
    <button class="btn ghost" data-a="phelp">${uiIc('key')}Controls</button><button class="btn danger" data-a="pquit">${uiIc('close')}Quit match</button>
    <div class="phelp" hidden>${uiHelpHtml()}</div></div>`;
  o.appendChild(d);
}
function uiHelpHtml() {
  const K = S.set.keys, k = a => K[a].filter(Boolean).map(uiKeyName).join(' / ') || '—';
  const rows = [['Pitch (nose up · down)', k('pitchUp') + ' · ' + k('pitchDown')], ['Roll', k('rollLeft') + ' · ' + k('rollRight')], ['Yaw / nosewheel steering', k('yawLeft') + ' · ' + k('yawRight')], ['Throttle', k('throttleUp') + ' · ' + k('throttleDown') + (S.set.control === 'kbm' ? ' / mouse wheel' : '')], ['Boost', k('boost')], ['Brakes', k('brake')], ['Landing gear', k('gear')], ['Hover mode (VTOL)', k('hover')], ['Cannon', k('fire') + (S.set.control === 'kbm' ? ' / left mouse' : '')], ['Missile', k('missile') + (S.set.control === 'kbm' ? ' / right mouse' : '')], ['Camera', k('camera')], ['Look back', k('lookBack')], ['Scoreboard', k('scores')]];
  return `<table class="tbl">${rows.map(r => `<tr><td>${r[0]}</td><td><b>${esc(r[1])}</b></td></tr>`).join('')}</table><p class="dim small">Takeoff: full throttle, pull back at lift-off speed. Landing: gear down, slow down, follow the glide-path diamond, touch down gently, brake. Touch: left thumb steers (pull down to climb), the slider sets throttle, GEAR / BRAKE / HOVER buttons on the right.</p>`;
}
UI_ACT.resume = () => { if (typeof pauseMatch === 'function') pauseMatch(false); else uiPause(false); };
UI_ACT.psettings = () => { $('ovl').querySelectorAll('.pausev').forEach(p => p.remove()); go('settings', { from: 'pause' }); };
UI_ACT.pview = (v, el) => { if (typeof camToggle === 'function') camToggle(); const l = el.querySelector('.pview-l'); if (l) l.textContent = CAM.mode === 'cockpit' ? 'First person' : 'Third person'; };
UI_ACT.phelp = (v, el) => { const h = el.parentNode.querySelector('.phelp'); if (h) h.hidden = !h.hidden; };
UI_ACT.pquit = () => uiConfirm('Quit the match?', uiPlay() && uiPlay().online ? 'You will leave the online match.' : 'Progress in this match is lost.', 'Quit', () => { $('ovl').querySelectorAll('.pausev').forEach(p => p.remove()); UI.paused = false; uiQuit(); });
function uiQuit(to) { if (typeof quitMatch === 'function') quitMatch(to); else go(to || 'home'); if (!uiPlay() && UI.cur === 'none') go(to || 'home'); }

/* ---------- tutorial step text (gameplay drives the lesson) ---------- */
function tutShow(html, k, step, count) {
  let t = $('tutbox'); if (!t) { t = document.createElement('div'); t.id = 'tutbox'; $('ovl').appendChild(t); }
  t.innerHTML = `<div class="tut-h"><small>FLIGHT LESSON${step ? ` · STEP ${step}${count ? ' OF ' + count : ''}` : ''}</small></div><div class="tut-t">${html}</div>${uiBar(k || 0)}`;
  t.classList.remove('in'); void t.offsetWidth; t.classList.add('in');
}
function tutHide() { const t = $('tutbox'); if (t) { t.classList.remove('in'); setTimeout(() => { if (!t.classList.contains('in')) t.remove(); }, 400); } }

/* ---------- results: scoreboard, animated rewards, level-up / challenge / achievement popups ---------- */
function showResults(res, rewards) {
  res = res || {};
  if (!rewards && (res.tutorial || res.mode === 'tutorial')) rewards = metaMatchEnd(Object.assign({}, res, { mode: 'tutorial', tutorial: true }));
  if (typeof hudShow === 'function') hudShow(false);
  tutHide(); uiLoading(false); $('ovl').querySelectorAll('.pausev').forEach(p => p.remove()); const kf = $('kfeed'); if (kf) kf.innerHTML = '';
  go('results', { res, rw: rewards || { credits: 0, xp: 0, lvlUp: [], done: [], ach: [] }, xp0: S.xp - ((rewards && rewards.xp) || 0) });
}
function uiResTitle(r) {
  const gold = '#f2c14e', plain = '#e9edf1', med = { gold: '#f2c14e', silver: '#d9dde2', bronze: '#d79a62' };
  if (r.tutorial || r.mode === 'tutorial') return ['LESSON COMPLETE', gold];
  if (r.mode === 'free') return ['FLIGHT COMPLETE', plain];
  if (r.mode === 'landing') return ['GRADE ' + (r.grade || 'D'), med[r.medal] || plain];
  if (r.medal) return [r.medal.toUpperCase() + ' MEDAL', med[r.medal]];
  if (r.mode === 'rescue') return [r.delivered ? 'MISSION COMPLETE' : 'OUT OF TIME', r.delivered ? gold : plain];
  if (r.mode === 'drones') return [r.variant === 'time' ? 'TIME UP' : (r.wave || 0) + ' WAVE' + (r.wave === 1 ? '' : 'S') + ' CLEARED', r.won ? gold : plain];
  if (r.mode === 'stunt') return ['TIME UP', plain];
  if (r.mode === 'course') return [r.won ? 'COURSE COMPLETE' : 'COURSE OVER', plain];
  if (r.mode === 'canyon') return [r.won ? 'CANYON CLEARED' : 'RUN OVER', plain];
  if (r.won) return [r.mode === 'race' ? 'RACE WON' : 'WINNER', gold];
  if (r.place && r.of > 2 && !MODEBY[r.mode]?.team) return [uiOrd(r.place).toUpperCase() + ' PLACE', plain];
  return ['MATCH OVER', plain];
}
// the round's own numbers for solo modes
function uiResStats(r) {
  const t = (n, v) => `<div class="stt"><small>${n}</small><b>${typeof v === 'number' ? fmt(v) : esc(v)}</b></div>`;
  let h = '';
  if (r.mode === 'landing' && Array.isArray(r.landings)) {
    h = `<table class="tbl ldt"><tr><th>#</th><th>Sink</th><th>Speed</th><th>Centre</th><th>Zone</th><th>Stop</th><th>Total</th></tr>${r.landings.map((l, i) => `<tr><td>${i + 1}</td>${l.note ? `<td colspan="5" class="dim">${esc(l.note)}</td>` : `<td>${l.sink}<small>${l.vs != null ? ' ' + l.vs.toFixed(1) + ' m/s' : ''}</small></td><td>${l.spd}<small>${l.kmh ? ' ' + Math.round(l.kmh) + ' km/h' : ''}</small></td><td>${l.ctr}<small>${l.lat != null ? ' ' + Math.abs(l.lat).toFixed(1) + ' m' : ''}</small></td><td>${l.zone}</td><td>${l.roll}</td>`}<td><b>${fmt(l.total || 0)}</b></td></tr>`).join('')}</table>`;
    return h + `<div class="mystats">${t('Total', r.landingScore || 0)}${t('Grade', r.grade || 'D')}</div>`;
  }
  const rows = r.tutorial || r.mode === 'tutorial' ? [['Lesson', 'Passed']] : [['Score', r.score]];
  if (r.mode === 'stunt') rows.push(['Stunts', r.tricks || 0]);
  if (r.mode === 'rescue') rows.push(['Sites reached', (r.rescues || 0) + ' / ' + (r.sites || 0)], ['Home safe', r.delivered ? 'Yes' : 'No']);
  if (r.mode === 'drones') rows.push(['Drones', r.kills || 0], r.variant === 'time' ? null : ['Waves cleared', r.wave || 0], ['Cannon hits', r.hits || 0], ['Missile hits', r.dartHits || 0]);
  if ((r.mode === 'course' || r.mode === 'canyon') && r.courseTime) rows.push(['Time', (+r.courseTime).toFixed(2) + ' s']);
  rows.push(['Flight time', fmtTime(r.flightSec || r.time || 0)], ['Crashes', r.deaths || 0]);
  return `<div class="mystats">${rows.filter(Boolean).map(([n, v]) => t(n, v)).join('')}</div>`;
}
UI_S.results = {
  html(a) {
    const r = a.res, rw = a.rw, [title, col] = uiResTitle(r), md = MODEBY[r.mode], mp = MAPBY[r.map], online = !!r.online;
    const team = md && md.team, board = Array.isArray(r.board) ? r.board.slice() : [];
    const tcol = t => t === 0 ? '#7fb6ff' : t === 1 ? '#ff8f7a' : '';
    const rowH = (p, i) => `<tr class="${p.me ? 'me' : ''}"><td class="pl">${i + 1}</td><td class="nm"><i style="background:${tcol(p.team) || (p.me ? '#f2b544' : '#6b7480')}"></i>${esc(p.name)}${p.bot ? ' <em>AI</em>' : ''}${p.lvl ? ` <small>${p.lvl}</small>` : ''}</td><td>${p.kills || 0}</td><td>${p.deaths || 0}</td><td>${fmt(p.score || 0)}</td>${board.some(x => x.extra) ? `<td class="ex">${esc(p.extra || '')}</td>` : ''}</tr>`;
    let sb = '';
    if (board.length > 1 || online) {
      const head = `<tr><th>#</th><th>Pilot</th><th>Hits</th><th>Down</th><th>Score</th>${board.some(x => x.extra) ? '<th></th>' : ''}</tr>`;
      if (team && Array.isArray(r.teams)) sb = [0, 1].map(t => `<div class="tm" style="--c:${tcol(t)}"><b>${t ? 'RED' : 'BLUE'}</b><span>${fmt(r.teams[t] || 0)}</span></div>`).join('') + `<table class="tbl sbt">${head}${board.map(rowH).join('')}</table>`;
      else sb = `<table class="tbl sbt">${head}${board.map(rowH).join('')}</table>`;
    } else sb = uiResStats(r);
    if (r.endText && !r.tutorial) sb = `<p class="rs-sub">${esc(r.endText)}</p>` + sb;
    const L = levelOf(a.xp0);
    const lines = (rw.lines || []).map(([n, v]) => `<div class="rl"><span>${esc(n)}</span><b>${v < 0 ? '−' : '+'}${fmt(Math.abs(v))}</b></div>`).join('');
    const extra = [...(rw.recs || []).map(x => ['New record', x, '#e9edf1']), ...(rw.done || []).map(x => ['Challenge', x, '#f2b544']), ...(rw.ach || []).map(x => ['Achievement', x, '#86d99c'])].map(([k, n, c]) => `<div class="rx" style="--c:${c}"><small>${k}</small>${esc(n)}</div>`).join('');
    let btns = '';
    if (online) { const N = uiNet(); btns = `<button class="btn pri big" data-a="rs-again">${uiIc('refresh')}<span data-live="votes">${uiVotes()}</span></button>${N && N.isHost && typeof netToLobby === 'function' ? `<button class="btn ghost" data-a="rs-lobby">${uiIc('users')}Back to lobby</button>` : ''}<button class="btn ghost" data-a="rs-leave">${uiIc('close')}Leave</button>`; }
    else btns = `<button class="btn pri big" data-a="rs-again">${uiIc('refresh')}${r.mode === 'tutorial' || r.tutorial ? 'Fly it again' : 'Fly again'}</button>${r.mode === 'tutorial' || r.tutorial ? '' : `<button class="btn ghost" data-a="rs-setup">${uiIc('gear')}Change settings</button>`}<button class="btn ghost" data-a="rs-home">${uiIc('back')}Home</button>`;
    return `<div class="res"><div class="rs-h"><small>${md ? esc(md.name) : r.tutorial || r.mode === 'tutorial' ? 'Flight lesson' : ''}${mp ? ' · ' + mp.name : ''}${r.jetName ? ' · ' + esc(r.jetName) : ''}</small><h1 style="--c:${col}">${esc(title)}</h1></div>
      <div class="rs-cols"><div class="panel rs-sb scroll">${sb}</div>
      <div class="panel rs-rw scroll"><div class="rw-big"><div><small>Credits</small><b class="cnt" data-to="${rw.credits || 0}">0</b></div><div><small>XP</small><b class="cnt" data-to="${rw.xp || 0}">0</b></div></div>
        <div class="rw-lvl"><span class="lv" data-live="rlvl">LVL ${L.lvl}</span>${uiBar(L.into / L.need)}<small data-live="rxp">${fmt(L.into)} / ${fmt(L.need)}</small></div>
        ${lines}${rw.season ? `<div class="rl se"><span>Season ${rw.season.n} tier</span><b>${rw.season.before !== rw.season.tier ? rw.season.before + ' → ' : ''}${rw.season.tier}</b></div>` : ''}${extra}</div></div>
      <footer class="sf rs-f">${btns}</footer><div class="popq"></div></div>`;
  },
  mount(el, a, re) {
    if (re) return;
    if (!a.res.won) uiMus('menu');
    const cnts = [...el.querySelectorAll('.cnt')], bar = el.querySelector('.rw-lvl .bar i'), lvl = el.querySelector('[data-live="rlvl"]'), xpT = el.querySelector('[data-live="rxp"]');
    const x0 = a.xp0, dx = a.rw.xp || 0, t0 = performance.now(), D = 1400;
    const tick = now => {
      if (UI.cur !== 'results' || UI.el !== el) return;
      const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      cnts.forEach(c => { c.textContent = fmt(+c.dataset.to * e); });
      const L = levelOf(x0 + dx * e); if (bar) bar.style.width = (100 * L.into / L.need) + '%'; if (lvl) lvl.textContent = 'LVL ' + L.lvl; if (xpT) xpT.textContent = fmt(L.into) + ' / ' + fmt(L.need);
      if (k < 1) requestAnimationFrame(tick); else uiPopups(el, a.rw);
    };
    requestAnimationFrame(tick); uiLive();
  },
};
function uiPopups(el, rw) {
  const q = [];
  (rw.lvlInfo || (rw.lvlUp || []).map(l => ({ lvl: l, rank: rankOf(l), un: [] }))).forEach(l => q.push({ k: 'LEVEL UP', t: 'Level ' + l.lvl, s: [l.rank, ...(l.un || []), l.bonus ? '+' + fmt(l.bonus) + ' credits' : ''].filter(Boolean).join(' · '), c: '#f2b544' }));
  (rw.unlocks || []).forEach(n => q.push({ k: 'UNLOCKED', t: n, s: 'Find it in the Hangar', c: '#86d99c' }));
  const box = el.querySelector('.popq'); if (!box || !q.length) return;
  let i = 0;
  const next = () => {
    if (UI.el !== el) return; if (i >= q.length) { box.innerHTML = ''; box.classList.remove('on'); return; }
    const p = q[i++]; box.classList.add('on'); uiSnd('level');
    box.innerHTML = `<button class="pop" data-a="popnext" style="--c:${p.c}"><small>${p.k}</small><b>${esc(p.t)}</b><span>${esc(p.s)}</span><em>tap to continue</em></button>`;
    clearTimeout(box._t); box._t = setTimeout(next, 2600);
  };
  UI.popNext = next; next();
}
UI_ACT.popnext = () => { if (UI.popNext) UI.popNext(); };
function uiVotes() { const N = uiNet(); if (!N || !N.votes) return 'Rematch'; const n = N.votes.size || 0, m = (N.peers ? N.peers.size || 0 : 0) + 1; return n ? `Rematch · ${n}/${m} voted` : 'Rematch'; }
/* Fly again: offline, start the same match fresh through uiStart, which also clears the results screen and any popup
   (rematch() alone left the results screen on top of the new flight); online, vote for a rematch and wait */
UI_ACT['rs-again'] = (v, el) => { const P0 = uiPlay(); if (P0 && !P0.online) { const cfg = Object.assign({}, P0.cfg, { seed: ri(1, 1e6) }); delete cfg.roster; uiStart(cfg); return; } if (typeof rematch === 'function') { rematch(); if (uiPlay() && uiPlay().online) { const s = el.querySelector('[data-live="votes"]'); if (s) s.textContent = uiVotes(); el.classList.add('on'); } } else if (UI.lastCfg) { uiQuit(); uiStart(Object.assign({}, UI.lastCfg)); } };
UI_ACT['rs-setup'] = () => uiQuit('sp');
UI_ACT['rs-home'] = () => uiQuit('home');
UI_ACT['rs-lobby'] = () => { if (typeof netToLobby === 'function') netToLobby(); };
UI_ACT['rs-leave'] = () => { if (typeof netLeave === 'function') try { netLeave(); } catch (e) { /* gone */ } uiQuit('home'); };
